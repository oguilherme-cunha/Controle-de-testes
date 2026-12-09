import type { DataISO } from './datas';
import type { StatusExecucao } from './status';
import type { CamposCaso } from './validacao';

// Formato dos dados de entrada das operações de escrita.
// Usados pelo front (ao chamar a API) e pela API (ao validar).

export interface CamposTesterCompleto {
  nome: string;
  /** Usuário do Protheus (opcional). */
  usuario: string;
  area: string;
}

export interface Resultado {
  status: StatusExecucao;
  /** "" = sem data. */
  data: DataISO;
  /** "" = "Sem observações.". */
  observacoes: string;
}

export interface NovoResultado extends Resultado {
  casoId: number;
  testerId: number;
}

export interface PrimeiroResultado extends Resultado {
  testerId: number;
}

/** Novo caso, com o resultado do primeiro tester opcional (gravados juntos). */
export interface NovoCaso extends CamposCaso {
  primeiroResultado?: PrimeiroResultado;
}

export interface Atribuicao {
  casoIds: number[];
}

// Mensagens usadas pelos dois lados
export const MENSAGENS = {
  precisaLogin: 'faça login para salvar.',
  semPermissao: 'seu usuário não tem permissão para editar (peça para incluir seu e-mail na tabela de editores).',
  recarregue: 'Recarregue a página.',
} as const;
