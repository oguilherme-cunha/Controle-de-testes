import type { FiltroHistorico, PaginaHistorico } from '../../dominio';
import type { HistoricoRepositorio, Permissoes } from '../portas';

export const LIMITE_PADRAO = 50;
export const LIMITE_MAXIMO = 100;

/** Consulta ao histórico de alterações (só editores). */
export class HistoricoDeUso {
  constructor(
    private readonly deps: {
      historico: HistoricoRepositorio;
      permissoes: Permissoes;
    },
  ) {}

  async listar(filtro: FiltroHistorico): Promise<PaginaHistorico> {
    await this.deps.permissoes.exigirEditor();
    const limite = Math.min(Math.max(filtro.limite ?? LIMITE_PADRAO, 1), LIMITE_MAXIMO);
    return this.deps.historico.listar({ ...filtro, limite });
  }
}
