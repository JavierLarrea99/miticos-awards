-- =====================================================================
--  MOTY 2026 · actualización 2 (jurado 60 % + público 40 %)
--  Se pega entero en Supabase → SQL Editor → Run. Se puede repetir sin miedo.
--  No borra ningún voto.
-- =====================================================================
begin;

-- 1) El jurado: cuatro puestos. El voto de cada uno vale lo mismo.
create table if not exists public.jurado (
  plaza  int  primary key check (plaza between 1 and 4),
  nombre text not null check (char_length(nombre) between 1 and 24),
  email  text unique check (email = lower(email))
);
insert into public.jurado (plaza, nombre, email) values
  (1, 'Javier', 'larreagallego@gmail.com'),
  (2, 'Nacho',  null),
  (3, 'Rubén',  null),
  (4, 'Moha',   null)
on conflict (plaza) do nothing;

alter table public.jurado enable row level security;
drop policy if exists "admin ve el jurado" on public.jurado;
create policy "admin ve el jurado" on public.jurado for select to authenticated using (es_admin());
revoke all on public.jurado from anon, authenticated;
grant select on public.jurado to authenticated;            -- las filas las decide la política de arriba

-- 2) Ajustes nuevos
alter table public.ajustes add column if not exists registro_abierto  boolean not null default true;
alter table public.ajustes add column if not exists gala_paso         int     not null default 0;
alter table public.ajustes add column if not exists categorias_ocultas text[] not null default '{}';
alter table public.ajustes add column if not exists peso_jurado        int     not null default 60 check (peso_jurado between 0 and 100);
alter table public.ajustes add column if not exists min_publico        int     not null default 5  check (min_publico >= 1);

-- 3) Votos limpios: nadie puede repetir el mismo nominado en su top
create or replace function public.ranking_valido(r text[]) returns boolean
language sql immutable as $$
  select r is not null
     and coalesce(array_length(r, 1), 0) between 1 and 5
     and (select count(*) = count(distinct x) and bool_and(x is not null and char_length(x) between 1 and 80) from unnest(r) as x)
$$;
alter table public.votos drop constraint if exists votos_ranking_valido;
alter table public.votos add  constraint votos_ranking_valido check (ranking_valido(ranking) and char_length(categoria) between 1 and 60) not valid;

-- ¿Se puede votar ahora mismo en esta categoría?
create or replace function public.se_puede_votar(cat text) returns boolean
language sql stable security definer set search_path = public as $$
  select a.votacion_abierta and not a.resultados_publicos
     and not (cat = any (a.categorias_reveladas)) and not (cat = any (a.categorias_ocultas))
  from ajustes a where a.id = 1
$$;

drop policy if exists "ver mis votos" on public.votos;
create policy "ver mis votos" on public.votos for select to authenticated using (email = mi_email());
drop policy if exists "votar" on public.votos;
create policy "votar" on public.votos for insert to authenticated
  with check (email = mi_email() and es_votante() and se_puede_votar(categoria));
-- El voto es definitivo: un voto por persona y categoría, sin cambios ni borrados.
-- Cada categoría va por separado, así que se puede votar en unas y saltarse otras.
drop policy if exists "cambiar voto" on public.votos;
drop policy if exists "borrar voto" on public.votos;
revoke all on public.votos from anon, authenticated;
grant select, insert on public.votos to authenticated;

-- Solo Javier: dejar una categoría a cero si cambian sus nominados. No dice de quién eran los votos.
create or replace function public.vaciar_votos(cat text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not es_admin() then raise exception 'Solo el organizador puede borrar votos'; end if;
  delete from votos where categoria = cat;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.vaciar_votos(text) from public, anon;
grant execute on function public.vaciar_votos(text) to authenticated;

-- 4) El recuento
--    Puntos de cada papeleta: 1º = 10, 2º = 7, 3º = 5, 4º = 3, 5º = 1.
--    Nota de 0 a 100 = 100 sería ser el 1º de todo el mundo.
--      · Con 5 o más votos del público: jurado 60 % (15 % cada uno) + público 40 %.
--      · Con menos de 5: el jurado decide el 100 %.
--    Si alguien del jurado no vota una categoría, su parte se reparte entre los que sí.
create or replace function public.recuento()
returns table (categoria text, nominado text, puesto int, nota numeric, nota_jurado numeric, nota_publico numeric,
               primeros_jurado int, primeros_publico int, votos_jurado int, votos_publico int, cuenta_publico boolean)
