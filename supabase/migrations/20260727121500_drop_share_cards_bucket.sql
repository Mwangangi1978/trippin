-- Reverts 20260727120000_share_cards_bucket.sql.
-- The Instagram Stories link-sticker flow it was built for turned out to be
-- unachievable from a website on either platform (requires native app pasteboard/
-- FileProvider access) — dropping the unused public upload bucket rather than
-- leave open infrastructure around.

-- The bucket row itself is dropped via the Storage REST API (DELETE /storage/v1/bucket/share-cards),
-- not SQL — Supabase blocks direct writes to storage.buckets ("Direct deletion from storage tables
-- is not allowed. Use the Storage API instead.").
drop policy if exists "public_upload_share_cards" on storage.objects;
drop policy if exists "public_read_share_cards" on storage.objects;
