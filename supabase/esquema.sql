-- Mole.sql: tabela do progresso na nuvem, no mesmo projeto Supabase dos outros jogos da Code Fauna
-- (a conta é a mesma; cada jogo guarda o próprio progresso numa tabela).
-- Rode no SQL Editor do Supabase (New query -> cole -> Run). Pode rodar de novo sem problema.

------------------------------------------------------------------------------------------
-- 1. Progresso de quem entra com Google, GitHub ou Microsoft (cada pessoa só lê e grava a própria linha)
------------------------------------------------------------------------------------------
create table if not exists public.progresso_sql (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  dados      jsonb not null default '{}'::jsonb,
  atualizado timestamptz not null default now()
);
-- limite de tamanho: o progresso das missões, com previsões, erros recentes e revisão, cabe com folga em 200 KB
alter table public.progresso_sql drop constraint if exists progresso_sql_tamanho;
alter table public.progresso_sql add constraint progresso_sql_tamanho check (pg_column_size(dados) < 200000);

-- o projeto não dá permissão automática a tabela nova: o grant é explícito, além das regras de linha
grant select, insert, update, delete on public.progresso_sql to authenticated;
alter table public.progresso_sql enable row level security;

drop policy if exists "ler o proprio progresso" on public.progresso_sql;
create policy "ler o proprio progresso" on public.progresso_sql
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "criar o proprio progresso" on public.progresso_sql;
create policy "criar o proprio progresso" on public.progresso_sql
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "atualizar o proprio progresso" on public.progresso_sql;
create policy "atualizar o proprio progresso" on public.progresso_sql
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "apagar o proprio progresso" on public.progresso_sql;
create policy "apagar o proprio progresso" on public.progresso_sql
  for delete to authenticated using (auth.uid() = user_id);

------------------------------------------------------------------------------------------
-- 2. Apagar a própria conta: a mesma função dos outros jogos (idêntica, pode rodar de novo).
--    O progresso de todos os jogos e os certificados somem junto (on delete cascade).
------------------------------------------------------------------------------------------
create or replace function public.apagar_minha_conta()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'é preciso estar logado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

------------------------------------------------------------------------------------------
-- 3. Certificado com código (base comum do hub, docs/certificados.md). As tabelas e funções já existem
--    (code-fauna-tudo.sql). O Mole.sql guarda as missões como objeto { id: { concluida: true, ... } }
--    em dados.missoes; o curso fecha com as 19 missões (10 câmaras e o projeto final). Ao acrescentar missões, suba o mínimo.
------------------------------------------------------------------------------------------
insert into public.certificado_cursos (jogo, sigla, curso_pt, curso_en, tabela, chave, campo_ok, minimo)
values ('sql', 'MSQ', 'Mole.sql · Bancos de dados e SQL', 'Mole.sql · Databases and SQL', 'progresso_sql', 'missoes', 'concluida', 19)
on conflict (jogo) do update set curso_pt = excluded.curso_pt, curso_en = excluded.curso_en,
  tabela = excluded.tabela, chave = excluded.chave, campo_ok = excluded.campo_ok, minimo = excluded.minimo;

-- 4. Métricas anônimas: a tabela eventos já aceita jogo = 'sql' (code-fauna-tudo.sql). Nada a fazer aqui.
