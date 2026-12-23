-- =========================================================
-- AutoParts · RF16 – Estado de pedidos
-- =========================================================
-- Esquema real detectado en Supabase (schema public):
--   * public.pedidos  -> id, usuario_id, vehiculo_id, detalle_json,
--                        entrega, total, estado
--   * public.usuarios -> id, nombre, email, rol, password
--   * public.productos, public.vehiculos, public.compatibilidad
--
-- Este script NO crea tablas nuevas ni duplica datos:
--   * Reutiliza public.pedidos y su columna detalle_json (texto con JSON)
--     para guardar los productos, cantidades y precios del pedido.
--   * Reutiliza usuario_id (FK a usuarios) y vehiculo_id.
--   * Agrega a public.pedidos la fecha y los datos de contacto/entrega que
--     el panel necesita para listar y revisar los pedidos.
--   * Normaliza estado a los 4 estados de RF16 y entrega a retiro/despacho.
--
-- Formato canónico de detalle_json (texto JSON):
-- [
--   {
--     "producto_id": 12,
--     "codigo_interno": "REP-FRE-001",
--     "codigo_oem": "04465-0K380",
--     "nombre": "Pastillas de freno delanteras",
--     "calidad": "Original",
--     "precio_unitario": 45990,
--     "cantidad": 2,
--     "subtotal": 91980
--   }
-- ]
-- El panel también acepta un objeto con la lista en "items" o "productos".
--
-- Es idempotente: puedes ejecutarlo más de una vez sin perder datos.
-- Ejecútalo en Supabase -> SQL Editor como propietario del proyecto.
--
-- Valores canónicos:
--   estado  : 'pendiente' | 'en_preparacion' | 'listo_para_retiro' | 'despachado'
--   entrega : 'retiro' | 'despacho'
--
-- NOTA DE SEGURIDAD: el panel Admin.html actual escribe con la clave pública
-- y no inicia sesión (igual que sql/vehiculos-compatibilidad.sql). Las
-- políticas RLS de este script mantienen ese esquema de demostración; en
-- producción conviene autenticar al administrador y restringir las políticas.
-- =========================================================

-- 1) Columnas nuevas en pedidos (sin tocar las columnas existentes)
--    creado_en se agrega sin default para que los pedidos antiguos queden con
--    fecha vacía ("Sin fecha" en el panel) y luego se define default now()
--    para los pedidos nuevos.
alter table public.pedidos
  add column if not exists creado_en timestamptz,
  add column if not exists cliente_nombre text,
  add column if not exists cliente_email text,
  add column if not exists cliente_telefono text,
  add column if not exists direccion_entrega text,
  add column if not exists notas text;

alter table public.pedidos alter column creado_en set default now();

create index if not exists pedidos_creado_en_idx on public.pedidos (creado_en desc);
create index if not exists pedidos_estado_idx on public.pedidos (estado);
create index if not exists pedidos_usuario_id_idx on public.pedidos (usuario_id);

-- Documenta el contenido esperado de la columna existente detalle_json
comment on column public.pedidos.detalle_json is
  'JSON (texto) con los productos del pedido: [{"producto_id":1,"codigo_interno":"...","codigo_oem":"...","nombre":"...","calidad":"...","precio_unitario":1000,"cantidad":2,"subtotal":2000}]';

-- 2) Normalizar estado y entrega de los pedidos existentes (si los hay)
--    Antes se quitan las restricciones CHECK previas sobre estas columnas
--    para evitar conflictos con los valores anteriores.
do $$
declare
  c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname = 'pedidos'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ~* '(estado|entrega)'
  loop
    execute format('alter table public.pedidos drop constraint if exists %I', c.conname);
  end loop;
end $$;

update public.pedidos
set estado = 'pendiente'
where estado is null
   or btrim(estado) = ''
   or lower(btrim(estado)) in ('pendiente', 'pendientes', 'pending', 'nuevo', 'nueva');

update public.pedidos
set estado = 'en_preparacion'
where translate(lower(btrim(estado)), 'áéíóúü', 'aeiouu') in
  ('en preparacion', 'en_preparacion', 'preparacion', 'preparando', 'en proceso', 'en_proceso');

update public.pedidos
set estado = 'listo_para_retiro'
where translate(lower(btrim(estado)), 'áéíóúü', 'aeiouu') in
  ('listo para retiro', 'listo_para_retiro', 'listo', 'listo retiro', 'listo_retiro', 'listo para retirar');

update public.pedidos
set estado = 'despachado'
where lower(btrim(estado)) in ('despachado', 'despachada', 'enviado', 'enviada');

-- Cualquier estado heredado no reconocido pasa a 'pendiente' para que la
-- restricción CHECK no haga fallar la migración. Revísalo antes de ejecutar
-- el script si tu base tiene pedidos reales con otros estados.
update public.pedidos
set estado = 'pendiente'
where estado is null
   or estado not in ('pendiente', 'en_preparacion', 'listo_para_retiro', 'despachado');

update public.pedidos
set entrega = 'retiro'
where translate(lower(btrim(entrega)), 'áéíóúü', 'aeiouu') in
  ('retiro', 'retirar', 'retiro en tienda', 'retiro en local', 'presencial', 'tienda');

update public.pedidos
set entrega = 'despacho'
where translate(lower(btrim(entrega)), 'áéíóúü', 'aeiouu') in
  ('despacho', 'despachar', 'envio', 'domicilio', 'delivery', 'despacho a domicilio');

alter table public.pedidos alter column estado set default 'pendiente';
alter table public.pedidos alter column estado set not null;

alter table public.pedidos
  add constraint pedidos_estado_check
  check (estado in ('pendiente', 'en_preparacion', 'listo_para_retiro', 'despachado'));

-- Nota: entrega se normaliza a 'retiro' / 'despacho' cuando coincide con las
-- variantes conocidas, pero no se agrega CHECK para no romper pedidos antiguos
-- que usen otra etiqueta; el panel muestra cualquier valor de forma legible.

-- 3) Permisos y políticas RLS para el panel administrativo actual
--    Solo se toca public.pedidos: no se crean tablas ni se relajan permisos
--    de public.usuarios (que contiene la columna password).
alter table public.pedidos enable row level security;

grant select, update on public.pedidos to anon, authenticated;

drop policy if exists "pedidos lectura admin demo" on public.pedidos;
create policy "pedidos lectura admin demo"
  on public.pedidos for select
  to anon, authenticated
  using (true);

drop policy if exists "pedidos actualizacion admin demo" on public.pedidos;
create policy "pedidos actualizacion admin demo"
  on public.pedidos for update
  to anon, authenticated
  using (true)
  with check (estado in ('pendiente', 'en_preparacion', 'listo_para_retiro', 'despachado'));

-- 4) Verificación rápida (opcional, solo lectura)
-- select column_name, data_type, is_nullable
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'pedidos'
-- order by ordinal_position;
