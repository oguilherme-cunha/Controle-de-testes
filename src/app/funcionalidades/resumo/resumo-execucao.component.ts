import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { percentual, STATUS_EXECUCAO, STATUS_TESTER, type StatusTester } from '@dominio';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { BarraProgressoComponent } from '../../ui/barra-progresso.component';
import { VISUAL_EXECUCAO, VISUAL_TESTER } from '../../ui/status-visual';
import { VisaoCasosService } from '../casos/visao-casos.service';
import { VisaoTestersService } from '../testers/visao-testers.service';

@Component({
  selector: 'app-resumo-execucao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BarraProgressoComponent],
  host: { class: 'card' },
  template: `
    <h2>Resumo da execução</h2>
    <div class="resumo">
      <div class="grafico">
        <div class="donut" [style.background]="donut()">
          <span>{{ taxa() }}%</span><small>aprovação</small>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><strong>{{ relatorio().casos.length }}</strong><span>Casos</span></div>
        @for (k of kpis(); track k.status) {
          <div class="kpi" [style.--c]="k.cor"><strong>{{ k.quantidade }}</strong><span>{{ k.rotulo }}</span></div>
        }
      </div>
    </div>

    @if (relatorio().testers.length) {
      <p class="resumo-testers">
        <strong>{{ relatorio().testers.length }} testers:</strong>
        @for (t of testersPorStatus(); track t.status) {
          <button type="button" class="link-status" (click)="visaoTesters.verStatus(t.status)">
            <i class="ponto" [style.background]="t.cor"></i>{{ t.texto }}
          </button>
        }
      </p>
    }

    <h3 class="sub">Por área</h3>
    <p class="dica-sub">Testes feitos pelas pessoas de cada área. Casos sem tester aparecem em “Sem área”.</p>
    <div class="tabela-wrap">
      <table class="tabela-areas">
        <thead>
          <tr>
            <th>Área</th>
            <th>Testes</th>
            <th>Aprovado</th>
            <th>Reprovado</th>
            <th>Pendente</th>
            <th class="col-barra">Progresso</th>
          </tr>
        </thead>
        <tbody>
          @for (a of relatorio().porArea; track a.area) {
            <tr>
              <td>
                <button type="button" class="link-area" (click)="visaoCasos.verSomente('area', a.area)">{{ a.area }}</button>
              </td>
              <td><strong>{{ a.total }}</strong></td>
              <td>{{ a.contagem.aprovado }}</td>
              <td>{{ a.contagem.reprovado }}</td>
              <td>{{ a.contagem.pendente }}</td>
              <td class="col-barra">
                <app-barra-progresso [contagem]="a.contagem" [total]="a.total" />
                <small>{{ arredondar(a.contagem.aprovado, a.total) }}% aprovado</small>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class ResumoExecucaoComponent {
  private readonly store = inject(RelatorioStore);
  protected readonly visaoCasos = inject(VisaoCasosService);
  protected readonly visaoTesters = inject(VisaoTestersService);

  protected readonly relatorio = this.store.relatorio;
  private readonly contagem = computed(() => this.relatorio().contagemCasos);

  protected readonly taxa = computed(() =>
    Math.round(percentual(this.contagem().aprovado, this.relatorio().casos.length)),
  );

  /** Gráfico de rosca feito com conic-gradient. */
  protected readonly donut = computed(() => {
    const total = this.relatorio().casos.length;
    let acumulado = 0;
    const fatias = STATUS_EXECUCAO.filter((s) => this.contagem()[s] > 0).map((s) => {
      const inicio = acumulado;
      acumulado += percentual(this.contagem()[s], total);
      return `${VISUAL_EXECUCAO[s].cor} ${inicio}% ${acumulado}%`;
    });
    return fatias.length ? `conic-gradient(${fatias.join(',')})` : 'var(--border)';
  });

  protected readonly kpis = computed(() =>
    STATUS_EXECUCAO.map((s) => ({ status: s, quantidade: this.contagem()[s], ...VISUAL_EXECUCAO[s] })),
  );

  protected readonly testersPorStatus = computed(() => {
    const qtd = this.relatorio().testersPorStatus;
    return STATUS_TESTER.filter((s) => qtd[s] > 0).map((s: StatusTester) => {
      const v = VISUAL_TESTER[s];
      return { status: s, cor: v.cor, texto: `${qtd[s]} ${qtd[s] > 1 ? v.varios : v.um}` };
    });
  });

  protected arredondar(parte: number, total: number): number {
    return Math.round(percentual(parte, total));
  }
}
