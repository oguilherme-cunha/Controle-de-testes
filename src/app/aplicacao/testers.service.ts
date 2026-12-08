import { inject, Injectable } from '@angular/core';
import { limpar } from '@dominio';
import { ExecucoesRepository, TestersRepository, type CamposTesterCompleto } from '../dados/repositorios';
import { Gravacao } from './gravacao';

/** Casos de uso dos testers. */
@Injectable({ providedIn: 'root' })
export class TestersService {
  private readonly testers = inject(TestersRepository);
  private readonly execucoes = inject(ExecucoesRepository);
  private readonly gravacao = inject(Gravacao);

  /** Cria (sem id) ou altera (com id) um tester. */
  salvar(id: number | null, dados: CamposTesterCompleto): Promise<void> {
    const limpos = { nome: limpar(dados.nome), usuario: limpar(dados.usuario), area: limpar(dados.area) };
    return this.gravacao.executar(() =>
      id === null ? this.testers.criar(limpos) : this.testers.editar(id, limpos),
    );
  }

  /**
   * Remove as atribuições pendentes e depois a pessoa. Se ela tiver
   * testes feitos, o banco recusa a exclusão.
   */
  excluir(id: number): Promise<void> {
    return this.gravacao.executar(async () => {
      await this.execucoes.removerPendentesDoTester(id);
      await this.testers.excluir(id);
    });
  }
}
