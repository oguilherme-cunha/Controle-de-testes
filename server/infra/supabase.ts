import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  MENSAGENS,
  observacaoOuPadrao,
  type CamposCaso,
  type CamposPeriodo,
  type CamposTesterCompleto,
  type EntradaHistorico,
  type FiltroHistorico,
  type NovoPeriodo,
  type NovoResultado,
  type Periodo,
  type Resultado,
} from '../../dominio';
import { environment } from '../../src/environments/environment';
import { conflito, ErroApi, naoAutenticado, naoEncontrado, semPermissao } from '../erros';
import type {
  CasosRepositorio,
  Dependencias,
  ExecucoesRepositorio,
  HistoricoRepositorio,
  PeriodosRepositorio,
  Permissoes,
  RelatorioRepositorio,
  TestersRepositorio,
} from '../portas';

// Variáveis de ambiente da Vercel têm prioridade; sem elas, usa a
// configuração pública do front (a chave publicável pode ser pública).
const URL = process.env['SUPABASE_URL'] ?? environment.supabase.url;
const CHAVE = process.env['SUPABASE_PUBLISHABLE_KEY'] ?? environment.supabase.chavePublica;

/**
 * Dependências de uma requisição. O cliente leva o token de quem chamou:
 * o banco aplica as regras (RLS) como se fosse a própria pessoa.
 */
