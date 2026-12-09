import { faltandoNoPeriodo, limparPeriodo, problemaNasDatas, type CamposPeriodo, type NovoPeriodo } from '../../dominio';
import { invalido } from '../erros';
import type { PeriodosRepositorio, Permissoes } from '../portas';

/** Casos de uso dos períodos de teste. */
export class PeriodosDeUso {
  constructor(
    private readonly deps: {
      periodos: PeriodosRepositorio;
      permissoes: Permissoes;
    },
  ) {}

  /**
   * Abre um novo período, que passa a ser o atual. Casos e testers
   * continuam; os resultados do anterior ficam guardados. Com
   * `manterTesters`, as mesmas atribuições voltam como Pendente.
   */
  async abrir(novo: NovoPeriodo): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.periodos.criar({ ...validar(novo), manterTesters: novo.manterTesters });
  }

  async editar(id: number, campos: CamposPeriodo): Promise<void> {
    await this.deps.permissoes.exigirEditor();
    await this.deps.periodos.editar(id, validar(campos));
  }
}

function validar(p: CamposPeriodo): CamposPeriodo {
  const faltando = faltandoNoPeriodo(p);
  if (faltando.length) throw invalido(`Preencha: ${faltando.join(', ')}.`);
  const limpo = limparPeriodo(p);
  const problema = problemaNasDatas(limpo);
  if (problema) throw invalido(problema);
  return limpo;
}
