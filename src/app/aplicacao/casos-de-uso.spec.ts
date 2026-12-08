import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { CamposCaso, DadosRelatorio } from '@dominio';
import { Autenticacao, type Usuario } from '../core/autenticacao';
import {
  CasosRepository,
  ExecucoesRepository,
  RelatorioRepository,
  TestersRepository,
  type CamposTesterCompleto,
  type NovoResultado,
  type Resultado,
} from '../dados/repositorios';
import { CasosService } from './casos.service';
import { RelatorioStore } from './relatorio.store';
import { TestersService } from './testers.service';

// ------------------------------------------------------------
//  Implementações falsas, em memória, dos contratos de dados.
//  Os casos de uso não sabem a diferença (inversão de dependência).
// ------------------------------------------------------------
class AuthFalsa extends Autenticacao {
  readonly usuario = signal<Usuario | null>({ email: 'editor@exemplo.com' });
  readonly ehEditor = signal(true);
  readonly pronta = signal(true);
  async iniciar() {}
  async entrar() {}
  async sair() {}
}

class BancoFalso {
  log: string[] = [];
  dados: DadosRelatorio = { testers: [], casos: [], execucoes: [] };
}

class RelatorioFalso extends RelatorioRepository {
  constructor(private banco: BancoFalso) {
    super();
  }
  async carregar() {
    this.banco.log.push('carregar');
    return this.banco.dados;
  }
}

class CasosFalso extends CasosRepository {
  constructor(private banco: BancoFalso) {
    super();
  }
  async criar(d: CamposCaso) {
    this.banco.log.push(`criar caso ${d.titulo}/${d.modulo}`);
    return 42;
  }
  async editar(id: number) {
    this.banco.log.push(`editar caso ${id}`);
  }
  async excluir(id: number) {
    this.banco.log.push(`excluir caso ${id}`);
  }
}

class TestersFalso extends TestersRepository {
  constructor(private banco: BancoFalso) {
    super();
  }
  async criar(d: CamposTesterCompleto) {
    this.banco.log.push(`criar tester ${d.nome}`);
  }
  async editar(id: number) {
    this.banco.log.push(`editar tester ${id}`);
  }
  async excluir(id: number) {
    this.banco.log.push(`excluir tester ${id}`);
  }
}

class ExecucoesFalso extends ExecucoesRepository {
  constructor(private banco: BancoFalso) {
    super();
  }
  async criar(d: NovoResultado) {
    this.banco.log.push(`criar resultado caso=${d.casoId} tester=${d.testerId} ${d.status}`);
  }
  async editar(id: number, _d: Resultado) {
    this.banco.log.push(`editar resultado ${id}`);
  }
  async remover(id: number) {
    this.banco.log.push(`remover resultado ${id}`);
  }
  async atribuir(testerId: number, ids: readonly number[]) {
    this.banco.log.push(`atribuir ${ids.join(',')} a ${testerId}`);
  }
  async removerPendentesDoTester(testerId: number) {
    this.banco.log.push(`remover pendentes de ${testerId}`);
  }
}

function configurar() {
  const banco = new BancoFalso();
  const auth = new AuthFalsa();
  TestBed.configureTestingModule({
    providers: [
      { provide: Autenticacao, useValue: auth },
      { provide: RelatorioRepository, useValue: new RelatorioFalso(banco) },
      { provide: CasosRepository, useValue: new CasosFalso(banco) },
      { provide: TestersRepository, useValue: new TestersFalso(banco) },
      { provide: ExecucoesRepository, useValue: new ExecucoesFalso(banco) },
    ],
  });
  return { banco, auth };
}

describe('casos de uso', () => {
  it('criar caso com primeiro tester grava o caso, o resultado e recarrega', async () => {
    const { banco } = configurar();
    await TestBed.inject(CasosService).criar(
      { titulo: '  Emitir nota ', modulo: ' Faturamento ' },
      { testerId: 7, status: 'aprovado', data: '2026-12-08', observacoes: '' },
    );
    expect(banco.log).toEqual([
      'criar caso Emitir nota/Faturamento',
      'criar resultado caso=42 tester=7 aprovado',
      'carregar',
    ]);
  });

  it('excluir tester remove as atribuições pendentes antes', async () => {
    const { banco } = configurar();
    await TestBed.inject(TestersService).excluir(3);
    expect(banco.log).toEqual(['remover pendentes de 3', 'excluir tester 3', 'carregar']);
  });

  it('sem permissão de edição nada é gravado', async () => {
    const { banco, auth } = configurar();
    auth.ehEditor.set(false);
    await expect(TestBed.inject(CasosService).excluir(1)).rejects.toThrow(/permissão/);
    expect(banco.log).toEqual([]);
  });

  it('sem login pede para entrar', async () => {
    const { banco, auth } = configurar();
    auth.usuario.set(null);
    await expect(TestBed.inject(TestersService).salvar(null, { nome: 'Ana', usuario: '', area: 'TI' })).rejects.toThrow(
      /login/,
    );
    expect(banco.log).toEqual([]);
  });

  it('o store guarda o erro da primeira carga para a tela mostrar', async () => {
    configurar();
    TestBed.overrideProvider(RelatorioRepository, {
      useValue: { carregar: () => Promise.reject(new Error('sem internet')) },
    });
    const store = TestBed.inject(RelatorioStore);
    await store.iniciar();
    expect(store.erro()).toBe('sem internet');
    expect(store.carregando()).toBe(false);
  });
});
