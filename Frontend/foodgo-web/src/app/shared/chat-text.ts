import { Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatMessage } from '../api/models';
import { IconComponent } from './icon';

/** Texte d'un message du chat. Si editable (mon message, chat ouvert) : boutons modifier et supprimer. */
@Component({
  selector: 'app-chat-text',
  imports: [FormsModule, IconComponent],
  template: `
    @if (editing()) {
      <form class="line" (ngSubmit)="save()">
        <input class="input" [(ngModel)]="draft" name="draft" maxlength="2000" autocomplete="off" aria-label="Modifier le message" (keydown.escape)="editing.set(false)" />
        <button type="submit" title="Enregistrer" aria-label="Enregistrer" [disabled]="!draft.trim()"><app-icon name="check" [size]="16" /></button>
        <button type="button" title="Annuler" aria-label="Annuler" (click)="editing.set(false)"><app-icon name="x" [size]="16" /></button>
      </form>
    } @else {
      <div class="line">
        <span class="text">{{ message().text }} @if (message().edited) { <em>(modifié)</em> }</span>
        @if (editable() && message().id) {
          <button type="button" title="Modifier" aria-label="Modifier le message" (click)="start()"><app-icon name="edit" [size]="14" /></button>
          <button type="button" title="Supprimer" aria-label="Supprimer le message" (click)="remove()"><app-icon name="trash" [size]="14" /></button>
        }
      </div>
    }
  `,
  styles: `
    .line { display: flex; align-items: center; gap: 6px; }
    .text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    em { font-size: 11px; opacity: .8; }
    button { display: inline-flex; padding: 4px; border: 0; border-radius: 8px; background: transparent; color: inherit; opacity: .75; cursor: pointer; }
    button:hover, button:focus-visible { opacity: 1; background: rgba(0, 0, 0, .15); }
    button:disabled { opacity: .35; cursor: not-allowed; }
    .input { min-width: 0; padding: 8px 10px; }
  `,
})
export class ChatText {
  readonly message = input.required<ChatMessage>();
  readonly editable = input(false);
  readonly edited = output<string>();
  readonly removed = output<void>();

  protected readonly editing = signal(false);
  protected draft = '';

  protected start(): void {
    this.draft = this.message().text;
    this.editing.set(true);
  }

  protected save(): void {
    const text = this.draft.trim();
    if (!text) return;
    this.editing.set(false);
    if (text !== this.message().text) this.edited.emit(text);
  }

  protected remove(): void {
    if (confirm('Supprimer ce message ?')) this.removed.emit();
  }
}
