/** Erro com mensagem pronta para mostrar a quem usa o site. */
export class ErroAplicacao extends Error {
  override readonly name = 'ErroAplicacao';
}

/** Mensagem de erro amigável para quem usa o site. */
export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}
