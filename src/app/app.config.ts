import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { Autenticacao } from './core/autenticacao';
import { CasosRepository, ExecucoesRepository, RelatorioRepository, TestersRepository } from './dados/repositorios';
import { SupabaseAutenticacao } from './dados/supabase/autenticacao-supabase';
import {
  SupabaseCasosRepository,
  SupabaseExecucoesRepository,
  SupabaseRelatorioRepository,
  SupabaseTestersRepository,
} from './dados/supabase/repositorios-supabase';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    // Inversão de dependência: o app só conhece as abstrações.
    // Para trocar o Supabase pela API, basta mudar as classes abaixo.
    { provide: Autenticacao, useClass: SupabaseAutenticacao },
    { provide: RelatorioRepository, useClass: SupabaseRelatorioRepository },
    { provide: CasosRepository, useClass: SupabaseCasosRepository },
    { provide: TestersRepository, useClass: SupabaseTestersRepository },
    { provide: ExecucoesRepository, useClass: SupabaseExecucoesRepository },
  ],
};
