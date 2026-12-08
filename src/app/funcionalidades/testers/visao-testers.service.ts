import { inject, Injectable } from '@angular/core';
import { STATUS_TESTER, type StatusTester, type Tester } from '@dominio';
import { NavegacaoService } from '../../core/navegacao.service';
import { EstadoFiltros } from '../../ui/filtros/estado-filtros';
import { VISUAL_TESTER } from '../../ui/status-visual';

/** Estado da aba "Testers". */
@Injectable({ providedIn: 'root' })
export class VisaoTestersService {
  private readonly navegacao = inject(NavegacaoService);

  readonly filtros = new EstadoFiltros<Tester>(
    [
      {
        campo: 'status',
        rotulo: 'Status',
        valores: (t) => [t.status],
        nome: (v) => VISUAL_TESTER[v as StatusTester].rotulo,
        ordem: STATUS_TESTER,
        cor: (v) => VISUAL_TESTER[v as StatusTester].cor,
      },
      { campo: 'area', rotulo: 'Área', valores: (t) => [t.areaOuPadrao] },
    ],
    (t) => `${t.nome} ${t.usuario} ${t.area}`,
  );

  /** Vai para a aba de testers mostrando só os desse status. */
  verStatus(status: StatusTester): void {
    this.navegacao.irPara('testers', true);
    this.filtros.somente('status', status);
  }
}
