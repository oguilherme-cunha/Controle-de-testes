import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { RelatorioStore } from './aplicacao/relatorio.store';
import { Autenticacao } from './core/autenticacao';
import { AvisosService } from './core/avisos.service';
import { NavegacaoService, type Aba } from './core/navegacao.service';
import { AbaHistoricoComponent } from './funcionalidades/historico/aba-historico.component';
import { TemaService } from './core/tema.service';
import { AbaCasosComponent } from './funcionalidades/casos/aba-casos.component';
import { CabecalhoComponent } from './funcionalidades/cabecalho/cabecalho.component';
import { ModaisComponent } from './funcionalidades/modais/modais.component';
import { InformacoesGeraisComponent } from './funcionalidades/resumo/informacoes-gerais.component';
import { ResumoExecucaoComponent } from './funcionalidades/resumo/resumo-execucao.component';
import { AbaTestersComponent } from './funcionalidades/testers/aba-testers.component';
import { PROJETO } from './projeto';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AbaCasosComponent,
    AbaHistoricoComponent,
    AbaTestersComponent,
    CabecalhoComponent,
    InformacoesGeraisComponent,
    ModaisComponent,
    ResumoExecucaoComponent,
  ],
  templateUrl: './app.html',
})
export class App {
  private readonly store = inject(RelatorioStore);
  protected readonly navegacao = inject(NavegacaoService);
  protected readonly avisos = inject(AvisosService);
  protected readonly projeto = PROJETO;
  private readonly auth = inject(Autenticacao);
  /** A aba Histórico só existe para editores. */
  protected readonly podeEditar = this.auth.podeEditar;
  private readonly abasVisiveis = computed<Aba[]>(() =>
    this.podeEditar() ? ['casos', 'testers', 'historico'] : ['casos', 'testers'],
  );

  protected readonly numCasos = computed(() => this.store.relatorio().casos.length);
  protected readonly numTesters = computed(() => this.store.relatorio().testers.length);

  constructor() {
    inject(TemaService); // aplica o tema salvo
    void this.auth.iniciar();
    void this.store.iniciar();

    // quem sai (ou não é editor) e estava no Histórico volta para Casos
    effect(() => {
      if (this.auth.pronta() && !this.abasVisiveis().includes(this.navegacao.aba())) this.navegacao.irPara('casos');
    });
  }

  /** Setas ← → alternam entre as abas. */
  protected trocarAbaPeloTeclado(evento: KeyboardEvent, abas: HTMLElement): void {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    const visiveis = this.abasVisiveis();
    const passo = evento.key === 'ArrowRight' ? 1 : -1;
    const atual = Math.max(visiveis.indexOf(this.navegacao.aba()), 0);
    const proxima = visiveis[(atual + passo + visiveis.length) % visiveis.length]!;
    this.navegacao.irPara(proxima);
    abas.querySelector<HTMLElement>(`[data-aba="${proxima}"]`)?.focus();
  }
}
