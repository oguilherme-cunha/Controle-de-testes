import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RelatorioStore } from './aplicacao/relatorio.store';
import { Autenticacao } from './core/autenticacao';
import { AvisosService } from './core/avisos.service';
import { NavegacaoService, type Aba } from './core/navegacao.service';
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

  protected readonly numCasos = computed(() => this.store.relatorio().casos.length);
  protected readonly numTesters = computed(() => this.store.relatorio().testers.length);

  constructor() {
    inject(TemaService); // aplica o tema salvo
    void inject(Autenticacao).iniciar();
    void this.store.iniciar();
  }

  /** Setas ← → alternam entre as abas. */
  protected trocarAbaPeloTeclado(evento: KeyboardEvent, abas: HTMLElement): void {
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return;
    const proxima: Aba = this.navegacao.aba() === 'casos' ? 'testers' : 'casos';
    this.navegacao.irPara(proxima);
    abas.querySelector<HTMLElement>(`[data-aba="${proxima}"]`)?.focus();
  }
}
