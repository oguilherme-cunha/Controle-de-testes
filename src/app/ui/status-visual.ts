import type { StatusExecucao, StatusTester } from '@dominio';

/** Como um status aparece na tela. */
export interface VisualStatus {
  rotulo: string;
  cor: string;
  /** Selo só com contorno (ex.: "Sem casos"). */
  contorno?: boolean;
}

export const VISUAL_EXECUCAO: Record<StatusExecucao, VisualStatus> = {
  aprovado: { rotulo: 'Aprovado', cor: 'var(--aprovado)' },
  reprovado: { rotulo: 'Reprovado', cor: 'var(--reprovado)' },
  pendente: { rotulo: 'Pendente', cor: 'var(--pendente)' },
};

export interface VisualStatusTester extends VisualStatus {
  /** Texto no resumo: "1 concluiu" / "3 concluíram". */
  um: string;
  varios: string;
}

export const VISUAL_TESTER: Record<StatusTester, VisualStatusTester> = {
  nao_iniciou: { rotulo: 'Não iniciou', um: 'não iniciou', varios: 'não iniciaram', cor: 'var(--nao-iniciou)' },
  em_andamento: { rotulo: 'Em andamento', um: 'em andamento', varios: 'em andamento', cor: 'var(--pendente)' },
  concluido: { rotulo: 'Concluído', um: 'concluiu', varios: 'concluíram', cor: 'var(--aprovado)' },
  sem_casos: { rotulo: 'Sem casos', um: 'sem casos', varios: 'sem casos', cor: 'var(--muted)', contorno: true },
};
