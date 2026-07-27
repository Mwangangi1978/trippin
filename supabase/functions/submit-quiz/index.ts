// Supabase Edge Function: submit-quiz
//
// 1. Recomputes the persona tally server-side (never trusts the client's result).
// 2. Saves the lead + response to Supabase.
// 3. Emails the result via Resend, with the Ultimate Barkada Trip Guide attached
//    and a persona-specific "start on page N" pointer into it.
//
// The public quiz already reveals the persona instantly client-side for a snappy UX —
// this runs in the background (fire-and-forget) to persist the lead and send the recap.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { buildResultEmail, type PersonaForEmail } from '../_shared/resultEmail.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface SubmitPayload {
  name: string
  email: string
  answers: Record<string, string> // question_id -> selected option label
  consent: boolean
}

const DEFAULTS: Record<string, string> = {
  from_name: "trippin'",
  from_email: 'quiz@trippinapp.co.uk',
  site_url: 'https://trippinapp.co.uk',
  viber_group_url: '',
  guide_title: 'The Ultimate Barkada Trip Guide',
  guide_pdf_url: 'https://trippinapp.co.uk/trippin-barkada-guide.pdf',
  guide_filename: 'Trippin-Ultimate-Barkada-Trip-Guide.pdf',
  guide_pages: '34',
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const payload: SubmitPayload = await req.json()
    const { name, email, answers, consent } = payload

    if (!name || !email || !consent) {
      return new Response(JSON.stringify({ error: 'Missing name, email, or consent' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: 'Invalid email address' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // ── Load everything needed to score + compose, in one round trip ──────────
    const [{ data: questions }, { data: options }, { data: personas }, { data: settingsRows }] =
      await Promise.all([
        supabase.from('questions').select('id, order_position'),
        supabase.from('answer_options').select('id, question_id, label, persona_key'),
        supabase
          .from('personas')
          .select(
            'key, name, tagline, blurb, traits, trip, priority, resource_page, resource_section, resource_action',
          )
          .order('priority'),
        supabase.from('settings').select('key, value'),
      ])

    // ── Score ─────────────────────────────────────────────────────────────────
    const optionsByQuestion: Record<string, Record<string, string>> = {}
    for (const opt of options ?? []) {
      if (!optionsByQuestion[opt.question_id]) optionsByQuestion[opt.question_id] = {}
      optionsByQuestion[opt.question_id][opt.label] = opt.persona_key
    }

    const tally: Record<string, number> = {}
    for (const p of personas ?? []) tally[p.key] = 0

    for (const q of questions ?? []) {
      const answerLabel = answers[q.id]
      if (!answerLabel) continue
      const personaKey = optionsByQuestion[q.id]?.[answerLabel]
      if (personaKey) tally[personaKey] = (tally[personaKey] ?? 0) + 1
    }

    let max = -1
    for (const v of Object.values(tally)) if (v > max) max = v
    const priorityOrder = (personas ?? []).map(p => p.key) // already ordered by priority asc
    const resultPersonaKey = priorityOrder.find(k => tally[k] === max) ?? priorityOrder[0]

    // ── Save the lead ─────────────────────────────────────────────────────────
    const { data: inserted, error: dbError } = await supabase
      .from('quiz_responses')
      .insert({
        name,
        email,
        answers,
        result_persona_key: resultPersonaKey,
        consent_given: consent,
        submitted_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (dbError) throw new Error(`DB insert failed: ${dbError.message}`)

    const responseId: string | null = inserted?.id ?? null

    // ── Result email + guide attachment (non-fatal) ───────────────────────────
    let emailed = false
    const resendKey = Deno.env.get('RESEND_API_KEY')

    if (resendKey) {
      const settings = { ...DEFAULTS }
      for (const row of settingsRows ?? []) {
        if (row.value) settings[row.key] = row.value
      }

      const persona = (personas ?? []).find(p => p.key === resultPersonaKey)

      if (persona) {
        try {
          const providerId = await sendResultEmail({
            resendKey,
            email,
            name,
            persona: persona as PersonaForEmail,
            settings,
          })
          emailed = true
          await logEmail(supabase, {
            responseId,
            email,
            personaKey: resultPersonaKey,
            providerId,
            status: 'sent',
          })
        } catch (emailErr) {
          console.error('Result email failed (non-fatal):', emailErr)
          await logEmail(supabase, {
            responseId,
            email,
            personaKey: resultPersonaKey,
            status: 'failed',
            error: String(emailErr),
          })
        }
      }
    } else {
      console.warn('RESEND_API_KEY not set — skipping result email.')
    }

    return new Response(JSON.stringify({ success: true, resultPersonaKey, emailed }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    console.error('submit-quiz fatal error:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})

// ── Resend sender ─────────────────────────────────────────────────────────────
async function sendResultEmail({
  resendKey,
  email,
  name,
  persona,
  settings,
}: {
  resendKey: string
  email: string
  name: string
  persona: PersonaForEmail
  settings: Record<string, string>
}): Promise<string | undefined> {
  const { subject, html, text } = buildResultEmail({
    name,
    persona,
    siteUrl: settings.site_url,
    viberUrl: settings.viber_group_url || undefined,
    guideTitle: settings.guide_title,
    guidePdfUrl: settings.guide_pdf_url,
    guidePages: settings.guide_pages,
    fromName: settings.from_name,
  })

  // Resend fetches `path` server-side and attaches the file — no base64 in the
  // function payload, so the 5.9MB guide doesn't blow the edge function's memory.
  // The URL must be publicly reachable (the PDF is served from the Vercel site).
  const attachments = settings.guide_pdf_url
    ? [{ filename: settings.guide_filename, path: settings.guide_pdf_url }]
    : undefined

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${settings.from_name} <${settings.from_email}>`,
      to: [email],
      subject,
      html,
      text,
      attachments,
      tags: [{ name: 'persona', value: persona.key }],
    }),
  })

  const body = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(`Resend error (${res.status}): ${body?.message ?? body?.error ?? 'unknown'}`)
  }

  return body?.id
}

// ── Send log ──────────────────────────────────────────────────────────────────
async function logEmail(
  supabase: ReturnType<typeof createClient>,
  entry: {
    responseId: string | null
    email: string
    personaKey: string
    providerId?: string
    status: 'sent' | 'failed'
    error?: string
  },
) {
  const { error } = await supabase.from('quiz_email_log').insert({
    response_id: entry.responseId,
    email: entry.email,
    persona_key: entry.personaKey,
    provider_id: entry.providerId ?? null,
    status: entry.status,
    error: entry.error ?? null,
  })
  if (error) console.error('Email log insert failed (non-fatal):', error.message)
}
