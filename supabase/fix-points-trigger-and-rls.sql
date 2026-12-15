-- EcoGuide — correção do trigger de pontos e ativação de RLS
-- Correr uma vez no SQL Editor do Supabase (projeto EcoGuide).
-- É idempotente: pode ser corrido outra vez sem efeitos secundários.
--
-- Contexto (verificado em 2026-12-15):
--   * Existia o trigger tr_update_points_after_recycle só para INSERT,
--     e a app também atualizava users.total_points manualmente.
--     Resultado: lógica duplicada e frágil (editar/apagar dependia só
--     da app; criar dependia dos dois a escreverem o mesmo valor).
--   * RLS estava desligado em users, recycle_records e ecopontos.
--
-- Correção:
--   1) A base de dados passa a ser a única fonte de verdade dos pontos:
--      o trigger trata INSERT (+points_earned), UPDATE (diferença) e
--      DELETE (-points_earned). A app deixa de atualizar total_points
--      e passa a reler o utilizador depois de cada operação.
--   2) RLS ligado nas três tabelas, com policies permissivas para os
--      papéis anon/authenticated. NOTA: como a autenticação é custom
--      (tabela users própria, sem Supabase Auth), as policies não
--      conseguem restringir por utilizador; isto resolve o aviso de
--      "RLS disabled" e deixa a estrutura pronta, mas o acesso com a
--      anon key continua aberto. Segurança real exige migrar para
--      Supabase Auth e policies com auth.uid().

begin;

-- 1) Trigger de pontos completo -------------------------------------

create or replace function public.update_user_points_after_recycle()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    update public.users
       set total_points = coalesce(total_points, 0) + new.points_earned
     where id = new.user_id;
    return new;
  elsif tg_op = 'UPDATE' then
    update public.users
       set total_points = greatest(
             0,
             coalesce(total_points, 0) + (new.points_earned - old.points_earned)
           )
     where id = new.user_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.users
       set total_points = greatest(0, coalesce(total_points, 0) - old.points_earned)
     where id = old.user_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists tr_update_points_after_recycle on public.recycle_records;

create trigger tr_update_points_after_recycle
after insert or update of points_earned or delete on public.recycle_records
for each row execute function public.update_user_points_after_recycle();

-- 2) RLS + policies permissivas --------------------------------------

alter table public.users enable row level security;
alter table public.recycle_records enable row level security;
alter table public.ecopontos enable row level security;

drop policy if exists "ecoguide anon all" on public.users;
create policy "ecoguide anon all" on public.users
  for all to anon, authenticated
  using (true) with check (true);

drop policy if exists "ecoguide anon all" on public.recycle_records;
create policy "ecoguide anon all" on public.recycle_records
  for all to anon, authenticated
  using (true) with check (true);

drop policy if exists "ecoguide anon all" on public.ecopontos;
create policy "ecoguide anon all" on public.ecopontos
  for all to anon, authenticated
  using (true) with check (true);

commit;

-- Verificação (correr depois, em separado):
--   select trigger_name, event_manipulation
--   from information_schema.triggers
--   where event_object_table = 'recycle_records';
--   -- esperado: 3 linhas (INSERT, UPDATE, DELETE)
--
--   select relname, relrowsecurity from pg_class
--   where relnamespace = 'public'::regnamespace
--     and relname in ('users', 'recycle_records', 'ecopontos');
--   -- esperado: true nas três
