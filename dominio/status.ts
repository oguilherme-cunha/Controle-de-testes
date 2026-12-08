/** Resultado de um tester em um caso. A ordem é a usada na tela. */
export const STATUS_EXECUCAO = ['aprovado', 'reprovado', 'pendente'] as const;
export type StatusExecucao = (typeof STATUS_EXECUCAO)[number];

/** Situação de um tester, calculada pelos casos atribuídos a ele. */
export const STATUS_TESTER = ['nao_iniciou', 'em_andamento', 'concluido', 'sem_casos'] as const;
export type StatusTester = (typeof STATUS_TESTER)[number];

export const ehStatusExecucao = (valor: unknown): valor is StatusExecucao =>
  STATUS_EXECUCAO.includes(valor as StatusExecucao);

export type Contagem = Record<StatusExecucao, number>;

export const contagemVazia = (): Contagem => ({ aprovado: 0, reprovado: 0, pendente: 0 });

export function contar(status: Iterable<StatusExecucao>): Contagem {
  const c = contagemVazia();
  for (const s of status) c[s]++;
  return c;
}
