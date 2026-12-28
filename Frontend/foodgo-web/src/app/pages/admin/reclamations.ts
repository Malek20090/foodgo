import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { concat, last, map, switchMap } from 'rxjs';
import { ReclamationApi } from '../../api/reclamation.api';
import { ChatMessage, Reclamation, ReclamationStatus } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { ReclamationChatService, applyMessageChange } from '../../core/reclamation-chat.service';
import { hhmm } from '../../core/format';
import { IconComponent } from '../../shared/icon';
import { ChatText } from '../../shared/chat-text';
import { RECLAMATION_STATUS } from '../client/support';

/** Page 18 – Admin : réclamations (liste, conversation, changement de statut). */
@Component({
  selector: 'app-admin-reclamations',
  imports: [FormsModule, IconComponent, ChatText],
  template: `
    <div class="page">
      <div class="spread">
        <div><h1>Réclamations</h1><p class="muted small">{{ open() }} à traiter</p></div>
        <div class="row">
          @for (f of filters; track f.key) { <button class="chip" type="button" [class.on]="filter() === f.key" (click)="filter.set(f.key)">{{ f.label }}</button> }
        </div>
      </div>

      <div class="grid-12">
        <aside class="stack" style="grid-column: span 5">
          @for (r of shown(); track r.id) {
            <button type="button" class="card item" [class.on]="r.id === selectedId()" (click)="selectedId.set(r.id)">
              <div class="grow"><strong>#{{ r.orderId }} · {{ r.type }}</strong><br /><span class="muted small">Réclamation {{ r.id }} · {{ hhmm(r.createdAt) }}</span></div>
              <span [class]="'badge ' + st[r.status].badge">{{ st[r.status].label }}</span>
            </button>
          } @empty { <p class="muted">Aucune réclamation.</p> }
        </aside>

        <section class="card detail" style="grid-column: span 7">
          @if (selected(); as r) {
            <div class="spread">
              <div><h2>#{{ r.orderId }} · {{ r.type }}</h2><span class="muted small">Ouverte à {{ hhmm(r.createdAt) }}</span></div>
              <select class="input" [ngModel]="r.status" (ngModelChange)="setStatus(r, $event)" [disabled]="isClosed(r)" aria-label="Statut">
                @for (s of statuses; track s) { <option [value]="s">{{ st[s].label }}</option> }
              </select>
            </div>
            <div class="messages">
              @for (m of r.messages; track m.at) {
                <div class="msg" [class.me]="m.from === 'SUPPORT'"><strong class="small">{{ m.from === 'SUPPORT' ? 'Support' : 'Client' }}</strong>
                  <app-chat-text [message]="m" [editable]="m.from === 'SUPPORT' && !isClosed(r)" (edited)="editMessage(r, m, $event)" (removed)="deleteMessage(r, m)" />
                </div>
              } @empty { <p class="muted small">Pas encore de message.</p> }
            </div>
            @if (isClosed(r)) {
              <p class="closed small">Réclamation {{ st[r.status].label.toLowerCase() }} : le chat est fermé (lecture seule).</p>
            }
            <form class="row" (ngSubmit)="reply(r)">
              <input class="input grow" [(ngModel)]="text" name="text" [disabled]="isClosed(r)"
                     [placeholder]="isClosed(r) ? 'Chat fermé' : 'Répondre au client…'" />
              <button class="btn" type="submit" [disabled]="isClosed(r) || !text.trim()"><app-icon name="send" [size]="16" /> Envoyer</button>
            </form>
            @if (!isClosed(r)) {
              <div class="row">
                <button class="btn green sm" type="button" (click)="setStatus(r, 'RESOLUE')">Marquer résolue</button>
                <button class="btn ghost sm" type="button" (click)="setStatus(r, 'REJETEE')">Rejeter</button>
              </div>
            }
          } @else { <div class="empty"><h3>Choisis une réclamation</h3></div> }
        </section>
      </div>
    </div>
  `,
  styles: `
    .item { display: flex; align-items: center; gap: 12px; cursor: pointer; text-align: left; color: inherit; font: inherit; padding: 16px; }
    .item.on { background: #363952; border-color: var(--primary); }
    .detail { display: flex; flex-direction: column; gap: 14px; }
    .detail select { width: auto; }
    .messages { display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: 16px; background: var(--soft); min-height: 220px; }
    .msg { max-width: 75%; padding: 10px 14px; border-radius: 16px; background: var(--card); display: flex; flex-direction: column; gap: 2px; font-size: 14px; }
    .msg.me { align-self: flex-end; background: var(--primary); color: #FFFFFF; }
    .closed { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--soft); color: var(--sub); }
    input:disabled, select:disabled { opacity: .55; cursor: not-allowed; }
  `,
})
export class AdminReclamations {
  private readonly api = inject(ReclamationApi);
  private readonly toast = inject(ToastService);
  private readonly chat = inject(ReclamationChatService);
  protected readonly hhmm = hhmm;
  protected readonly st = RECLAMATION_STATUS;
  protected readonly statuses: ReclamationStatus[] = ['OUVERTE', 'EN_COURS', 'RESOLUE', 'REJETEE'];
  protected readonly filters = [
    { key: 'TOUTES', label: 'Toutes' }, { key: 'OUVERTE', label: 'Ouvertes' }, { key: 'EN_COURS', label: 'En cours' }, { key: 'RESOLUE', label: 'Résolues' },
  ];

