import { inject, Injectable } from '@angular/core';
import { limpar, type CamposCaso } from '@dominio';
import { CasosRepository, ExecucoesRepository, type Resultado } from '../dados/repositorios';
import { Gravacao } from './gravacao';

export interface PrimeiroResultado extends Resultado {
  testerId: number;
}

/** Casos de uso dos casos de teste. */
@Injectable({ providedIn: 'root' })
export class CasosService {
  private readonly casos = inject(CasosRepository);
  private readonly execucoes = inject(ExecucoesRepository);
  private readonly gravacao = inject(Gravacao);

  /** Cria o caso e, se informado, já registra o resultado do primeiro tester. */
  criar(dados: CamposCaso, primeiro?: PrimeiroResultado): Promise<void> {
    return this.gravacao.executar(async () => {
      const casoId = await this.casos.criar(this.limpos(dados));
      if (primeiro) await this.execucoes.criar({ ...primeiro, casoId });
    });
  }

  editar(id: number, dados: CamposCaso): Promise<void> {
    return this.gravacao.executar(() => this.casos.editar(id, this.limpos(dados)));
  }

  excluir(id: number): Promise<void> {
    return this.gravacao.executar(() => this.casos.excluir(id));
  }

  private limpos({ titulo, modulo }: CamposCaso): CamposCaso {
    return { titulo: limpar(titulo), modulo: limpar(modulo) };
  }
}
