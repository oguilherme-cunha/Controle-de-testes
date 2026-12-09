import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { percentual, STATUS_EXECUCAO, type Contagem } from '@dominio';
import { VISUAL_EXECUCAO } from './status-visual';

/** Barra empilhada: aprovado | reprovado | pendente. */
@Component({
  selector: 'app-barra-progresso',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="barra">
      @for (s of segmentos(); track s.status) {
        <span [style.width.%]="s.largura" [style.background]="s.cor" [title]="s.titulo"></span>
      }
    </div>
  `,
})
export class BarraProgressoComponent {
  readonly contagem = input.required<Contagem>();
  readonly total = input.required<number>();

  protected readonly segmentos = computed(() =>
    STATUS_EXECUCAO.filter((s) => this.contagem()[s] > 0).map((s) => ({
      status: s,
      largura: percentual(this.contagem()[s], this.total()),
      cor: VISUAL_EXECUCAO[s].cor,
      titulo: `${VISUAL_EXECUCAO[s].rotulo}: ${this.contagem()[s]}`,
    })),
  );
}
