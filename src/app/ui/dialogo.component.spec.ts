import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogoComponent } from './dialogo.component';

@Component({
  imports: [DialogoComponent],
  template: `
    <app-dialogo titulo="Teste" (fechar)="fechou = fechou + 1">
      <button type="submit" id="dentro">Salvar</button>
    </app-dialogo>
  `,
})
class HospedeiroComponent {
  fechou = 0;
}

describe('DialogoComponent', () => {
  it('não cancela cliques dentro da caixa (senão o submit dos formulários não acontece)', () => {
    const fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.detectChanges();
    const botao = fixture.nativeElement.querySelector('#dentro') as HTMLButtonElement;

    const clique = new MouseEvent('click', { bubbles: true, cancelable: true });
    botao.dispatchEvent(clique);

    expect(clique.defaultPrevented).toBe(false);
  });

  it('clique fora da caixa (no fundo) não fecha', () => {
    const fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.detectChanges();
    const dialogo = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;

    dialogo.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(fixture.componentInstance.fechou).toBe(0);
  });
});
