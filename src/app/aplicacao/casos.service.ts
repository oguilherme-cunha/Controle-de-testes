import { inject, Injectable } from '@angular/core';
import type { CamposCaso, PrimeiroResultado } from '@dominio';
import { CasosRepository } from '../dados/repositorios';
import { Gravacao } from './gravacao';

/** Casos de uso dos casos de teste. */
@Injectable({ providedIn: 'root' })
export class CasosService {
  private readonly casos = inject(CasosRepository);
  private readonly gravacao = inject(Gravacao);

  /** Cria o caso e, se informado, já registra o resultado do primeiro tester (tudo de uma vez). */
  criar(dados: CamposCaso, primeiroResultado?: PrimeiroResultado): Promise<void> {
    return this.gravacao.executar(async () => {
      await this.casos.criar({ ...dados, primeiroResultado });
    });
  }

  editar(id: number, dados: CamposCaso): Promise<void> {
    return this.gravacao.executar(() => this.casos.editar(id, dados));
  }

  excluir(id: number): Promise<void> {
    return this.gravacao.executar(() => this.casos.excluir(id));
  }
}
