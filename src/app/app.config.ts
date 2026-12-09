import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { Autenticacao } from './core/autenticacao';
import { autenticacaoInterceptor } from './dados/http/autenticacao.interceptor';
import {
  HttpCasosRepository,
  HttpExecucoesRepository,
  HttpHistoricoRepository,
  HttpPeriodosRepository,
  HttpRelatorioRepository,
  HttpTestersRepository,
} from './dados/http/repositorios-http';
import {
  CasosRepository,
  ExecucoesRepository,
  HistoricoRepository,
  PeriodosRepository,
  RelatorioRepository,
  TestersRepository,
} from './dados/repositorios';
import { SupabaseAutenticacao } from './dados/supabase/autenticacao-supabase';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([autenticacaoInterceptor])),

    // Inversão de dependência: o app só conhece as abstrações.
    // Login pelo Supabase Auth; dados pela API (/api).
    { provide: Autenticacao, useClass: SupabaseAutenticacao },
    { provide: RelatorioRepository, useClass: HttpRelatorioRepository },
    { provide: CasosRepository, useClass: HttpCasosRepository },
    { provide: TestersRepository, useClass: HttpTestersRepository },
    { provide: ExecucoesRepository, useClass: HttpExecucoesRepository },
    { provide: PeriodosRepository, useClass: HttpPeriodosRepository },
    { provide: HistoricoRepository, useClass: HttpHistoricoRepository },
  ],
};
