import { inject, Injectable, signal } from '@angular/core';
import type { Session } from '@supabase/supabase-js';
import { limpar } from '@dominio';
import { Autenticacao, type Usuario } from '../../core/autenticacao';
import { ErroAplicacao } from '../../core/erros';
import { SUPABASE } from './cliente';

/** Login pelo Supabase Auth; editor = e-mail na tabela "editores" (função eh_editor). */
@Injectable()
export class SupabaseAutenticacao extends Autenticacao {
  private readonly sb = inject(SUPABASE);

  readonly usuario = signal<Usuario | null>(null);
  readonly ehEditor = signal(false);
  readonly pronta = signal(false);

  async iniciar(): Promise<void> {
    const { data } = await this.sb.auth.getSession();
    await this.atualizar(data.session);
    this.pronta.set(true);
    this.sb.auth.onAuthStateChange((_evento, sessao) => {
      // não chamar o Supabase dentro do próprio callback (pode travar)
      setTimeout(() => void this.atualizar(sessao), 0);
    });
  }

  async entrar(email: string, senha: string): Promise<void> {
    const { error } = await this.sb.auth.signInWithPassword({ email: limpar(email), password: senha });
    if (error) {
      throw new ErroAplicacao(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : error.message);
    }
  }

  async sair(): Promise<void> {
    await this.sb.auth.signOut();
  }

  /** O Supabase renova o token sozinho quando está para vencer. */
  async token(): Promise<string | null> {
    const { data } = await this.sb.auth.getSession();
    return data.session?.access_token ?? null;
  }

  private async atualizar(sessao: Session | null): Promise<void> {
    const email = sessao?.user.email;
    let editor = false;
    if (email) {
      const { data } = await this.sb.rpc('eh_editor');
      editor = data === true;
    }
    this.usuario.set(email ? { email } : null);
    this.ehEditor.set(editor);
  }
}
