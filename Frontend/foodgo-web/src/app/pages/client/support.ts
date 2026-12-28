import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { switchMap, map } from 'rxjs';
import { ReclamationApi } from '../../api/reclamation.api';
import { OrderApi } from '../../api/order.api';
import { ChatMessage, Order, Reclamation, ReclamationStatus } from '../../api/models';
import { ToastService } from '../../core/toast.service';
import { ReclamationChatService, applyMessageChange } from '../../core/reclamation-chat.service';
import { hhmm } from '../../core/format';
import { IconComponent } from '../../shared/icon';
import { ChatText } from '../../shared/chat-text';

export const RECLAMATION_STATUS: Record<ReclamationStatus, { label: string; badge: string }> = {
  OUVERTE: { label: 'Ouverte', badge: 'primary' },
  EN_COURS: { label: 'En cours', badge: 'amber' },
  RESOLUE: { label: 'Résolue', badge: 'green' },
  REJETEE: { label: 'Rejetée', badge: 'grey' },
};
const TYPES = ['Commande en retard', 'Plat manquant', 'Mauvais plat', 'Problème de paiement', 'Autre'];
const QUICK = ['Commande en retard', 'Plat manquant', 'Mauvais plat'];

/** Page 6 – Support : mes réclamations + chat avec le support (reclamation-service). */
@Component({
  selector: 'app-support',
  imports: [FormsModule, IconComponent, ChatText],
  template: `
    <div class="page">
      <div><h1>Support</h1><p class="muted">Un souci avec une commande ? On règle ça ensemble.</p></div>

      <div class="grid-12">
        <aside class="stack" style="grid-column: span 4">
          <div class="card stack">
            <h3>Nouvelle réclamation</h3>
            <label class="field">Commande
              <select class="input" [(ngModel)]="newOrderId" name="order">
                <option [ngValue]="0" disabled>Choisis une commande</option>
                @for (o of orders(); track o.id) { <option [ngValue]="o.id">#{{ o.id }} · {{ o.totalAmount }} DT</option> }
                @if (orders().length === 0) { <option [ngValue]="1042">#1042 (exemple)</option> }
              </select>
            </label>
            <label class="field">Motif
              <select class="input" [(ngModel)]="newType" name="type">
                @for (t of types; track t) { <option [value]="t">{{ t }}</option> }
              </select>
            </label>
            <button class="btn" type="button" (click)="create()" [disabled]="!newOrderId">Ouvrir le chat</button>
          </div>

          <div class="card stack">
            <h3>Mes réclamations</h3>
            @for (r of list(); track r.id) {
              <button type="button" class="rec" [class.on]="r.id === selectedId()" (click)="selectedId.set(r.id)">
                <div class="grow"><strong>#{{ r.orderId }} · {{ r.type }}</strong></div>
                <span [class]="'badge ' + st[r.status].badge">{{ st[r.status].label }}</span>
              </button>
            } @empty { <p class="muted small">Aucune réclamation. Tant mieux !</p> }
          </div>
        </aside>

        <section class="card chat" style="grid-column: span 8">
          @if (selected(); as r) {
            <header class="spread">
              <div class="row"><span class="agent">I</span><div><strong>Inès · Support FoodGo</strong><br /><span class="small online">En ligne</span></div></div>
              <span class="muted small">Réclamation #{{ r.id }} · commande #{{ r.orderId }}</span>
            </header>
            <div class="messages" #scroller>
              @for (m of r.messages; track m.at) {
                <div class="msg fade-in" [class.me]="m.from === 'CLIENT'">
                  <app-chat-text [message]="m" [editable]="m.from === 'CLIENT' && !isClosed(r)" (edited)="editMessage(r, m, $event)" (removed)="deleteMessage(r, m)" />
                  <small>{{ hhmm(m.at) }}</small>
                </div>
              }
              @if (typing()) { <div class="msg typing"><i></i><i></i><i></i></div> }
            </div>
            @if (isClosed(r)) {
              <p class="closed small">Réclamation {{ st[r.status].label.toLowerCase() }} : la conversation est terminée. Ouvre une nouvelle réclamation si besoin.</p>
            } @else {
              <div class="row">
                @for (q of quick; track q) { <button class="chip" type="button" (click)="send(q)">{{ q }}</button> }
              </div>
            }
            <form class="composer" (ngSubmit)="send(text)">
              <input class="input grow" [(ngModel)]="text" name="text" autocomplete="off" [disabled]="isClosed(r)"
                     [placeholder]="isClosed(r) ? 'Chat fermé' : 'Écris ton message…'" />
              <button class="btn" type="submit" [disabled]="isClosed(r) || !text.trim()" aria-label="Envoyer"><app-icon name="send" [size]="18" /></button>
            </form>
          } @else {
            <div class="empty"><span class="big"><app-icon name="chat" [size]="40" /></span><h3>Choisis une réclamation</h3><p class="muted">ou ouvre-en une nouvelle à gauche.</p></div>
          }
        </section>
      </div>
    </div>
  `,
  styles: `
    .rec { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 14px; border: 1px solid var(--line); background: var(--card); cursor: pointer; text-align: left; font-size: 14px; }
    .rec.on { border-color: var(--primary); background: var(--peach); color: var(--peach-ink); }
    .chat { display: flex; flex-direction: column; gap: 14px; min-height: 560px; }
    .agent { width: 44px; height: 44px; border-radius: 50%; background: var(--navy); color: #FBF7F2; display: flex; align-items: center; justify-content: center; font-weight: 800; }
    .online { color: var(--green); font-weight: 600; }
    .messages { flex: 1; display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 18px; background: var(--soft); overflow-y: auto; max-height: 420px; }
    .msg { max-width: 72%; padding: 12px 16px; border-radius: 18px 18px 18px 4px; background: var(--card); display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
    .msg small { font-size: 11px; color: var(--sub); }
    .msg.me { align-self: flex-end; background: var(--primary); color: #FFFFFF; border-radius: 18px 18px 4px 18px; }
    .msg.me small { color: rgba(255,255,255,.8); }
    .typing { flex-direction: row; gap: 5px; width: 70px; }
    .typing i { width: 8px; height: 8px; border-radius: 50%; background: var(--sub); animation: blink 1s infinite alternate; }
    .typing i:nth-child(2) { animation-delay: .2s; } .typing i:nth-child(3) { animation-delay: .4s; }
    @keyframes blink { from { opacity: .2; } }
    .composer { display: flex; gap: 10px; }
    .closed { margin: 0; padding: 10px 14px; border-radius: 12px; background: var(--soft); color: var(--sub); }
    .composer input:disabled { opacity: .55; cursor: not-allowed; }
    .big { width: 80px; height: 80px; border-radius: 50%; background: var(--peach); color: var(--primary); display: flex; align-items: center; justify-content: center; }
  `,
})
export class Support {
  private readonly api = inject(ReclamationApi);
  private readonly orderApi = inject(OrderApi);
  private readonly toast = inject(ToastService);
  private readonly chat = inject(ReclamationChatService);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  protected readonly hhmm = hhmm;
  protected readonly st = RECLAMATION_STATUS;
  protected readonly types = TYPES;
  protected readonly quick = QUICK;

