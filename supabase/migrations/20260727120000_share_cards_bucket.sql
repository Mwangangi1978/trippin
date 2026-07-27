-- Public storage bucket for generated persona share-cards.
-- Needed so the Instagram Stories "link sticker" deep link (Android in particular)
-- has a public HTTPS URL to fetch the image from — it cannot read a local blob URL.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('share-cards', 'share-cards', true, 5242880, array['image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Anyone can read (bucket is public anyway, but explicit policy is required for storage.objects RLS)
create policy "public_read_share_cards"
  on storage.objects for select
  using (bucket_id = 'share-cards');

-- Anyone can upload their own generated card — quiz takers aren't authenticated.
-- Restricted to PNG + 5MB by the bucket config above.
create policy "public_upload_share_cards"
  on storage.objects for insert
  with check (bucket_id = 'share-cards');
