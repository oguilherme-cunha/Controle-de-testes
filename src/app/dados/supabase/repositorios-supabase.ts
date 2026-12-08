import { inject, Injectable } from '@angular/core';
import { observacaoOuPadrao, type CamposCaso, type DadosRelatorio } from '@dominio';
import {
  CasosRepository,
  ExecucoesRepository,
  RelatorioRepository,
  TestersRepository,
  type CamposTesterCompleto,
  type NovoResultado,
  type Resultado,
} from '../repositorios';
import { checar, exigirLinha, SUPABASE } from './cliente';

// Implementações dos repositórios que falam direto com as tabelas do
// Supabase. As regras de acesso (RLS) do banco continuam valendo.

const RECARREGUE = 'Recarregue a página.';

@Injectable()
export class SupabaseRelatorioRepository extends RelatorioRepository {
  private readonly sb = inject(SUPABASE);

  async carregar(): Promise<DadosRelatorio> {
    const [t, c, e] = await Promise.all([
      this.sb.from('testers').select('id,nome,usuario,area'),
      this.sb.from('casos').select('id,titulo,modulo').order('id'),
      this.sb.from('execucoes').select('id,caso_id,tester_id,status,data,observacoes').order('id'),
    ]);
    return {
      testers: checar(t) ?? [],
      casos: checar(c) ?? [],
      execucoes: (checar(e) ?? []).map((r) => ({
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

@Injectable()
export class SupabaseCasosRepository extends CasosRepository {
  private readonly sb = inject(SUPABASE);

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
    exigirLinha(r, `esse caso não existe mais. ${RECARREGUE}`);
  }

  async excluir(id: number): Promise<void> {
    checar(await this.sb.from('casos').delete().eq('id', id));
  }
}

@Injectable()
export class SupabaseTestersRepository extends TestersRepository {
  private readonly sb = inject(SUPABASE);
  private readonly msgs = { duplicado: 'já existe um tester com esse nome.' };

  async criar(dados: CamposTesterCompleto): Promise<void> {
    checar(await this.sb.from('testers').insert(dados), this.msgs);
  }

  async editar(id: number, dados: CamposTesterCompleto): Promise<void> {
    const r = checar(await this.sb.from('testers').update(dados).eq('id', id).select('id'), this.msgs);
    exigirLinha(r, `esse tester não existe mais. ${RECARREGUE}`);
  }

  async excluir(id: number): Promise<void> {
    checar(await this.sb.from('testers').delete().eq('id', id), {
      emUso: 'essa pessoa tem testes realizados e não pode ser excluída.',
    });
  }
}

@Injectable()
export class SupabaseExecucoesRepository extends ExecucoesRepository {
  private readonly sb = inject(SUPABASE);

  private linha({ status, data, observacoes }: Resultado) {
    return { status, data: data || null, observacoes: observacaoOuPadrao(observacoes) };
  }

  async criar(dados: NovoResultado): Promise<void> {
    checar(
      await this.sb
        .from('execucoes')
        .insert({ ...this.linha(dados), caso_id: dados.casoId, tester_id: dados.testerId }),
      { duplicado: 'essa pessoa já está nesse caso.' },
    );
  }

  async editar(id: number, dados: Resultado): Promise<void> {
    const r = checar(await this.sb.from('execucoes').update(this.linha(dados)).eq('id', id).select('id'));
    exigirLinha(r, `esse resultado não existe mais. ${RECARREGUE}`);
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
      duplicado: `algum desses casos já estava atribuído. ${RECARREGUE}`,
    });
  }

  async removerPendentesDoTester(testerId: number): Promise<void> {
    checar(await this.sb.from('execucoes').delete().eq('tester_id', testerId).eq('status', 'pendente'));
  }
}
