import { inject, Injectable } from '@angular/core';
import type { NovoResultado, Resultado } from '@dominio';
import { ExecucoesRepository } from '../dados/repositorios';
import { Gravacao } from './gravacao';

/** Casos de uso dos resultados (um tester em um caso). */
@Injectable({ providedIn: 'root' })
export class ExecucoesService {
  private readonly execucoes = inject(ExecucoesRepository);
  private readonly gravacao = inject(Gravacao);

  adicionar(dados: NovoResultado): Promise<void> {
    return this.gravacao.executar(() => this.execucoes.criar(dados));
  }

  editar(id: number, dados: Resultado): Promise<void> {
    return this.gravacao.executar(() => this.execucoes.editar(id, dados));
  }

  remover(id: number): Promise<void> {
    return this.gravacao.executar(() => this.execucoes.remover(id));
  }

  /** Deixa os casos pendentes para o tester. */
  atribuir(testerId: number, casoIds: readonly number[]): Promise<void> {
    return this.gravacao.executar(() => this.execucoes.atribuir(testerId, casoIds));
  }
}
