import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { Autenticacao } from '../../core/autenticacao';
import { ModaisService } from '../../core/modais.service';
import { BadgeComponent } from '../../ui/badge.component';
import { BarraProgressoComponent } from '../../ui/barra-progresso.component';
import { ChipsFiltroComponent } from '../../ui/filtros/chips-filtro.component';
import { FiltrosComponent } from '../../ui/filtros/filtros.component';
import { VISUAL_TESTER } from '../../ui/status-visual';
import { VisaoCasosService } from '../casos/visao-casos.service';
import { VisaoTestersService } from './visao-testers.service';

@Component({
  selector: 'app-aba-testers',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, BarraProgressoComponent, ChipsFiltroComponent, FiltrosComponent],
  template: `
    <div class="filtros">
      <input
        type="search"
        class="busca"
        placeholder="Buscar pessoa…"
        aria-label="Buscar testers"
        [value]="visao.filtros.busca()"
        (input)="visao.filtros.busca.set($any($event.target).value)"
      />
      <app-filtros [estado]="visao.filtros" [itens]="todos()" />
      @if (podeEditar()) {
        <button type="button" class="btn-primario empurra" (click)="modais.tester()">+ Novo tester</button>
      }
    </div>

    <div class="filtros-ativos">
      <app-chips-filtro [estado]="visao.filtros" />
      <span class="contagem">{{ contagem() }}</span>
    </div>

    <div class="tabela-wrap">
      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>Usuário</th>
            <th>Área</th>
            <th>Status</th>
            <th class="col-barra">Progresso</th>
            <th>Resultados</th>
            @if (podeEditar()) {
              <th class="col-acoes"><span class="sr-only">Ações</span></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (t of filtrados(); track t.id) {
            @let n = t.execucoes.length;
            <tr>
              <td>
                @if (n) {
                  <button
                    type="button"
                    class="link-area"
                    title="Ver os casos dessa pessoa"
                    (click)="visaoCasos.verSomente('tester', t.nome)"
                  >
                    {{ t.nome }}
                  </button>
                } @else {
                  {{ t.nome }}
                }
              </td>
              <td>{{ t.usuario || '—' }}</td>
              <td>{{ t.areaOuPadrao }}</td>
              <td><app-badge [status]="visual[t.status]" /></td>
              <td class="col-barra">
                @if (n) {
                  <app-barra-progresso [contagem]="t.contagem" [total]="n" />
                  <small>{{ t.concluidas }} de {{ n }} testado{{ n > 1 ? 's' : '' }}</small>
                } @else {
                  <small>—</small>
                }
              </td>
              <td class="resultados">
                <span style="--c: var(--aprovado)" title="Aprovados">✓ {{ t.contagem.aprovado }}</span>
                <span style="--c: var(--reprovado)" title="Reprovados">✕ {{ t.contagem.reprovado }}</span>
              </td>
              @if (podeEditar()) {
                <td class="col-acoes">
                  <button
                    type="button"
                    class="btn-editar"
                    title="Atribuir casos"
                    [attr.aria-label]="'Atribuir casos a ' + t.nome"
                    (click)="modais.atribuir(t)"
                  >
                    ＋
                  </button>
                  <button
                    type="button"
                    class="btn-editar"
                    title="Editar tester"
                    [attr.aria-label]="'Editar ' + t.nome"
                    (click)="modais.tester(t)"
                  >
                    ✎
                  </button>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (erro(); as e) {
      <p class="vazio">Não foi possível carregar os dados: {{ e }}</p>
    } @else if (!carregando() && !filtrados().length) {
      <p class="vazio">Nenhum tester encontrado.</p>
    }
  `,
})
export class AbaTestersComponent {
  private readonly store = inject(RelatorioStore);
  private readonly auth = inject(Autenticacao);
  protected readonly visao = inject(VisaoTestersService);
  protected readonly visaoCasos = inject(VisaoCasosService);
  protected readonly modais = inject(ModaisService);
  protected readonly visual = VISUAL_TESTER;

  protected readonly podeEditar = this.auth.podeEditar;
  protected readonly carregando = this.store.carregando;
  protected readonly erro = this.store.erro;
  protected readonly todos = computed(() => this.store.relatorio().testers);
  protected readonly filtrados = computed(() => this.visao.filtros.filtrar(this.todos()));

  protected readonly contagem = computed(() => {
    if (this.carregando() && !this.todos().length) return 'Carregando…';
    const n = this.todos().length;
    const f = this.filtrados().length;
    return f === n ? `${n} testers` : `${f} de ${n} testers (filtrados)`;
  });
}
