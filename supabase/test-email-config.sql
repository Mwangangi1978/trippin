-- ─────────────────────────────────────────────────────────────────────────────
-- TEST email configuration
--
-- Points the result email at the Vercel preview domain and the personal Resend
-- sending domain, so you can test the full flow before trippinapp.co.uk is live.
--
-- Run in: Supabase Dashboard → SQL Editor (project ahfwscbfnbtvtxhjafqz)
-- Or from the Admin panel: Settings → Email sender + Trip guide attachment.
--
-- ⚠ Deploy the site FIRST. Resend fetches guide_pdf_url server-side to build the
--   attachment — if that URL 404s, the whole email fails to send, not just the PDF.
--   Check it resolves in a browser before running the quiz.
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.settings (key, value) values
  ('from_name',      'trippin'''),
  ('from_email',     'trippin@mail.denismwangangi.com'),
  ('site_url',       'https://trippin-sepia.vercel.app'),
  ('guide_pdf_url',  'https://trippin-sepia.vercel.app/trippin-barkada-guide.pdf'),
  ('guide_filename', 'Trippin-Ultimate-Barkada-Trip-Guide.pdf'),
  ('guide_title',    'The Ultimate Barkada Trip Guide'),
  ('guide_pages',    '34')
on conflict (key) do update set value = excluded.value, updated_at = now();

-- Confirm what the edge function will actually read:
select key, value from public.settings
where key in ('from_name','from_email','site_url','guide_pdf_url','guide_filename','guide_pages')
order by key;


-- ─────────────────────────────────────────────────────────────────────────────
-- SWITCH TO PRODUCTION later — run this once trippinapp.co.uk is verified in
-- Resend and the site is deployed there.
-- ─────────────────────────────────────────────────────────────────────────────
-- insert into public.settings (key, value) values
--   ('from_email',    'quiz@trippinapp.co.uk'),
--   ('site_url',      'https://trippinapp.co.uk'),
--   ('guide_pdf_url', 'https://trippinapp.co.uk/trippin-barkada-guide.pdf')
-- on conflict (key) do update set value = excluded.value, updated_at = now();


-- ─────────────────────────────────────────────────────────────────────────────
-- DEBUGGING — every send attempt is logged, including failures.
-- ─────────────────────────────────────────────────────────────────────────────
-- select l.created_at, l.email, l.persona_key, l.status, l.provider_id, l.error
-- from public.quiz_email_log l
-- order by l.created_at desc
-- limit 20;
