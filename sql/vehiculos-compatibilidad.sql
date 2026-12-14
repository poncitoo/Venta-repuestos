-- =========================================================
-- AutoParts · Vehículos y compatibilidad de repuestos
-- =========================================================
-- El storefront funciona con estas dos tablas:
--   * public.vehiculos      → marca, modelo, año y motorización
--   * public.compatibilidad → qué producto sirve para qué vehículo
--
-- Si las tablas ya existen (como en el proyecto actual), este script solo
-- agrega índices y políticas de lectura. Ejecútalo en el SQL Editor de
-- Supabase como propietario del proyecto.
--
-- IMPORTANTE: el panel Admin.html actual escribe con la clave pública y no
-- inicia sesión, por lo que las políticas de escritura para "anon" están
-- incluidas más abajo solo para no romperlo. En producción conviene mover
-- el panel a Supabase Auth y eliminar ese bloque.
-- =========================================================

create table if not exists public.vehiculos (
  id bigint generated always as identity primary key,
  marca text not null,
  modelo text not null,
  anio integer not null check (anio between 1950 and 2100),
  motor text not null default '',
  creado_en timestamptz not null default now()
);

create table if not exists public.compatibilidad (
  id bigint generated always as identity primary key,
  producto_id bigint not null references public.productos(id) on delete cascade,
  vehiculo_id bigint not null references public.vehiculos(id) on delete cascade,
  creado_en timestamptz not null default now()
);

-- Evita registrar el mismo vínculo dos veces. Si ya hay duplicados, elimínalos
-- antes de crear el índice único.
create unique index if not exists compatibilidad_producto_vehiculo_uidx
  on public.compatibilidad (producto_id, vehiculo_id);

create index if not exists vehiculos_marca_modelo_idx
  on public.vehiculos (marca, modelo, anio);

create index if not exists compatibilidad_vehiculo_idx
  on public.compatibilidad (vehiculo_id);

alter table public.vehiculos enable row level security;
alter table public.compatibilidad enable row level security;

-- Lectura pública: la usa el storefront para los selectores y el filtrado.
drop policy if exists "vehiculos lectura publica" on public.vehiculos;
create policy "vehiculos lectura publica"
  on public.vehiculos for select
  to anon, authenticated
  using (true);

drop policy if exists "compatibilidad lectura publica" on public.compatibilidad;
create policy "compatibilidad lectura publica"
  on public.compatibilidad for select
  to anon, authenticated
  using (true);

-- Escritura desde el panel actual (clave pública, sin sesión).
-- Elimina este bloque cuando Admin.html use Supabase Auth.
drop policy if exists "vehiculos escritura admin demo" on public.vehiculos;
create policy "vehiculos escritura admin demo"
  on public.vehiculos for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "compatibilidad escritura admin demo" on public.compatibilidad;
create policy "compatibilidad escritura admin demo"
  on public.compatibilidad for all
  to anon, authenticated
  using (true)
  with check (true);
