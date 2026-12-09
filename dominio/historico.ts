import { paraBR } from './datas';
import { ehStatusExecucao, type StatusExecucao } from './status';

/**
 * Histórico de alterações: cada linha é uma criação, edição ou exclusão
 * registrada pelo banco (triggers em supabase/historico.sql).
 */
export const TABELAS_HISTORICO = ['casos', 'testers', 'execucoes', 'periodos'] as const;
export type TabelaHistorico = (typeof TABELAS_HISTORICO)[number];

export type AcaoHistorico = 'criou' | 'alterou' | 'excluiu';

export interface EntradaHistorico {
  id: number;
  /** Data e hora (ISO, com fuso). */
  em: string;
  /** E-mail de quem fez, ou "direto no banco". */
  usuario: string;
  tabela: TabelaHistorico;
  acao: AcaoHistorico;
  registroId: number;
  /** Do que se trata, guardado na hora: "Ana Souza em Emitir nota (Faturamento)". */
  descricao: string;
  antes: Record<string, unknown> | null;
  depois: Record<string, unknown> | null;
}

/** Uma página do histórico, do mais recente ao mais antigo. */
export interface PaginaHistorico {
  entradas: EntradaHistorico[];
  /** Passe como `antesDe` para buscar a próxima página; null = acabou. */
  proximo: number | null;
}

export interface FiltroHistorico {
  tabela?: TabelaHistorico;
  /** Só entradas com id menor que este (paginação). */
  antesDe?: number;
  limite?: number;
}

export const ehTabelaHistorico = (v: unknown): v is TabelaHistorico =>
  TABELAS_HISTORICO.includes(v as TabelaHistorico);

export const ROTULO_TABELA: Record<TabelaHistorico, string> = {
  casos: 'Caso',
  testers: 'Tester',
  execucoes: 'Resultado',
  periodos: 'Período',
};

export const ROTULO_ACAO: Record<AcaoHistorico, string> = {
  criou: 'Criou',
  alterou: 'Alterou',
  excluiu: 'Excluiu',
};

/** Campos que interessam a quem lê, na ordem em que aparecem. Os demais (ids, e-mail) ficam de fora. */
const CAMPOS: Record<TabelaHistorico, Record<string, string>> = {
  casos: { titulo: 'Funcionalidade', modulo: 'Módulo' },
  testers: { nome: 'Nome', usuario: 'Usuário do Protheus', area: 'Área' },
  execucoes: { status: 'Resultado', data: 'Data', observacoes: 'Observações' },
  periodos: {
    codigo: 'Código',
    nome: 'Projeto',
    ambiente: 'Ambiente',
    responsavel: 'Responsável',
    data_inicio: 'Início',
    data_fim: 'Fim',
    objetivo: 'Objetivo',
  },
};

const ROTULO_STATUS: Record<StatusExecucao, string> = {
  aprovado: 'Aprovado',
  reprovado: 'Reprovado',
  pendente: 'Pendente',
};

export interface Mudanca {
  campo: string;
  /** "" = não havia (criação). */
  de: string;
  /** "" = deixou de existir (exclusão). */
  para: string;
}

/** Valor do banco como texto para a tela. */
function formatar(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  if (campo === 'status' && ehStatusExecucao(valor)) return ROTULO_STATUS[valor];
  if (campo === 'data' || campo.startsWith('data_')) return paraBR(valor);
  return String(valor).trim();
}

/**
 * O que mudou, campo a campo. Na criação, os valores preenchidos;
 * na exclusão, os que existiam; na edição, só os que mudaram.
 */
export function mudancas(e: EntradaHistorico): Mudanca[] {
  const lista: Mudanca[] = [];
  for (const [campo, rotulo] of Object.entries(CAMPOS[e.tabela])) {
    const de = formatar(campo, e.antes?.[campo]);
    const para = formatar(campo, e.depois?.[campo]);
    if (e.acao === 'alterou' ? de !== para : de || para) lista.push({ campo: rotulo, de, para });
  }
  return lista;
}
