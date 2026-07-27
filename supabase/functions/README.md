# Result email + trip guide delivery

When someone finishes the quiz, `submit-quiz` scores their answers server-side, saves
the lead, and emails them their persona with **The Ultimate Barkada Trip Guide attached**
— plus a pointer to the one page in it that matches who they got.

> Because you're **The Diva**, start on page **13** — Where to Stay — it's how to book a
> stay that's actually worth photographing.

## Deploy

```bash
# 1. Migration: persona→page columns, email log table, guide settings
supabase db push

# 2. The Resend key (the only secret you need)
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxx

# 3. The function
supabase functions deploy submit-quiz
```

The PDF lives at `app/public/trippin-barkada-guide.pdf`, so once the app deploys it's
served at `https://trippinapp.co.uk/trippin-barkada-guide.pdf`. Resend fetches that URL
server-side and builds the attachment — the 5.9 MB file never passes through the edge
function, which keeps it well under the memory limit.

## Configure (no redeploy needed)

| Where | What |
|---|---|
| Admin → **Settings** | Sender name/address, guide title, public PDF URL, attachment filename, page count |
| Admin → **Personas** | Per-persona page number, section title, and the "how to…" line — with a live preview of the sentence |

## Preview the email

```bash
deno run --allow-read --allow-write --allow-net supabase/functions/_shared/preview.ts
open email-preview/index.html
```

Add `--live` (with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set) to render from the
real persona rows instead of the built-in sample copy.

## Current persona → page map

| Persona | Page | Section |
|---|---|---|
| The Mom of the Group | 5 | Pick Your Trip By Budget |
| The Photographer | 7 | Siargao — Beyond Cloud 9 |
| The Adrenaline Junkie | 10 | Coron — The Anti-Palawan Trip |
| The Diva | 13 | Where to Stay — The Barkada Directory |
| Si Gutumin | 14 | Where to Eat — The Barkada Directory |
| Life of the Party | 16 | Nightlife — The Barkada Directory |
| The Serial Chiller | 18 | A Few Hours from Manila |
| The Liability | 27 | Barkada Games to Bring |

Page numbers are **PDF page positions** (page N of 34) — what a viewer's page counter
shows. The guide's own contents page uses a different, inconsistent numbering, so don't
copy numbers from there.

## Notes

- **Sender domain must be verified in Resend**, or every send fails with a 403. The
  failure is non-fatal: the lead is still saved and the error is written to
  `quiz_email_log` with `status = 'failed'`.
- Email design is table-based with inline styles and no web fonts — Anton and Archivo
  don't load in Outlook, Gmail, or Yahoo, so Arial Black stands in for the display face.
- A plain-text part ships alongside the HTML. Skipping it measurably hurts spam scoring.
- `quiz_email_log` is admin-readable only; use it to check who actually received what.
