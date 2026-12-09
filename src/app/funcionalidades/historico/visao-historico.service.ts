import { inject, Injectable, signal } from '@angular/core';
import type { EntradaHistorico, TabelaHistorico } from '@dominio';
import { mensagemDe } from '../../core/erros';
import { HistoricoRepository } from '../../dados/repositorios';

/**
 * Estado da aba Histórico: as entradas já carregadas, o filtro e a
 * paginação ("Carregar mais"). Uma instância por aba (provida no componente).
 */
@Injectable()
export class VisaoHistorico {
  private readonly repo = inject(HistoricoRepository);

  readonly entradas = signal<EntradaHistorico[]>([]);
  readonly tabela = signal<TabelaHistorico | null>(null);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  /** Id para buscar a próxima página; null = não há mais. */
  readonly proximo = signal<number | null>(null);

  /** Recarrega do começo (ao abrir a aba, trocar o filtro ou clicar em Atualizar). */
  recarregar(): Promise<void> {
    return this.buscar(undefined);
  }

  carregarMais(): Promise<void> {
    const proximo = this.proximo();
    return proximo === null ? Promise.resolve() : this.buscar(proximo);
  }

  filtrar(tabela: TabelaHistorico | null): Promise<void> {
    this.tabela.set(tabela);
    return this.recarregar();
  }

  private async buscar(antesDe: number | undefined): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const pagina = await this.repo.listar({ tabela: this.tabela() ?? undefined, antesDe });
      this.entradas.update((atuais) => (antesDe === undefined ? pagina.entradas : [...atuais, ...pagina.entradas]));
      this.proximo.set(pagina.proximo);
    } catch (e) {
      this.erro.set(`Não foi possível carregar o histórico: ${mensagemDe(e)}`);
    } finally {
      this.carregando.set(false);
    }
  }
}
