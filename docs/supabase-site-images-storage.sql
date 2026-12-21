-- AYOUB AI / Al-Qadri: one-time setup for every admin-managed site image.
-- Run in Supabase SQL Editor as the project owner. Images in this bucket are public
-- by design because the website renders them through getPublicUrl(). Upload/write
-- access remains restricted to the site's admin account.
-- IMPORTANT: if VITE_ADMIN_EMAIL is configured to a different value, replace this
-- email in the policies below with that exact admin email before running this file.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-images',
  'site-images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']::text[]
)
on conflict (id) do update
set name = excluded.name,
    public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Re-runnable: replace only this script's named policies.
drop policy if exists "site_images_admin_read" on storage.objects;
drop policy if exists "site_images_admin_insert" on storage.objects;
drop policy if exists "site_images_admin_update" on storage.objects;
drop policy if exists "site_images_admin_delete" on storage.objects;

-- Public bucket URLs can display image files without opening bucket listing or
-- write access. Authenticated admin SELECT is included for Storage upsert flows.
create policy "site_images_admin_read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'site-images'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'smadiayoub1@gmail.com'
);

create policy "site_images_admin_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'site-images'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'smadiayoub1@gmail.com'
);

create policy "site_images_admin_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'site-images'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'smadiayoub1@gmail.com'
)
with check (
  bucket_id = 'site-images'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'smadiayoub1@gmail.com'
);

create policy "site_images_admin_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'site-images'
  and lower(coalesce(auth.jwt() ->> 'email', '')) = 'smadiayoub1@gmail.com'
);

commit;
