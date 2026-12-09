import { inject, Injectable, signal } from '@angular/core';
import { Relatorio } from '@dominio';
import { mensagemDe } from '../core/erros';
import { RelatorioRepository } from '../dados/repositorios';

/** Estado único do relatório na tela. Cada carga troca o Relatorio inteiro. */
@Injectable({ providedIn: 'root' })
export class RelatorioStore {
  private readonly repositorio = inject(RelatorioRepository);

  private readonly _relatorio = signal(Relatorio.vazio());
  private readonly _carregando = signal(true);
  private readonly _erro = signal<string | null>(null);

  readonly relatorio = this._relatorio.asReadonly();
  readonly carregando = this._carregando.asReadonly();
  /** Mensagem do erro da última carga, se houve. */
  readonly erro = this._erro.asReadonly();

  /** Primeira carga: erros ficam em `erro` para a tela mostrar. */
  async iniciar(): Promise<void> {
    try {
      await this.recarregar();
    } catch (e) {
      this._erro.set(mensagemDe(e));
    }
  }

  /** Recarrega tudo; lança se falhar (quem chamou mostra o erro). */
  async recarregar(): Promise<void> {
    this._carregando.set(true);
    try {
      this._relatorio.set(Relatorio.montar(await this.repositorio.carregar()));
      this._erro.set(null);
    } finally {
      this._carregando.set(false);
    }
  }
}
