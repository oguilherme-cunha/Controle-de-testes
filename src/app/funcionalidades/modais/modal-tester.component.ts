import { ChangeDetectionStrategy, Component, inject, input, type OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { faltandoNoTester, type Tester } from '@dominio';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { TestersService } from '../../aplicacao/testers.service';
import { AvisosService } from '../../core/avisos.service';
import { ModaisService } from '../../core/modais.service';
import { DialogoComponent } from '../../ui/dialogo.component';
import { EstadoGravacao } from './estado-gravacao';

@Component({
  selector: 'app-modal-tester',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogoComponent, ReactiveFormsModule],
  template: `
    <app-dialogo [titulo]="tester() ? 'Editar tester' : 'Novo tester'" [pequeno]="true" (fechar)="modais.fechar()">
      <form [formGroup]="form" [class.gravando]="estado.gravando()" novalidate (ngSubmit)="salvar()">
        <div class="campos campos-1">
          <label class="campo">
            <span>Nome completo *</span>
            <input formControlName="nome" autocomplete="off" autofocus />
          </label>
          <label class="campo">
            <span>Usuário do Protheus</span>
            <input formControlName="usuario" autocomplete="off" />
          </label>
          <label class="campo">
            <span>Área *</span>
            <input formControlName="area" list="lstAreas" autocomplete="off" />
          </label>
        </div>
        <datalist id="lstAreas">
          @for (a of store.relatorio().areas; track a) {
            <option [value]="a"></option>
          }
        </datalist>

        @if (tester() && !tester()!.podeSerExcluido) {
          <p class="dica">Quem já tem testes realizados não pode ser excluído.</p>
        }
        @if (estado.erro()) {
          <p class="erro-form">{{ estado.erro() }}</p>
        }
        <div class="modal-acoes">
          @if (tester()?.podeSerExcluido) {
            <button type="button" class="btn-perigo" (click)="excluir()">Excluir</button>
          }
          <button type="button" class="btn-sec" (click)="modais.fechar()">Cancelar</button>
          <button type="submit" class="btn-primario btn-confirmar">{{ tester() ? 'Salvar alterações' : 'Adicionar' }}</button>
        </div>
      </form>
    </app-dialogo>
  `,
})
export class ModalTesterComponent implements OnInit {
  /** null = novo tester. */
  readonly tester = input.required<Tester | null>();

  private readonly testers = inject(TestersService);
  private readonly avisos = inject(AvisosService);
  protected readonly store = inject(RelatorioStore);
  protected readonly modais = inject(ModaisService);
  protected readonly estado = new EstadoGravacao();

  protected readonly form = inject(FormBuilder).nonNullable.group({ nome: '', usuario: '', area: '' });

  ngOnInit(): void {
    const t = this.tester();
    if (t) this.form.setValue({ nome: t.nome, usuario: t.usuario, area: t.area });
  }

  protected async salvar(): Promise<void> {
    const dados = this.form.getRawValue();
    if (!this.estado.exigir(faltandoNoTester(dados))) return;
    const t = this.tester();
    if (this.store.relatorio().testerComNome(dados.nome, t?.id)) {
      this.estado.erro.set('Já existe um tester com esse nome.');
      return;
    }
    if (await this.estado.executar(() => this.testers.salvar(t?.id ?? null, dados))) {
      this.modais.fechar();
      this.avisos.mostrar(`${dados.nome.trim()} ${t ? 'atualizado' : 'adicionado'}.`);
    }
  }

  protected async excluir(): Promise<void> {
    const t = this.tester();
    if (!t) return;
    const n = t.execucoes.length;
    const aviso = n ? `\n\nAs ${n} atribuições pendentes dessa pessoa também serão removidas.` : '';
    if (!confirm(`Excluir ${t.nome}?${aviso}`)) return;
    if (await this.estado.executar(() => this.testers.excluir(t.id))) {
      this.modais.fechar();
      this.avisos.mostrar(`${t.nome} excluído.`);
    }
  }
}
