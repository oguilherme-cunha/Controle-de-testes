import type { Execucao } from './execucao';
import { contar, type Contagem, type StatusTester } from './status';
import { nomeCurto } from './texto';

/** Uma pessoa que testa. A área é da pessoa. */
export class Tester {
  static readonly SEM_AREA = 'Sem área';

  private readonly _execucoes: Execucao[] = [];

  constructor(
    readonly id: number,
    readonly nome: string,
    /** Usuário do Protheus. */
    readonly usuario: string,
    readonly area: string,
  ) {}

  get execucoes(): readonly Execucao[] {
    return this._execucoes;
  }

  get areaOuPadrao(): string {
    return this.area || Tester.SEM_AREA;
  }

  get nomeCurto(): string {
    return nomeCurto(this.nome);
  }

  get contagem(): Contagem {
    return contar(this._execucoes.map((e) => e.status));
  }

  /** Quantos casos atribuídos já foram testados. */
  get concluidas(): number {
    return this._execucoes.filter((e) => e.concluida).length;
  }

  get status(): StatusTester {
    if (!this._execucoes.length) return 'sem_casos';
    const feitos = this.concluidas;
    if (!feitos) return 'nao_iniciou';
    return feitos < this._execucoes.length ? 'em_andamento' : 'concluido';
  }

  /** Quem já tem teste realizado não pode ser excluído (o banco recusa). */
  get podeSerExcluido(): boolean {
    return this.concluidas === 0;
  }

  /** @internal Usado pelo Relatorio ao ligar os dados. */
  vincular(execucao: Execucao): void {
    this._execucoes.push(execucao);
  }
}
