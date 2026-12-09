import { dataISO, normalizarISO, paraBR } from './datas';

describe('datas', () => {
  it('normalizarISO pega a data do início do valor', () => {
    expect(normalizarISO('2026-12-08')).toBe('2026-12-08');
    expect(normalizarISO('2026-12-08T10:00:00Z')).toBe('2026-12-08');
    expect(normalizarISO('08/12/2026')).toBe('');
    expect(normalizarISO(null)).toBe('');
  });

  it('paraBR formata dia/mês/ano', () => {
    expect(paraBR('2026-01-05')).toBe('05/01/2026');
    expect(paraBR('')).toBe('');
  });

  it('dataISO usa a data local com zeros à esquerda', () => {
    expect(dataISO(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
