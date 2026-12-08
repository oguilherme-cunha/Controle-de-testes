import {
  chave,
  limpar,
  nomeCurto,
  observacaoOuPadrao,
  OBSERVACAO_PADRAO,
  percentual,
  temObservacao,
  unicosOrdenados,
} from './texto';

describe('texto', () => {
  it('limpar tira espaços e trata nulos', () => {
    expect(limpar('  a b  ')).toBe('a b');
    expect(limpar(null)).toBe('');
    expect(limpar(undefined)).toBe('');
    expect(limpar(12)).toBe('12');
  });

  it('chave ignora maiúsculas e espaços nas pontas', () => {
    expect(chave('  Nota Fiscal ')).toBe(chave('nota fiscal'));
  });

  describe('temObservacao', () => {
    it.each(['', '   ', 'Sem observações.', 'sem observacoes', 'SEM OBSERVAÇÃO', 'sem observacao. ', null])(
      'considera vazio: %j',
      (v) => expect(temObservacao(v)).toBe(false),
    );

    it.each(['Erro ao salvar', 'Sem observações sobre o layout, mas falhou'])('considera texto real: %j', (v) =>
      expect(temObservacao(v)).toBe(true),
    );
  });

  it('observacaoOuPadrao usa o texto padrão quando vazio', () => {
    expect(observacaoOuPadrao('  ')).toBe(OBSERVACAO_PADRAO);
    expect(observacaoOuPadrao(' ok ')).toBe('ok');
  });

  it('nomeCurto pega o primeiro e o último nome', () => {
    expect(nomeCurto('Maria Vitoria Barreto Queiroz')).toBe('Maria Queiroz');
    expect(nomeCurto('  Ana  ')).toBe('Ana');
    expect(nomeCurto('')).toBe('');
  });

  it('unicosOrdenados remove repetidos e vazios, em ordem pt-BR', () => {
    expect(unicosOrdenados(['Fiscal', '', 'Ágil', 'Compras', 'Fiscal'])).toEqual(['Ágil', 'Compras', 'Fiscal']);
  });

  it('percentual não divide por zero', () => {
    expect(percentual(1, 4)).toBe(25);
    expect(percentual(3, 0)).toBe(0);
  });
});
