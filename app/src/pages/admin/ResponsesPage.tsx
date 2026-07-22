import { useState, useEffect, useMemo } from 'react'
import { supabase, type QuizResponse, type Question, type Persona } from '../../lib/supabase'

type SortKey = 'submitted_at' | 'name' | 'email' | 'result_persona_key'
type SortDir = 'asc' | 'desc'

export function ResponsesPage() {
  const [responses, setResponses] = useState<QuizResponse[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [personas, setPersonas] = useState<Record<string, Persona>>({})
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('submitted_at')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [filterPersona, setFilterPersona] = useState('')
  const [filterEmail, setFilterEmail] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('quiz_responses').select('*').order('submitted_at', { ascending: false }),
      supabase.from('questions').select('*').order('order_position'),
      supabase.from('personas').select('*').order('priority'),
    ]).then(([{ data: rs }, { data: qs }, { data: ps }]) => {
      if (rs) setResponses(rs)
      if (qs) setQuestions(qs)
      if (ps) {
        const byKey: Record<string, Persona> = {}
        ps.forEach(p => { byKey[p.key] = p })
        setPersonas(byKey)
      }
      setLoading(false)
    })
  }, [])

  const sorted = useMemo(() => {
    let list = [...responses]
    if (filterPersona) list = list.filter(r => r.result_persona_key === filterPersona)
    if (filterEmail) list = list.filter(r => r.email.toLowerCase().includes(filterEmail.toLowerCase()))
    list.sort((a, b) => {
      const va = a[sortKey] ?? ''
      const vb = b[sortKey] ?? ''
      const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
    return list
  }, [responses, sortKey, sortDir, filterPersona, filterEmail])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('desc') }
  }

  const sortIndicator = (key: SortKey) => (sortKey !== key ? '' : sortDir === 'asc' ? ' ↑' : ' ↓')

  const totalCount = responses.length
  const personaCounts = responses.reduce<Record<string, number>>((acc, r) => {
    if (r.result_persona_key) acc[r.result_persona_key] = (acc[r.result_persona_key] ?? 0) + 1
    return acc
  }, {})
  const topPersonaKey = Object.entries(personaCounts).sort((a, b) => b[1] - a[1])[0]?.[0]
  const consentedCount = responses.filter(r => r.consent_given).length

  const exportCsv = () => {
    const headers = [
      'Submitted At', 'Name', 'Email', 'Result Persona', 'Consent',
      ...questions.map(q => `Q${q.order_position}: ${q.text.slice(0, 40)}`),
    ]
    const rows = sorted.map(r => [
      r.submitted_at,
      r.name,
      r.email,
      r.result_persona_key ? (personas[r.result_persona_key]?.name ?? r.result_persona_key) : '',
      r.consent_given ? 'Yes' : 'No',
      ...questions.map(q => r.answers[q.id] ?? ''),
    ])
    const csv = [headers, ...rows].map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `barkada-quiz-responses-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <div className="loading-screen"><span className="spinner" /> Loading responses…</div>
  }

  return (
    <>
      <div className="admin-topbar">
        <h1 className="admin-page-title">Responses</h1>
        <button className="admin-btn admin-btn-secondary" onClick={exportCsv} type="button">Export CSV</button>
      </div>

      <div className="admin-content">
        <div className="stats-strip">
          <div className="stat-card">
            <div className="stat-card-value">{totalCount}</div>
            <div className="stat-card-label">Total Submissions</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value">{consentedCount}</div>
            <div className="stat-card-label">Consented Leads</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-value" style={{ fontSize: 20 }}>{topPersonaKey ? (personas[topPersonaKey]?.name ?? topPersonaKey) : '—'}</div>
            <div className="stat-card-label">Most Common Persona</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <input className="admin-input" placeholder="Filter by email…" value={filterEmail} onChange={e => setFilterEmail(e.target.value)} style={{ maxWidth: 240 }} />
          <select className="admin-select" value={filterPersona} onChange={e => setFilterPersona(e.target.value)}>
            <option value="">All personas</option>
            {Object.values(personas).map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
          </select>
          {(filterPersona || filterEmail) && (
            <button className="admin-btn admin-btn-secondary" onClick={() => { setFilterPersona(''); setFilterEmail('') }} type="button" style={{ fontSize: 12 }}>
              Clear filters
            </button>
          )}
          <span style={{ fontSize: 13, color: 'var(--ink-soft)', alignSelf: 'center', marginLeft: 'auto' }}>
            {sorted.length} of {totalCount} results
          </span>
        </div>

        <div className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th onClick={() => toggleSort('submitted_at')}>Date{sortIndicator('submitted_at')}</th>
                  <th onClick={() => toggleSort('name')}>Name{sortIndicator('name')}</th>
                  <th onClick={() => toggleSort('email')}>Email{sortIndicator('email')}</th>
                  <th onClick={() => toggleSort('result_persona_key')}>Persona{sortIndicator('result_persona_key')}</th>
                  <th style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--ink-soft)' }}>No responses yet</td></tr>
                )}
                {sorted.map(r => (
                  <>
                    <tr key={r.id} className={expandedId === r.id ? 'expanded' : ''} onClick={() => setExpandedId(expandedId === r.id ? null : r.id)} style={{ cursor: 'pointer' }}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12, color: 'var(--ink-soft)' }}>
                        {new Date(r.submitted_at).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td>{r.name}</td>
                      <td>{r.email}</td>
                      <td>{r.result_persona_key && <span className="persona-badge">{personas[r.result_persona_key]?.name ?? r.result_persona_key}</span>}</td>
                      <td style={{ textAlign: 'center', color: 'var(--ink-soft)', fontSize: 12 }}>{expandedId === r.id ? '▲' : '▼'}</td>
                    </tr>

                    {expandedId === r.id && (
                      <tr key={`${r.id}-expanded`} className="expanded">
                        <td colSpan={5} style={{ padding: '16px 20px', background: 'var(--sand)' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px,1fr))', gap: '12px 24px' }}>
                            {questions.map(q => {
                              const ans = r.answers[q.id]
                              if (!ans) return null
                              return (
                                <div key={q.id}>
                                  <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--ink-soft)', marginBottom: 4 }}>
                                    Q{q.order_position}: {q.text.slice(0, 50)}{q.text.length > 50 ? '…' : ''}
                                  </p>
                                  <p style={{ fontSize: 13, color: 'var(--ink)' }}>{ans}</p>
                                </div>
                              )
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
