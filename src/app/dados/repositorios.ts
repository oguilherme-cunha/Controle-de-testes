import type {
  CamposCaso,
  CamposPeriodo,
  CamposTesterCompleto,
  DadosRelatorio,
  FiltroHistorico,
  NovoCaso,
  NovoPeriodo,
  NovoResultado,
  PaginaHistorico,
  Resultado,
} from '@dominio';

/**
 * Contratos de acesso aos dados. Quem usa depende só destas classes
 * abstratas; a implementação (hoje, a API em /api) é escolhida no
 * app.config.ts. Todas as falhas chegam como ErroAplicacao.
 */

export abstract class RelatorioRepository {
  /** Testers, casos, o período atual e os resultados dele. */
  abstract carregar(): Promise<DadosRelatorio>;
}

export abstract class CasosRepository {
  /** Cria o caso (e o resultado do primeiro tester, se houver). Devolve o id. */
  abstract criar(dados: NovoCaso): Promise<number>;
  abstract editar(id: number, dados: CamposCaso): Promise<void>;
  /** Apaga também os resultados do caso. */
  abstract excluir(id: number): Promise<void>;
}

export abstract class TestersRepository {
  abstract criar(dados: CamposTesterCompleto): Promise<void>;
  abstract editar(id: number, dados: CamposTesterCompleto): Promise<void>;
  /** Remove as atribuições pendentes e a pessoa; falha se ela tiver testes feitos. */
  abstract excluir(id: number): Promise<void>;
}

export abstract class ExecucoesRepository {
  abstract criar(dados: NovoResultado): Promise<void>;
  abstract editar(id: number, dados: Resultado): Promise<void>;
  abstract remover(id: number): Promise<void>;
  /** Cria resultados pendentes do tester para cada caso. */
  abstract atribuir(testerId: number, casoIds: readonly number[]): Promise<void>;
}

export abstract class PeriodosRepository {
  /** Abre um novo período, que vira o atual (com as atribuições do anterior zeradas, se pedido). */
  abstract abrir(dados: NovoPeriodo): Promise<void>;
  abstract editar(id: number, dados: CamposPeriodo): Promise<void>;
}

export abstract class HistoricoRepository {
  /** Do mais recente ao mais antigo; só editores. */
  abstract listar(filtro: FiltroHistorico): Promise<PaginaHistorico>;
}
