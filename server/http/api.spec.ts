import type { DadosRelatorio } from '../../dominio';
import { conflito, naoAutenticado, semPermissao } from '../erros';
import type { Dependencias } from '../portas';
import { tratarRequisicao } from './tratar';

// ------------------------------------------------------------
//  Dependências em memória: registram cada chamada em `log`.
// ------------------------------------------------------------
type Papel = 'anonimo' | 'leitor' | 'editor';

function falsas(papel: Papel = 'editor') {
  const log: string[] = [];
  const falhas: Record<string, Error> = {};
  const registrar = async (op: string) => {
    log.push(op);
    const f = Object.entries(falhas).find(([prefixo]) => op.startsWith(prefixo));
    if (f) throw f[1];
  };
  const dados: DadosRelatorio = {
    testers: [{ id: 1, nome: 'Ana', usuario: 'ana', area: 'TI' }],
    casos: [{ id: 10, titulo: 'Login', modulo: 'Portal' }],
    execucoes: [],
  };

  const deps: Dependencias = {
    relatorio: { carregar: async () => dados },
    casos: {
      criar: async (d) => (await registrar(`casos.criar ${d.titulo}/${d.modulo}`), 99),
      editar: (id, d) => registrar(`casos.editar ${id} ${d.titulo}`),
      excluir: (id) => registrar(`casos.excluir ${id}`),
    },
    testers: {
      criar: (d) => registrar(`testers.criar ${d.nome}`),
      editar: (id) => registrar(`testers.editar ${id}`),
      excluir: (id) => registrar(`testers.excluir ${id}`),
    },
    execucoes: {
      criar: (d) => registrar(`execucoes.criar caso=${d.casoId} tester=${d.testerId} ${d.status}`),
      editar: (id, d) => registrar(`execucoes.editar ${id} ${d.status}`),
      remover: (id) => registrar(`execucoes.remover ${id}`),
      atribuir: (t, ids) => registrar(`execucoes.atribuir ${t} [${ids.join(',')}]`),
      removerPendentesDoTester: (t) => registrar(`execucoes.removerPendentes ${t}`),
    },
    periodos: {
      criar: (d) => registrar(`periodos.criar ${d.codigo} ${d.responsavel} manter=${d.manterTesters}`),
      editar: (id, d) => registrar(`periodos.editar ${id} ${d.codigo}`),
    },
    historico: {
      listar: async (f) => {
        await registrar(`historico.listar tabela=${f.tabela ?? '-'} antesDe=${f.antesDe ?? '-'} limite=${f.limite}`);
        return { entradas: [], proximo: null };
      },
    },
    permissoes: {
      exigirEditor: async () => {
        if (papel === 'anonimo') throw naoAutenticado();
        if (papel === 'leitor') throw semPermissao();
      },
    },
  };
  return { deps, log, falhas };
}

