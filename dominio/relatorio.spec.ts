import { Relatorio, type DadosExecucao, type DadosRelatorio } from './relatorio';

/** Monta um relatório pequeno; `execs` = [casoId, testerId, status, data?, obs?] */
function montar(execs: [number, number, string, string?, string?][], extra: Partial<DadosRelatorio> = {}) {
  return Relatorio.montar({
    testers: [
      { id: 1, nome: 'Zeca Lima', usuario: 'zlima', area: 'Fiscal' },
      { id: 2, nome: 'Ana Souza', usuario: null, area: 'Compras' },
      { id: 3, nome: 'Bia Reis', area: '' },
    ],
    casos: [
      { id: 10, titulo: 'Emitir nota', modulo: 'Faturamento' },
      { id: 11, titulo: 'Aprovar pedido', modulo: 'Compras' },
      { id: 12, titulo: 'Baixar título', modulo: null },
    ],
    execucoes: execs.map(
      ([casoId, testerId, status, data, observacoes], i): DadosExecucao => ({
        id: 100 + i,
        casoId,
        testerId,
        status,
        data,
        observacoes,
      }),
    ),
    ...extra,
  });
}

describe('Relatorio.montar', () => {
  it('ordena testers por nome e casos por título', () => {
    const r = montar([]);
    expect(r.testers.map((t) => t.nome)).toEqual(['Ana Souza', 'Bia Reis', 'Zeca Lima']);
    expect(r.casos.map((c) => c.titulo)).toEqual(['Aprovar pedido', 'Baixar título', 'Emitir nota']);
  });

  it('liga execuções a casos e testers, com a lista do caso em ordem de tester', () => {
    const r = montar([
      [10, 1, 'aprovado'],
      [10, 2, 'pendente'],
    ]);
    const caso = r.casoPorId(10)!;
    expect(caso.execucoes.map((e) => e.tester.nome)).toEqual(['Ana Souza', 'Zeca Lima']);
    expect(r.testerPorId(1)!.execucoes[0]!.caso).toBe(caso);
    expect(r.execucaoPorId(100)!.tester.id).toBe(1);
  });

  it('ignora execuções órfãs e troca status desconhecido por pendente', () => {
    const r = montar([
      [99, 1, 'aprovado'],
      [10, 99, 'aprovado'],
      [10, 1, 'quebrado'],
    ]);
    expect(r.execucoes).toHaveLength(1);
    expect(r.execucoes[0]!.status).toBe('pendente');
  });

  it('limpa espaços e normaliza datas', () => {
    const r = Relatorio.montar({
      testers: [{ id: 1, nome: '  Ana  ', area: ' TI ' }],
      casos: [{ id: 1, titulo: ' Login ', modulo: ' Portal ' }],
      execucoes: [{ id: 1, casoId: 1, testerId: 1, status: 'aprovado', data: '2026-03-01T00:00:00' }],
    });
    expect(r.testers[0]!.nome).toBe('Ana');
    expect(r.casos[0]!.modulo).toBe('Portal');
    expect(r.execucoes[0]!.data).toBe('2026-03-01');
  });
});

describe('Caso', () => {
  it.each([
    [[], 'pendente'],
    [['aprovado', 'aprovado'], 'aprovado'],
    [['aprovado', 'pendente'], 'pendente'],
    [['aprovado', 'reprovado', 'pendente'], 'reprovado'],
  ])('com resultados %j fica %s', (status, esperado) => {
    const r = montar(status.map((s, i) => [10, i + 1, s] as [number, number, string]));
    expect(r.casoPorId(10)!.status).toBe(esperado);
  });

  it('calcula última data, aprovações, observação e áreas', () => {
    const r = montar([
      [10, 1, 'aprovado', '2026-01-10', 'Sem observações.'],
      [10, 2, 'aprovado', '2026-02-01', ''],
      [10, 3, 'reprovado', '', 'Botão não responde'],
    ]);
    const c = r.casoPorId(10)!;
    expect(c.ultimaData).toBe('2026-02-01');
    expect(c.aprovacoes).toBe(2);
    expect(c.temObservacao).toBe(true);
    expect(c.areas.sort()).toEqual(['Compras', 'Fiscal', 'Sem área']);
    expect(c.temTester(3)).toBe(true);
  });

  it('usa "Sem módulo" quando não há módulo', () => {
    expect(montar([]).casoPorId(12)!.moduloOuPadrao).toBe('Sem módulo');
  });
});

