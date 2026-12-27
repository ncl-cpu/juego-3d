-- Cuentas y tabla de tiempos online de Furia R34.
-- Las tablas no son accesibles desde fuera: todo pasa por las funciones de abajo.
create extension if not exists pgcrypto with schema extensions;

create table public.jugadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (nombre ~ '^[A-Za-z0-9_]{3,16}$'),
  clave_hash text not null,
  fallos int not null default 0,
  bloqueado_hasta timestamptz,
  creado timestamptz not null default now()
);
create unique index jugadores_nombre on public.jugadores (lower(nombre));

create table public.sesiones (
  token_hash bytea primary key,
  jugador_id uuid not null references public.jugadores on delete cascade,
  expira timestamptz not null default now() + interval '90 days'
);
create index sesiones_jugador on public.sesiones (jugador_id);

-- solo se guarda la mejor marca de cada jugador en cada pista y modo
create table public.tiempos (
  jugador_id uuid not null references public.jugadores on delete cascade,
  pista text not null check (pista in ('ciudad','bosque','lago','nieve')),
  modo text not null check (modo in ('una','tres')),
  ms int not null,
  creado timestamptz not null default now(),
  primary key (jugador_id, pista, modo)
);
create index tiempos_top on public.tiempos (pista, modo, ms, creado);

alter table public.jugadores enable row level security;
alter table public.sesiones enable row level security;
alter table public.tiempos enable row level security;
revoke all on public.jugadores, public.sesiones, public.tiempos from anon, authenticated;

