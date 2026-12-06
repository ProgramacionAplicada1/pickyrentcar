-- ============================================================================
-- PickyRentCar — 024_avatars_select_own.sql
-- ============================================================================
-- Supabase Storage exige permiso SELECT además de DELETE para `remove()`
-- (y SELECT + UPDATE para reemplazar). Sin esto, al cambiar o quitar la foto
-- de perfil el archivo anterior no se borraba y quedaba huérfano en `avatars`.
--
-- SELECT solo sobre la carpeta propia: cada usuario puede ver/borrar sus
-- fotos, pero no listar las de otros. Las fotos se siguen mostrando a todos
-- mediante su URL pública (bucket público), que no depende de esta policy.
-- Idempotente.
-- ============================================================================

drop policy if exists "Users read own avatar folder" on storage.objects;
create policy "Users read own avatar folder"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ============================================================================
-- Fin de 024_avatars_select_own.sql
-- ============================================================================
