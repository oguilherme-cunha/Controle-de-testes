import { ChangeDetectionStrategy, Component, inject, input, type OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { faltandoNoPeriodo, limpar, problemaNasDatas } from '@dominio';
import { PeriodosService } from '../../aplicacao/periodos.service';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { AvisosService } from '../../core/avisos.service';
import { ModaisService } from '../../core/modais.service';
import { DialogoComponent } from '../../ui/dialogo.component';
import { EstadoGravacao } from './estado-gravacao';

/**
 * Edita o período atual ou abre um novo. O novo já vem com projeto,
 * ambiente e objetivo do atual; código, responsável e datas em branco.
 */
@Component({
  selector: 'app-modal-periodo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogoComponent, ReactiveFormsModule],
  template: `
    <app-dialogo [titulo]="novo ? 'Novo período de testes' : 'Editar período'" (fechar)="modais.fechar()">
      <form [formGroup]="form" [class.gravando]="estado.gravando()" novalidate (ngSubmit)="salvar()">
        @if (novo) {
          <p class="aviso-periodo">
            Os casos e os testers continuam. Os resultados do período atual ficam guardados e o novo começa com
            todos os resultados zerados.
          </p>
        }
        <div class="campos">
          <label class="campo">
            <span>Código *</span>
            <input formControlName="codigo" autocomplete="off" autofocus placeholder="Ex.: RT-2027-01" />
          </label>
          <label class="campo">
            <span>Responsável *</span>
            <input formControlName="responsavel" autocomplete="off" />
          </label>
          <label class="campo">
            <span>Início *</span>
            <input type="date" formControlName="dataInicio" />
          </label>
          <label class="campo">
            <span>Fim *</span>
            <input type="date" formControlName="dataFim" [min]="form.controls.dataInicio.value" />
          </label>
          <label class="campo">
            <span>Nome do projeto *</span>
            <input formControlName="nome" autocomplete="off" />
          </label>
          <label class="campo">
            <span>Ambiente</span>
            <input formControlName="ambiente" autocomplete="off" placeholder="Ex.: Homologação" />
          </label>
          <label class="campo campo-full">
            <span>Objetivo</span>
            <textarea formControlName="objetivo" rows="3"></textarea>
          </label>
          @if (novo) {
            <label class="campo-opcao campo-full">
              <input type="checkbox" formControlName="manterTesters" />
              <span>
                Manter os testers atribuídos
                <small>Cada caso continua com as mesmas pessoas, com o resultado voltando para Pendente.</small>
              </span>
            </label>
          }
        </div>

        @if (estado.erro()) {
          <p class="erro-form">{{ estado.erro() }}</p>
        }
        <div class="modal-acoes">
          <button type="button" class="btn-sec" (click)="modais.fechar()">Cancelar</button>
          <button type="submit" class="btn-primario btn-confirmar">{{ novo ? 'Abrir período' : 'Salvar alterações' }}</button>
        </div>
      </form>
    </app-dialogo>
  `,
})
export class ModalPeriodoComponent implements OnInit {
  readonly modo = input.required<'editar' | 'novo'>();

  private readonly periodos = inject(PeriodosService);
  private readonly store = inject(RelatorioStore);
  private readonly avisos = inject(AvisosService);
  protected readonly modais = inject(ModaisService);
  protected readonly estado = new EstadoGravacao();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    codigo: '',
    responsavel: '',
    dataInicio: '',
    dataFim: '',
    nome: '',
    ambiente: '',
    objetivo: '',
    manterTesters: true,
  });

  protected get novo(): boolean {
    return this.modo() === 'novo';
  }

  ngOnInit(): void {
    const atual = this.store.relatorio().periodo;
    if (!atual) return;
    const { nome, ambiente, objetivo } = atual;
    this.form.patchValue(this.novo ? { nome, ambiente, objetivo } : atual);
  }

  protected async salvar(): Promise<void> {
    const { manterTesters, ...campos } = this.form.getRawValue();
    if (!this.estado.exigir(faltandoNoPeriodo(campos))) return;
    const problema = problemaNasDatas(campos);
    if (problema) {
      this.estado.erro.set(problema);
      return;
    }
    const codigo = limpar(campos.codigo);

    if (this.novo) {
      const efeito = manterTesters
        ? 'Cada caso continua com os mesmos testers, com o resultado voltando para Pendente.'
        : 'O relatório vai começar sem resultados e sem testers atribuídos.';
      if (!confirm(`Abrir o período ${codigo}?\n\n${efeito}`)) return;
      if (await this.estado.executar(() => this.periodos.abrir({ ...campos, manterTesters }))) {
        this.modais.fechar();
        this.avisos.mostrar(`Período ${codigo} aberto.`);
      }
      return;
    }

    const atual = this.store.relatorio().periodo;
    if (!atual) {
      this.estado.erro.set('Não há período para editar. Recarregue a página.');
      return;
    }
    if (await this.estado.executar(() => this.periodos.editar(atual.id, campos))) {
      this.modais.fechar();
      this.avisos.mostrar('Período atualizado.');
    }
  }
}
