import { faltandoNoTester, limpar, type CamposTesterCompleto } from '../../dominio';
import { invalido } from '../erros';
import type { ExecucoesRepositorio, Permissoes, TestersRepositorio } from '../portas';

/** Casos de uso dos testers. */
export class TestersDeUso {
  constructor(
    private readonly deps: {
      testers: TestersRepositorio;
      execucoes: ExecucoesRepositorio;
      permissoes: Permissoes;
    },
  ) {}

  async criar(campos: CamposTesterCompleto): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.testers.criar(validar(campos));
  }

  async editar(id: number, campos: CamposTesterCompleto): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.testers.editar(id, validar(campos));
  }

  /**
   * Remove as atribuições pendentes e depois a pessoa. Se ela tiver
   * testes feitos, o banco recusa a exclusão.
   */
  async excluir(id: number): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.execucoes.removerPendentesDoTester(id);
    await this.deps.testers.excluir(id);
  }
}

function validar(t: CamposTesterCompleto): CamposTesterCompleto {
  const faltando = faltandoNoTester(t);
  if (faltando.length) throw invalido(`Preencha: ${faltando.join(', ')}.`);
  return { nome: limpar(t.nome), usuario: limpar(t.usuario), area: limpar(t.area) };
}