describe('Tester', () => {
  it.each([
    [[], 'sem_casos'],
    [['pendente', 'pendente'], 'nao_iniciou'],
    [['aprovado', 'pendente'], 'em_andamento'],
    [['aprovado', 'reprovado'], 'concluido'],
  ])('com resultados %j fica %s', (status, esperado) => {
    const r = montar(status.map((s, i) => [10 + i, 1, s] as [number, number, string]));
    expect(r.testerPorId(1)!.status).toBe(esperado);
  });

  it('conta resultados e só pode ser excluído sem testes feitos', () => {
    const r = montar([
      [10, 1, 'aprovado'],
      [11, 1, 'pendente'],
      [10, 2, 'pendente'],
    ]);
    const zeca = r.testerPorId(1)!;
    expect(zeca.contagem).toEqual({ aprovado: 1, reprovado: 0, pendente: 1 });
    expect(zeca.concluidas).toBe(1);
    expect(zeca.podeSerExcluido).toBe(false);
    expect(r.testerPorId(2)!.podeSerExcluido).toBe(true);
    expect(zeca.nomeCurto).toBe('Zeca Lima');
    expect(r.testerPorId(3)!.areaOuPadrao).toBe('Sem área');
  });
});

describe('consultas do Relatorio', () => {
  it('intervaloDatas vai da menor à maior data; null sem datas', () => {
    expect(montar([]).intervaloDatas).toBeNull();
    const r = montar([
      [10, 1, 'aprovado', '2026-02-01'],
      [11, 1, 'aprovado', '2026-01-15'],
      [12, 1, 'pendente'],
    ]);
    expect(r.intervaloDatas).toEqual({ inicio: '2026-01-15', fim: '2026-02-01' });
  });

  it('conta casos por status e testers por situação', () => {
    const r = montar([
      [10, 1, 'aprovado'],
      [11, 1, 'reprovado'],
      [10, 2, 'pendente'],
    ]);
    expect(r.contagemCasos).toEqual({ aprovado: 0, reprovado: 1, pendente: 2 });
    expect(r.testersPorStatus).toEqual({ nao_iniciou: 1, em_andamento: 0, concluido: 1, sem_casos: 1 });
  });

  it('porArea agrupa pela área de quem testou e deixa "Sem área" por último', () => {
    const r = montar([
      [10, 1, 'aprovado'],
      [11, 1, 'reprovado'],
      [10, 2, 'pendente'],
      [10, 3, 'aprovado'],
    ]);
    // caso 12 não tem tester: conta como pendente em "Sem área"
    expect(r.porArea).toEqual([
      { area: 'Compras', total: 1, contagem: { aprovado: 0, reprovado: 0, pendente: 1 } },
      { area: 'Fiscal', total: 2, contagem: { aprovado: 1, reprovado: 1, pendente: 0 } },
      { area: 'Sem área', total: 2, contagem: { aprovado: 1, reprovado: 0, pendente: 1 } },
    ]);
  });

  it('acha caso igual e tester com mesmo nome, ignorando o próprio registro', () => {
    const r = montar([]);
    expect(r.casoIgual(' emitir NOTA ', 'faturamento')?.id).toBe(10);
    expect(r.casoIgual('Emitir nota', 'Faturamento', 10)).toBeUndefined();
    expect(r.testerComNome('ana souza')?.id).toBe(2);
    expect(r.testerComNome('Ana Souza', 2)).toBeUndefined();
  });

  it('lista módulos e áreas já usados, sem vazios', () => {
    const r = montar([]);
    expect(r.modulos).toEqual(['Compras', 'Faturamento']);
    expect(r.areas).toEqual(['Compras', 'Fiscal']);
  });

  it('vazio não tem nada', () => {
    expect(Relatorio.vazio().casos).toHaveLength(0);
  });
});
