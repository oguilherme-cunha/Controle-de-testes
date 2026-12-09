import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';

export const ABAS = ['casos', 'testers', 'historico'] as const;
export type Aba = (typeof ABAS)[number];

const abaDoEndereco = (hash: string): Aba => {
  const nome = hash.replace('#', '');
  return (ABAS as readonly string[]).includes(nome) ? (nome as Aba) : 'casos';
};

/** Aba atual, guardada no endereço (…/#testers, …/#historico) para F5 e links. */
@Injectable({ providedIn: 'root' })
export class NavegacaoService {
  private readonly doc = inject(DOCUMENT);
  readonly aba = signal<Aba>(abaDoEndereco(this.doc.location.hash));

  constructor() {
    effect(() => {
      const { pathname, search } = this.doc.location;
      const aba = this.aba();
      try {
        history.replaceState(null, '', pathname + search + (aba === 'casos' ? '' : `#${aba}`));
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
