import { Caso } from './caso';
import { normalizarISO, type DataISO } from './datas';
import { Execucao } from './execucao';
import type { Periodo } from './periodo';
import { contar, ehStatusExecucao, type Contagem, type StatusTester } from './status';
import { Tester } from './tester';
import { chave, compararPtBR, limpar, unicosOrdenados } from './texto';

// ------------------------------------------------------------
//  Dados de entrada: linhas como vêm do armazenamento,
//  já com nomes do domínio (camelCase), sem ligação entre si.
// ------------------------------------------------------------
export interface DadosTester {
  id: number;
  nome: string;
  usuario?: string | null;
  area?: string | null;
}

export interface DadosCaso {
  id: number;
  titulo: string;
  modulo?: string | null;
}

export interface DadosExecucao {
  id: number;
  casoId: number;
  testerId: number;
  status: string;
  data?: string | null;
  observacoes?: string | null;
}

export interface DadosRelatorio {
  testers: readonly DadosTester[];
  casos: readonly DadosCaso[];
  execucoes: readonly DadosExecucao[];
  /** Período atual (os resultados acima são dele). null se ainda não houver. */
  periodo?: Periodo | null;
}

export interface IntervaloDatas {
  inicio: DataISO;
  fim: DataISO;
}

export interface ResumoArea {
  area: string;
  total: number;
  contagem: Contagem;
}

/**
 * Os testers, casos e execuções ligados entre si, com as consultas
 * que o relatório precisa. É imutável: cada carga gera um novo Relatorio.
 */
export class Relatorio {
  private readonly casosPorId: ReadonlyMap<number, Caso>;
  private readonly testersPorId: ReadonlyMap<number, Tester>;
  private readonly execucoesPorId: ReadonlyMap<number, Execucao>;

  private constructor(
    /** Em ordem de nome. */
    readonly testers: readonly Tester[],
    /** Em ordem de título e módulo. */
    readonly casos: readonly Caso[],
    readonly execucoes: readonly Execucao[],
    /** Período atual: código, projeto, ambiente, responsável e objetivo. */
    readonly periodo: Periodo | null,
  ) {
    this.casosPorId = new Map(casos.map((c) => [c.id, c]));
    this.testersPorId = new Map(testers.map((t) => [t.id, t]));
    this.execucoesPorId = new Map(execucoes.map((e) => [e.id, e]));
  }

  static vazio(): Relatorio {
    return new Relatorio([], [], [], null);
  }

  /**
   * Liga as linhas entre si. Execuções de caso ou tester inexistente são
   * ignoradas, e status desconhecido vira "pendente".
   */
  static montar(dados: DadosRelatorio): Relatorio {
    const testers = dados.testers
      .map((t) => new Tester(t.id, limpar(t.nome), limpar(t.usuario), limpar(t.area)))
      .sort((a, b) => compararPtBR(a.nome, b.nome));
    const casos = dados.casos
      .map((c) => new Caso(c.id, limpar(c.titulo), limpar(c.modulo)))
      .sort((a, b) => compararPtBR(a.titulo, b.titulo) || compararPtBR(a.modulo, b.modulo));

    const mapaT = new Map(testers.map((t) => [t.id, t]));
    const mapaC = new Map(casos.map((c) => [c.id, c]));

    const execucoes: Execucao[] = [];
    for (const e of dados.execucoes) {
      const caso = mapaC.get(e.casoId);
      const tester = mapaT.get(e.testerId);
      if (!caso || !tester) continue;
      execucoes.push(
        new Execucao(
          e.id,
          caso,
          tester,
          ehStatusExecucao(e.status) ? e.status : 'pendente',
          normalizarISO(e.data),
          limpar(e.observacoes),
        ),
      );
    }

    // ligando em ordem de tester, cada caso já fica com a lista ordenada
    [...execucoes]
      .sort((a, b) => compararPtBR(a.tester.nome, b.tester.nome))
      .forEach((e) => {
        e.caso.vincular(e);
        e.tester.vincular(e);
      });

    return new Relatorio(testers, casos, execucoes, dados.periodo ?? null);
  }

  casoPorId(id: number): Caso | undefined {
    return this.casosPorId.get(id);
  }

  testerPorId(id: number): Tester | undefined {
    return this.testersPorId.get(id);
  }

  execucaoPorId(id: number): Execucao | undefined {
    return this.execucoesPorId.get(id);
  }

  /** Da data mais antiga à mais recente entre os resultados; null se não houver datas. */
  get intervaloDatas(): IntervaloDatas | null {
    const datas = this.execucoes.map((e) => e.data).filter(Boolean).sort();
    return datas.length ? { inicio: datas[0]!, fim: datas.at(-1)! } : null;
  }

  /** Quantos casos estão em cada status. */
  get contagemCasos(): Contagem {
    return contar(this.casos.map((c) => c.status));
  }

  /** Quantos testers estão em cada situação. */
  get testersPorStatus(): Record<StatusTester, number> {
    const r: Record<StatusTester, number> = { nao_iniciou: 0, em_andamento: 0, concluido: 0, sem_casos: 0 };
    for (const t of this.testers) r[t.status]++;
    return r;
  }

  /**
   * Resultados agrupados pela área de quem testou. Casos sem nenhum tester
   * contam como pendentes em "Sem área", que fica sempre por último.
   */
  get porArea(): ResumoArea[] {
    const grupos = new Map<string, ResumoArea>();
    const somar = (area: string, status: keyof Contagem) => {
      let g = grupos.get(area);
      if (!g) grupos.set(area, (g = { area, total: 0, contagem: contar([]) }));
      g.total++;
      g.contagem[status]++;
    };
    this.execucoes.forEach((e) => somar(e.tester.areaOuPadrao, e.status));
    this.casos.filter((c) => !c.execucoes.length).forEach(() => somar(Tester.SEM_AREA, 'pendente'));

    return [...grupos.values()].sort((a, b) => {
      const semA = a.area === Tester.SEM_AREA;
      const semB = b.area === Tester.SEM_AREA;
      return semA === semB ? compararPtBR(a.area, b.area) : semA ? 1 : -1;
    });
  }

  /** Módulos já usados (para sugerir no formulário). */
  get modulos(): string[] {
    return unicosOrdenados(this.casos.map((c) => c.modulo));
  }

  /** Áreas já usadas (para sugerir no formulário). */
  get areas(): string[] {
    return unicosOrdenados(this.testers.map((t) => t.area));
  }

  /** Caso com a mesma funcionalidade no mesmo módulo, ignorando o de id `exceto`. */
  casoIgual(titulo: string, modulo: string, exceto?: number): Caso | undefined {
    return this.casos.find((c) => c.id !== exceto && c.ehIgualA(titulo, modulo));
  }

  /** Tester com o mesmo nome, ignorando o de id `exceto`. */
  testerComNome(nome: string, exceto?: number): Tester | undefined {
    return this.testers.find((t) => t.id !== exceto && chave(t.nome) === chave(nome));
  }
}
