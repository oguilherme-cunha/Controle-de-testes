import { effect, inject, Injectable, signal, untracked } from '@angular/core';
import { STATUS_EXECUCAO, Tester, type Caso } from '@dominio';
import { NavegacaoService } from '../../core/navegacao.service';
import { EstadoFiltros } from '../../ui/filtros/estado-filtros';
import { VISUAL_EXECUCAO } from '../../ui/status-visual';

/**
 * Estado da aba "Casos de teste": filtros, página e linhas abertas.
 * Fica fora do componente para o resumo e os modais poderem mexer nele.
 */
@Injectable({ providedIn: 'root' })
export class VisaoCasosService {
  private readonly navegacao = inject(NavegacaoService);

  readonly filtros = new EstadoFiltros<Caso>(
    [
      { campo: 'modulo', rotulo: 'Módulo', valores: (c) => [c.moduloOuPadrao] },
      {
        campo: 'status',
        rotulo: 'Status',
        valores: (c) => [c.status],
        nome: (v) => VISUAL_EXECUCAO[v as Caso['status']].rotulo,
        ordem: STATUS_EXECUCAO,
        cor: (v) => VISUAL_EXECUCAO[v as Caso['status']].cor,
      },
      {
        campo: 'tester',
        rotulo: 'Tester',
        valores: (c) => (c.execucoes.length ? c.execucoes.map((e) => e.tester.nome) : ['Sem tester']),
      },
      {
        campo: 'area',
        rotulo: 'Área',
        valores: (c) => (c.execucoes.length ? c.areas : [Tester.SEM_AREA]),
      },
      {
        campo: 'obs',
        rotulo: 'Observação',
        valores: (c) => [c.temObservacao ? 'com' : 'sem'],
        nome: (v) => (v === 'com' ? 'Com observação' : 'Sem observação'),
        ordem: ['com', 'sem'],
      },
    ],
    (c) => `${c.titulo} ${c.modulo} ${c.execucoes.map((e) => `${e.tester.nome} ${e.observacoes}`).join(' ')}`,
  );

  readonly pagina = signal(1);
  /** Ids dos casos com o detalhe aberto. */
  readonly abertos = signal<ReadonlySet<number>>(new Set());

  constructor() {
    // qualquer mudança de filtro ou busca volta para a primeira página
    effect(() => {
      this.filtros.ativos();
      this.filtros.busca();
      untracked(() => this.pagina.set(1));
    });
  }

  alternarDetalhe(id: number, abrir = !this.abertos().has(id)): void {
    const novo = new Set(this.abertos());
    if (abrir) novo.add(id);
    else novo.delete(id);
    this.abertos.set(novo);
  }

  /** Vai para a aba de casos mostrando só os que têm esse valor no filtro. */
  verSomente(campo: string, valor: string): void {
    this.navegacao.irPara('casos', true);
    this.filtros.somente(campo, valor);
  }

  /** Mostra um caso específico, aberto (usado ao achar um caso repetido). */
  revelar(caso: Caso): void {
    this.verSomente('modulo', caso.moduloOuPadrao);
    this.filtros.busca.set(caso.titulo);
    this.alternarDetalhe(caso.id, true);
  }
}
