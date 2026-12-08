import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DialogoComponent } from './dialogo.component';

@Component({
  imports: [DialogoComponent],
  template: `
    <app-dialogo titulo="Teste">
      <button type="submit" id="dentro">Salvar</button>
    </app-dialogo>
  `,
})
class HospedeiroComponent {}

describe('DialogoComponent', () => {
  it('não cancela cliques dentro da caixa (senão o submit dos formulários não acontece)', () => {
    const fixture = TestBed.createComponent(HospedeiroComponent);
    fixture.detectChanges();
    const botao = fixture.nativeElement.querySelector('#dentro') as HTMLButtonElement;

    const clique = new MouseEvent('click', { bubbles: true, cancelable: true });
    botao.dispatchEvent(clique);

    expect(clique.defaultPrevented).toBe(false);
  });
});
