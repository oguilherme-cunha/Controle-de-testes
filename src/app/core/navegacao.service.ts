import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';

export type Aba = 'casos' | 'testers';

/** Aba atual, guardada no endereço (…/#testers) para F5 e links. */
@Injectable({ providedIn: 'root' })
export class NavegacaoService {
  private readonly doc = inject(DOCUMENT);
  readonly aba = signal<Aba>(this.doc.location.hash === '#testers' ? 'testers' : 'casos');

  constructor() {
    effect(() => {
      const { pathname, search } = this.doc.location;
      try {
        history.replaceState(null, '', pathname + search + (this.aba() === 'testers' ? '#testers' : ''));
      } catch {
        /* ignora navegadores que bloqueiam */
      }
    });
  }

  /** Troca de aba; com `rolar`, leva a tela até as abas. */
  irPara(aba: Aba, rolar = false): void {
    this.aba.set(aba);
    if (rolar) this.doc.getElementById('secaoAbas')?.scrollIntoView({ behavior: 'smooth' });
  }
}
