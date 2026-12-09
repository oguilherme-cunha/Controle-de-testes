import { normalizarISO, type DataISO } from './datas';
import { limpar } from './texto';

/**
 * Período de testes: uma rodada com seu código, projeto, ambiente,
 * responsável, objetivo e datas. Casos e testers valem para todos os
 * períodos; os resultados pertencem a um só. O atual é o mais recente.
 */
export interface CamposPeriodo {
  /** Identificador digitado por quem abre o período (único). */
  codigo: string;
  nome: string;
  ambiente: string;
  responsavel: string;
  objetivo: string;
  /** "" = não definida (só em períodos antigos). */
  dataInicio: DataISO;
  dataFim: DataISO;
}

export interface NovoPeriodo extends CamposPeriodo {
  /**
   * Copia as atribuições do período atual (mesmo caso e tester) para o
   * novo, zeradas: Pendente, sem data e sem observação.
   */
  manterTesters: boolean;
}

export interface Periodo extends CamposPeriodo {
  id: number;
}

export const faltandoNoPeriodo = (p: CamposPeriodo): string[] =>
  (
    [
      ['Código', !!limpar(p.codigo)],
      ['Nome do projeto', !!limpar(p.nome)],
      ['Responsável', !!limpar(p.responsavel)],
      ['Início', !!normalizarISO(p.dataInicio)],
      ['Fim', !!normalizarISO(p.dataFim)],
    ] as const
  )
    .filter(([, ok]) => !ok)
    .map(([rotulo]) => rotulo);

/** Mensagem se as datas estiverem fora de ordem; null se estiverem certas. */
export const problemaNasDatas = (p: CamposPeriodo): string | null =>
  p.dataInicio && p.dataFim && p.dataFim < p.dataInicio ? 'O fim do período não pode ser antes do início.' : null;

/** Campos sem espaços sobrando e datas no formato AAAA-MM-DD. */
export const limparPeriodo = (p: CamposPeriodo): CamposPeriodo => ({
  codigo: limpar(p.codigo),
  nome: limpar(p.nome),
  ambiente: limpar(p.ambiente),
  responsavel: limpar(p.responsavel),
  objetivo: limpar(p.objetivo),
  dataInicio: normalizarISO(p.dataInicio),
  dataFim: normalizarISO(p.dataFim),
});
