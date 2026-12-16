-- =========================================================
-- autoparts · vehiculos y compatibilidad de repuestos
-- =========================================================
-- el storefront funciona con estas dos tablas:
--   * public.vehiculos      → marca, modelo, ano y motorizacion
--   * public.compatibilidad → que producto sirve para que vehiculo
--
-- si las tablas ya existen (como en el proyecto actual), este script solo
-- agrega indices y politicas de lectura. ejecutalo en el sql editor de
-- supabase como propietario del proyecto.
--
-- importante: el panel admin.html actual escribe con la clave publica y no
-- inicia sesion, por lo que las politicas de escritura para "anon" estan
-- incluidas mas abajo solo para no romperlo. en produccion conviene mover
-- el panel a supabase auth y eliminar ese bloque.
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

-- evita registrar el mismo vinculo dos veces. si ya hay duplicados, eliminalos
-- antes de crear el indice unico.
create unique index if not exists compatibilidad_producto_vehiculo_uidx
  on public.compatibilidad (producto_id, vehiculo_id);

create index if not exists vehiculos_marca_modelo_idx
  on public.vehiculos (marca, modelo, anio);

create index if not exists compatibilidad_vehiculo_idx
  on public.compatibilidad (vehiculo_id);

alter table public.vehiculos enable row level security;
alter table public.compatibilidad enable row level security;

-- lectura publica: la usa el storefront para los selectores y el filtrado.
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

-- escritura desde el panel actual (clave publica, sin sesion).
-- elimina este bloque cuando admin.html use supabase auth.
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
