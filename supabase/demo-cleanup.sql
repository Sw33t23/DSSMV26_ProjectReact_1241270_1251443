-- EcoGuide — limpeza dos dados de teste antes da apresentação.
-- Correr UMA vez no SQL Editor do Supabase, depois de confirmar que
-- os utilizadores "teste*" e os ecopontos de teste já não são
-- precisos. NÃO é executado pela app.
--
-- O que faz:
--   1) Apaga os registos e os utilizadores de teste (teste1..testeN).
--   2) Apaga ecopontos de teste: "ecoponto1" (coordenadas 0,0) e os
--      duplicados "Ecoponto Próximo (timestamp)".
--   3) Semeia ecocentros reais da área do Porto/Gaia (os mesmos de
--      supabase/schema.sql), sem duplicar se já existirem.
--
-- Depois disto, registar na app o utilizador de demo e fazer 2-3
-- registos de reciclagem para o ranking/medalhas ficarem
-- apresentáveis. O trigger de pontos mantém os totais coerentes.

begin;

delete from public.recycle_records
where user_id in (select id from public.users where username like 'teste%');

delete from public.users
where username like 'teste%';

delete from public.ecopontos
where name = 'ecoponto1'
   or name like 'Ecoponto Próximo (%)';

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

-- Verificação (correr depois, em separado — o SQL Editor mostra só
-- o último resultado, por isso vai numa query única):
--   select 'users' as tabela, count(*) from public.users
--   union all select 'ecopontos', count(*) from public.ecopontos
--   union all select 'recycle_records', count(*) from public.recycle_records;
