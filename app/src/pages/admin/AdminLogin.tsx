import { useState } from 'react'
import { Logo } from '../../components/Logo'
import { Arrow } from '../../components/Icons'
import { supabase } from '../../lib/supabase'

export function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (authError) setError(authError.message)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ marginBottom: 40, textAlign: 'center' }}>
          <Logo height={36} />
          <p style={{ marginTop: 16, fontSize: 13, color: 'var(--ink-soft)', letterSpacing: '0.04em' }}>Admin Panel</p>
        </div>

        <div style={{ background: 'white', border: '1px solid var(--line)', borderRadius: 14, padding: 32 }}>
          <h2 style={{ fontFamily: 'var(--display)', fontSize: 22, textTransform: 'uppercase', color: 'var(--ink)', marginBottom: 24 }}>
            Sign in
          </h2>

          <form onSubmit={handleLogin}>
            <div className="form-field">
              <label htmlFor="admin-email">Email</label>
              <input id="admin-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@trippinapp.co.uk" required autoFocus />
            </div>

            <div className="form-field" style={{ marginBottom: 24 }}>
              <label htmlFor="admin-password">Password</label>
              <input id="admin-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>

            {error && <p className="form-error" style={{ marginBottom: 16 }}>{error}</p>}

            <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Signing in…' : 'Sign In'} <Arrow />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
