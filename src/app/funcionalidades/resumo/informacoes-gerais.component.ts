import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { paraBR } from '@dominio';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { Autenticacao } from '../../core/autenticacao';
import { ModaisService } from '../../core/modais.service';

/** Dados do período atual (código, ambiente, responsável, objetivo) e as datas dos testes. */
@Component({
  selector: 'app-informacoes-gerais',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card' },
  template: `
    <div class="card-titulo">
      <h2>Informações gerais</h2>
      @if (podeEditar() && !store.erro()) {
        <div class="card-acoes">
          @if (periodo()) {
            <button type="button" class="btn-sec btn-mini" (click)="modais.editarPeriodo()">Editar período</button>
          }
          <button type="button" class="btn-primario btn-mini" (click)="modais.novoPeriodo()">+ Novo período</button>
        </div>
      }
    </div>
    @if (periodo(); as p) {
      <dl class="info">
        <div><dt>Código</dt><dd>{{ p.codigo }}</dd></div>
        <div><dt>Ambiente</dt><dd>{{ p.ambiente || '—' }}</dd></div>
        <div><dt>Responsável</dt><dd>{{ p.responsavel }}</dd></div>
        <div><dt>Período</dt><dd>{{ datas() }}</dd></div>
      </dl>
      @if (p.objetivo) {
        <p class="objetivo">Objetivo: {{ p.objetivo }}</p>
      }
    } @else if (!store.carregando()) {
      <p class="objetivo">Nenhum período de testes cadastrado.</p>
    }
  `,
})
export class InformacoesGeraisComponent {
  protected readonly store = inject(RelatorioStore);
  protected readonly modais = inject(ModaisService);
  protected readonly podeEditar = inject(Autenticacao).podeEditar;

  protected readonly periodo = computed(() => this.store.relatorio().periodo);

  /**
   * As datas definidas no período. Períodos antigos, sem datas, mostram
   * da data mais antiga à mais recente dos resultados.
   */
  protected readonly datas = computed(() => {
    const r = this.store.relatorio();
    const definidas = r.periodo?.dataInicio && r.periodo.dataFim;
    const inicio = definidas ? r.periodo!.dataInicio : r.intervaloDatas?.inicio;
    const fim = definidas ? r.periodo!.dataFim : r.intervaloDatas?.fim;
    if (!inicio || !fim) return '—';
    return inicio === fim ? paraBR(inicio) : `${paraBR(inicio)} a ${paraBR(fim)}`;
  });
}
