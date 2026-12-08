import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';

export type Tema = 'light' | 'dark';

const CHAVE = 'tema';

/** Tema claro/escuro, lembrado no navegador. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly doc = inject(DOCUMENT);
  readonly tema = signal<Tema>(this.lerSalvo());

  constructor() {
    effect(() => {
      const tema = this.tema();
      this.doc.documentElement.dataset['theme'] = tema;
      try {
        localStorage.setItem(CHAVE, tema);
      } catch {
        /* navegação privada sem localStorage */
      }
    });
  }

  alternar(escuro: boolean): void {
    this.tema.set(escuro ? 'dark' : 'light');
  }

  private lerSalvo(): Tema {
    try {
      return localStorage.getItem(CHAVE) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }
}
