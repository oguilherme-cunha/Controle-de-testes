import { InjectionToken } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';
import { ErroAplicacao, SEM_PERMISSAO, type MensagensErro } from '../../core/erros';

/** Cliente único do Supabase, criado na primeira vez que alguém pedir. */
export const SUPABASE = new InjectionToken<SupabaseClient>('SUPABASE', {
  providedIn: 'root',
  factory: () => createClient(environment.supabase.url, environment.supabase.chavePublica),
});

interface RespostaSupabase<T> {
  data: T;
  error: { code?: string; message: string } | null;
}

/** Devolve os dados ou lança ErroAplicacao com a mensagem traduzida. */
export function checar<T>({ data, error }: RespostaSupabase<T>, msgs: MensagensErro = {}): NonNullable<T> {
  if (!error) return data as NonNullable<T>;
  if (error.code === '23505') throw new ErroAplicacao(msgs.duplicado ?? 'esse registro já existe.');
  if (error.code === '23503') throw new ErroAplicacao(msgs.emUso ?? 'esse registro está em uso.');
  if (/row-level security|permission denied/i.test(error.message)) throw new ErroAplicacao(SEM_PERMISSAO);
  throw new ErroAplicacao(error.message);
}

/** Para update/delete com `.select('id')`: lança se nenhuma linha foi afetada. */
export function exigirLinha(linhas: unknown[] | null, mensagem: string): void {
  if (!linhas?.length) throw new ErroAplicacao(mensagem);
}
