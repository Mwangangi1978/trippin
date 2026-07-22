import { useState, useEffect } from 'react'
import { supabase, type Persona } from '../../lib/supabase'

export function PersonasPage() {
  const [personas, setPersonas] = useState<Persona[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    supabase.from('personas').select('*').order('priority').then(({ data }) => {
      if (data) setPersonas(data)
      setLoading(false)
    })
  }, [])

  const update = (key: string, patch: Partial<Persona>) => {
    setPersonas(ps => ps.map(p => (p.key === key ? { ...p, ...patch } : p)))
    setSaved(false)
  }

  const updateTraits = (key: string, raw: string) => {
    update(key, { traits: raw.split(',').map(t => t.trim()).filter(Boolean) })
  }

  const saveAll = async () => {
    setSaving(true)
    for (const p of personas) {
      await supabase.from('personas').update({
        name: p.name,
        tagline: p.tagline,
        blurb: p.blurb,
        traits: p.traits,
        trip: p.trip,
        img_url: p.img_url,
        priority: p.priority,
      }).eq('key', p.key)
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  if (loading) {
    return <div className="loading-screen"><span className="spinner" /> Loading personas…</div>
  }

  return (
    <>
      <div className="admin-topbar">
        <h1 className="admin-page-title">Personas</h1>
        <button className="admin-btn admin-btn-primary" onClick={saveAll} disabled={saving} type="button">
          {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Changes'}
        </button>
      </div>

      <div className="admin-content">
        <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 24 }}>
          Edit each travel persona's copy, share-card image, and tie-break priority (lower number wins
          ties when a quiz-taker's answers tally equally between two personas).
        </p>

        {personas.map(p => (
          <div className="admin-card" key={p.key}>
            <div className="admin-card-header">
              <span className="persona-badge">{p.key}</span>
              <span style={{ fontSize: 13, color: 'var(--ink-soft)' }}>Tie-break priority: {p.priority}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 120px', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Persona name</label>
                <input className="admin-input" value={p.name} onChange={e => update(p.key, { name: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Tagline</label>
                <input className="admin-input" value={p.tagline} onChange={e => update(p.key, { tagline: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Priority</label>
                <input
                  className="admin-input"
                  type="number"
                  min={1}
                  value={p.priority}
                  onChange={e => update(p.key, { priority: parseInt(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Blurb</label>
              <textarea className="admin-input" value={p.blurb} onChange={e => update(p.key, { blurb: e.target.value })} rows={3} style={{ resize: 'vertical' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={labelStyle}>Traits (comma-separated)</label>
                <input className="admin-input" value={p.traits.join(', ')} onChange={e => updateTraits(p.key, e.target.value)} />
              </div>
              <div>
                <label style={labelStyle}>Ideal trippin' trip</label>
                <input className="admin-input" value={p.trip} onChange={e => update(p.key, { trip: e.target.value })} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Share-card image URL</label>
              <input
                className="admin-input"
                value={p.img_url ?? ''}
                onChange={e => update(p.key, { img_url: e.target.value || null })}
                placeholder="/assets/persona-name.png (leave blank to show a text placeholder)"
              />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'block', marginBottom: 6,
}
