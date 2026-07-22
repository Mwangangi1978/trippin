-- Sino Ka Sa Barkada Quiz: Initial Schema
-- Tables: personas, questions, answer_options, quiz_responses, settings

-- ─── PERSONAS ─────────────────────────────────────────────────────────────────
create table if not exists public.personas (
  key         text primary key,
  name        text    not null,
  tagline     text    not null default '',
  blurb       text    not null default '',
  traits      text[]  not null default '{}',
  trip        text    not null default '',
  img_url     text,
  priority    integer not null default 0,
  created_at  timestamptz not null default now()
);

-- ─── QUESTIONS ────────────────────────────────────────────────────────────────
create table if not exists public.questions (
  id             uuid primary key default gen_random_uuid(),
  order_position integer not null default 0,
  section        text    not null default '',
  text           text    not null default '',
  created_at     timestamptz not null default now()
);

-- ─── ANSWER OPTIONS ───────────────────────────────────────────────────────────
create table if not exists public.answer_options (
  id             uuid primary key default gen_random_uuid(),
  question_id    uuid not null references public.questions(id) on delete cascade,
  label          text not null,
  persona_key    text not null references public.personas(key) on delete cascade,
  order_position integer not null default 0
);

-- ─── QUIZ RESPONSES ───────────────────────────────────────────────────────────
create table if not exists public.quiz_responses (
  id                  uuid    primary key default gen_random_uuid(),
  name                text    not null,
  email               text    not null,
  answers             jsonb   not null default '{}',
  result_persona_key  text    references public.personas(key),
  consent_given       boolean not null default false,
  submitted_at        timestamptz not null default now()
);

-- ─── SETTINGS ─────────────────────────────────────────────────────────────────
create table if not exists public.settings (
  key         text primary key,
  value       text not null,
  updated_at  timestamptz not null default now()
);

-- ─── INDEXES ──────────────────────────────────────────────────────────────────
create index on public.questions (order_position);
create index on public.answer_options (question_id, order_position);
create index on public.answer_options (persona_key);
create index on public.quiz_responses (submitted_at desc);
create index on public.quiz_responses (result_persona_key);

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────────
alter table public.personas       enable row level security;
alter table public.questions      enable row level security;
alter table public.answer_options enable row level security;
alter table public.quiz_responses enable row level security;
alter table public.settings       enable row level security;

-- Public: read personas, questions & options (needed to render the quiz)
create policy "public_read_personas"
  on public.personas for select using (true);

create policy "public_read_questions"
  on public.questions for select using (true);

create policy "public_read_answer_options"
  on public.answer_options for select using (true);

-- Public: insert quiz responses (submit the quiz)
create policy "public_insert_quiz_responses"
  on public.quiz_responses for insert with check (true);

-- Authenticated (admin) full access to all tables
create policy "admin_all_personas"
  on public.personas for all using (auth.role() = 'authenticated');

create policy "admin_all_questions"
  on public.questions for all using (auth.role() = 'authenticated');

create policy "admin_all_answer_options"
  on public.answer_options for all using (auth.role() = 'authenticated');

create policy "admin_all_quiz_responses"
  on public.quiz_responses for all using (auth.role() = 'authenticated');

create policy "admin_read_settings"
  on public.settings for select
  to authenticated
  using (true);

create policy "admin_insert_settings"
  on public.settings for insert
  to authenticated
  with check (true);

create policy "admin_update_settings"
  on public.settings for update
  to authenticated
  using (true)
  with check (true);
