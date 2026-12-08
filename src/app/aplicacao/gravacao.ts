import { inject, Injectable } from '@angular/core';
import { Autenticacao } from '../core/autenticacao';
import { MENSAGENS } from '@dominio';
import { ErroAplicacao } from '../core/erros';
import { RelatorioStore } from './relatorio.store';

/**
 * Executa uma alteração: confere a permissão antes, e recarrega o
 * relatório depois. Todos os casos de uso de escrita passam por aqui.
 */
@Injectable({ providedIn: 'root' })
export class Gravacao {
  private readonly auth = inject(Autenticacao);
  private readonly store = inject(RelatorioStore);

  async executar(operacao: () => Promise<void>): Promise<void> {
    if (!this.auth.usuario()) throw new ErroAplicacao(MENSAGENS.precisaLogin);
    if (!this.auth.ehEditor()) throw new ErroAplicacao(MENSAGENS.semPermissao);
    await operacao();
    await this.store.recarregar();
  }
}
