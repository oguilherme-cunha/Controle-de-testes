import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  type OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  dataISO,
  faltandoNoCaso,
  STATUS_EXECUCAO,
  type Caso,
  type StatusExecucao,
} from '@dominio';
import { CasosService } from '../../aplicacao/casos.service';
import { RelatorioStore } from '../../aplicacao/relatorio.store';
import { AvisosService } from '../../core/avisos.service';
import { ModaisService, type PreenchimentoResultado } from '../../core/modais.service';
import { DialogoComponent } from '../../ui/dialogo.component';
import { VISUAL_EXECUCAO } from '../../ui/status-visual';
import { VisaoCasosService } from '../casos/visao-casos.service';
import { EstadoGravacao } from './estado-gravacao';

/** Novo caso de teste (com primeiro tester opcional) ou edição de um caso. */
@Component({
  selector: 'app-modal-caso',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogoComponent, ReactiveFormsModule],
  templateUrl: './modal-caso.component.html',
})
export class ModalCasoComponent implements OnInit {
  /** null = novo caso. */
  readonly caso = input.required<Caso | null>();

  private readonly casos = inject(CasosService);
  private readonly store = inject(RelatorioStore);
  private readonly avisos = inject(AvisosService);
  private readonly visaoCasos = inject(VisaoCasosService);
  protected readonly modais = inject(ModaisService);
  protected readonly estado = new EstadoGravacao();

  protected readonly statusOpcoes = STATUS_EXECUCAO.map((s) => ({ valor: s, rotulo: VISUAL_EXECUCAO[s].rotulo }));
  protected readonly relatorio = this.store.relatorio;
  protected readonly editando = computed(() => this.caso() !== null);
  /** Caso repetido encontrado ao salvar. */
  protected readonly existente = signal<Caso | null>(null);

  private readonly campoTitulo = viewChild.required<ElementRef<HTMLInputElement>>('campoTitulo');

  protected readonly form = inject(FormBuilder).group({
    titulo: [''],
    modulo: [''],
    tester: [null as number | null],
    status: [{ value: null as StatusExecucao | null, disabled: true }],
    data: [dataISO()],
    observacoes: [''],
  });

  constructor() {
    // o resultado só faz sentido com um tester escolhido
    this.form.controls.tester.valueChanges.pipe(takeUntilDestroyed()).subscribe((tester) => {
      const status = this.form.controls.status;
      if (tester) status.enable();
      else status.reset({ value: null, disabled: true });
    });
  }

  ngOnInit(): void {
    const c = this.caso();
    if (c) this.form.patchValue({ titulo: c.titulo, modulo: c.modulo });
  }

  protected async salvar(continuar: boolean): Promise<void> {
    this.existente.set(null);
    const v = this.form.getRawValue();
    const dados = { titulo: v.titulo ?? '', modulo: v.modulo ?? '' };
    const comTester = !this.editando() && v.tester !== null;
    const faltando = faltandoNoCaso(dados);
    if (comTester && !v.status) faltando.push('Resultado');
    if (!this.estado.exigir(faltando)) return;

    // evita repetir a funcionalidade no mesmo módulo
    const editando = this.caso();
    const igual = this.relatorio().casoIgual(dados.titulo, dados.modulo, editando?.id);
    if (igual) {
      this.estado.erro.set(`Já existe o caso “${igual.titulo}” no módulo ${igual.modulo}.`);
      this.existente.set(igual);
      return;
    }

    const primeiro =
      comTester && v.status
        ? { testerId: v.tester!, status: v.status, data: v.data ?? '', observacoes: v.observacoes ?? '' }
        : undefined;
    const ok = await this.estado.executar(() =>
      editando ? this.casos.editar(editando.id, dados) : this.casos.criar(dados, primeiro),
    );
    if (!ok) return;
    this.avisos.mostrar(`“${dados.titulo.trim()}” ${editando ? 'atualizado' : 'adicionado'}.`);

    if (continuar) {
      // mantém módulo, tester, resultado e data para agilizar o próximo
      this.form.patchValue({ titulo: '', observacoes: '' });
      this.campoTitulo().nativeElement.focus();
    } else {
      this.modais.fechar();
    }
  }

  /** Caso repetido: abre o existente (ou já leva o tester para ele). */
  protected abrirExistente(): void {
    const c = this.existente();
    if (!c) return;
    const v = this.form.getRawValue();
    const preencher: PreenchimentoResultado | undefined =
      v.tester !== null
        ? { testerId: v.tester, status: v.status, data: v.data ?? '', observacoes: v.observacoes ?? '' }
        : undefined;
    this.modais.fechar();
    this.visaoCasos.revelar(c);
    if (preencher) this.modais.adicionarTester(c, preencher);
  }

  protected async excluir(): Promise<void> {
    const c = this.caso();
    if (!c) return;
    const n = c.execucoes.length;
    const aviso = n ? `\n\nOs resultados de ${n} tester${n > 1 ? 's' : ''} nesse caso também serão apagados.` : '';
    if (!confirm(`Excluir o caso “${c.titulo}”?${aviso}`)) return;
    if (await this.estado.executar(() => this.casos.excluir(c.id))) {
      this.visaoCasos.alternarDetalhe(c.id, false);
      this.modais.fechar();
      this.avisos.mostrar(`“${c.titulo}” excluído.`);
    }
  }
}
