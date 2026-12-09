import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type {
  CamposCaso,
  CamposPeriodo,
  CamposTesterCompleto,
  DadosRelatorio,
  FiltroHistorico,
  NovoCaso,
  NovoPeriodo,
  NovoResultado,
  PaginaHistorico,
  Resultado,
} from '@dominio';
import { firstValueFrom, type Observable } from 'rxjs';
import { ErroAplicacao } from '../../core/erros';
import {
  CasosRepository,
  ExecucoesRepository,
  HistoricoRepository,
  PeriodosRepository,
  RelatorioRepository,
  TestersRepository,
} from '../repositorios';

// Implementações dos repositórios que chamam a API (/api).
// O token de login é anexado pelo interceptor (autenticacao.interceptor.ts).

const API = '/api';

/** Espera a resposta e troca erros HTTP pela mensagem que a API mandou. */
async function chamar<T>(requisicao: Observable<T>): Promise<T> {
  try {
    return await firstValueFrom(requisicao);
  } catch (e) {
    if (!(e instanceof HttpErrorResponse)) throw e;
    if (e.status === 0) throw new ErroAplicacao('sem conexão com o servidor. Verifique a internet.');
    const mensagem = (e.error as { erro?: unknown } | null)?.erro;
    throw new ErroAplicacao(typeof mensagem === 'string' ? mensagem : `o servidor respondeu com erro ${e.status}.`);
  }
}

@Injectable()
export class HttpRelatorioRepository extends RelatorioRepository {
  private readonly http = inject(HttpClient);

  carregar(): Promise<DadosRelatorio> {
    return chamar(this.http.get<DadosRelatorio>(`${API}/relatorio`));
  }
}

@Injectable()
export class HttpCasosRepository extends CasosRepository {
  private readonly http = inject(HttpClient);

  async criar(dados: NovoCaso): Promise<number> {
    return (await chamar(this.http.post<{ id: number }>(`${API}/casos`, dados))).id;
  }

  async editar(id: number, dados: CamposCaso): Promise<void> {
    await chamar(this.http.patch(`${API}/casos/${id}`, dados));
  }

  async excluir(id: number): Promise<void> {
    await chamar(this.http.delete(`${API}/casos/${id}`));
  }
}

@Injectable()
export class HttpTestersRepository extends TestersRepository {
  private readonly http = inject(HttpClient);

  async criar(dados: CamposTesterCompleto): Promise<void> {
    await chamar(this.http.post(`${API}/testers`, dados));
  }

  async editar(id: number, dados: CamposTesterCompleto): Promise<void> {
    await chamar(this.http.patch(`${API}/testers/${id}`, dados));
  }

  async excluir(id: number): Promise<void> {
    await chamar(this.http.delete(`${API}/testers/${id}`));
  }
}

@Injectable()
export class HttpExecucoesRepository extends ExecucoesRepository {
  private readonly http = inject(HttpClient);

  async criar(dados: NovoResultado): Promise<void> {
    await chamar(this.http.post(`${API}/execucoes`, dados));
  }

  async editar(id: number, dados: Resultado): Promise<void> {
    await chamar(this.http.patch(`${API}/execucoes/${id}`, dados));
  }

  async remover(id: number): Promise<void> {
    await chamar(this.http.delete(`${API}/execucoes/${id}`));
  }

  async atribuir(testerId: number, casoIds: readonly number[]): Promise<void> {
    await chamar(this.http.post(`${API}/testers/${testerId}/atribuicoes`, { casoIds }));
  }
}

@Injectable()
export class HttpPeriodosRepository extends PeriodosRepository {
  private readonly http = inject(HttpClient);

  async abrir(dados: NovoPeriodo): Promise<void> {
    await chamar(this.http.post(`${API}/periodos`, dados));
  }

  async editar(id: number, dados: CamposPeriodo): Promise<void> {
    await chamar(this.http.patch(`${API}/periodos/${id}`, dados));
  }
}

@Injectable()
export class HttpHistoricoRepository extends HistoricoRepository {
  private readonly http = inject(HttpClient);

  listar(filtro: FiltroHistorico): Promise<PaginaHistorico> {
    let params = new HttpParams();
    for (const [chave, valor] of Object.entries(filtro)) {
      if (valor !== undefined) params = params.set(chave, String(valor));
    }
    return chamar(this.http.get<PaginaHistorico>(`${API}/historico`, { params }));
  }
}