language sql stable security definer set search_path = public as $$
  with aj as (select peso_jurado, min_publico from ajustes where id = 1),
  v as (
    select v.categoria, v.ranking, exists (select 1 from jurado j where j.email = v.email) as es_jurado
    from votos v
  ),
  n as (
    select v.categoria, count(*) filter (where es_jurado)::int as nj, count(*) filter (where not es_jurado)::int as np
    from v group by v.categoria
  ),
  pesos as (
    select n.*, (n.np >= aj.min_publico) as vale,
           case when n.nj = 0 then 0 when n.np >= aj.min_publico then aj.peso_jurado else 100 end::numeric as wj,
           case when n.np < aj.min_publico then 0 when n.nj = 0 then 100 else 100 - aj.peso_jurado end::numeric as wp
    from n cross join aj
  ),
  p as (
    select v.categoria, r.nominado, v.es_jurado, r.pos::int as pos,
           ((array[10, 7, 5, 3, 1])[r.pos::int])::numeric as pts
    from v cross join lateral unnest(v.ranking) with ordinality as r(nominado, pos)
  ),
  s as (
    select p.categoria, p.nominado,
           coalesce(sum(pts) filter (where es_jurado), 0)     as pj,
           coalesce(sum(pts) filter (where not es_jurado), 0) as pp,
           (count(*) filter (where es_jurado and pos = 1))::int     as uj,
           (count(*) filter (where not es_jurado and pos = 1))::int as up
    from p group by p.categoria, p.nominado
  ),
  t as (
    select s.*, w.nj, w.np, w.vale,
           case when w.nj > 0 then w.wj * s.pj / (10 * w.nj) else 0 end as fj,
           case when w.np > 0 then w.wp * s.pp / (10 * w.np) else 0 end as fp
    from s join pesos w using (categoria)
  )
  select t.categoria, t.nominado,
         (rank() over (partition by t.categoria order by round(t.fj + t.fp, 6) desc, t.uj desc, t.pp desc, t.up desc))::int,
         round(t.fj + t.fp, 2), round(t.fj, 2), round(t.fp, 2), t.uj, t.up, t.nj, t.np, t.vale
  from t
$$;
revoke all on function public.recuento() from public, anon, authenticated;     -- solo la usan las dos de abajo

-- Para todos: solo lo que ya se ha revelado
drop function if exists public.resultados();
create function public.resultados()
returns table (categoria text, nominado text, puesto int, nota numeric, nota_jurado numeric, nota_publico numeric,
               primeros_jurado int, primeros_publico int, votos_jurado int, votos_publico int, cuenta_publico boolean)
language sql stable security definer set search_path = public as $$
  select r.* from recuento() r, ajustes a
  where a.id = 1 and (a.resultados_publicos or r.categoria = any (a.categorias_reveladas))
    and not (r.categoria = any (a.categorias_ocultas))
  order by r.categoria, r.puesto
$$;
grant execute on function public.resultados() to anon, authenticated;

-- Para Javier: todo, en directo y sin decir quién ha votado
create or replace function public.resultados_en_vivo()
returns table (categoria text, nominado text, puesto int, nota numeric, nota_jurado numeric, nota_publico numeric,
               primeros_jurado int, primeros_publico int, votos_jurado int, votos_publico int, cuenta_publico boolean)
language sql stable security definer set search_path = public as $$
  select r.* from recuento() r where es_admin() order by r.categoria, r.puesto
$$;
revoke all on function public.resultados_en_vivo() from public, anon;
grant execute on function public.resultados_en_vivo() to authenticated;

