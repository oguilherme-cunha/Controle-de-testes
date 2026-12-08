import type { Caso } from './caso';
import type { DataISO } from './datas';
import type { StatusExecucao } from './status';
import type { Tester } from './tester';
import { temObservacao } from './texto';

/** O resultado de um tester em um caso de teste. */
export class Execucao {
  constructor(
    readonly id: number,
    readonly caso: Caso,
    readonly tester: Tester,
    readonly status: StatusExecucao,
    readonly data: DataISO,
    readonly observacoes: string,
  ) {}

  /** Já foi testado (aprovado ou reprovado). */
  get concluida(): boolean {
    return this.status !== 'pendente';
  }

  get temObservacao(): boolean {
    return temObservacao(this.observacoes);
  }
}
