import type { CamposCaso, DadosRelatorio, DataISO, StatusExecucao } from '@dominio';

/**
 * Contratos de acesso aos dados. Quem usa depende só destas classes
 * abstratas; a implementação (Supabase hoje, a API depois) é escolhida
 * no app.config.ts. Todas as falhas chegam como ErroAplicacao.
 */

export abstract class RelatorioRepository {
  /** Todas as linhas de testers, casos e execuções. */
  abstract carregar(): Promise<DadosRelatorio>;
}

export abstract class CasosRepository {
  /** Devolve o id do caso criado. */
  abstract criar(dados: CamposCaso): Promise<number>;
  abstract editar(id: number, dados: CamposCaso): Promise<void>;
  /** Apaga também os resultados do caso. */
  abstract excluir(id: number): Promise<void>;
}

export interface CamposTesterCompleto {
  nome: string;
  usuario: string;
  area: string;
}

export abstract class TestersRepository {
  abstract criar(dados: CamposTesterCompleto): Promise<void>;
  abstract editar(id: number, dados: CamposTesterCompleto): Promise<void>;
  /** Falha se a pessoa tiver resultados registrados. */
  abstract excluir(id: number): Promise<void>;
}

export interface Resultado {
  status: StatusExecucao;
  data: DataISO;
  observacoes: string;
}

export interface NovoResultado extends Resultado {
  casoId: number;
  testerId: number;
}

export abstract class ExecucoesRepository {
  abstract criar(dados: NovoResultado): Promise<void>;
  abstract editar(id: number, dados: Resultado): Promise<void>;
  abstract remover(id: number): Promise<void>;
  /** Cria resultados pendentes do tester para cada caso. */
  abstract atribuir(testerId: number, casoIds: readonly number[]): Promise<void>;
  abstract removerPendentesDoTester(testerId: number): Promise<void>;
}
