-- Authenticated users may upload only beneath their own user ID.
-- The existing Avatar bucket is public, so avatar images are publicly readable.
create policy "Users can upload their own avatars"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'Avatar'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
