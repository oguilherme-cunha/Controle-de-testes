import { inject, Injectable, signal } from '@angular/core';
import type { Caso, Execucao, StatusExecucao, Tester } from '@dominio';
import { Autenticacao } from './autenticacao';

/** Dados para já deixar preenchido o modal de resultado. */
export interface PreenchimentoResultado {
  testerId: number;
  status: StatusExecucao | null;
  data: string;
  observacoes: string;
}

/** Qual modal está aberto e com que dados. Só um por vez. */
export type Modal =
  | { tipo: 'login' }
  | { tipo: 'caso'; caso: Caso | null }
  | { tipo: 'execucao'; caso: Caso; execucao: Execucao | null; preencher?: PreenchimentoResultado }
  | { tipo: 'tester'; tester: Tester | null }
  | { tipo: 'atribuir'; tester: Tester }
  | { tipo: 'periodo'; modo: 'editar' | 'novo' };

/**
 * Abre e fecha os modais. Quem não está logado é levado ao login
 * antes de qualquer modal de edição.
 */
@Injectable({ providedIn: 'root' })
export class ModaisService {
  private readonly auth = inject(Autenticacao);
  private readonly _aberto = signal<Modal | null>(null);
  readonly aberto = this._aberto.asReadonly();

  abrir(modal: Modal): void {
    this._aberto.set(modal.tipo === 'login' || this.auth.usuario() ? modal : { tipo: 'login' });
  }

  fechar(): void {
    this._aberto.set(null);
  }

  // atalhos usados pelas telas
  login = () => this.abrir({ tipo: 'login' });
  caso = (caso: Caso | null = null) => this.abrir({ tipo: 'caso', caso });
  editarResultado = (execucao: Execucao) => this.abrir({ tipo: 'execucao', caso: execucao.caso, execucao });
  adicionarTester = (caso: Caso, preencher?: PreenchimentoResultado) =>
    this.abrir({ tipo: 'execucao', caso, execucao: null, preencher });
  tester = (tester: Tester | null = null) => this.abrir({ tipo: 'tester', tester });
  atribuir = (tester: Tester) => this.abrir({ tipo: 'atribuir', tester });
  editarPeriodo = () => this.abrir({ tipo: 'periodo', modo: 'editar' });
  novoPeriodo = () => this.abrir({ tipo: 'periodo', modo: 'novo' });
}
