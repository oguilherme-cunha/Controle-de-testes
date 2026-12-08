import { computed, type Signal } from '@angular/core';

export interface Usuario {
  email: string;
}

/**
 * Quem está logado e se pode editar. Os componentes dependem desta
 * abstração, não do Supabase (a implementação é escolhida no app.config).
 */
export abstract class Autenticacao {
  abstract readonly usuario: Signal<Usuario | null>;
  abstract readonly ehEditor: Signal<boolean>;
  /** false enquanto a sessão salva ainda não foi verificada. */
  abstract readonly pronta: Signal<boolean>;

  /** Logado e com permissão de edição. */
  readonly podeEditar = computed(() => !!this.usuario() && this.ehEditor());

  abstract iniciar(): Promise<void>;
  /** Lança ErroAplicacao com mensagem amigável se não conseguir entrar. */
  abstract entrar(email: string, senha: string): Promise<void>;
  abstract sair(): Promise<void>;
  /** Token de acesso para chamar a API (null sem login). */
  abstract token(): Promise<string | null>;
}
