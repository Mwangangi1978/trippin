import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY env vars')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// ── Types ──────────────────────────────────────────────────────────────────────
export interface Persona {
  key: string
  name: string
  tagline: string
  blurb: string
  traits: string[]
  trip: string
  img_url: string | null
  priority: number
  created_at: string
}

export interface Question {
  id: string
  order_position: number
  section: string
  text: string
  created_at: string
}

export interface AnswerOption {
  id: string
  question_id: string
  label: string
  persona_key: string
  order_position: number
}

export interface QuizResponse {
  id: string
  name: string
  email: string
  answers: Record<string, string>
  result_persona_key: string | null
  consent_given: boolean
  submitted_at: string
}
