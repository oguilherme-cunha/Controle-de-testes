import { ehTabelaHistorico, mudancas, type EntradaHistorico } from './historico';

const base: Omit<EntradaHistorico, 'tabela' | 'acao' | 'antes' | 'depois'> = {
  id: 1,
  em: '2026-12-09T13:00:00+00:00',
  usuario: 'ana@exemplo.com',
  registroId: 5,
  descricao: 'Ana Souza em Emitir nota (Faturamento)',
};

describe('Histórico', () => {
  it('na edição mostra só o que mudou, com status e datas legíveis', () => {
    const e: EntradaHistorico = {
      ...base,
      tabela: 'execucoes',
      acao: 'alterou',
      antes: { id: 5, caso_id: 1, tester_id: 2, status: 'pendente', data: null, observacoes: 'Sem observações.' },
      depois: { id: 5, caso_id: 1, tester_id: 2, status: 'aprovado', data: '2026-12-09', observacoes: 'Sem observações.' },
    };
    expect(mudancas(e)).toEqual([
      { campo: 'Resultado', de: 'Pendente', para: 'Aprovado' },
      { campo: 'Data', de: '', para: '09/12/2026' },
    ]);
  });

  it('na criação lista os campos preenchidos e ignora ids', () => {
    const e: EntradaHistorico = {
      ...base,
      tabela: 'testers',
      acao: 'criou',
      antes: null,
      depois: { id: 9, nome: 'Bia Reis', usuario: '', area: 'Compras', email: null },
    };
    expect(mudancas(e)).toEqual([
      { campo: 'Nome', de: '', para: 'Bia Reis' },
      { campo: 'Área', de: '', para: 'Compras' },
    ]);
  });

  it('na exclusão lista o que existia', () => {
    const e: EntradaHistorico = {
      ...base,
      tabela: 'casos',
      acao: 'excluiu',
      antes: { id: 3, titulo: 'Login', modulo: 'Portal' },
      depois: null,
    };
    expect(mudancas(e)).toEqual([
      { campo: 'Funcionalidade', de: 'Login', para: '' },
      { campo: 'Módulo', de: 'Portal', para: '' },
    ]);
  });

  it('reconhece as tabelas válidas', () => {
    expect(ehTabelaHistorico('casos')).toBe(true);
    expect(ehTabelaHistorico('editores')).toBe(false);
  });
});
