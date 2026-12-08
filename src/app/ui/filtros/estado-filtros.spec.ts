import { EstadoFiltros } from './estado-filtros';

interface Item {
  nome: string;
  cor: string;
  tags: string[];
}

const itens: Item[] = [
  { nome: 'Maçã', cor: 'vermelha', tags: ['fruta', 'doce'] },
  { nome: 'Limão', cor: 'verde', tags: ['fruta', 'azedo'] },
  { nome: 'Alface', cor: 'verde', tags: ['folha'] },
  { nome: 'Sem nome', cor: 'Sem cor', tags: [] },
];

const novo = () =>
  new EstadoFiltros<Item>(
    [
      { campo: 'cor', rotulo: 'Cor', valores: (i) => [i.cor] },
      { campo: 'tag', rotulo: 'Tag', valores: (i) => i.tags, nome: (v) => v.toUpperCase() },
    ],
    (i) => i.nome,
  );

describe('EstadoFiltros', () => {
  it('sem filtros passa tudo', () => {
    expect(novo().filtrar(itens)).toHaveLength(4);
  });

  it('OU dentro do mesmo filtro, E entre filtros', () => {
    const f = novo();
    f.alternar('cor', 'verde', true);
    f.alternar('cor', 'vermelha', true);
    expect(f.filtrar(itens).map((i) => i.nome)).toEqual(['Maçã', 'Limão', 'Alface']);
    f.alternar('tag', 'fruta', true);
    expect(f.filtrar(itens).map((i) => i.nome)).toEqual(['Maçã', 'Limão']);
  });

  it('busca por texto ignora maiúsculas', () => {
    const f = novo();
    f.busca.set('  LIM ');
    expect(f.filtrar(itens).map((i) => i.nome)).toEqual(['Limão']);
  });

  it('opções contam itens considerando os outros filtros e deixam "Sem ..." no fim', () => {
    const f = novo();
    f.alternar('tag', 'fruta', true);
    const opcoes = f.opcoes('cor', itens);
    expect(opcoes.map((o) => [o.valor, o.quantidade])).toEqual([
      ['verde', 1],
      ['vermelha', 1],
      ['Sem cor', 0],
    ]);
  });

  it('opções usam o nome de exibição e podem ser buscadas', () => {
    const f = novo();
    f.alternar('tag', 'doce', true);
    const opcoes = f.opcoes('tag', itens, 'az');
    expect(opcoes).toEqual([{ valor: 'azedo', nome: 'AZEDO', cor: undefined, quantidade: 1, marcada: false }]);
  });

  it('ativos, somente e limpar', () => {
    const f = novo();
    f.alternar('cor', 'verde', true);
    f.alternar('tag', 'folha', true);
    expect(f.ativos().map((a) => `${a.rotulo}:${a.nome}`)).toEqual(['Cor:verde', 'Tag:FOLHA']);

    f.somente('tag', 'fruta');
    expect(f.ativos().map((a) => a.valor)).toEqual(['fruta']);

    f.limparCampo('tag');
    expect(f.temFiltro()).toBe(false);

    f.busca.set('x');
    expect(f.temFiltro()).toBe(true);
    f.limparTudo();
    expect(f.temFiltro()).toBe(false);
  });

  it('campo desconhecido é erro de programação', () => {
    expect(() => novo().alternar('peso', '1', true)).toThrow(/desconhecido/);
  });
});