export function dependenciasSupabase(token: string | null): Dependencias {
  const sb = createClient(URL, CHAVE, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
  return {
    relatorio: new SupabaseRelatorio(sb),
    casos: new SupabaseCasos(sb),
    testers: new SupabaseTesters(sb),
    execucoes: new SupabaseExecucoes(sb),
    periodos: new SupabasePeriodos(sb),
    historico: new SupabaseHistorico(sb),
    permissoes: new SupabasePermissoes(sb, token),
  };
}

// ------------------------------------------------------------
//  Tradução de erros do banco
// ------------------------------------------------------------
interface Resposta<T> {
  data: T;
  error: { code?: string; message: string } | null;
}

interface MensagensErro {
  duplicado?: string;
  emUso?: string;
}

function checar<T>({ data, error }: Resposta<T>, msgs: MensagensErro = {}): NonNullable<T> {
  if (!error) return data as NonNullable<T>;
  if (error.code === '23505') throw conflito(msgs.duplicado ?? 'esse registro já existe.');
  if (error.code === '23503') throw conflito(msgs.emUso ?? 'esse registro está em uso.');
  if (/row-level security|permission denied/i.test(error.message)) throw semPermissao();
  console.error('Erro do Supabase:', error);
  throw new ErroApi(500, 'erro inesperado no banco de dados.');
}

function exigirLinha(linhas: unknown[] | null, mensagem: string): void {
  if (!linhas?.length) throw naoEncontrado(`${mensagem} ${MENSAGENS.recarregue}`);
}

// ------------------------------------------------------------
//  Repositórios
// ------------------------------------------------------------
class SupabaseRelatorio implements RelatorioRepositorio {
  constructor(private readonly sb: SupabaseClient) {}

  async carregar() {
    const [t, c, p] = await Promise.all([
      this.sb.from('testers').select('id,nome,usuario,area'),
      this.sb.from('casos').select('id,titulo,modulo').order('id'),
      this.sb
        .from('periodos')
        .select('id,codigo,nome,ambiente,responsavel,objetivo,data_inicio,data_fim')
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    const linha = p.error ? checar(p) : p.data;
    const periodo: Periodo | null = linha && {
      id: linha.id,
      codigo: linha.codigo,
      nome: linha.nome,
      ambiente: linha.ambiente,
      responsavel: linha.responsavel,
      objetivo: linha.objetivo,
      dataInicio: linha.data_inicio ?? '',
      dataFim: linha.data_fim ?? '',
    };
    // só os resultados do período atual; os anteriores ficam guardados no banco
    const e = periodo
      ? checar(
          await this.sb
            .from('execucoes')
            .select('id,caso_id,tester_id,status,data,observacoes')
            .eq('periodo_id', periodo.id)
            .order('id'),
        )
      : [];
    return {
      testers: checar(t),
      casos: checar(c),
      periodo,
      execucoes: e.map((r) => ({
        id: r.id,
        casoId: r.caso_id,
        testerId: r.tester_id,
        status: r.status,
        data: r.data,
        observacoes: r.observacoes,
      })),
    };
  }
}

class SupabaseCasos implements CasosRepositorio {
  constructor(private readonly sb: SupabaseClient) {}

  async criar({ titulo, modulo }: CamposCaso): Promise<number> {
    const linha = checar(await this.sb.from('casos').insert({ titulo, modulo }).select('id').single(), {
      duplicado: 'esse caso já existe nesse módulo.',
    });
    return linha.id;
  }

  async editar(id: number, { titulo, modulo }: CamposCaso): Promise<void> {
    const r = checar(await this.sb.from('casos').update({ titulo, modulo }).eq('id', id).select('id'), {
      duplicado: 'já existe outro caso com essa funcionalidade nesse módulo.',
    });
    exigirLinha(r, 'esse caso não existe mais.');
  }

  async excluir(id: number): Promise<void> {
    checar(await this.sb.from('casos').delete().eq('id', id));
  }
}

class SupabaseTesters implements TestersRepositorio {
  private readonly msgs = { duplicado: 'já existe um tester com esse nome.' };

  constructor(private readonly sb: SupabaseClient) {}

  async criar(dados: CamposTesterCompleto): Promise<void> {
    checar(await this.sb.from('testers').insert(dados), this.msgs);
  }

  async editar(id: number, dados: CamposTesterCompleto): Promise<void> {
    const r = checar(await this.sb.from('testers').update(dados).eq('id', id).select('id'), this.msgs);
    exigirLinha(r, 'esse tester não existe mais.');
  }

  async excluir(id: number): Promise<void> {
    checar(await this.sb.from('testers').delete().eq('id', id), {
      emUso: 'essa pessoa tem testes realizados (neste ou em períodos anteriores) e não pode ser excluída.',
    });
  }
}

class SupabaseExecucoes implements ExecucoesRepositorio {
  constructor(private readonly sb: SupabaseClient) {}

  private linha({ status, data, observacoes }: Resultado) {
    return { status, data: data || null, observacoes: observacaoOuPadrao(observacoes) };
  }

  async criar(dados: NovoResultado): Promise<void> {
    checar(
      await this.sb.from('execucoes').insert({ ...this.linha(dados), caso_id: dados.casoId, tester_id: dados.testerId }),
      { duplicado: 'essa pessoa já está nesse caso.', emUso: `esse caso ou tester não existe mais. ${MENSAGENS.recarregue}` },
    );
  }

  async editar(id: number, dados: Resultado): Promise<void> {
    const r = checar(await this.sb.from('execucoes').update(this.linha(dados)).eq('id', id).select('id'));
    exigirLinha(r, 'esse resultado não existe mais.');
  }

  async remover(id: number): Promise<void> {
    checar(await this.sb.from('execucoes').delete().eq('id', id));
  }

  async atribuir(testerId: number, casoIds: readonly number[]): Promise<void> {
    const linhas = casoIds.map((casoId) => ({
      caso_id: casoId,
      tester_id: testerId,
      status: 'pendente',
      observacoes: observacaoOuPadrao(''),
    }));
    checar(await this.sb.from('execucoes').insert(linhas), {
      duplicado: `algum desses casos já estava atribuído. ${MENSAGENS.recarregue}`,
      emUso: `algum desses casos não existe mais. ${MENSAGENS.recarregue}`,
    });
  }

  async removerPendentesDoTester(testerId: number): Promise<void> {
    checar(await this.sb.from('execucoes').delete().eq('tester_id', testerId).eq('status', 'pendente'));
  }
}

class SupabasePeriodos implements PeriodosRepositorio {
  private readonly msgs = { duplicado: 'já existe um período com esse código.' };

  constructor(private readonly sb: SupabaseClient) {}

  /** Uma chamada só (função abrir_periodo no banco): cria e copia as atribuições juntos. */
  async criar(d: NovoPeriodo): Promise<void> {
    checar(
      await this.sb.rpc('abrir_periodo', {
        p_codigo: d.codigo,
        p_nome: d.nome,
        p_ambiente: d.ambiente,
        p_responsavel: d.responsavel,
        p_objetivo: d.objetivo,
        p_data_inicio: d.dataInicio || null,
        p_data_fim: d.dataFim || null,
        p_manter_testers: d.manterTesters,
        p_observacao: observacaoOuPadrao(''),
      }),
      this.msgs,
    );
  }

  async editar(id: number, d: CamposPeriodo): Promise<void> {
    const linha = {
      codigo: d.codigo,
      nome: d.nome,
      ambiente: d.ambiente,
      responsavel: d.responsavel,
      objetivo: d.objetivo,
      data_inicio: d.dataInicio || null,
      data_fim: d.dataFim || null,
    };
    const r = checar(await this.sb.from('periodos').update(linha).eq('id', id).select('id'), this.msgs);
    exigirLinha(r, 'esse período não existe mais.');
  }
}

class SupabaseHistorico implements HistoricoRepositorio {
  constructor(private readonly sb: SupabaseClient) {}

  async listar({ tabela, antesDe, limite }: FiltroHistorico & { limite: number }) {
    // busca um a mais para saber se há próxima página
    let consulta = this.sb
      .from('historico')
      .select('id,em,usuario,tabela,acao,registro_id,descricao,antes,depois')
      .order('id', { ascending: false })
      .limit(limite + 1);
    if (tabela) consulta = consulta.eq('tabela', tabela);
    if (antesDe) consulta = consulta.lt('id', antesDe);

    const linhas = checar(await consulta);
    const entradas: EntradaHistorico[] = linhas.slice(0, limite).map((r) => ({
      id: r.id,
      em: r.em,
      usuario: r.usuario,
      tabela: r.tabela,
      acao: r.acao,
      registroId: r.registro_id,
      descricao: r.descricao,
      antes: r.antes,
      depois: r.depois,
    }));
    return { entradas, proximo: linhas.length > limite ? entradas.at(-1)!.id : null };
  }
}

/** Editor = logado e com o e-mail na tabela "editores" (função eh_editor). */
class SupabasePermissoes implements Permissoes {
  constructor(
    private readonly sb: SupabaseClient,
    private readonly token: string | null,
  ) {}

  async exigirEditor(): Promise<void> {
    if (!this.token) throw naoAutenticado();
    const { data: usuario, error } = await this.sb.auth.getUser(this.token);
    if (error || !usuario.user) throw naoAutenticado();
    const { data: ehEditor } = await this.sb.rpc('eh_editor');
    if (ehEditor !== true) throw semPermissao();
  }
}
