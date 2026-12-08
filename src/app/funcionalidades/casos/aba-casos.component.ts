import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal } from '@angular/core';
import { paraBR, type Caso } from '@dominio';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { Autenticacao } from '../../core/autenticacao';
import { ModaisService } from '../../core/modais.service';
import { BadgeComponent } from '../../ui/badge.component';
import { ChipsFiltroComponent } from '../../ui/filtros/chips-filtro.component';
import { FiltrosComponent } from '../../ui/filtros/filtros.component';
import { PaginacaoComponent } from '../../ui/paginacao.component';
import { VISUAL_EXECUCAO } from '../../ui/status-visual';
import { VisaoCasosService } from './visao-casos.service';

const POR_PAGINA = 10;

@Component({
  selector: 'app-aba-casos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, ChipsFiltroComponent, FiltrosComponent, PaginacaoComponent],
  host: {
    '(window:beforeprint)': 'imprimindo.set(true)',
    '(window:afterprint)': 'imprimindo.set(false)',
  },
  templateUrl: './aba-casos.component.html',
})
export class AbaCasosComponent {
  private readonly store = inject(RelatorioStore);
  private readonly auth = inject(Autenticacao);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly visao = inject(VisaoCasosService);
  protected readonly modais = inject(ModaisService);

  protected readonly porPagina = POR_PAGINA;
  protected readonly visual = VISUAL_EXECUCAO;
  protected readonly paraBR = paraBR;
  /** Na impressão, mostra todos os casos filtrados (sem paginar). */
  protected readonly imprimindo = signal(false);

  protected readonly podeEditar = this.auth.podeEditar;
  protected readonly carregando = this.store.carregando;
  protected readonly erro = this.store.erro;
  protected readonly todos = computed(() => this.store.relatorio().casos);
  protected readonly filtrados = computed(() => this.visao.filtros.filtrar(this.todos()));

  protected readonly pagina = computed(() => {
    const paginas = Math.max(1, Math.ceil(this.filtrados().length / POR_PAGINA));
    return Math.min(Math.max(1, this.visao.pagina()), paginas);
  });

  protected readonly visiveis = computed(() => {
    if (this.imprimindo()) return this.filtrados();
    const inicio = (this.pagina() - 1) * POR_PAGINA;
    return this.filtrados().slice(inicio, inicio + POR_PAGINA);
  });

  protected readonly contagem = computed(() => {
    if (this.carregando() && !this.todos().length) return 'Carregando…';
    const n = this.todos().length;
    const f = this.filtrados().length;
    return f === n ? `${n} casos` : `${f} de ${n} casos (filtrados)`;
  });

  /** Até dois nomes curtos; o resto vira "+N". */
  protected testers(c: Caso): { nomes: string; mais: number; todos: string } {
    const execs = c.execucoes;
    return {
      nomes: execs.slice(0, 2).map((e) => e.tester.nomeCurto).join(', '),
      mais: Math.max(0, execs.length - 2),
      todos: execs.map((e) => e.tester.nome).join(', '),
    };
  }

  protected mudarPagina(n: number): void {
    this.visao.pagina.set(n);
    const secao = this.host.nativeElement.closest('section');
    if (secao && secao.getBoundingClientRect().top < 0) secao.scrollIntoView({ behavior: 'smooth' });
  }
}
