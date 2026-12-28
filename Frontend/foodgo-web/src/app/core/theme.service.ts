import { Injectable, effect, signal } from '@angular/core';

/** Mode clair / sombre, mémorisé dans le navigateur. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal<boolean>(this.read());

  constructor() {
    effect(() => {
      const dark = this.dark();
      document.documentElement.dataset['theme'] = dark ? 'dark' : 'light';
      try { localStorage.setItem('foodgo-theme', dark ? 'dark' : 'light'); } catch { /* stockage indisponible */ }
    });
  }

  toggle(): void {
    this.dark.update((d) => !d);
  }

  private read(): boolean {
    try {
      const saved = localStorage.getItem('foodgo-theme');
      if (saved) return saved === 'dark';
    } catch { /* stockage indisponible */ }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }
}
