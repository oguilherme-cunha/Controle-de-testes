import { numerosPagina } from './paginacao.component';

describe('numerosPagina', () => {
  it('até 7 páginas mostra todas', () => {
    expect(numerosPagina(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('no começo, no meio e no fim usa reticências', () => {
    expect(numerosPagina(1, 20)).toEqual([1, 2, 3, 4, '…', 20]);
    expect(numerosPagina(10, 20)).toEqual([1, '…', 9, 10, 11, '…', 20]);
    expect(numerosPagina(20, 20)).toEqual([1, '…', 17, 18, 19, 20]);
  });
});
