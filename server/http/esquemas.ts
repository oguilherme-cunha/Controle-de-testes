import { z } from 'zod';
import { STATUS_EXECUCAO, TABELAS_HISTORICO, type FiltroHistorico } from '../../dominio';
import { invalido } from '../erros';

// Formato aceito no corpo de cada requisição. Tudo que não passar aqui
// volta como 400 antes de chegar aos casos de uso.

const texto = (max: number) => z.string().max(max);
const id = z.number().int().positive();

const resultado = {
  status: z.enum(STATUS_EXECUCAO),
  data: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'use o formato AAAA-MM-DD'),
  observacoes: texto(2000),
};

export const esquemaCaso = z.object({ titulo: texto(200), modulo: texto(120) });

export const esquemaNovoCaso = esquemaCaso.extend({
  primeiroResultado: z.object({ ...resultado, testerId: id }).optional(),
});

export const esquemaTester = z.object({ nome: texto(150), usuario: texto(60), area: texto(120) });

export const esquemaResultado = z.object(resultado);

export const esquemaNovoResultado = z.object({ ...resultado, casoId: id, testerId: id });

export const esquemaPeriodo = z.object({
  codigo: texto(60),
  nome: texto(150),
  ambiente: texto(80),
  responsavel: texto(150),
  objetivo: texto(1000),
  dataInicio: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'use o formato AAAA-MM-DD'),
  dataFim: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'use o formato AAAA-MM-DD'),
});

export const esquemaNovoPeriodo = esquemaPeriodo.extend({ manterTesters: z.boolean() });

export const esquemaAtribuicao = z.object({ casoIds: z.array(id).max(1000) });

/** Filtro do histórico vindo da URL: ?tabela=casos&antesDe=120&limite=50 */
const esquemaFiltroHistorico = z.object({
  tabela: z.enum(TABELAS_HISTORICO).optional(),
  antesDe: z.coerce.number().int().positive().optional(),
  limite: z.coerce.number().int().positive().optional(),
});

export function validarFiltroHistorico(consulta: URLSearchParams): FiltroHistorico {
  const valores = Object.fromEntries([...consulta].filter(([, v]) => v !== ''));
  const r = esquemaFiltroHistorico.safeParse(valores);
  if (r.success) return r.data;
  const p = r.error.issues[0];
  throw invalido(`filtro inválido (${p?.path.join('.') || 'consulta'}: ${p?.message ?? 'formato incorreto'}).`);
}

/** Valida o corpo; erros viram 400 com o primeiro problema encontrado. */
export function validarCorpo<T>(esquema: z.ZodType<T>, corpo: unknown): T {
  const r = esquema.safeParse(corpo);
  if (r.success) return r.data;
  const p = r.error.issues[0];
  const campo = p?.path.join('.') || 'corpo';
  throw invalido(`dados inválidos (${campo}: ${p?.message ?? 'formato incorreto'}).`);
}

/** Id numérico vindo do endereço (/api/casos/12). */
export function validarId(valor: string | undefined): number {
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw invalido('id inválido.');
  return n;
}
