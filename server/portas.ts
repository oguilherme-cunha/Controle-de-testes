import type {
  CamposCaso,
  CamposPeriodo,
  CamposTesterCompleto,
  DadosRelatorio,
  FiltroHistorico,
  PaginaHistorico,
  NovoPeriodo,
  NovoResultado,
  Resultado,
} from '../dominio';

/**
 * Portas: o que os casos de uso precisam do mundo de fora.
 * As implementações (Supabase) ficam em infra/; nos testes, em memória.
 * Falhas chegam como ErroApi.
 */

export interface RelatorioRepositorio {
  /** Testers, casos, o período atual e só os resultados dele. */
  carregar(): Promise<DadosRelatorio>;
}

export interface CasosRepositorio {
  /** Devolve o id criado. */
  criar(dados: CamposCaso): Promise<number>;
  editar(id: number, dados: CamposCaso): Promise<void>;
  excluir(id: number): Promise<void>;
}

export interface TestersRepositorio {
  criar(dados: CamposTesterCompleto): Promise<void>;
  editar(id: number, dados: CamposTesterCompleto): Promise<void>;
  excluir(id: number): Promise<void>;
}

export interface ExecucoesRepositorio {
  criar(dados: NovoResultado): Promise<void>;
  editar(id: number, dados: Resultado): Promise<void>;
  remover(id: number): Promise<void>;
  atribuir(testerId: number, casoIds: readonly number[]): Promise<void>;
  removerPendentesDoTester(testerId: number): Promise<void>;
}

export interface PeriodosRepositorio {
  /**
   * O novo período passa a ser o atual. Com `manterTesters`, já nasce com
   * as atribuições do anterior zeradas; sem, começa vazio. Tudo ou nada.
   */
  criar(dados: NovoPeriodo): Promise<void>;
  editar(id: number, dados: CamposPeriodo): Promise<void>;
}

/** Registros gravados pelo próprio banco (triggers); aqui só se lê. */
export interface HistoricoRepositorio {
  listar(filtro: Required<Pick<FiltroHistorico, 'limite'>> & FiltroHistorico): Promise<PaginaHistorico>;
}

/** Quem faz a requisição. */
export interface Permissoes {
  /** Lança 401 sem login e 403 se não for editor. */
  exigirEditor(): Promise<void>;
}

/** Tudo que os casos de uso de uma requisição precisam. */
export interface Dependencias {
  relatorio: RelatorioRepositorio;
  casos: CasosRepositorio;
  testers: TestersRepositorio;
  execucoes: ExecucoesRepositorio;
  periodos: PeriodosRepositorio;
  historico: HistoricoRepositorio;
  permissoes: Permissoes;
}
