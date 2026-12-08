import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { chave, compararPtBR, type Tester } from '@dominio';
import { ExecucoesService } from '../../aplicacao/execucoes.service';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { AvisosService } from '../../core/avisos.service';
import { ModaisService } from '../../core/modais.service';
import { DialogoComponent } from '../../ui/dialogo.component';
import { VISUAL_EXECUCAO } from '../../ui/status-visual';
import { EstadoGravacao } from './estado-gravacao';

/** Marca vários casos para um tester de uma vez (ficam pendentes). */
@Component({
  selector: 'app-modal-atribuir',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogoComponent],
  template: `
    <app-dialogo [titulo]="'Atribuir casos a ' + tester().nomeCurto" (fechar)="modais.fechar()">
      <form [class.gravando]="estado.gravando()" novalidate (submit)="$event.preventDefault(); atribuir()">
        <p class="modal-contexto">Os casos marcados ficam <strong>pendentes</strong> para essa pessoa até ela testar.</p>
        <input
          type="search"
          class="busca busca-modal"
          placeholder="Buscar funcionalidade ou módulo…"
          aria-label="Buscar casos"
          autofocus
          [value]="busca()"
          (input)="busca.set($any($event.target).value)"
          (keydown.enter)="$event.preventDefault()"
        />
        <div class="lista-atribuir">
          @for (c of lista(); track c.id) {
            @let ja = c.temTester(tester().id);
            <label class="pop-op" [class.zerado]="ja">
              <input
                type="checkbox"
                [checked]="ja || marcados().has(c.id)"
                [disabled]="ja"
                (change)="marcar(c.id, $any($event.target).checked)"
              />
              <i class="ponto" [style.background]="visual[c.status].cor" [title]="visual[c.status].rotulo"></i>
              <span class="pop-nome">{{ c.titulo }} <small class="apagado">· {{ c.modulo }}</small></span>
              @if (ja) {
                <span class="pop-num">já atribuído</span>
              }
            </label>
          } @empty {
            <p class="pop-vazio">Nenhum caso encontrado.</p>
          }
        </div>
        @if (estado.erro()) {
          <p class="erro-form">{{ estado.erro() }}</p>
        }
        <div class="modal-acoes">
          <span class="contagem empurra-esq">
            @if (marcados().size; as n) {
              {{ n }} selecionado{{ n > 1 ? 's' : '' }}
            }
          </span>
          <button type="button" class="btn-sec" (click)="modais.fechar()">Cancelar</button>
          <button type="submit" class="btn-primario btn-confirmar">Atribuir</button>
        </div>
      </form>
    </app-dialogo>
  `,
})
export class ModalAtribuirComponent {
  readonly tester = input.required<Tester>();

  private readonly execucoes = inject(ExecucoesService);
  private readonly store = inject(RelatorioStore);
  private readonly avisos = inject(AvisosService);
  protected readonly modais = inject(ModaisService);
  protected readonly estado = new EstadoGravacao();
  protected readonly visual = VISUAL_EXECUCAO;

  protected readonly busca = signal('');
  protected readonly marcados = signal<ReadonlySet<number>>(new Set());

  /** Casos por módulo e funcionalidade, filtrados pela busca. */
  protected readonly lista = computed(() => {
    const termo = chave(this.busca());
    return [...this.store.relatorio().casos]
      .sort((a, b) => compararPtBR(a.modulo, b.modulo) || compararPtBR(a.titulo, b.titulo))
      .filter((c) => !termo || `${c.titulo} ${c.modulo}`.toLowerCase().includes(termo));
  });

  protected marcar(id: number, marcar: boolean): void {
    const novo = new Set(this.marcados());
    if (marcar) novo.add(id);
    else novo.delete(id);
    this.marcados.set(novo);
  }

  protected async atribuir(): Promise<void> {
    const ids = [...this.marcados()];
    if (!ids.length) {
      this.estado.erro.set('Marque pelo menos um caso.');
      return;
    }
    const t = this.tester();
    if (await this.estado.executar(() => this.execucoes.atribuir(t.id, ids))) {
      this.modais.fechar();
      const n = ids.length;
      this.avisos.mostrar(`${n} caso${n > 1 ? 's' : ''} atribuído${n > 1 ? 's' : ''} a ${t.nomeCurto}.`);
    }
  }
}
