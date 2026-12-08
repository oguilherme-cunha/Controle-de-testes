import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { paraBR } from '@dominio';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { PROJETO } from '../../projeto';

@Component({
  selector: 'app-informacoes-gerais',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card' },
  template: `
    <h2>Informações gerais</h2>
    <dl class="info">
      <div><dt>Ambiente</dt><dd>{{ projeto.ambiente }}</dd></div>
      <div><dt>Responsável</dt><dd>{{ projeto.responsavel }}</dd></div>
      <div><dt>Período</dt><dd>{{ periodo() }}</dd></div>
    </dl>
    <p class="objetivo">Objetivo: {{ projeto.objetivo }}</p>
  `,
})
export class InformacoesGeraisComponent {
  private readonly store = inject(RelatorioStore);
  protected readonly projeto = PROJETO;

  /** Vai da data mais antiga à mais recente dos resultados. */
  protected readonly periodo = computed(() => {
    const p = this.store.relatorio().periodo;
    if (!p) return '—';
    return p.inicio === p.fim ? paraBR(p.inicio) : `${paraBR(p.inicio)} a ${paraBR(p.fim)}`;
  });
}
