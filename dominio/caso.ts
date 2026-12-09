import type { DataISO } from './datas';
import type { Execucao } from './execucao';
import type { StatusExecucao } from './status';
import { chave } from './texto';

/** Uma funcionalidade a ser testada. Existe uma vez só por módulo. */
export class Caso {
  static readonly SEM_MODULO = 'Sem módulo';

  private readonly _execucoes: Execucao[] = [];

  constructor(
    readonly id: number,
    readonly titulo: string,
    readonly modulo: string,
  ) {}

  get execucoes(): readonly Execucao[] {
    return this._execucoes;
  }

  get moduloOuPadrao(): string {
    return this.modulo || Caso.SEM_MODULO;
  }

  /** Reprovado se alguém reprovou; aprovado se todos aprovaram; senão pendente. */
  get status(): StatusExecucao {
    const execs = this._execucoes;
    if (!execs.length) return 'pendente';
    if (execs.some((e) => e.status === 'reprovado')) return 'reprovado';
    if (execs.every((e) => e.status === 'aprovado')) return 'aprovado';
    return 'pendente';
  }

  get aprovacoes(): number {
    return this._execucoes.filter((e) => e.status === 'aprovado').length;
  }

  /** Data mais recente entre os resultados; "" se nenhum tiver data. */
  get ultimaData(): DataISO {
    return this._execucoes.reduce((max, e) => (e.data > max ? e.data : max), '');
  }

  get temObservacao(): boolean {
    return this._execucoes.some((e) => e.temObservacao);
  }

  /** Áreas dos testers deste caso, sem repetir. */
  get areas(): string[] {
    return [...new Set(this._execucoes.map((e) => e.tester.areaOuPadrao))];
  }

  temTester(testerId: number): boolean {
    return this._execucoes.some((e) => e.tester.id === testerId);
  }

  /** Mesma funcionalidade no mesmo módulo (sem diferenciar maiúsculas). */
  ehIgualA(titulo: string, modulo: string): boolean {
    return chave(this.titulo) === chave(titulo) && chave(this.modulo) === chave(modulo);
  }

  /** @internal Usado pelo Relatorio ao ligar os dados (já em ordem de tester). */
  vincular(execucao: Execucao): void {
    this._execucoes.push(execucao);
  }
}
