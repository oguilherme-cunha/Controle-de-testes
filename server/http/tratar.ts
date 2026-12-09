import { dependenciasSupabase } from '../infra/supabase';
import { ErroApi, invalido } from '../erros';
import type { Dependencias } from '../portas';
import { rotas } from './rotas';
import type { Roteador } from './roteador';

export type FabricaDependencias = (token: string | null) => Dependencias;

const json = (status: number, corpo?: unknown, cabecalhos: Record<string, string> = {}) =>
  new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status,
    headers: {
      ...(corpo === undefined ? {} : { 'Content-Type': 'application/json; charset=utf-8' }),
      'Cache-Control': 'no-store',
      ...cabecalhos,
    },
  });

/**
 * Ponto de entrada da API: acha a rota, monta as dependências da
 * requisição e transforma erros em respostas { erro }.
 * As dependências são injetadas (testes usam versões em memória).
 */
export async function tratarRequisicao(
  req: Request,
  criarDependencias: FabricaDependencias = dependenciasSupabase,
  roteador: Roteador = rotas,
): Promise<Response> {
  try {
    const { pathname, searchParams } = new URL(req.url);
    const r = roteador.resolver(req.method, pathname);
    if (r.tipo === 'nao-encontrada') return json(404, { erro: 'endereço não encontrado.' });
    if (r.tipo === 'metodo-nao-permitido') {
      return json(405, { erro: 'método não permitido.' }, { Allow: r.permitidos.join(', ') });
    }

    const corpo = req.method === 'POST' || req.method === 'PATCH' ? await lerJson(req) : undefined;
    const resposta = await r.manipulador({ params: r.params, consulta: searchParams, corpo, deps: criarDependencias(tokenDe(req)) });
    return json(resposta.status, resposta.corpo);
  } catch (erro) {
    if (erro instanceof ErroApi) return json(erro.status, { erro: erro.message });
    console.error('Erro inesperado na API:', erro);
    return json(500, { erro: 'erro inesperado no servidor.' });
  }
}

function tokenDe(req: Request): string | null {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get('authorization') ?? '');
  return m ? m[1]!.trim() : null;
}

async function lerJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw invalido('corpo da requisição inválido (esperado JSON).');
  }
}
