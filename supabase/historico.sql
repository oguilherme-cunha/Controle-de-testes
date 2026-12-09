-- ============================================================
--  Histórico de alterações
--  Rode no SQL Editor do Supabase DEPOIS do periodos.sql.
--  Pode rodar mais de uma vez sem estragar nada.
--
--  Triggers registram cada criação, edição e exclusão em casos,
--  testers, resultados (execucoes) e períodos: quem fez, quando,
--  uma descrição legível e os valores antes/depois.
--  Vale para qualquer origem: site, API ou o próprio painel.
-- ============================================================

create table if not exists public.historico (
  id          bigint generated always as identity primary key,
  em          timestamptz not null default now(),
  usuario     text        not null default '',
  tabela      text        not null check (tabela in ('casos', 'testers', 'execucoes', 'periodos')),
  acao        text        not null check (acao in ('criou', 'alterou', 'excluiu')),
  registro_id bigint      not null,
  -- "Ana Souza em Emitir nota (Faturamento)", guardado na hora:
  -- continua legível mesmo depois que o caso ou o tester sair
  descricao   text        not null default '',
  antes       jsonb,
  depois      jsonb
);
create index if not exists historico_recentes on public.historico (id desc);
create index if not exists historico_tabela   on public.historico (tabela, id desc);

-- Só editores leem (tem e-mails de quem editou). Ninguém grava pelo
-- site: quem grava é a função abaixo, com permissão própria.
alter table public.historico enable row level security;
drop policy if exists "Editores podem ler" on public.historico;
create policy "Editores podem ler" on public.historico for select to authenticated using (public.eh_editor());
revoke all on public.historico from anon, authenticated;
grant select on public.historico to authenticated;

create or replace function public.registrar_historico()
returns trigger
language plpgsql
security definer           -- grava mesmo sem permissão de escrita na tabela
set search_path = public
as $$
declare
  v_antes  jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) - 'criado_em' - 'atualizado_em' end;
  v_depois jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) - 'criado_em' - 'atualizado_em' end;
  v_linha  jsonb := coalesce(v_depois, v_antes);
  v_desc   text;
begin
  -- cópia de atribuições ao abrir período (ver abrir_periodo)
  if coalesce(current_setting('historico.silencioso', true), '') = 'on' then
    return null;
  end if;
  -- edição que não mudou nada
  if tg_op = 'UPDATE' and v_antes = v_depois then
    return null;
  end if;

  v_desc := case tg_table_name
    when 'casos'    then (v_linha ->> 'titulo') || coalesce(' (' || nullif(v_linha ->> 'modulo', '') || ')', '')
    when 'testers'  then v_linha ->> 'nome'
    when 'periodos' then v_linha ->> 'codigo'
    when 'execucoes' then
      coalesce((select t.nome from public.testers t where t.id = (v_linha ->> 'tester_id')::bigint), 'tester excluído')
      || ' em '
      || coalesce((select c.titulo || coalesce(' (' || nullif(c.modulo, '') || ')', '')
                     from public.casos c where c.id = (v_linha ->> 'caso_id')::bigint), 'caso excluído')
  end;

  insert into public.historico (usuario, tabela, acao, registro_id, descricao, antes, depois)
  values (
    -- sem login = alteração feita direto no banco (SQL Editor, painel)
    coalesce(auth.jwt() ->> 'email', 'direto no banco'),
    tg_table_name,
    case tg_op when 'INSERT' then 'criou' when 'UPDATE' then 'alterou' else 'excluiu' end,
    (v_linha ->> 'id')::bigint,
    coalesce(v_desc, ''),
    v_antes,
    v_depois
  );
  return null;
end $$;
revoke all on function public.registrar_historico() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['casos', 'testers', 'execucoes', 'periodos'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_historico', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function public.registrar_historico()',
      t || '_historico', t);
  end loop;
end $$;

notify pgrst, 'reload schema';
