import { Component, computed, input } from '@angular/core';

/** Pluie de confettis (après un paiement ou une livraison). Affiché tant que [show] est vrai. */
@Component({
  selector: 'app-confetti',
  template: `
    @if (show()) {
      <div class="confetti" aria-hidden="true">
        @for (p of pieces(); track $index) {
          <i [style.left.%]="p.x" [style.background]="p.c" [style.animation-delay.ms]="p.d" [style.transform]="'rotate(' + p.r + 'deg)'"></i>
        }
      </div>
    }
  `,
  styles: `
    .confetti { position: fixed; inset: 0; pointer-events: none; z-index: 60; overflow: hidden; }
    i { position: absolute; top: -20px; width: 10px; height: 16px; border-radius: 3px; animation: fall 1.8s cubic-bezier(.3,.6,.4,1) forwards; }
    @keyframes fall { to { top: 105%; transform: rotate(540deg) translateX(40px); } }
  `,
})
export class ConfettiComponent {
  readonly show = input(false);
  protected readonly pieces = computed(() => {
    const colors = ['#E4572E', '#F4A261', '#FCE3D6', '#2B2D42', '#2A9D6F'];
    return Array.from({ length: 70 }, (_, i) => ({
      x: (i * 37) % 100, c: colors[i % colors.length], d: (i * 53) % 700, r: (i * 29) % 360,
    }));
  });
}