  protected readonly list = signal<Reclamation[]>([]);
  protected readonly orders = signal<Order[]>([]);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly selected = computed(() => this.list().find((r) => r.id === this.selectedId()) ?? null);
  protected readonly typing = signal(false);

  protected text = '';
  protected newOrderId = 0;
  protected newType = TYPES[0];

  constructor() {
    // /support?reclamation=11 (clic sur une notification) ouvre cette réclamation, sinon la plus récente
    inject(ActivatedRoute).queryParamMap.pipe(
      switchMap((q) => this.api.mine().pipe(map((l) => ({ l, wanted: Number(q.get('reclamation')) })))),
      takeUntilDestroyed(),
    ).subscribe(({ l, wanted }) => {
      this.list.set(l);
      this.selectedId.set((l.find((r) => r.id === wanted) ?? l[0])?.id ?? null);
    });
    this.orderApi.mine().subscribe({ next: (o) => this.orders.set([...o].reverse()), error: () => this.orders.set([]) });

    // Temps réel : réponses du support et changements de statut de la réclamation ouverte
    effect((onCleanup) => {
      const id = this.selectedId();
      if (id === null) return;
      const sub = this.chat.watch(id).subscribe((e) => {
        if (e.kind === 'status') {
          this.list.update((l) => l.map((r) => (r.id === id ? { ...r, status: e.status } : r)));
        } else if (e.kind !== 'message') {
          this.list.update((l) => applyMessageChange(l, e));
        } else if (e.message.from === 'SUPPORT') {
          // nos propres messages (CLIENT) sont déjà affichés
          this.typing.set(false);
          this.push(id, e.message);
        }
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  /** Résolue ou rejetée : reclamation-service refuse les nouveaux messages (409) */
  protected isClosed(r: Reclamation): boolean {
    return r.status === 'RESOLUE' || r.status === 'REJETEE';
  }

  protected create(): void {
    this.api.create(this.newOrderId, this.newType).subscribe({
      next: (r) => {
        this.list.update((l) => [r, ...l.filter((x) => x.id !== r.id)]);
        this.selectedId.set(r.id);
        this.toast.show('Réclamation ouverte');
      },
      // 404 commande inconnue, 403 pas la tienne, 409 déjà une réclamation ouverte (message de NestJS)
      error: (e) => this.toast.show(e.error?.message ?? 'Réclamation impossible', 'error', 4000),
    });
  }

  protected send(text: string): void {
    const r = this.selected();
    if (!r || !text.trim() || this.isClosed(r)) return;
    const sent: ChatMessage = { from: 'CLIENT', text: text.trim(), at: new Date().toISOString() };
    this.push(r.id, sent);
    this.text = '';
    this.typing.set(true);
    this.api.send(r.id, text.trim()).subscribe({
      // Le vrai service renvoie le message du client (déjà affiché) ; le mock renvoie une réponse du support.
      // Le vrai service renvoie notre message (déjà affiché) avec son id : il devient modifiable. La réponse du support arrive par le chat.
      next: (m) => {
        this.typing.set(false);
        if (m.from === 'SUPPORT') this.push(r.id, m);
        else this.list.update((l) => l.map((x) => (x.id === r.id ? { ...x, messages: x.messages.map((y) => (y === sent ? { ...sent, id: m.id } : y)) } : x)));
      },
      error: (e) => { this.typing.set(false); this.toast.show(e.error?.message ?? 'Message non envoyé', 'error'); },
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

  private push(id: number, m: Reclamation['messages'][number]): void {
    this.list.update((l) => l.map((r) => (r.id === id ? { ...r, messages: [...r.messages, m] } : r)));
    setTimeout(() => this.scroller()?.nativeElement.scrollTo({ top: 99999, behavior: 'smooth' }));
  }
}
