import { ChangeDetectionStrategy, Component, computed, inject, input, type OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  dataISO,
  faltandoNoResultado,
  nomeCurto,
  STATUS_EXECUCAO,
  temObservacao,
  type Caso,
  type Execucao,
  type StatusExecucao,
} from '@dominio';
import { ExecucoesService } from '../../aplicacao/execucoes.service';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { AvisosService } from '../../core/avisos.service';
import { ModaisService, type PreenchimentoResultado } from '../../core/modais.service';
import { DialogoComponent } from '../../ui/dialogo.component';
import { VISUAL_EXECUCAO } from '../../ui/status-visual';
import { VisaoCasosService } from '../casos/visao-casos.service';
import { EstadoGravacao } from './estado-gravacao';

/** Resultado de um tester em um caso: adicionar tester ou editar o resultado. */
@Component({
  selector: 'app-modal-execucao',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogoComponent, ReactiveFormsModule],
  template: `
    <app-dialogo [titulo]="execucao() ? 'Editar resultado' : 'Adicionar tester'" (fechar)="modais.fechar()">
      <form [formGroup]="form" [class.gravando]="estado.gravando()" novalidate (ngSubmit)="salvar()">
        <p class="modal-contexto"><strong>{{ caso().titulo }}</strong> · {{ caso().modulo }}</p>

        <div class="campos">
          <label class="campo campo-full">
            <span>Tester *</span>
            <select formControlName="tester" [attr.autofocus]="execucao() ? null : ''">
              @if (execucao(); as e) {
                <option [ngValue]="e.tester.id">{{ e.tester.nome }} — {{ e.tester.areaOuPadrao }}</option>
              } @else if (livres().length) {
                <option [ngValue]="null">— Escolha o tester —</option>
                @for (t of livres(); track t.id) {
                  <option [ngValue]="t.id">{{ t.nome }} — {{ t.areaOuPadrao }}</option>
                }
              } @else {
                <option [ngValue]="null">Todos os testers já estão nesse caso</option>
              }
            </select>
          </label>
          <fieldset class="campo campo-full">
            <span>Resultado *</span>
            <div class="segmentado">
              @for (s of statusOpcoes; track s.valor) {
                <label>
                  <input
                    type="radio"
                    formControlName="status"
                    [value]="s.valor"
                    [attr.data-status]="s.valor"
                    [attr.autofocus]="execucao()?.status === s.valor ? '' : null"
                  /><span>{{ s.rotulo }}</span>
                </label>
              }
            </div>
          </fieldset>
          <label class="campo">
            <span>Data</span>
            <input type="date" formControlName="data" />
          </label>
          <label class="campo campo-full">
            <span>Observação</span>
            <textarea formControlName="observacoes" rows="3" placeholder="Deixe em branco para “Sem observações.”"></textarea>
          </label>
        </div>
        @if (estado.erro()) {
          <p class="erro-form">{{ estado.erro() }}</p>
        }

        <div class="modal-acoes">
          @if (execucao()) {
            <button type="button" class="btn-perigo" (click)="remover()">Remover do caso</button>
          }
          <button type="button" class="btn-sec" (click)="modais.fechar()">Cancelar</button>
          <button type="submit" class="btn-primario btn-confirmar">Salvar</button>
        </div>
      </form>
    </app-dialogo>
  `,
})
export class ModalExecucaoComponent implements OnInit {
  readonly caso = input.required<Caso>();
  /** null = adicionar um tester ao caso. */
  readonly execucao = input.required<Execucao | null>();
  readonly preencher = input<PreenchimentoResultado>();

  private readonly execucoes = inject(ExecucoesService);
  private readonly store = inject(RelatorioStore);
  private readonly avisos = inject(AvisosService);
  private readonly visaoCasos = inject(VisaoCasosService);
  protected readonly modais = inject(ModaisService);
  protected readonly estado = new EstadoGravacao();
  protected readonly statusOpcoes = STATUS_EXECUCAO.map((s) => ({ valor: s, rotulo: VISUAL_EXECUCAO[s].rotulo }));

  /** Testers que ainda não estão no caso. */
  protected readonly livres = computed(() =>
    this.store.relatorio().testers.filter((t) => !this.caso().temTester(t.id)),
  );

  protected readonly form = inject(FormBuilder).group({
    tester: [null as number | null],
    status: [null as StatusExecucao | null],
    data: [dataISO()],
    observacoes: [''],
  });

  ngOnInit(): void {
    const e = this.execucao();
    if (e) {
      this.form.patchValue({
        tester: e.tester.id,
        status: e.status,
        data: e.data,
        observacoes: temObservacao(e.observacoes) ? e.observacoes : '',
      });
      this.form.controls.tester.disable();
      return;
    }
    const p = this.preencher();
    if (!p) return;
    if (this.caso().temTester(p.testerId)) {
      this.estado.erro.set('Essa pessoa já está nesse caso. Edite o resultado dela na lista do caso.');
    } else {
      this.form.patchValue({ tester: p.testerId, status: p.status, data: p.data || dataISO(), observacoes: p.observacoes });
    }
  }

  protected async salvar(): Promise<void> {
    const v = this.form.getRawValue();
    if (!this.estado.exigir(faltandoNoResultado({ testerId: v.tester, status: v.status }))) return;
    const resultado = { status: v.status!, data: v.data ?? '', observacoes: v.observacoes ?? '' };
    const e = this.execucao();
    const caso = this.caso();
    const nome = e ? e.tester.nome : (this.store.relatorio().testerPorId(v.tester!)?.nome ?? '');

    const ok = await this.estado.executar(() =>
      e
        ? this.execucoes.editar(e.id, resultado)
        : this.execucoes.adicionar({ ...resultado, casoId: caso.id, testerId: v.tester! }),
    );
    if (!ok) return;
    this.visaoCasos.alternarDetalhe(caso.id, true);
    this.modais.fechar();
    this.avisos.mostrar(`Resultado de ${nomeCurto(nome)} salvo.`);
  }

  protected async remover(): Promise<void> {
    const e = this.execucao();
    if (!e) return;
    if (!confirm(`Remover ${e.tester.nome} do caso “${e.caso.titulo}”?\nO resultado dessa pessoa nesse caso será apagado.`))
      return;
    if (await this.estado.executar(() => this.execucoes.remover(e.id))) {
      this.modais.fechar();
      this.avisos.mostrar(`${e.tester.nomeCurto} removido do caso.`);
    }
  }
}