  protected readonly list = signal<Reclamation[]>([]);
  protected readonly filter = signal('TOUTES');
  protected readonly selectedId = signal<number | null>(null);
  protected readonly shown = computed(() => this.list().filter((r) => this.filter() === 'TOUTES' || r.status === this.filter()));
  protected readonly selected = computed(() => this.list().find((r) => r.id === this.selectedId()) ?? null);
  protected readonly open = computed(() => this.list().filter((r) => r.status === 'OUVERTE' || r.status === 'EN_COURS').length);
  protected text = '';

  constructor() {
    // /admin/reclamations?reclamation=11 (clic sur une notification) ouvre cette réclamation, sinon la plus récente
    inject(ActivatedRoute).queryParamMap.pipe(
      switchMap((q) => this.api.all().pipe(map((l) => ({ l, wanted: Number(q.get('reclamation')) })))),
      takeUntilDestroyed(),
    ).subscribe(({ l, wanted }) => {
      this.list.set(l);
      this.selectedId.set((l.find((r) => r.id === wanted) ?? l[0])?.id ?? null);
    });

    // Temps réel : messages du client et changements de statut de la réclamation affichée
    effect((onCleanup) => {
      const id = this.selectedId();
      if (id === null) return;
      const sub = this.chat.watch(id).subscribe((e) => {
        if (e.kind === 'status') {
          this.list.update((l) => l.map((x) => (x.id === id ? { ...x, status: e.status } : x)));
        } else if (e.kind !== 'message') {
          this.list.update((l) => applyMessageChange(l, e));
        } else if (e.message.from === 'CLIENT') {
          // nos propres réponses (SUPPORT) sont déjà affichées
          this.list.update((l) => l.map((x) => (x.id === id ? { ...x, messages: [...x.messages, e.message] } : x)));
        }
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  /** Résolue ou rejetée : reclamation-service refuse les nouveaux messages (409) */
  protected isClosed(r: Reclamation): boolean {
    return r.status === 'RESOLUE' || r.status === 'REJETEE';
  }

  protected setStatus(r: Reclamation, status: ReclamationStatus): void {
    if (status === r.status) return;
    // reclamation-service n'autorise pas OUVERTE → RESOLUE directement : on passe par EN_COURS
    const steps: ReclamationStatus[] = r.status === 'OUVERTE' && status === 'RESOLUE' ? ['EN_COURS', 'RESOLUE'] : [status];
    concat(...steps.map((s) => this.api.updateStatus(r.id, s))).pipe(last()).subscribe({
      next: () => {
        this.list.update((l) => l.map((x) => (x.id === r.id ? { ...x, status } : x)));
        this.toast.show(`Réclamation #${r.id} : ${this.st[status].label}`);
      },
      error: (e) => this.toast.show(e.error?.message ?? 'Changement de statut refusé', 'error'),
    });
  }

  protected editMessage(r: Reclamation, m: ChatMessage, text: string): void {
    this.api.editMessage(r.id, m.id!, text).subscribe({
      next: (message) => this.list.update((l) => applyMessageChange(l, { kind: 'updated', reclamationId: r.id, message })),
      error: (e) => this.toast.show(e.error?.message ?? 'Message non modifié', 'error'),
    });
  }

  protected deleteMessage(r: Reclamation, m: ChatMessage): void {
    this.api.deleteMessage(r.id, m.id!).subscribe({
      next: () => this.list.update((l) => applyMessageChange(l, { kind: 'deleted', reclamationId: r.id, messageId: m.id! })),
      error: (e) => this.toast.show(e.error?.message ?? 'Message non supprimé', 'error'),
    });
  }

  protected reply(r: Reclamation): void {
    const text = this.text.trim();
    if (!text) return;
    this.text = '';
    this.api.send(r.id, text).subscribe({
      next: (m) => {
        // l'admin écrit en tant que SUPPORT ; une réclamation OUVERTE passe EN_COURS à la première réponse
        this.list.update((l) => l.map((x) => (x.id === r.id ? { ...x, messages: [...x.messages, { ...m, from: 'SUPPORT' as const }] } : x)));
        if (r.status === 'OUVERTE') this.setStatus(r, 'EN_COURS');
      },
      error: (e) => this.toast.show(e.error?.message ?? 'Message non envoyé', 'error'),
    });
  }
}
