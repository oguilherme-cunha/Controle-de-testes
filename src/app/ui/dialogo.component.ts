import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * Janela modal (<dialog>) com título e botão de fechar. Abre ao ser
 * criada; Esc, ✕ e clique fora emitem `fechar`.
 */
@Component({
  selector: 'app-dialogo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialogo
      class="modal"
      [class.modal-pequeno]="pequeno()"
      [attr.aria-label]="titulo()"
      (close)="fechar.emit()"
      (click)="fecharSeFundo($event, dialogo)"
    >
      <div class="modal-head">
        <h2>{{ titulo() }}</h2>
        <button type="button" class="modal-fechar" aria-label="Fechar" (click)="dialogo.close()">✕</button>
      </div>
      <ng-content />
    </dialog>
  `,
})
export class DialogoComponent {
  readonly titulo = input.required<string>();
  readonly pequeno = input(false);
  readonly fechar = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  /** Clique no fundo (fora da caixa) fecha. Não pode retornar false: o Angular cancelaria o clique (e o submit). */
  protected fecharSeFundo(evento: MouseEvent, dialogo: HTMLDialogElement): void {
    if (evento.target === dialogo) dialogo.close();
  }

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
  }
}
