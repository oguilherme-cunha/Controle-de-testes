import { CasosDeUso } from '../casos-de-uso/casos';
import { ExecucoesDeUso } from '../casos-de-uso/execucoes';
import { HistoricoDeUso } from '../casos-de-uso/historico';
import { PeriodosDeUso } from '../casos-de-uso/periodos';
import { TestersDeUso } from '../casos-de-uso/testers';
import {
  esquemaAtribuicao,
  esquemaCaso,
  esquemaNovoCaso,
  esquemaNovoPeriodo,
  esquemaNovoResultado,
  esquemaPeriodo,
  esquemaResultado,
  esquemaTester,
  validarCorpo,
  validarFiltroHistorico,
  validarId,
} from './esquemas';
import { criado, ok, Roteador, semConteudo } from './roteador';

/** Endpoints da API. Cada um valida a entrada e chama um caso de uso. */
export const rotas = new Roteador()
  // leitura (pública: o banco libera a leitura para todos)
  .adicionar('GET', '/api/relatorio', async ({ deps }) => ok(await deps.relatorio.carregar()))

  // casos de teste
  .adicionar('POST', '/api/casos', async ({ deps, corpo }) => {
    const id = await new CasosDeUso(deps).criar(validarCorpo(esquemaNovoCaso, corpo));
    return criado({ id });
  })
  .adicionar('PATCH', '/api/casos/:id', async ({ deps, corpo, params }) => {
    await new CasosDeUso(deps).editar(validarId(params['id']), validarCorpo(esquemaCaso, corpo));
    return semConteudo();
  })
  .adicionar('DELETE', '/api/casos/:id', async ({ deps, params }) => {
    await new CasosDeUso(deps).excluir(validarId(params['id']));
    return semConteudo();
  })

  // resultados
  .adicionar('POST', '/api/execucoes', async ({ deps, corpo }) => {
    await new ExecucoesDeUso(deps).criar(validarCorpo(esquemaNovoResultado, corpo));
    return criado({});
  })
  .adicionar('PATCH', '/api/execucoes/:id', async ({ deps, corpo, params }) => {
    await new ExecucoesDeUso(deps).editar(validarId(params['id']), validarCorpo(esquemaResultado, corpo));
    return semConteudo();
  })
  .adicionar('DELETE', '/api/execucoes/:id', async ({ deps, params }) => {
    await new ExecucoesDeUso(deps).remover(validarId(params['id']));
    return semConteudo();
  })

  // testers
  .adicionar('POST', '/api/testers', async ({ deps, corpo }) => {
    await new TestersDeUso(deps).criar(validarCorpo(esquemaTester, corpo));
    return criado({});
  })
  .adicionar('PATCH', '/api/testers/:id', async ({ deps, corpo, params }) => {
    await new TestersDeUso(deps).editar(validarId(params['id']), validarCorpo(esquemaTester, corpo));
    return semConteudo();
  })
  .adicionar('DELETE', '/api/testers/:id', async ({ deps, params }) => {
    await new TestersDeUso(deps).excluir(validarId(params['id']));
    return semConteudo();
  })
  .adicionar('POST', '/api/testers/:id/atribuicoes', async ({ deps, corpo, params }) => {
    const { casoIds } = validarCorpo(esquemaAtribuicao, corpo);
    await new ExecucoesDeUso(deps).atribuir(validarId(params['id']), casoIds);
    return criado({});
  })

  // períodos de teste (o mais recente é o atual)
  .adicionar('POST', '/api/periodos', async ({ deps, corpo }) => {
    await new PeriodosDeUso(deps).abrir(validarCorpo(esquemaNovoPeriodo, corpo));
    return criado({});
  })
  .adicionar('PATCH', '/api/periodos/:id', async ({ deps, corpo, params }) => {
    await new PeriodosDeUso(deps).editar(validarId(params['id']), validarCorpo(esquemaPeriodo, corpo));
    return semConteudo();
  })

  // histórico de alterações (só editores)
  .adicionar('GET', '/api/historico', async ({ deps, consulta }) =>
    ok(await new HistoricoDeUso(deps).listar(validarFiltroHistorico(consulta))),
  );
