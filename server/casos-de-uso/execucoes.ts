import type { NovoResultado, Resultado } from '../../dominio';
import { invalido } from '../erros';
import type { ExecucoesRepositorio, Permissoes } from '../portas';

/** Casos de uso dos resultados (um tester em um caso). */
export class ExecucoesDeUso {
  constructor(
    private readonly deps: {
      execucoes: ExecucoesRepositorio;
      permissoes: Permissoes;
    },
  ) {}

  async criar(dados: NovoResultado): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.execucoes.criar(dados);
  }

  async editar(id: number, dados: Resultado): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.execucoes.editar(id, dados);
  }

  async remover(id: number): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.execucoes.remover(id);
  }

  /** Deixa os casos pendentes para o tester. */
  async atribuir(testerId: number, casoIds: readonly number[]): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    const unicos = [...new Set(casoIds)];
    if (!unicos.length) throw invalido('Marque pelo menos um caso.');
    await this.deps.execucoes.atribuir(testerId, unicos);
  }
}
