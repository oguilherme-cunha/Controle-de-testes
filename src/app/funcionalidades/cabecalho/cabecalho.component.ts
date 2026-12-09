import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AvisosService } from '../../core/avisos.service';
import { Autenticacao } from '../../core/autenticacao';
import { ModaisService } from '../../core/modais.service';
import { TemaService } from '../../core/tema.service';
import { RelatorioStore } from '../../aplicacao/relatorio.store';

@Component({
  selector: 'app-cabecalho',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'topo' },
  template: `
    <div class="container topo-inner">
      <div>
        <p class="eyebrow">{{ nomeProjeto() }}</p>
        <h1>Relatório de Testes</h1>
      </div>
      <div class="acoes">
        @if (auth.usuario(); as usuario) {
          <div class="usuario-logado">
            <span>{{ usuario.email }}{{ auth.ehEditor() ? '' : ' (sem permissão de edição)' }}</span>
            <button type="button" class="btn" (click)="sair()">Sair</button>
          </div>
        } @else if (auth.pronta()) {
          <button type="button" class="btn" (click)="modais.login()">Entrar</button>
        }
        <label class="switch" title="Alternar tema escuro">
          <input
            type="checkbox"
            role="switch"
            aria-label="Tema escuro"
            [checked]="tema.tema() === 'dark'"
            (change)="tema.alternar($any($event.target).checked)"
          />
          <span class="switch-trilho"><span class="switch-bola"></span></span>
        </label>
      </div>
    </div>
  `,
})
export class CabecalhoComponent {
  protected readonly auth = inject(Autenticacao);
  protected readonly modais = inject(ModaisService);
  protected readonly tema = inject(TemaService);
  private readonly avisos = inject(AvisosService);
  private readonly store = inject(RelatorioStore);
  protected readonly nomeProjeto = computed(() => this.store.relatorio().periodo?.nome ?? '');

  protected async sair(): Promise<void> {
    await this.auth.sair();
    this.avisos.mostrar('Você saiu.');
  }
}
