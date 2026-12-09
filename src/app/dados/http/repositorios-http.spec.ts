import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Autenticacao } from '../../core/autenticacao';
import { autenticacaoInterceptor } from './autenticacao.interceptor';
import {
  HttpCasosRepository,
  HttpExecucoesRepository,
  HttpHistoricoRepository,
  HttpPeriodosRepository,
} from './repositorios-http';

function configurar(token: string | null) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([autenticacaoInterceptor])),
      provideHttpClientTesting(),
      { provide: Autenticacao, useValue: { token: async () => token } },
      HttpCasosRepository,
      HttpExecucoesRepository,
      HttpPeriodosRepository,
      HttpHistoricoRepository,
    ],
  });
  return TestBed.inject(HttpTestingController);
}

/** Espera o interceptor (assíncrono) liberar a requisição. */
const umInstante = () => new Promise((r) => setTimeout(r));

describe('repositórios HTTP', () => {
  it('cria caso com o primeiro resultado numa só chamada, com o token', async () => {
    const http = configurar('abc');
    const promessa = TestBed.inject(HttpCasosRepository).criar({
      titulo: 'Login',
      modulo: 'Portal',
      primeiroResultado: { testerId: 1, status: 'aprovado', data: '', observacoes: '' },
    });
    await umInstante();
    const req = http.expectOne('/api/casos');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc');
    expect(req.request.body.primeiroResultado.testerId).toBe(1);
    req.flush({ id: 7 }, { status: 201, statusText: 'Created' });
    expect(await promessa).toBe(7);
  });

  it('sem login não manda Authorization', async () => {
    const http = configurar(null);
    const promessa = TestBed.inject(HttpExecucoesRepository).remover(3);
    await umInstante();
    const req = http.expectOne('/api/execucoes/3');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(null, { status: 204, statusText: 'No Content' });
    await promessa;
  });

  it('mostra a mensagem de erro que a API mandou', async () => {
    const http = configurar('abc');
    const promessa = TestBed.inject(HttpExecucoesRepository).atribuir(1, [2]);
    await umInstante();
    http
      .expectOne('/api/testers/1/atribuicoes')
      .flush({ erro: 'algum desses casos já estava atribuído.' }, { status: 409, statusText: 'Conflict' });
    await expect(promessa).rejects.toThrow('algum desses casos já estava atribuído.');
  });

  it('abre e edita período pelos endereços da API', async () => {
    const http = configurar('abc');
    const repo = TestBed.inject(HttpPeriodosRepository);
    const dados = {
      codigo: 'RT-2',
      nome: 'Reforma',
      ambiente: '',
      responsavel: 'Ana',
      objetivo: '',
      dataInicio: '2027-01-04',
      dataFim: '2027-01-29',
    };

    const abrir = repo.abrir({ ...dados, manterTesters: true });
    await umInstante();
    const post = http.expectOne('/api/periodos');
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual({ ...dados, manterTesters: true });
    post.flush({}, { status: 201, statusText: 'Created' });
    await abrir;

    const editar = repo.editar(4, dados);
    await umInstante();
    const patch = http.expectOne('/api/periodos/4');
    expect(patch.request.method).toBe('PATCH');
    patch.flush(null, { status: 204, statusText: 'No Content' });
    await editar;
  });

  it('histórico manda só os filtros preenchidos na URL', async () => {
    const http = configurar('abc');
    const promessa = TestBed.inject(HttpHistoricoRepository).listar({ tabela: 'casos', antesDe: 40 });
    await umInstante();
    const req = http.expectOne((r) => r.url === '/api/historico');
    expect(req.request.params.get('tabela')).toBe('casos');
    expect(req.request.params.get('antesDe')).toBe('40');
    expect(req.request.params.has('limite')).toBe(false);
    req.flush({ entradas: [], proximo: null });
    expect(await promessa).toEqual({ entradas: [], proximo: null });
  });

  it('falha de rede vira mensagem amigável', async () => {
    const http = configurar('abc');
    const promessa = TestBed.inject(HttpCasosRepository).excluir(1);
    await umInstante();
    http.expectOne('/api/casos/1').error(new ProgressEvent('error'), { status: 0 });
    await expect(promessa).rejects.toThrow(/sem conexão/);
  });
});
