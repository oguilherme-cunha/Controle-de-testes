-- ============================================================
--  Períodos de teste
--  Rode no SQL Editor do Supabase DEPOIS do setup.sql e do testers.sql.
--  Pode rodar mais de uma vez sem estragar nada.
--
--  - Cada período tem código, nome do projeto, ambiente, responsável
--    e objetivo (o que aparece no topo do relatório).
--  - O período atual é o mais recente (maior id).
--  - Casos e testers valem para todos os períodos; os resultados
--    (execucoes) pertencem a um período. Abrir um período novo deixa
--    o relatório sem resultados, e os antigos ficam guardados.
-- ============================================================

create table if not exists public.periodos (
  id            bigint generated always as identity primary key,
  codigo        text        not null,
  nome          text        not null,
  ambiente      text        not null default '',
  responsavel   text        not null,
  objetivo      text        not null default '',
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index if not exists periodos_codigo_unico on public.periodos (lower(trim(codigo)));

drop trigger if exists periodos_atualizado_em on public.periodos;
create trigger periodos_atualizado_em before update on public.periodos
  for each row execute function public.tocar_atualizado_em();

-- Regras de acesso: todos leem; editores criam e alteram; ninguém apaga pelo site
alter table public.periodos enable row level security;
drop policy if exists "Todos podem ler"        on public.periodos;
drop policy if exists "Editores podem incluir" on public.periodos;
drop policy if exists "Editores podem alterar" on public.periodos;
create policy "Todos podem ler"        on public.periodos for select to anon, authenticated using (true);
create policy "Editores podem incluir" on public.periodos for insert to authenticated with check (public.eh_editor());
create policy "Editores podem alterar" on public.periodos for update to authenticated
  using (public.eh_editor()) with check (public.eh_editor());
grant select on public.periodos to anon, authenticated;
grant insert, update on public.periodos to authenticated;

-- O primeiro período recebe os dados de hoje (código editável depois, no site)
insert into public.periodos (codigo, nome, ambiente, responsavel, objetivo)
select 'PERIODO-1',
       'Reforma Tributária / Protheus',
       'Homologação',
       'Guilherme Cunha Alves',
       'Validar as funcionalidades principais dos módulos do Protheus antes de aplicar a atualização em produção.'
where not exists (select 1 from public.periodos);

-- Período atual = o mais recente
create or replace function public.periodo_atual()
returns bigint
language sql
stable
set search_path = public
as $$
  select max(id) from public.periodos;
$$;
grant execute on function public.periodo_atual() to anon, authenticated;

-- Resultados passam a pertencer a um período (os de hoje vão para o primeiro)
alter table public.execucoes
  add column if not exists periodo_id bigint references public.periodos(id) on delete restrict;
update public.execucoes
   set periodo_id = (select min(id) from public.periodos)
 where periodo_id is null;
alter table public.execucoes alter column periodo_id set not null;
-- quem grava não precisa informar: entra sempre no período atual
alter table public.execucoes alter column periodo_id set default public.periodo_atual();

-- Uma pessoa por caso, agora dentro de cada período
alter table public.execucoes drop constraint if exists execucoes_caso_id_tester_id_key;
alter table public.execucoes drop constraint if exists execucoes_caso_tester_periodo_key;
alter table public.execucoes add constraint execucoes_caso_tester_periodo_key unique (caso_id, tester_id, periodo_id);
create index if not exists execucoes_periodo on public.execucoes (periodo_id);

-- ------------------------------------------------------------
--  Datas do período (definidas por quem abre; o fim não vem antes do início).
--  Ficam vazias nos períodos criados antes desta parte do script.
-- ------------------------------------------------------------
alter table public.periodos add column if not exists data_inicio date;
alter table public.periodos add column if not exists data_fim    date;
alter table public.periodos drop constraint if exists periodos_datas_ordem;
alter table public.periodos add constraint periodos_datas_ordem
  check (data_inicio is null or data_fim is null or data_fim >= data_inicio);

-- ------------------------------------------------------------
--  Abrir período: cria o novo e, se pedido, copia as atribuições do
--  anterior (mesmo caso e mesmo tester) zeradas: Pendente, sem data.
--  Tudo numa transação: ou faz tudo, ou nada.
--  security invoker = roda com as permissões de quem chamou (RLS vale).
-- ------------------------------------------------------------
create or replace function public.abrir_periodo(
  p_codigo         text,
  p_nome           text,
  p_ambiente       text,
  p_responsavel    text,
  p_objetivo       text,
  p_data_inicio    date,
  p_data_fim       date,
  p_manter_testers boolean,
  p_observacao     text
)
returns bigint
language plpgsql
security invoker
set search_path = public
as $$
declare
  anterior bigint := public.periodo_atual();
  novo     bigint;
begin
  insert into public.periodos (codigo, nome, ambiente, responsavel, objetivo, data_inicio, data_fim)
  values (p_codigo, p_nome, p_ambiente, p_responsavel, p_objetivo, p_data_inicio, p_data_fim)
  returning id into novo;

  if p_manter_testers and anterior is not null then
    -- a cópia não vai para o histórico (a abertura do período já vai)
    perform set_config('historico.silencioso', 'on', true);
    insert into public.execucoes (caso_id, tester_id, periodo_id, status, data, observacoes)
    select caso_id, tester_id, novo, 'pendente', null, p_observacao
      from public.execucoes
     where periodo_id = anterior;
    perform set_config('historico.silencioso', 'off', true);
  end if;

  return novo;
end $$;
revoke all on function public.abrir_periodo(text, text, text, text, text, date, date, boolean, text) from public;
grant execute on function public.abrir_periodo(text, text, text, text, text, date, date, boolean, text) to authenticated;

-- Avisa a API do Supabase que há tabela nova (senão ela pode demorar a enxergar)
notify pgrst, 'reload schema';