create function public.abrir_sesion(p_jugador uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from public.sesiones where jugador_id = p_jugador and expira < now();
  insert into public.sesiones (token_hash, jugador_id) values (extensions.digest(v_token, 'sha256'), p_jugador);
  return v_token;
end $$;

create function public.registrar(p_nombre text, p_clave text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if p_nombre is null or p_nombre !~ '^[A-Za-z0-9_]{3,16}$' then
    return json_build_object('error', 'El nombre debe tener de 3 a 16 letras, números o _');
  end if;
  if p_clave is null or length(p_clave) < 6 or octet_length(p_clave) > 72 then
    return json_build_object('error', 'La contraseña debe tener de 6 a 72 caracteres');
  end if;
  if (select count(*) from public.jugadores where creado > now() - interval '1 minute') >= 20 then
    return json_build_object('error', 'Demasiados registros ahora mismo. Prueba en un minuto');
  end if;
  begin
    insert into public.jugadores (nombre, clave_hash)
    values (p_nombre, extensions.crypt(p_clave, extensions.gen_salt('bf', 10))) returning id into v_id;
  exception when unique_violation then
    return json_build_object('error', 'Ese nombre ya está en uso');
  end;
  return json_build_object('nombre', p_nombre, 'token', public.abrir_sesion(v_id));
end $$;

create function public.entrar(p_nombre text, p_clave text) returns json
language plpgsql security definer set search_path = '' as $$
declare j public.jugadores;
begin
  select * into j from public.jugadores where lower(nombre) = lower(p_nombre) for update;
  if not found then return json_build_object('error', 'Nombre o contraseña incorrectos'); end if;
  if j.bloqueado_hasta > now() then
    return json_build_object('error', 'Demasiados intentos. Espera 5 minutos');
  end if;
  if j.clave_hash <> extensions.crypt(coalesce(p_clave, ''), j.clave_hash) then
    update public.jugadores set
      fallos = case when fallos >= 7 then 0 else fallos + 1 end,
      bloqueado_hasta = case when fallos >= 7 then now() + interval '5 minutes' end
    where id = j.id;
    return json_build_object('error', 'Nombre o contraseña incorrectos');
  end if;
  update public.jugadores set fallos = 0, bloqueado_hasta = null where id = j.id;
  return json_build_object('nombre', j.nombre, 'token', public.abrir_sesion(j.id));
end $$;

create function public.salir(p_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.sesiones where token_hash = extensions.digest(p_token, 'sha256');
$$;

create function public.guardar_tiempo(p_token text, p_pista text, p_modo text, p_ms int) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_min int; v_mejor int; v_fecha timestamptz; v_puesto bigint;
begin
  select jugador_id into v_id from public.sesiones
  where token_hash = extensions.digest(p_token, 'sha256') and expira > now();
  if v_id is null then return json_build_object('error', 'sesion'); end if;
  -- tiempo mínimo creíble (la longitud de la pista a 80 m/s)
  v_min := case p_pista when 'ciudad' then 20000 when 'bosque' then 16000 when 'lago' then 17000 when 'nieve' then 14000 end;
  if p_modo = 'tres' then v_min := v_min * 3; end if;
  if v_min is null or p_modo not in ('una','tres') or p_ms is null or p_ms < v_min or p_ms > 3600000 then
    return json_build_object('error', 'Tiempo no válido');
  end if;
  insert into public.tiempos as t (jugador_id, pista, modo, ms) values (v_id, p_pista, p_modo, p_ms)
  on conflict (jugador_id, pista, modo) do update set ms = excluded.ms, creado = now() where excluded.ms < t.ms;
  select ms, creado into v_mejor, v_fecha from public.tiempos where jugador_id = v_id and pista = p_pista and modo = p_modo;
  select count(*) + 1 into v_puesto from public.tiempos
  where pista = p_pista and modo = p_modo and (ms < v_mejor or (ms = v_mejor and creado < v_fecha));
  return json_build_object('mejor', v_mejor, 'puesto', v_puesto);
end $$;

create function public.top_tiempos(p_pista text, p_modo text) returns table (nombre text, ms int)
language sql stable security definer set search_path = '' as $$
  select j.nombre, t.ms from public.tiempos t join public.jugadores j on j.id = t.jugador_id
  where t.pista = p_pista and t.modo = p_modo order by t.ms, t.creado limit 20;
$$;

revoke execute on function public.abrir_sesion(uuid) from public, anon, authenticated;
revoke execute on function public.registrar(text,text), public.entrar(text,text), public.salir(text),
  public.guardar_tiempo(text,text,text,int), public.top_tiempos(text,text) from public;
grant execute on function public.registrar(text,text), public.entrar(text,text), public.salir(text),
  public.guardar_tiempo(text,text,text,int), public.top_tiempos(text,text) to anon, authenticated;

-- ---- Progreso en la cuenta (v9): dinero, misiones, compras, carros puestos e historia ----
-- Aplicado como la migración "progreso_en_la_cuenta". Gana la versión con el rev más alto; si el servidor ya tiene
-- uno mayor, guardar_progreso devuelve conflicto y el cliente une los dos avances (src/misiones.js).
create table public.progreso (
  jugador_id uuid primary key references public.jugadores on delete cascade,
  datos jsonb not null check (jsonb_typeof(datos) = 'object' and octet_length(datos::text) <= 20000),
  rev bigint not null check (rev >= 1),
  actualizado timestamptz not null default now()
);
alter table public.progreso enable row level security;
revoke all on public.progreso from anon, authenticated;

create function public.cargar_progreso(p_token text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; r public.progreso;
begin
  select jugador_id into v_id from public.sesiones
  where token_hash = extensions.digest(p_token, 'sha256') and expira > now();
  if v_id is null then return json_build_object('error', 'sesion'); end if;
  select * into r from public.progreso where jugador_id = v_id;
  if not found then return json_build_object('rev', 0, 'datos', null); end if;
  return json_build_object('rev', r.rev, 'datos', r.datos);
end $$;

create function public.guardar_progreso(p_token text, p_datos jsonb, p_rev bigint) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; r public.progreso;
begin
  select jugador_id into v_id from public.sesiones
  where token_hash = extensions.digest(p_token, 'sha256') and expira > now();
  if v_id is null then return json_build_object('error', 'sesion'); end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object' or octet_length(p_datos::text) > 20000
     or p_rev is null or p_rev < 1 or p_rev > 1000000000
     or (p_datos ? 'dinero' and (jsonb_typeof(p_datos->'dinero') <> 'number'
         or (p_datos->>'dinero')::numeric not between 0 and 100000000)) then
    return json_build_object('error', 'Datos no válidos');
  end if;
  insert into public.progreso as t (jugador_id, datos, rev) values (v_id, p_datos, p_rev)
  on conflict (jugador_id) do update set datos = excluded.datos, rev = excluded.rev, actualizado = now()
  where excluded.rev >= t.rev;
  select * into r from public.progreso where jugador_id = v_id;
  if r.rev > p_rev then return json_build_object('conflicto', true, 'rev', r.rev, 'datos', r.datos); end if;
  return json_build_object('rev', r.rev);
end $$;

revoke execute on function public.cargar_progreso(text), public.guardar_progreso(text,jsonb,bigint) from public;
grant execute on function public.cargar_progreso(text), public.guardar_progreso(text,jsonb,bigint) to anon, authenticated;

-- NOTA: en la base ya existían, creados fuera de este repositorio por otra sesión, las columnas jugadores.saldo y
-- jugadores.supra_desbloqueado, la tabla misiones_cobradas y las funciones economia_estado, reclamar_mision y comprar_supra
-- (una economía en el servidor con otras misiones). El juego actual NO las usa y no se tocaron.
