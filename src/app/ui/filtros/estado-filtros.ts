import { computed, signal } from '@angular/core';
import { chave, unicosOrdenados } from '@dominio';

/** Um filtro de multisseleção (ex.: Módulo, Status). */
export interface DefinicaoFiltro<T> {
  campo: string;
  rotulo: string;
  /** Valores do item para este filtro (um caso pode ter vários testers). */
  valores(item: T): readonly string[];
  /** Nome exibido para um valor (padrão: o próprio valor). */
  nome?(valor: string): string;
  /** Ordem fixa das opções (padrão: alfabética). */
  ordem?: readonly string[];
  /** Cor do ponto ao lado da opção. */
  cor?(valor: string): string;
}

export interface OpcaoFiltro {
  valor: string;
  nome: string;
  cor?: string;
  /** Quantos itens teriam esse valor com os outros filtros aplicados. */
  quantidade: number;
  marcada: boolean;
}

export interface FiltroAtivo {
  campo: string;
  rotulo: string;
  valor: string;
  nome: string;
}

/** Valores que começam com "Sem " (ex.: "Sem área") vão para o fim da lista. */
const ehSem = (v: string) => /^Sem /.test(v);

/**
 * Estado dos filtros de uma lista: busca por texto + filtros de
 * multisseleção (OU dentro do mesmo filtro, E entre filtros).
 */
export class EstadoFiltros<T> {
  readonly busca = signal('');
  private readonly selecao = signal<ReadonlyMap<string, ReadonlySet<string>>>(new Map());

  constructor(
    readonly definicoes: readonly DefinicaoFiltro<T>[],
    /** Texto do item usado pela busca. */
    private readonly textoDe: (item: T) => string,
  ) {}

  readonly ativos = computed<FiltroAtivo[]>(() =>
    this.definicoes.flatMap((d) =>
      [...this.selecionados(d.campo)].map((valor) => ({ campo: d.campo, rotulo: d.rotulo, valor, nome: this.nomeDe(d, valor) })),
    ),
  );

  readonly temFiltro = computed(() => this.ativos().length > 0 || !!this.busca().trim());

  selecionados(campo: string): ReadonlySet<string> {
    return this.selecao().get(campo) ?? new Set();
  }

  /** O item passa na busca e em todos os filtros (menos `exceto`, usado para contar opções). */
  passa(item: T, exceto?: string): boolean {
    const termo = chave(this.busca());
    if (termo && !this.textoDe(item).toLowerCase().includes(termo)) return false;
    return this.definicoes.every((d) => {
      const sel = this.selecionados(d.campo);
      return d.campo === exceto || !sel.size || d.valores(item).some((v) => sel.has(v));
    });
  }

  filtrar(itens: readonly T[]): T[] {
    return itens.filter((i) => this.passa(i));
  }

  /** Opções de um filtro, com a quantidade de itens de cada uma. */
  opcoes(campo: string, itens: readonly T[], buscaOpcao = ''): OpcaoFiltro[] {
    const d = this.definicao(campo);
    const sel = this.selecionados(campo);
    const quantidade = new Map<string, number>();
    for (const item of itens) {
      if (!this.passa(item, campo)) continue;
      for (const v of new Set(d.valores(item))) quantidade.set(v, (quantidade.get(v) ?? 0) + 1);
    }
    const todos = d.ordem ? [...d.ordem] : unicosOrdenados(itens.flatMap((i) => d.valores(i)));
    const termo = chave(buscaOpcao);
    return [...todos.filter((v) => !ehSem(v)), ...todos.filter(ehSem)]
      .map((valor) => ({
        valor,
        nome: this.nomeDe(d, valor),
        cor: d.cor?.(valor),
        quantidade: quantidade.get(valor) ?? 0,
        marcada: sel.has(valor),
      }))
      .filter((o) => !termo || o.nome.toLowerCase().includes(termo));
  }

  alternar(campo: string, valor: string, marcar: boolean): void {
    this.alterarCampo(campo, (s) => (marcar ? s.add(valor) : s.delete(valor)));
  }

  limparCampo(campo: string): void {
    this.alterarCampo(campo, (s) => s.clear());
  }

  limparTudo(): void {
    this.selecao.set(new Map());
    this.busca.set('');
  }

  /** Limpa tudo e aplica um único filtro (usado pelos links do resumo). */
  somente(campo: string, valor: string): void {
    this.selecao.set(new Map([[campo, new Set([valor])]]));
    this.busca.set('');
  }

  private alterarCampo(campo: string, mudar: (s: Set<string>) => void): void {
    this.definicao(campo); // valida o campo
    const novo = new Map(this.selecao());
    const s = new Set(novo.get(campo));
    mudar(s);
    novo.set(campo, s);
    this.selecao.set(novo);
  }

  private definicao(campo: string): DefinicaoFiltro<T> {
    const d = this.definicoes.find((x) => x.campo === campo);
    if (!d) throw new Error(`Filtro desconhecido: ${campo}`);
    return d;
  }

  private nomeDe(d: DefinicaoFiltro<T>, valor: string): string {
    return d.nome ? d.nome(valor) : valor;
  }
}
