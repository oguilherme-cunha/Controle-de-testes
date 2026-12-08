import { faltandoNoCaso, limpar, type CamposCaso, type NovoCaso } from '../../dominio';
import { invalido } from '../erros';
import type { CasosRepositorio, ExecucoesRepositorio, Permissoes } from '../portas';

/** Casos de uso dos casos de teste. */
export class CasosDeUso {
  constructor(
    private readonly deps: {
      casos: CasosRepositorio;
      execucoes: ExecucoesRepositorio;
      permissoes: Permissoes;
    },
  ) {}

  /**
   * Cria o caso e, se informado, o resultado do primeiro tester. Se o
   * resultado falhar, o caso é desfeito para não ficar pela metade.
   */
  async criar({ primeiroResultado, ...campos }: NovoCaso): Promise<number> {
    await this.deps.permissoes.exigirEditor();
    const dados = validar(campos);
    const casoId = await this.deps.casos.criar(dados);
    if (primeiroResultado) {
      try {
        await this.deps.execucoes.criar({ ...primeiroResultado, casoId });
      } catch (erro) {
        await this.deps.casos.excluir(casoId).catch(() => undefined);
        throw erro;
      }
    }
    return casoId;
  }

  async editar(id: number, campos: CamposCaso): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.casos.editar(id, validar(campos));
  }

  /** Apaga também os resultados do caso. */
  async excluir(id: number): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.casos.excluir(id);
  }
}

function validar(c: CamposCaso): CamposCaso {
  const faltando = faltandoNoCaso(c);
  if (faltando.length) throw invalido(`Preencha: ${faltando.join(', ')}.`);
  return { titulo: limpar(c.titulo), modulo: limpar(c.modulo) };
}
