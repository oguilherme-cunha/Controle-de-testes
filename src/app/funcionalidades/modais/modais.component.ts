import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ModaisService } from '../../core/modais.service';
import { ModalAtribuirComponent } from './modal-atribuir.component';
import { ModalCasoComponent } from './modal-caso.component';
import { ModalExecucaoComponent } from './modal-execucao.component';
import { ModalLoginComponent } from './modal-login.component';
import { ModalPeriodoComponent } from './modal-periodo.component';
import { ModalTesterComponent } from './modal-tester.component';

/** Mostra o modal aberto no ModaisService (cada abertura cria um formulário novo). */
@Component({
  selector: 'app-modais',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ModalAtribuirComponent,
    ModalCasoComponent,
    ModalExecucaoComponent,
    ModalLoginComponent,
    ModalPeriodoComponent,
    ModalTesterComponent,
  ],
  template: `
    @if (modais.aberto(); as m) {
      @switch (m.tipo) {
        @case ('login') {
          <app-modal-login />
        }
        @case ('caso') {
          <app-modal-caso [caso]="m.caso" />
        }
        @case ('execucao') {
          <app-modal-execucao [caso]="m.caso" [execucao]="m.execucao" [preencher]="m.preencher" />
        }
        @case ('tester') {
          <app-modal-tester [tester]="m.tester" />
        }
        @case ('atribuir') {
          <app-modal-atribuir [tester]="m.tester" />
        }
        @case ('periodo') {
          <app-modal-periodo [modo]="m.modo" />
        }
      }
    }
  `,
})
export class ModaisComponent {
  protected readonly modais = inject(ModaisService);
}
