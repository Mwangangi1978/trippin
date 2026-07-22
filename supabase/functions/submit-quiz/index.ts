// Supabase Edge Function: submit-quiz
// Recomputes the persona tally server-side (never trusts the client's result),
// saves the lead + response to Supabase, and (optionally) sends a recap email via Resend.
//
// The public quiz already reveals the persona instantly client-side for a snappy UX —
// this function runs in the background (fire-and-forget) purely to persist the lead.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'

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

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const payload: SubmitPayload = await req.json()
    const { name, email, answers, consent } = payload

    if (!name || !email || !consent) {
      return new Response(JSON.stringify({ error: 'Missing name, email, or consent' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // ── Load questions + answer options + personas to recompute the tally ─────
    const [{ data: questions }, { data: options }, { data: personas }] = await Promise.all([
      supabase.from('questions').select('id, order_position'),
      supabase.from('answer_options').select('id, question_id, label, persona_key'),
      supabase.from('personas').select('key, name, tagline, priority').order('priority'),
    ])

    const optionsByQuestion: Record<string, Record<string, string>> = {}
    for (const opt of (options ?? [])) {
      if (!optionsByQuestion[opt.question_id]) optionsByQuestion[opt.question_id] = {}
      optionsByQuestion[opt.question_id][opt.label] = opt.persona_key
    }

    const tally: Record<string, number> = {}
    for (const p of (personas ?? [])) tally[p.key] = 0

    for (const q of (questions ?? [])) {
      const answerLabel = answers[q.id]
      if (!answerLabel) continue
      const personaKey = optionsByQuestion[q.id]?.[answerLabel]
      if (personaKey) tally[personaKey] = (tally[personaKey] ?? 0) + 1
    }

    let max = -1
    for (const v of Object.values(tally)) if (v > max) max = v
    const priorityOrder = (personas ?? []).map(p => p.key) // already ordered by priority asc
    const resultPersonaKey = priorityOrder.find(k => tally[k] === max) ?? priorityOrder[0]

    // ── Save the lead ──────────────────────────────────────────────────────────
    const { error: dbError } = await supabase
      .from('quiz_responses')
      .insert({
        name,
        email,
        answers,
        result_persona_key: resultPersonaKey,
        consent_given: consent,
        submitted_at: new Date().toISOString(),
      })

    if (dbError) throw new Error(`DB insert failed: ${dbError.message}`)

    // ── Optional recap email via Resend (non-fatal) ────────────────────────────
    const resendKey = Deno.env.get('RESEND_API_KEY')
    if (resendKey) {
      try {
        const { data: settingsRows } = await supabase
          .from('settings')
          .select('key, value')
          .in('key', ['from_name', 'from_email', 'site_url'])

        let fromName = "trippin'"
        let fromEmail = 'quiz@trippinapp.co.uk'
        let siteUrl = 'https://trippinapp.co.uk'
        for (const row of (settingsRows ?? [])) {
          if (row.key === 'from_name') fromName = row.value
          if (row.key === 'from_email') fromEmail = row.value
          if (row.key === 'site_url') siteUrl = row.value
        }

        const persona = (personas ?? []).find(p => p.key === resultPersonaKey)
        if (persona) {
          await sendResultEmail({ resendKey, email, name, persona, siteUrl, fromName, fromEmail })
        }
      } catch (emailErr) {
        console.error('Resend email failed (non-fatal):', emailErr)
      }
    }

    return new Response(
      JSON.stringify({ success: true, resultPersonaKey }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err) {
    console.error('submit-quiz fatal error:', err)
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})

// ── Resend email sender ───────────────────────────────────────────────────────
async function sendResultEmail({
  resendKey, email, name, persona, siteUrl, fromName, fromEmail,
}: {
  resendKey: string
  email: string
  name: string
  persona: { key: string; name: string; tagline: string }
  siteUrl: string
  fromName: string
  fromEmail: string
}) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Your trippin' travel persona</title></head>
<body style="margin:0;padding:0;background-color:#FBF4E9;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FBF4E9;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;">
  <tr><td style="padding:32px 32px 8px;">
    <p style="margin:0 0 8px;font-size:11px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#1B7896;">Hi ${escapeHtml(name)}, your travel persona is</p>
    <h1 style="margin:0 0 8px;font-size:30px;color:#E85E2B;">${escapeHtml(persona.name)}</h1>
    <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#1A1712;">${escapeHtml(persona.tagline)}</p>
    <a href="${siteUrl}" style="display:inline-block;padding:14px 28px;background:#E85E2B;color:#fff;border-radius:100px;text-decoration:none;font-weight:700;font-size:14px;">Retake or share the quiz</a>
  </td></tr>
  <tr><td style="padding:24px 32px;border-top:1px solid rgba(26,23,18,0.08);">
    <p style="margin:0;font-size:12px;color:rgba(26,23,18,0.45);">Sent by ${escapeHtml(fromName)} · You're receiving this because you took the Sino Ka Sa Barkada quiz and shared your email.</p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [email],
      subject: `You're ${persona.name} — see your trippin' persona`,
      html,
    }),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(`Resend error (${res.status}): ${body?.message ?? body?.error ?? 'unknown'}`)
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
