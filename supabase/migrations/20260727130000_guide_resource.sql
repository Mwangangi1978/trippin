-- Guide resource: persona → page deep-link mapping, email settings, and a send log.
-- Powers the "Based on X you'd enjoy page Y on how to Z" block in the result email.

-- ─── PERSONAS: resource mapping ───────────────────────────────────────────────
alter table public.personas
  add column if not exists resource_page    integer,
  add column if not exists resource_section text not null default '',
  add column if not exists resource_action  text not null default '';

comment on column public.personas.resource_page    is 'PDF page number in the Ultimate Barkada Trip Guide (1-34) this persona is pointed at.';
comment on column public.personas.resource_section is 'Human-readable section title shown next to the page number in the email.';
comment on column public.personas.resource_action  is 'The "how to Y" clause. Written to follow "…and learn how to ___".';

-- ─── EMAIL SEND LOG ───────────────────────────────────────────────────────────
-- One row per attempted result email. Used for idempotency (never double-send to
-- the same response) and for debugging deliverability from the admin panel.
create table if not exists public.quiz_email_log (
  id           uuid primary key default gen_random_uuid(),
  response_id  uuid references public.quiz_responses(id) on delete cascade,
  email        text not null,
  persona_key  text references public.personas(key),
  provider_id  text,
  status       text not null default 'sent',  -- sent | failed
  error        text,
  created_at   timestamptz not null default now()
);

create index if not exists quiz_email_log_response_idx on public.quiz_email_log (response_id);
create index if not exists quiz_email_log_created_idx  on public.quiz_email_log (created_at desc);

alter table public.quiz_email_log enable row level security;

create policy "admin_all_quiz_email_log"
  on public.quiz_email_log for all
  to authenticated
  using (true) with check (true);

-- ─── SETTINGS: guide delivery ─────────────────────────────────────────────────
insert into public.settings (key, value) values
  ('guide_title',    'The Ultimate Barkada Trip Guide'),
  ('guide_pdf_url',  'https://trippinapp.co.uk/trippin-barkada-guide.pdf'),
  ('guide_filename', 'Trippin-Ultimate-Barkada-Trip-Guide.pdf'),
  ('guide_pages',    '34')
on conflict (key) do nothing;

-- ─── SEED: persona → page mapping ─────────────────────────────────────────────
-- Page numbers are PDF page positions (page N of 34), which is what every PDF
-- viewer shows. The guide's own contents page uses a different, inconsistent
-- numbering — these are the real ones, verified against the file.
update public.personas set
  resource_page = v.page, resource_section = v.section, resource_action = v.action
from (values
  ('liability',    27, 'Barkada Games to Bring',
     'turn the 2am downtime into the night everyone retells for years'),
  ('gutumin',      14, 'Where to Eat — The Barkada Directory',
     'find the carinderias with honest prices and zero tourist markup'),
  ('diva',         13, 'Where to Stay — The Barkada Directory',
     'book a stay that''s actually worth photographing, at every price tier'),
  ('life',         16, 'Nightlife — The Barkada Directory',
     'find the island''s biggest dance floor — and the Tuesday trivia night that''s become a barkada staple'),
  ('mom',           5, 'Pick Your Trip By Budget',
     'end the group chat budget debate before it starts'),
  ('adrenaline',   10, 'Coron — The Anti-Palawan Trip',
     'freedive Black Island and time the Mt. Tapyas climb right for sunset'),
  ('photographer',  7, 'Siargao — Beyond Cloud 9',
     'shoot the seven hidden spots the tour groups never reach'),
  ('serial',       18, 'A Few Hours from Manila',
     'pull off a whole barkada trip without booking a single flight')
) as v(key, page, section, action)
where public.personas.key = v.key;
