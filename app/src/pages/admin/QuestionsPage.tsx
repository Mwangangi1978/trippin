import { useState, useEffect, useCallback } from 'react'
import { supabase, type Question, type AnswerOption, type Persona } from '../../lib/supabase'
import { ChevronDown, ChevronUp, ChevronUpSmall, ChevronDownSmall, TrashIcon, PlusIcon } from '../../components/Icons'

interface QuestionWithOptions extends Question {
  options: AnswerOption[]
}

export function QuestionsPage() {
  const [questions, setQuestions] = useState<QuestionWithOptions[]>([])
  const [personas, setPersonas] = useState<Persona[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [dirty, setDirty] = useState<Set<string>>(new Set())

  const load = useCallback(async () => {
    setLoading(true)
    const [{ data: qs }, { data: opts }, { data: ps }] = await Promise.all([
      supabase.from('questions').select('*').order('order_position'),
      supabase.from('answer_options').select('*').order('order_position'),
      supabase.from('personas').select('*').order('priority'),
    ])
    if (qs && opts) {
      const byQ: Record<string, AnswerOption[]> = {}
      for (const o of opts) {
        if (!byQ[o.question_id]) byQ[o.question_id] = []
        byQ[o.question_id].push(o)
      }
      setQuestions(qs.map(q => ({ ...q, options: byQ[q.id] ?? [] })))
    }
    if (ps) setPersonas(ps)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const moveQuestion = (id: string, dir: -1 | 1) => {
    setQuestions(qs => {
      const idx = qs.findIndex(q => q.id === id)
      const newIdx = idx + dir
      if (newIdx < 0 || newIdx >= qs.length) return qs
      const reordered = [...qs]
      ;[reordered[idx], reordered[newIdx]] = [reordered[newIdx], reordered[idx]]
      const withPositions = reordered.map((q, i) => ({ ...q, order_position: i + 1 }))
      setDirty(d => new Set([...d, ...withPositions.map(q => q.id)]))
      return withPositions
    })
  }

  const updateQuestion = (id: string, patch: Partial<Question>) => {
    setQuestions(qs => qs.map(q => (q.id === id ? { ...q, ...patch } : q)))
    setDirty(d => new Set([...d, id]))
  }

  const updateOption = (qId: string, optId: string, patch: Partial<AnswerOption>) => {
    setQuestions(qs =>
      qs.map(q => (q.id === qId ? { ...q, options: q.options.map(o => (o.id === optId ? { ...o, ...patch } : o)) } : q)),
    )
    setDirty(d => new Set([...d, qId]))
  }

  const addOption = (qId: string) => {
    const newOpt: AnswerOption = {
      id: `new-${Date.now()}`,
      question_id: qId,
      label: '',
      persona_key: personas[0]?.key ?? '',
      order_position: 999,
    }
    setQuestions(qs => qs.map(q => (q.id === qId ? { ...q, options: [...q.options, newOpt] } : q)))
    setDirty(d => new Set([...d, qId]))
  }

  const removeOption = (qId: string, optId: string) => {
    setQuestions(qs => qs.map(q => (q.id === qId ? { ...q, options: q.options.filter(o => o.id !== optId) } : q)))
    setDirty(d => new Set([...d, qId]))
  }

  const addQuestion = async () => {
    const maxPos = questions.reduce((m, q) => Math.max(m, q.order_position), 0)
    const { data, error } = await supabase
      .from('questions')
      .insert({ order_position: maxPos + 1, section: 'New Section', text: 'New question' })
      .select()
      .single()
    if (!error && data) {
      setQuestions(qs => [...qs, { ...data, options: [] }])
      setExpandedId(data.id)
    }
  }

  const deleteQuestion = async (id: string) => {
    if (!confirm('Delete this question and all its answer options?')) return
    await supabase.from('questions').delete().eq('id', id)
    setQuestions(qs => qs.filter(q => q.id !== id))
  }

  const saveAll = async () => {
    setSaving(true)
    for (const q of questions) {
      if (!dirty.has(q.id)) continue

      await supabase.from('questions').update({
        order_position: q.order_position,
        section: q.section,
        text: q.text,
      }).eq('id', q.id)

      const existingIds = q.options.filter(o => !o.id.startsWith('new-')).map(o => o.id)
      const { data: dbOpts } = await supabase.from('answer_options').select('id').eq('question_id', q.id)
      const dbIds = (dbOpts ?? []).map(o => o.id)
      const toDelete = dbIds.filter(id => !existingIds.includes(id))
      if (toDelete.length) await supabase.from('answer_options').delete().in('id', toDelete)

      for (let i = 0; i < q.options.length; i++) {
        const opt = q.options[i]
        const optData = { question_id: q.id, label: opt.label, persona_key: opt.persona_key, order_position: i + 1 }
        if (opt.id.startsWith('new-')) {
          await supabase.from('answer_options').insert(optData)
        } else {
          await supabase.from('answer_options').update(optData).eq('id', opt.id)
        }
      }
    }
    setDirty(new Set())
    setSaving(false)
    await load()
  }

  if (loading) {
    return <div className="loading-screen"><span className="spinner" /> Loading questions…</div>
  }

  return (
    <>
      <div className="admin-topbar">
        <h1 className="admin-page-title">Question Manager</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          {dirty.size > 0 && (
            <span style={{ fontSize: 12, color: 'var(--orange-dark)', alignSelf: 'center' }}>
              {dirty.size} unsaved change{dirty.size > 1 ? 's' : ''}
            </span>
          )}
          <button className="admin-btn admin-btn-secondary" onClick={addQuestion} type="button"><PlusIcon /> Add Question</button>
          <button className="admin-btn admin-btn-primary" onClick={saveAll} disabled={saving || dirty.size === 0} type="button">
            {saving ? 'Saving…' : 'Save All'}
          </button>
        </div>
      </div>

      <div className="admin-content">
        <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 20 }}>
          Use the arrows to reorder. Click a question to expand and edit its text, options, and which persona each option maps to.
        </p>

        {questions.map((q, idx) => (
          <div key={q.id} className="question-item">
            <div className="question-item-header" onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}>
              <div className="reorder-btns" onClick={e => e.stopPropagation()}>
                <button type="button" onClick={() => moveQuestion(q.id, -1)} disabled={idx === 0}><ChevronUpSmall /></button>
                <button type="button" onClick={() => moveQuestion(q.id, 1)} disabled={idx === questions.length - 1}><ChevronDownSmall /></button>
              </div>
              <span className="question-item-num">{q.order_position}</span>
              <span className="question-item-text">{q.text}</span>
              <div className="question-item-meta"><span>{q.section}</span></div>
              {expandedId === q.id ? <ChevronUp /> : <ChevronDown />}
            </div>

            {expandedId === q.id && (
              <div className="question-item-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16, marginTop: 16 }}>
                  <div>
                    <label style={labelStyle}>Section</label>
                    <input className="admin-input" value={q.section} onChange={e => updateQuestion(q.id, { section: e.target.value })} />
                  </div>
                </div>

                <div style={{ marginTop: 16, marginBottom: 20 }}>
                  <label style={labelStyle}>Question text</label>
                  <textarea className="admin-input" value={q.text} onChange={e => updateQuestion(q.id, { text: e.target.value })} rows={2} style={{ resize: 'vertical' }} />
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-soft)' }}>Answer Options</p>
                  </div>

                  {q.options.map(opt => (
                    <div key={opt.id} className="option-row">
                      <input
                        type="text"
                        value={opt.label}
                        onChange={e => updateOption(q.id, opt.id, { label: e.target.value })}
                        placeholder="Option label"
                      />
                      <select
                        value={opt.persona_key}
                        onChange={e => updateOption(q.id, opt.id, { persona_key: e.target.value })}
                      >
                        {personas.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
                      </select>
                      <button
                        onClick={() => removeOption(q.id, opt.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(232,94,43,0.6)', padding: 4, display: 'flex' }}
                        title="Remove option"
                        type="button"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  ))}

                  <button className="admin-btn admin-btn-secondary" onClick={() => addOption(q.id)} style={{ marginTop: 12, fontSize: 12 }} type="button">
                    <PlusIcon /> Add Option
                  </button>
                </div>

                <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="admin-btn admin-btn-danger" onClick={() => deleteQuestion(q.id)} type="button">
                    <TrashIcon /> Delete Question
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

const labelStyle: React.CSSProperties = {
  fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'block', marginBottom: 6,
}
