-- EcoGuide — schema completo da base de dados (Supabase/PostgreSQL).
-- Permite recriar o backend do zero num projeto Supabase novo:
-- tabelas, trigger de pontos, RLS e ecopontos de exemplo.
-- É idempotente: pode ser corrido outra vez sem efeitos secundários.
--
-- Nota de segurança (limitação conhecida do projeto): a autenticação
-- é custom (tabela users própria, sem Supabase Auth) e as passwords
-- estão em texto simples, por isso as policies de RLS são permissivas
-- para anon/authenticated. Segurança real exige migrar para Supabase
-- Auth com policies por auth.uid() e hashing de passwords.

begin;

-- Tabelas -------------------------------------------------------------

create table if not exists public.users (
  id bigint generated always as identity primary key,
  username text not null unique,
  password text not null,
  total_points bigint not null default 0,
  created_at timestamp not null default now()
);

create table if not exists public.ecopontos (
  id bigint generated always as identity primary key,
  name text not null,
  latitude double precision not null,
  longitude double precision not null,
  created_at timestamp with time zone not null default now()
);

create table if not exists public.recycle_records (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users (id) on delete cascade,
  ecoponto_id bigint references public.ecopontos (id) on delete set null,
  sacks_yellow smallint not null default 0 check (sacks_yellow between 0 and 100),
  sacks_green smallint not null default 0 check (sacks_green between 0 and 100),
  sacks_blue smallint not null default 0 check (sacks_blue between 0 and 100),
  points_earned integer not null default 0,
  created_at timestamp with time zone not null default now()
);

-- Trigger de pontos: a BD é a única fonte de verdade de
-- users.total_points (INSERT soma, UPDATE soma a diferença,
-- DELETE subtrai, nunca abaixo de zero).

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

-- RLS + policies permissivas (ver nota de segurança no topo) ---------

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

-- Ecopontos de exemplo (ecocentros reais da área do Porto/Gaia,
-- coordenadas verificadas via Google Places a 2027-01-01).
-- Os ecopontos perto do utilizador vêm em tempo real do Google
-- Places/OpenStreetMap; estes são a base registada na BD.

insert into public.ecopontos (name, latitude, longitude)
select v.name, v.latitude, v.longitude
from (values
  ('Ecocentro da Prelada', 41.1742155, -8.624573),
  ('Ecocentro Vilar do Paraíso', 41.1128027, -8.6176107),
  ('Ecocentro Anta e Guetim', 41.0124863, -8.6287491),
  ('Ecocentro de Ermesinde', 41.2226466, -8.5594527)
) as v(name, latitude, longitude)
where not exists (
  select 1 from public.ecopontos e where e.name = v.name
);

commit;
