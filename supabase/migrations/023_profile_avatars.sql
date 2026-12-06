-- ============================================================================
-- PickyRentCar — 023_profile_avatars.sql
-- ============================================================================
-- Fotos de perfil para clientes y administradores.
--
-- Bucket público `avatars` (las fotos se muestran en menús y perfiles).
-- Ruta: avatars/{user_id}/avatar-{timestamp}.{webp|jpg}
-- La app reduce la imagen en el navegador (lado mayor 512 px) antes de subirla.
--
-- Cada usuario solo puede subir, reemplazar o borrar archivos de su carpeta.
-- No hay policy de SELECT: el bucket es público, así que las URLs públicas
-- funcionan sin ella y nadie puede listar las fotos de otros.
--
-- profiles.avatar_url ya existe (012) y el usuario puede actualizarlo
-- (GRANT update de 012/022).
-- Idempotente.
-- ============================================================================

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2 * 1024 * 1024,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users upload own avatar" on storage.objects;
create policy "Users upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users update own avatar" on storage.objects;
create policy "Users update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete own avatar" on storage.objects;
create policy "Users delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;

-- ============================================================================
-- Fin de 023_profile_avatars.sql
-- ============================================================================
