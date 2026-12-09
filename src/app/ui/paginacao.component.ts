import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

/** Números de página com reticências: 1 … 4 5 6 … 9 */
export function numerosPagina(atual: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const nums = new Set([1, total, atual - 1, atual, atual + 1]);
  if (atual <= 3) [2, 3, 4].forEach((n) => nums.add(n));
  if (atual >= total - 2) [total - 3, total - 2, total - 1].forEach((n) => nums.add(n));
  const ordenados = [...nums].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const saida: (number | '…')[] = [];
  ordenados.forEach((n, i) => {
    if (i && n - ordenados[i - 1]! > 1) saida.push('…');
    saida.push(n);
  });
  return saida;
}

@Component({
  selector: 'app-paginacao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'paginacao', role: 'navigation' },
  template: `
    <span class="pag-info">{{ inicio() + 1 }}–{{ fim() }} de {{ quantidade() }}</span>
    <div class="pag-botoes">
      <button type="button" class="pag-btn" [disabled]="pagina() === 1" (click)="ir(pagina() - 1)" aria-label="Página anterior">
        ‹ Anterior
      </button>
      @for (n of numeros(); track $index) {
        @if (n === '…') {
          <span class="pag-reticencias">…</span>
        } @else {
          <button
            type="button"
            class="pag-btn"
            [class.atual]="n === pagina()"
            [attr.aria-current]="n === pagina() ? 'page' : null"
            (click)="ir(n)"
          >
            {{ n }}
          </button>
        }
      }
      <button type="button" class="pag-btn" [disabled]="pagina() === paginas()" (click)="ir(pagina() + 1)" aria-label="Próxima página">
        Próxima ›
      </button>
    </div>
  `,
})
export class PaginacaoComponent {
  readonly pagina = input.required<number>();
  readonly quantidade = input.required<number>();
  readonly porPagina = input.required<number>();
  readonly mudou = output<number>();

  protected readonly paginas = computed(() => Math.max(1, Math.ceil(this.quantidade() / this.porPagina())));
  protected readonly inicio = computed(() => (this.pagina() - 1) * this.porPagina());
  protected readonly fim = computed(() => Math.min(this.inicio() + this.porPagina(), this.quantidade()));
  protected readonly numeros = computed(() => numerosPagina(this.pagina(), this.paginas()));

  protected ir(n: number): void {
    if (n >= 1 && n <= this.paginas() && n !== this.pagina()) this.mudou.emit(n);
  }
}
