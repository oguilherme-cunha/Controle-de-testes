import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { EstadoFiltros } from './estado-filtros';

/** Botões de filtro com lista de opções (multisseleção). */
@Component({
  selector: 'app-filtros',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'filtros-grupo',
    '(document:click)': 'aoClicarFora($event)',
    '(document:keydown.escape)': 'aoApertarEsc()',
  },
  template: `
    @for (d of estado().definicoes; track d.campo) {
      @let qtd = estado().selecionados(d.campo).size;
      <div class="filtro" [class.ativo]="qtd > 0">
        <button
          #botao
          type="button"
          class="filtro-btn"
          [attr.data-campo]="d.campo"
          aria-haspopup="true"
          [attr.aria-expanded]="aberto() === d.campo"
          (click)="alternar(d.campo)"
        >
          {{ d.rotulo }}
          @if (qtd) {
            <span class="filtro-cont">{{ qtd }}</span>
          }
          <span class="seta">▾</span>
        </button>

        @if (aberto() === d.campo) {
          <div class="pop">
            <input
              #buscaPop
              type="search"
              class="pop-busca"
              [placeholder]="'Filtrar ' + d.rotulo.toLowerCase() + '…'"
              [value]="buscaOpcao()"
              (input)="buscaOpcao.set($any($event.target).value)"
            />
            <div class="pop-opcoes">
              @for (o of estado().opcoes(d.campo, itens(), buscaOpcao()); track o.valor) {
                <label class="pop-op" [class.zerado]="!o.quantidade">
                  <input
                    type="checkbox"
                    [checked]="o.marcada"
                    (change)="estado().alternar(d.campo, o.valor, $any($event.target).checked)"
                  />
                  @if (o.cor) {
                    <i class="ponto" [style.background]="o.cor"></i>
                  }
                  <span class="pop-nome">{{ o.nome }}</span>
                  <span class="pop-num">{{ o.quantidade }}</span>
                </label>
              } @empty {
                <p class="pop-vazio">Nada encontrado.</p>
              }
            </div>
            <div class="pop-rodape">
              <button type="button" class="pop-limpar" (click)="estado().limparCampo(d.campo)">Limpar</button>
              <button type="button" (click)="fechar()">OK</button>
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class FiltrosComponent<T> {
  readonly estado = input.required<EstadoFiltros<T>>();
  readonly itens = input.required<readonly T[]>();

  protected readonly aberto = signal<string | null>(null);
  protected readonly buscaOpcao = signal('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly buscaPop = viewChild<ElementRef<HTMLInputElement>>('buscaPop');

  protected alternar(campo: string): void {
    if (this.aberto() === campo) return this.fechar();
    this.buscaOpcao.set('');
    this.aberto.set(campo);
    afterNextRender(() => this.buscaPop()?.nativeElement.focus(), { injector: this.injector });
  }

  protected fechar(): void {
    this.aberto.set(null);
  }

  protected aoClicarFora(evento: MouseEvent): void {
    const filtroAberto = this.botaoAberto()?.closest('.filtro');
    if (filtroAberto && !filtroAberto.contains(evento.target as Node)) this.fechar();
  }

  protected aoApertarEsc(): void {
    const botao = this.botaoAberto();
    if (!botao) return;
    this.fechar();
    botao.focus();
  }

  private botaoAberto(): HTMLElement | null {
    const campo = this.aberto();
    return campo ? this.host.nativeElement.querySelector(`.filtro-btn[data-campo="${campo}"]`) : null;
  }
}
