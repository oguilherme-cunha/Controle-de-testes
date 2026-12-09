import { signal } from '@angular/core';
import { mensagemDe } from '../../core/erros';

/**
 * Estado de um formulário que grava: trava enquanto salva e guarda a
 * mensagem de erro. Usado por composição em cada modal.
 */
export class EstadoGravacao {
  readonly gravando = signal(false);
  readonly erro = signal('');

  /** Executa a operação; devolve true se deu certo. */
  async executar(operacao: () => Promise<void>, prefixo = 'Não foi possível salvar: '): Promise<boolean> {
    if (this.gravando()) return false;
    this.gravando.set(true);
    this.erro.set('');
    try {
      await operacao();
      return true;
    } catch (e) {
      this.erro.set(prefixo + mensagemDe(e));
      return false;
    } finally {
      this.gravando.set(false);
    }
  }

  /** "Preencha: Nome, Área." — devolve false se faltar algo. */
  exigir(faltando: readonly string[]): boolean {
    this.erro.set(faltando.length ? `Preencha: ${faltando.join(', ')}.` : '');
    return !faltando.length;
  }
}
