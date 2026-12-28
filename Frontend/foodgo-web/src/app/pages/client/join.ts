import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RecrutementApi } from '../../api/recrutement.api';
import { CandidatureType } from '../../api/models';
import { FoodArtComponent } from '../../shared/food-art';
import { IconComponent } from '../../shared/icon';

/** Page 7 – Rejoindre FoodGo : candidature livreur ou restaurant (recrutement-service). */
@Component({
  selector: 'app-join',
  imports: [FormsModule, FoodArtComponent, IconComponent],
  template: `
    <div class="page">
      <section class="grid-12">
        <div class="card primary intro" style="grid-column: span 5">
          <span class="badge light" style="align-self: flex-start">On recrute</span>
          <h1>Roule avec<br />FoodGo.</h1>
          <p>Livreur à ton rythme, ou restaurant qui veut plus de clients : rejoins le réseau du quartier.</p>
          <ul>
            <li><app-icon name="check" [size]="16" [stroke]="3" /> Paiement chaque semaine</li>
            <li><app-icon name="check" [size]="16" [stroke]="3" /> Tu choisis tes horaires</li>
            <li><app-icon name="check" [size]="16" [stroke]="3" /> Réponse sous 48 h</li>
          </ul>
          <div class="art"><app-food-art [kind]="type() === 'LIVREUR' ? 'burger' : 'pizza'" [size]="180" /></div>
        </div>

        <div class="card stack" style="grid-column: span 7">
          @if (sent()) {
            <div class="empty pop-in">
              <span class="ok"><app-icon name="check" [size]="38" [stroke]="3" /></span>
              <h2>Candidature envoyée !</h2>
              <p class="muted">Merci {{ fullName }}. L'équipe FoodGo te contacte au {{ phone }} très vite.</p>
              <button class="btn ghost" type="button" (click)="reset()">Envoyer une autre candidature</button>
            </div>
          } @else {
            <div class="tabs" role="tablist">
              <button type="button" role="tab" [class.on]="type() === 'LIVREUR'" (click)="type.set('LIVREUR')"><app-icon name="scooter" /> Devenir livreur</button>
              <button type="button" role="tab" [class.on]="type() === 'RESTAURANT'" (click)="type.set('RESTAURANT')"><app-icon name="store" /> Inscrire mon restaurant</button>
            </div>
            <form class="stack" (ngSubmit)="submit()">
              <label class="field">{{ type() === 'LIVREUR' ? 'Nom et prénom' : 'Nom du restaurant' }}
                <input class="input" [(ngModel)]="fullName" name="fullName" required /></label>
              <div class="two">
                <label class="field">Téléphone <input class="input" [(ngModel)]="phone" name="phone" placeholder="22 000 000" required /></label>
                <label class="field">Ville / quartier <input class="input" [(ngModel)]="city" name="city" placeholder="Ariana" required /></label>
              </div>
              @if (type() === 'LIVREUR') {
                <div class="field">Véhicule
                  <div class="row">
                    @for (v of vehicles; track v) { <button class="chip" type="button" [class.on]="details === v" (click)="details = v">{{ v }}</button> }
                  </div>
                </div>
              } @else {
                <label class="field">Type de cuisine <input class="input" [(ngModel)]="details" name="details" placeholder="Tunisienne, pizza, healthy…" /></label>
              }
              <button class="btn" type="submit" [disabled]="busy() || !fullName.trim() || !phone.trim() || !city.trim()">
                {{ busy() ? 'Envoi…' : 'Envoyer ma candidature' }}
              </button>
            </form>
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    .intro { position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 16px; min-height: 440px; }
    .intro h1 { font-size: 52px; letter-spacing: -2px; }
    .intro ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; font-weight: 600; }
    .intro li { display: flex; align-items: center; gap: 8px; }
    .art { position: absolute; right: -30px; bottom: -30px; }
    .tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 6px; border-radius: 999px; background: var(--soft); }
    .tabs button { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; border: 0; border-radius: 999px; background: transparent; cursor: pointer; font-weight: 700; color: var(--sub); }
    .tabs button.on { background: var(--card); color: var(--ink); box-shadow: var(--shadow); }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .ok { width: 76px; height: 76px; border-radius: 50%; background: var(--green); color: #FFFFFF; display: flex; align-items: center; justify-content: center; }
  `,
})
export class Join {
  private readonly api = inject(RecrutementApi);
  protected readonly vehicles = ['Vélo', 'Scooter', 'Moto', 'Voiture'];
  protected readonly type = signal<CandidatureType>('LIVREUR');
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected fullName = '';
  protected phone = '';
  protected city = '';
  protected details = 'Scooter';

  protected submit(): void {
    this.busy.set(true);
    this.api.apply({ type: this.type(), fullName: this.fullName.trim(), phone: this.phone.trim(), city: this.city.trim(), details: this.details }).subscribe({
      next: () => { this.busy.set(false); this.sent.set(true); },
      error: () => this.busy.set(false),
    });
  }

  protected reset(): void {
    this.sent.set(false);
    this.fullName = this.phone = this.city = '';
    this.details = 'Scooter';
  }
}
