import { inject, Injectable } from '@angular/core';
import type { CamposPeriodo, NovoPeriodo } from '@dominio';
import { PeriodosRepository } from '../dados/repositorios';
import { Gravacao } from './gravacao';

/** Casos de uso dos períodos de teste. */
@Injectable({ providedIn: 'root' })
export class PeriodosService {
  private readonly periodos = inject(PeriodosRepository);
  private readonly gravacao = inject(Gravacao);

  /** Abre um novo período: o relatório recarrega com os resultados zerados. */
  abrir(dados: NovoPeriodo): Promise<void> {
    return this.gravacao.executar(() => this.periodos.abrir(dados));
  }

  editar(id: number, dados: CamposPeriodo): Promise<void> {
    return this.gravacao.executar(() => this.periodos.editar(id, dados));
  }
}
