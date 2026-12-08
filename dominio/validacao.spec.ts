import { faltandoNoCaso, faltandoNoResultado, faltandoNoTester } from './validacao';

describe('validacao', () => {
  it('caso exige funcionalidade e módulo', () => {
    expect(faltandoNoCaso({ titulo: ' ', modulo: '' })).toEqual(['Funcionalidade', 'Módulo']);
    expect(faltandoNoCaso({ titulo: 'Login', modulo: 'Portal' })).toEqual([]);
  });

  it('tester exige nome e área', () => {
    expect(faltandoNoTester({ nome: 'Ana', area: '' })).toEqual(['Área']);
  });

  it('resultado exige tester e status', () => {
    expect(faltandoNoResultado({ testerId: null, status: null })).toEqual(['Tester', 'Resultado']);
    expect(faltandoNoResultado({ testerId: 1, status: 'aprovado' })).toEqual([]);
  });
});
