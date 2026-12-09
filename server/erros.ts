import { MENSAGENS } from '../dominio/contratos';

/** Erro com status HTTP e mensagem pronta para quem usa o site. */
export class ErroApi extends Error {
  override readonly name = 'ErroApi';

  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export const invalido = (mensagem: string) => new ErroApi(400, mensagem);
export const naoAutenticado = () => new ErroApi(401, MENSAGENS.precisaLogin);
export const semPermissao = () => new ErroApi(403, MENSAGENS.semPermissao);
export const naoEncontrado = (mensagem: string) => new ErroApi(404, mensagem);
export const conflito = (mensagem: string) => new ErroApi(409, mensagem);
