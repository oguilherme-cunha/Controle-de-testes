import { inject, Injectable } from '@angular/core';
import type { CamposTesterCompleto } from '@dominio';
import { TestersRepository } from '../dados/repositorios';
import { Gravacao } from './gravacao';

/** Casos de uso dos testers. */
@Injectable({ providedIn: 'root' })
export class TestersService {
  private readonly testers = inject(TestersRepository);
  private readonly gravacao = inject(Gravacao);

  /** Cria (sem id) ou altera (com id) um tester. */
  salvar(id: number | null, dados: CamposTesterCompleto): Promise<void> {
    return this.gravacao.executar(() =>
      id === null ? this.testers.criar(dados) : this.testers.editar(id, dados),
    );
  }

  /** O servidor remove as atribuições pendentes e depois a pessoa. */
  excluir(id: number): Promise<void> {
    return this.gravacao.executar(() => this.testers.excluir(id));
  }
}
