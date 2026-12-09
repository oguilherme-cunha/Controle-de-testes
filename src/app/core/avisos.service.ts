import { Injectable, signal } from '@angular/core';

const DURACAO_MS = 5000;

/** Aviso flutuante ("toast") no rodapé da tela. */
@Injectable({ providedIn: 'root' })
export class AvisosService {
  readonly mensagem = signal<string | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  mostrar(mensagem: string): void {
    this.mensagem.set(mensagem);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.mensagem.set(null), DURACAO_MS);
  }
}
