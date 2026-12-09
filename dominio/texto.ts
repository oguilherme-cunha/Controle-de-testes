/** Texto sem espaços nas pontas; `null`/`undefined` viram "". */
export const limpar = (valor: unknown): string => String(valor ?? '').trim();

/** Forma usada para comparar textos sem diferenciar maiúsculas e espaços nas pontas. */
export const chave = (valor: unknown): string => limpar(valor).toLowerCase();

export const OBSERVACAO_PADRAO = 'Sem observações.';

const SEM_OBSERVACAO = /^sem observa(ç|c)(ões|oes|ão|ao)$/;

/** Considera vazio também textos como "Sem observações" ou "sem observacao.". */
export function temObservacao(observacao: unknown): boolean {
  const s = chave(observacao).replace(/[.\s]+$/, '');
  return s !== '' && !SEM_OBSERVACAO.test(s);
}

export const observacaoOuPadrao = (observacao: unknown): string =>
  limpar(observacao) || OBSERVACAO_PADRAO;

/** "Maria Vitoria Barreto Queiroz" -> "Maria Queiroz" */
export function nomeCurto(nome: unknown): string {
  const partes = limpar(nome).split(/\s+/);
  return partes.length > 1 ? `${partes[0]} ${partes.at(-1)}` : partes[0] ?? '';
}

export const compararPtBR = (a: string, b: string): number => a.localeCompare(b, 'pt-BR');

/** Valores distintos, sem vazios, em ordem alfabética. */
export function unicosOrdenados(valores: Iterable<string>): string[] {
  return [...new Set(valores)].filter(Boolean).sort(compararPtBR);
}

/** Percentual de `parte` em `total` (0 a 100); 0 quando não há total. */
export const percentual = (parte: number, total: number): number => (total ? (parte / total) * 100 : 0);