async function chamar(deps: Dependencias, metodo: string, caminho: string, corpo?: unknown) {
  const req = new Request(`http://localhost${caminho}`, {
    method: metodo,
    headers: { Authorization: 'Bearer token-de-teste', 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
  });
  const res = await tratarRequisicao(req, () => deps);
  const texto = await res.text();
  return { status: res.status, corpo: texto ? JSON.parse(texto) : undefined, res };
}

const resultado = { status: 'aprovado', data: '2026-12-08', observacoes: '' };

describe('API', () => {
  it('GET /api/relatorio devolve os dados sem cache', async () => {
    const { deps } = falsas('anonimo');
    const r = await chamar(deps, 'GET', '/api/relatorio');
    expect(r.status).toBe(200);
    expect(r.corpo.casos).toHaveLength(1);
    expect(r.res.headers.get('cache-control')).toBe('no-store');
  });

  it('POST /api/casos cria o caso e o primeiro resultado', async () => {
    const { deps, log } = falsas();
    const r = await chamar(deps, 'POST', '/api/casos', {
      titulo: ' Emitir nota ',
      modulo: 'Faturamento',
      primeiroResultado: { ...resultado, testerId: 1 },
    });
    expect(r).toMatchObject({ status: 201, corpo: { id: 99 } });
    expect(log).toEqual(['casos.criar Emitir nota/Faturamento', 'execucoes.criar caso=99 tester=1 aprovado']);
  });

  it('se o primeiro resultado falhar, o caso criado é desfeito', async () => {
    const { deps, log, falhas } = falsas();
    falhas['execucoes.criar'] = conflito('essa pessoa já está nesse caso.');
    const r = await chamar(deps, 'POST', '/api/casos', {
      titulo: 'Emitir nota',
      modulo: 'Faturamento',
      primeiroResultado: { ...resultado, testerId: 1 },
    });
    expect(r).toMatchObject({ status: 409, corpo: { erro: 'essa pessoa já está nesse caso.' } });
    expect(log).toEqual(['casos.criar Emitir nota/Faturamento', 'execucoes.criar caso=99 tester=1 aprovado', 'casos.excluir 99']);
  });

  it('campos obrigatórios em branco voltam 400 com a lista', async () => {
    const { deps, log } = falsas();
    const r = await chamar(deps, 'POST', '/api/casos', { titulo: ' ', modulo: '' });
    expect(r).toMatchObject({ status: 400, corpo: { erro: 'Preencha: Funcionalidade, Módulo.' } });
    expect(log).toEqual([]);
  });

  it.each([
    ['status desconhecido', '/api/execucoes', { ...resultado, status: 'ok', casoId: 1, testerId: 1 }, /status/],
    ['data fora do formato', '/api/execucoes', { ...resultado, data: '08/12/2026', casoId: 1, testerId: 1 }, /data/],
    ['id negativo', '/api/execucoes', { ...resultado, casoId: -1, testerId: 1 }, /casoId/],
    ['corpo que não é JSON', '/api/testers', '{ruim', /JSON/],
  ])('%s volta 400', async (_nome, caminho, corpo, mensagem) => {
    const { deps } = falsas();
    const r = await chamar(deps, 'POST', caminho, corpo);
    expect(r.status).toBe(400);
    expect(r.corpo.erro).toMatch(mensagem);
  });

  it('sem login volta 401 e sem permissão volta 403, sem gravar nada', async () => {
    for (const [papel, status] of [['anonimo', 401], ['leitor', 403]] as const) {
      const { deps, log } = falsas(papel);
      const r = await chamar(deps, 'DELETE', '/api/casos/10');
      expect(r.status).toBe(status);
      expect(log).toEqual([]);
    }
  });

  it('DELETE /api/testers/:id remove as pendências antes da pessoa', async () => {
    const { deps, log } = falsas();
    const r = await chamar(deps, 'DELETE', '/api/testers/1');
    expect(r.status).toBe(204);
    expect(log).toEqual(['execucoes.removerPendentes 1', 'testers.excluir 1']);
  });

  it('POST /api/testers/:id/atribuicoes ignora ids repetidos e exige ao menos um', async () => {
    const { deps, log } = falsas();
    expect((await chamar(deps, 'POST', '/api/testers/1/atribuicoes', { casoIds: [10, 11, 10] })).status).toBe(201);
    expect(log).toEqual(['execucoes.atribuir 1 [10,11]']);
    expect((await chamar(deps, 'POST', '/api/testers/1/atribuicoes', { casoIds: [] })).status).toBe(400);
  });

  it('PATCH /api/execucoes/:id edita o resultado', async () => {
    const { deps, log } = falsas();
    const r = await chamar(deps, 'PATCH', '/api/execucoes/5', { ...resultado, status: 'reprovado' });
    expect(r.status).toBe(204);
    expect(log).toEqual(['execucoes.editar 5 reprovado']);
  });

  it('id inválido no endereço volta 400', async () => {
    const { deps } = falsas();
    expect((await chamar(deps, 'DELETE', '/api/casos/abc')).status).toBe(400);
  });

  it('rota desconhecida volta 404 e método errado volta 405 com Allow', async () => {
    const { deps } = falsas();
    expect((await chamar(deps, 'GET', '/api/nada')).status).toBe(404);
    const r = await chamar(deps, 'PUT', '/api/casos/1', {});
    expect(r.status).toBe(405);
    expect(r.res.headers.get('allow')).toBe('PATCH, DELETE');
  });

  it('erro inesperado vira 500 sem vazar detalhes', async () => {
    const { deps, falhas } = falsas();
    falhas['testers.criar'] = new Error('senha do banco: 123');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const r = await chamar(deps, 'POST', '/api/testers', { nome: 'Bia', usuario: '', area: 'TI' });
    expect(r).toMatchObject({ status: 500, corpo: { erro: 'erro inesperado no servidor.' } });
  });

  describe('períodos', () => {
    const periodo = {
      codigo: ' RT-2027-01 ',
      nome: 'Reforma',
      ambiente: 'Homologação',
      responsavel: 'Ana',
      objetivo: '',
      dataInicio: '2027-01-04',
      dataFim: '2027-01-29',
    };
    const novo = { ...periodo, manterTesters: true };

    it('POST /api/periodos abre um novo período com os campos limpos e a opção de manter testers', async () => {
      const { deps, log } = falsas();
      const r = await chamar(deps, 'POST', '/api/periodos', novo);
      expect(r.status).toBe(201);
      expect(log).toEqual(['periodos.criar RT-2027-01 Ana manter=true']);
    });

    it('POST sem dizer se mantém os testers volta 400', async () => {
      const { deps, log } = falsas();
      expect((await chamar(deps, 'POST', '/api/periodos', periodo)).status).toBe(400);
      expect(log).toEqual([]);
    });

    it('PATCH /api/periodos/:id edita o período', async () => {
      const { deps, log } = falsas();
      expect((await chamar(deps, 'PATCH', '/api/periodos/3', periodo)).status).toBe(204);
      expect(log).toEqual(['periodos.editar 3 RT-2027-01']);
    });

    it('sem código, responsável ou datas volta 400 sem gravar', async () => {
      const { deps, log } = falsas();
      const r = await chamar(deps, 'POST', '/api/periodos', { ...novo, codigo: ' ', responsavel: '', dataFim: '' });
      expect(r).toMatchObject({ status: 400, corpo: { erro: 'Preencha: Código, Responsável, Fim.' } });
      expect(log).toEqual([]);
    });

    it('fim antes do início volta 400', async () => {
      const { deps, log } = falsas();
      const r = await chamar(deps, 'PATCH', '/api/periodos/3', { ...periodo, dataFim: '2027-01-01' });
      expect(r).toMatchObject({ status: 400, corpo: { erro: 'O fim do período não pode ser antes do início.' } });
      expect(log).toEqual([]);
    });

    it('só editor abre período', async () => {
      const { deps, log } = falsas('leitor');
      expect((await chamar(deps, 'POST', '/api/periodos', novo)).status).toBe(403);
      expect(log).toEqual([]);
    });

    it('código repetido volta 409 com a mensagem do repositório', async () => {
      const { deps, falhas } = falsas();
      falhas['periodos.criar'] = conflito('já existe um período com esse código.');
      const r = await chamar(deps, 'POST', '/api/periodos', novo);
      expect(r).toMatchObject({ status: 409, corpo: { erro: 'já existe um período com esse código.' } });
    });
  });

  describe('histórico', () => {
    it('GET /api/historico lista com o limite padrão', async () => {
      const { deps, log } = falsas();
      const r = await chamar(deps, 'GET', '/api/historico');
      expect(r).toMatchObject({ status: 200, corpo: { entradas: [], proximo: null } });
      expect(log).toEqual(['historico.listar tabela=- antesDe=- limite=50']);
    });

    it('repassa filtro e paginação, e limita o tamanho da página', async () => {
      const { deps, log } = falsas();
      await chamar(deps, 'GET', '/api/historico?tabela=execucoes&antesDe=120&limite=500');
      expect(log).toEqual(['historico.listar tabela=execucoes antesDe=120 limite=100']);
    });

    it('filtro inválido volta 400', async () => {
      const { deps, log } = falsas();
      expect((await chamar(deps, 'GET', '/api/historico?tabela=editores')).status).toBe(400);
      expect((await chamar(deps, 'GET', '/api/historico?antesDe=abc')).status).toBe(400);
      expect(log).toEqual([]);
    });

    it('só editor vê o histórico', async () => {
      expect((await chamar(falsas('anonimo').deps, 'GET', '/api/historico')).status).toBe(401);
      expect((await chamar(falsas('leitor').deps, 'GET', '/api/historico')).status).toBe(403);
    });
  });
});