-- Ya no existe ninguna forma de ver quién ha votado
drop function if exists public.quien_ha_votado();
drop function if exists public.participacion();

-- 5) Mi ficha: nombre, si soy del jurado y si organizo
create or replace function public.mi_ficha()
returns table (nombre text, es_admin boolean, jurado int, nombre_jurado text)
language sql stable security definer set search_path = public as $$
  select v.nombre, coalesce(v.es_admin, false), j.plaza, j.nombre
  from (select mi_email() as e) yo
  left join votantes v on v.email = yo.e
  left join jurado   j on j.email = yo.e
  where yo.e <> '' and (v.email is not null or j.email is not null)
$$;
revoke all on function public.mi_ficha() from public, anon;
grant execute on function public.mi_ficha() to authenticated;

-- Los nombres del jurado son públicos; sus correos, no
create or replace function public.nombres_jurado()
returns table (plaza int, nombre text)
language sql stable security definer set search_path = public as $$
  select plaza, nombre from jurado order by plaza
$$;
grant execute on function public.nombres_jurado() to anon, authenticated;

-- 6) Javier reparte los puestos del jurado
create or replace function public.guardar_jurado(plaza_v int, nombre_v text, correo text)
returns void language plpgsql security definer set search_path = public as $$
declare c text := nullif(lower(trim(coalesce(correo, ''))), ''); n text := trim(coalesce(nombre_v, ''));
begin
  if not es_admin() then raise exception 'Solo el organizador puede cambiar el jurado'; end if;
  if plaza_v not between 1 and 4 then raise exception 'Ese puesto no existe'; end if;
  if char_length(n) < 1 or char_length(n) > 24 then raise exception 'Escribe un nombre de hasta 24 letras'; end if;
  if c is not null and c !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Ese correo no parece válido'; end if;
  if c is not null and exists (select 1 from jurado j where j.email = c and j.plaza <> plaza_v) then
    raise exception 'Ese correo ya ocupa otro puesto del jurado';
  end if;
  insert into jurado as j (plaza, nombre, email) values (plaza_v, n, c)
  on conflict (plaza) do update set nombre = excluded.nombre, email = excluded.email;
end $$;
revoke all on function public.guardar_jurado(int, text, text) from public, anon;
grant execute on function public.guardar_jurado(int, text, text) to authenticated;

-- 7) Entrar: el jurado entra siempre, aunque la inscripción esté cerrada
create or replace function public.puede_entrar(correo text) returns boolean
language sql stable security definer set search_path = public as $$
  select (select registro_abierto from ajustes where id = 1)
      or exists (select 1 from votantes where email = lower(trim(correo)))
      or exists (select 1 from jurado   where email = lower(trim(correo)))
$$;
grant execute on function public.puede_entrar(text) to anon, authenticated;

create or replace function public.unirme(nombre_v text)
returns void language plpgsql security definer set search_path = public as $$
declare correo text := mi_email(); n text := trim(coalesce(nombre_v, ''));
begin
  if auth.uid() is null or correo = '' then raise exception 'Tienes que entrar primero'; end if;
  if not exists (select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'Correo sin verificar';
  end if;
  if char_length(n) < 2 or char_length(n) > 24 then raise exception 'El nombre debe tener entre 2 y 24 letras'; end if;
  if exists (select 1 from votantes where email = correo) then
    update votantes set nombre = n where email = correo; return;
  end if;
  if not puede_entrar(correo) then raise exception 'La inscripción está cerrada'; end if;
  insert into votantes (email, nombre) values (correo, n);
end $$;
revoke all on function public.unirme(text) from public, anon;
grant execute on function public.unirme(text) to authenticated;

-- El organizador se llama Javier (antes ponía Fitxi)
update public.votantes set nombre = 'Javier' where email = 'larreagallego@gmail.com' and nombre = 'Fitxi';

commit;
notify pgrst, 'reload schema';
select 'Listo' as estado, (select count(*) from public.jurado) as puestos_del_jurado, (select count(*) from public.votos) as votos_guardados;
