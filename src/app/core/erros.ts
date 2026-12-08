/** Erro com mensagem pronta para mostrar a quem usa o site. */
export class ErroAplicacao extends Error {
  override readonly name = 'ErroAplicacao';
}

export const SEM_PERMISSAO =
  'seu usuário não tem permissão para editar (peça para incluir seu e-mail na tabela de editores).';

/** Mensagens específicas para erros de chave do banco. */
export interface MensagensErro {
  /** Registro repetido (chave única). */
  duplicado?: string;
  /** Registro usado por outro (chave estrangeira). */
  emUso?: string;
}

/** Mensagem de erro amigável para quem usa o site. */
export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}
