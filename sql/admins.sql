-- Tabla de administradores. Solo permite consultar el registro del usuario
-- autenticado; las altas deben ejecutarse desde el SQL Editor.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.admins enable row level security;
grant select on public.admins to authenticated;

drop policy if exists "ver mi propio registro admin" on public.admins;
create policy "ver mi propio registro admin"
  on public.admins
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Después de que el usuario inicie sesión al menos una vez, agrega su cuenta:
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'TU-CORREO@gmail.com';
