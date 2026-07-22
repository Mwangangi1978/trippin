// Client-side helper to call the submit-quiz edge function.
// Fire-and-forget: the quiz reveals the result instantly client-side (see QuizPage),
// this just persists the lead + result and (optionally) sends a recap email.

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-quiz`

export interface SubmitResult {
  success: boolean
  resultPersonaKey: string
}

export async function submitQuiz(
  name: string,
  email: string,
  answers: Record<string, string>,
  consent: boolean,
): Promise<SubmitResult> {
  const res = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Supabase Edge Functions require both headers
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ name, email, answers, consent }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }))
    throw new Error(err.error ?? `HTTP ${res.status}`)
  }

  return res.json()
}
