import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EstadoFiltros } from './estado-filtros';

/** Filtros ativos como etiquetas removíveis. */
@Component({
  selector: 'app-chips-filtro',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'chips' },
  template: `
    @for (f of estado().ativos(); track f.campo + f.valor) {
      <button type="button" class="chip" title="Remover filtro" (click)="estado().alternar(f.campo, f.valor, false)">
        <span class="chip-rot">{{ f.rotulo }}:</span> {{ f.nome }} <span aria-hidden="true">✕</span>
      </button>
    }
    @if (estado().temFiltro()) {
      <button type="button" class="chip-limpar" (click)="estado().limparTudo()">Limpar filtros</button>
    }
  `,
})
export class ChipsFiltroComponent<T> {
  readonly estado = input.required<EstadoFiltros<T>>();
}
