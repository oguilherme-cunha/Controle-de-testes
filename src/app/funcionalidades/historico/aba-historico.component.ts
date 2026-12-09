import { ChangeDetectionStrategy, Component, effect, inject, input, untracked } from '@angular/core';
import {
  mudancas,
  ROTULO_ACAO,
  ROTULO_TABELA,
  TABELAS_HISTORICO,
  type EntradaHistorico,
  type TabelaHistorico,
} from '@dominio';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { VisaoHistorico } from './visao-historico.service';

const FORMATO_DATA_HORA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Quem mudou o quê e quando, do mais recente ao mais antigo (só editores veem a aba). */
@Component({
  selector: 'app-aba-historico',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [VisaoHistorico],
  template: `
    <div class="filtros">
      <div class="hist-filtro" role="group" aria-label="Filtrar por tipo">
        <button type="button" [attr.aria-pressed]="visao.tabela() === null" (click)="visao.filtrar(null)">Tudo</button>
        @for (t of tabelas; track t) {
          <button type="button" [attr.aria-pressed]="visao.tabela() === t" (click)="visao.filtrar(t)">
            {{ plural[t] }}
          </button>
        }
      </div>
      <button type="button" class="btn-sec btn-mini empurra" [disabled]="visao.carregando()" (click)="visao.recarregar()">
        Atualizar
      </button>
    </div>

    @if (visao.erro(); as erro) {
      <p class="erro-form">{{ erro }}</p>
    }

    <ol class="historico">
      @for (e of visao.entradas(); track e.id) {
        <li class="hist-item">
          <div class="hist-topo">
            <span class="hist-acao" [attr.data-acao]="e.acao">{{ rotuloAcao[e.acao] }}</span>
            <span class="hist-tipo">{{ rotuloTabela[e.tabela] }}</span>
            <strong class="hist-desc">{{ e.descricao || '#' + e.registroId }}</strong>
            <time class="hist-quando" [attr.datetime]="e.em">{{ quando(e) }}</time>
          </div>
          <p class="hist-quem">por {{ e.usuario }}</p>
          @let lista = mudancasDe(e);
          @if (lista.length) {
            <ul class="hist-mudancas">
              @for (m of lista; track m.campo) {
                <li>
                  <span class="hist-campo">{{ m.campo }}:</span>
                  @if (e.acao === 'alterou') {
                    <del>{{ m.de || 'vazio' }}</del> → <ins>{{ m.para || 'vazio' }}</ins>
                  } @else {
                    {{ m.para || m.de }}
                  }
                </li>
              }
            </ul>
          }
        </li>
      } @empty {
        @if (!visao.carregando() && !visao.erro()) {
          <li class="vazio">Nenhuma alteração registrada{{ visao.tabela() ? ' nesse tipo' : '' }}.</li>
        }
      }
    </ol>

    @if (visao.carregando()) {
      <p class="vazio">Carregando…</p>
    } @else if (visao.proximo() !== null) {
      <div class="hist-mais">
        <button type="button" class="btn-sec" (click)="visao.carregarMais()">Carregar mais</button>
      </div>
    }
  `,
})
export class AbaHistoricoComponent {
  /** A aba está visível: carrega ao abrir e depois de cada alteração no relatório. */
  readonly ativa = input(false);

  protected readonly visao = inject(VisaoHistorico);
  private readonly store = inject(RelatorioStore);

  protected readonly tabelas = TABELAS_HISTORICO;
  protected readonly rotuloAcao = ROTULO_ACAO;
  protected readonly rotuloTabela = ROTULO_TABELA;
  protected readonly plural: Record<TabelaHistorico, string> = {
    casos: 'Casos',
    testers: 'Testers',
    execucoes: 'Resultados',
    periodos: 'Períodos',
  };

  constructor() {
    effect(() => {
      this.store.relatorio(); // toda gravação recarrega o relatório
      if (this.ativa()) untracked(() => void this.visao.recarregar());
    });
  }

  protected mudancasDe = mudancas;

  protected quando(e: EntradaHistorico): string {
    const data = new Date(e.em);
    return Number.isNaN(data.getTime()) ? e.em : FORMATO_DATA_HORA.format(data);
  }
}
