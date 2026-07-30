import { useState, useEffect, useRef } from 'react'
import html2canvas from 'html2canvas'
import { Logo } from '../../components/Logo'
import { Arrow, IconInsta, IconDownload, IconLink, IconLock } from '../../components/Icons'
import { supabase, type Persona, type Question, type AnswerOption } from '../../lib/supabase'
import { submitQuiz } from '../../lib/submitQuiz'

type Screen = 'hero' | 'quiz' | 'gate' | 'result'

const SITE_URL = 'https://trippinapp.co.uk'

function ShareCard({ persona, cardRef }: { persona: Persona; cardRef: React.RefObject<HTMLDivElement | null> }) {
  return (
    <div className="card" ref={cardRef}>
      <div className="card-top">
        <span className="kick">My travel persona</span>
        <span className="wm">trippin'</span>
      </div>
      <div className="card-art">
        {persona.img_url ? (
          <img src={persona.img_url} alt={persona.name} crossOrigin="anonymous" />
        ) : (
          <div className="placeholder">{persona.name}</div>
        )}
      </div>
      <div className="card-foot">
        <div className="nm">{persona.name}</div>
        <div className="tl">{persona.tagline}</div>
        <div className="url">trippinapp.co.uk · take the quiz</div>
      </div>
    </div>
  )
}

export function QuizPage() {
  const [screen, setScreen] = useState<Screen>(
    () => (localStorage.getItem('bk_screen') as Screen) || 'hero',
  )
  const [qi, setQi] = useState<number>(() => parseInt(localStorage.getItem('bk_qi') || '0'))
  const [answers, setAnswers] = useState<Record<number, number>>(() => {
    try { return JSON.parse(localStorage.getItem('bk_answers') || '{}') } catch { return {} }
  })
  const [result, setResult] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [toast, setToast] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)

  const [personas, setPersonas] = useState<Record<string, Persona>>({})
  const [personaPriority, setPersonaPriority] = useState<string[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [optionsByQ, setOptionsByQ] = useState<Record<string, AnswerOption[]>>({})
  const [viberUrl, setViberUrl] = useState('https://invite.viber.com/?g2=AQBe3kbs5ywucVbaOLDe8tONG%2F%2B58hPZ1jmoB0AL%2Fh6AcToBTQ14nEjxftL58g6t')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: ps }, { data: qs }, { data: opts }, { data: settingsRows }] = await Promise.all([
        supabase.from('personas').select('*').order('priority'),
        supabase.from('questions').select('*').order('order_position'),
        supabase.from('answer_options').select('*').order('order_position'),
        supabase.from('settings').select('key, value').eq('key', 'viber_group_url'),
      ])
      if (ps) {
        const byKey: Record<string, Persona> = {}
        ps.forEach(p => { byKey[p.key] = p })
        setPersonas(byKey)
        setPersonaPriority(ps.map(p => p.key))
      }
      if (qs) setQuestions(qs)
      if (opts) {
        const byQ: Record<string, AnswerOption[]> = {}
        for (const o of opts) {
          if (!byQ[o.question_id]) byQ[o.question_id] = []
          byQ[o.question_id].push(o)
        }
        setOptionsByQ(byQ)
      }
      const viberRow = settingsRows?.find(r => r.key === 'viber_group_url')
      if (viberRow) setViberUrl(viberRow.value)
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    localStorage.setItem('bk_screen', screen)
    localStorage.setItem('bk_qi', String(qi))
    localStorage.setItem('bk_answers', JSON.stringify(answers))
  }, [screen, qi, answers])

  const TOTAL = questions.length
  const q = questions[qi]
  const qOptions = q ? (optionsByQ[q.id] ?? []) : []
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

  const progress =
    screen === 'hero' ? 0
    : (screen === 'result' || screen === 'gate') ? 100
    : Math.round((qi / TOTAL) * 100)

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2600) }

  const pick = (optIndex: number) => {
    setAnswers(a => ({ ...a, [qi]: optIndex }))
    setTimeout(() => {
      if (qi < TOTAL - 1) setQi(qi + 1)
      else { setScreen('gate'); window.scrollTo(0, 0) }
    }, 220)
  }

  const back = () => {
    if (qi > 0) setQi(qi - 1)
    else setScreen('hero')
  }

  const computeResult = (): string => {
    const tally: Record<string, number> = {}
    personaPriority.forEach(k => { tally[k] = 0 })
    questions.forEach((qq, i) => {
      const optIdx = answers[i]
      if (optIdx == null) return
      const opt = (optionsByQ[qq.id] ?? [])[optIdx]
      if (opt) tally[opt.persona_key] = (tally[opt.persona_key] ?? 0) + 1
    })
    let max = -1
    Object.values(tally).forEach(v => { if (v > max) max = v })
    const tied = personaPriority.filter(k => tally[k] === max)
    return tied[0]
  }

  const submitGate = () => {
    const er: Record<string, string> = {}
    if (!name.trim()) er.name = 'Please add your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) er.email = 'Please enter a valid email address.'
    if (Object.keys(er).length) { setErrors(er); return }

    const personaKey = computeResult()
    setResult(personaKey)
    setScreen('result')
    window.scrollTo(0, 0)
    localStorage.removeItem('bk_screen')
    localStorage.removeItem('bk_qi')
    localStorage.removeItem('bk_answers')

    // Fire-and-forget: persist the lead + result to Supabase, don't block the reveal
    const answersByQuestion: Record<string, string> = {}
    questions.forEach((qq, i) => {
      const optIdx = answers[i]
      const opt = optIdx != null ? (optionsByQ[qq.id] ?? [])[optIdx] : undefined
      if (opt) answersByQuestion[qq.id] = opt.label
    })
    submitQuiz(name, email, answersByQuestion, true).catch(err => {
      console.error('submitQuiz failed (non-fatal):', err)
    })
  }

  const retake = () => {
    setAnswers({})
    setQi(0)
    setResult(null)
    setName('')
    setEmail('')
    setScreen('hero')
    window.scrollTo(0, 0)
  }

  const persona = result ? personas[result] : null

  const shareText = (p: Persona) =>
    `I'm ${p.name} on the trippin' travel-persona quiz. ${p.tagline} What are you? ${SITE_URL}`

  const buildBlob = async (): Promise<Blob> => {
    const canvas = await html2canvas(cardRef.current!, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false })
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), 'image/png'))
  }

  const isMobileDevice = () => /android|iphone|ipad|ipod/i.test(navigator.userAgent)

  // Deep-links into the Instagram app's Stories camera. If the app isn't installed,
  // the page never loses focus, so we fall back to instagram.com after a short wait.
  const openInstagramApp = () => {
    let appOpened = false
    const onVisibility = () => { if (document.hidden) appOpened = true }
    document.addEventListener('visibilitychange', onVisibility)
    window.location.href = 'instagram://story-camera'
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (!appOpened) window.location.href = 'https://www.instagram.com/'
    }, 1500)
  }

  const postToInstagram = async () => {
    if (!cardRef.current || !persona) return
    showToast('Building your card…')
    try {
      const blob = await buildBlob()
      const file = new File([blob], `trippin-persona-${result}.png`, { type: 'image/png' })

      // Best case: native share sheet lets the user pick Instagram directly, image attached.
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "My trippin' travel persona", text: shareText(persona) })
        return
      }

      // Fallback: save the image locally, then send them into Instagram (app on mobile, web on desktop).
      const link = document.createElement('a')
      link.download = file.name
      link.href = URL.createObjectURL(blob)
      link.click()

      if (isMobileDevice()) {
        showToast('Card saved — opening Instagram…')
        openInstagramApp()
      } else {
        showToast('Card saved — opening Instagram, add it to your story')
        window.open('https://www.instagram.com/', '_blank', 'noopener')
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return // user cancelled the share sheet
      showToast("Couldn't build the image — try a screenshot")
    }
  }

  const downloadCard = async () => {
    if (!cardRef.current) return
    showToast('Building your card…')
    try {
      const blob = await buildBlob()
      const link = document.createElement('a')
      link.download = `trippin-persona-${result}.png`
      link.href = URL.createObjectURL(blob)
      link.click()
      showToast('Saved to your device')
    } catch {
      showToast("Couldn't build the image — try a screenshot")
    }
  }

  const copyLink = () => {
    if (!persona) return
    navigator.clipboard.writeText(shareText(persona))
    showToast('Link copied')
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <span className="spinner" /> Loading quiz…
      </div>
    )
  }

  return (
    <>
      <header className="header">
        <a className="header-brand" href={SITE_URL} target="_blank" rel="noopener">
          <Logo />
          <span className="wm">trippin'</span>
        </a>
        {screen === 'quiz' && <span className="header-count">{qi + 1} / {TOTAL}</span>}
      </header>
      {screen !== 'hero' && (
        <div className="progress-wrap"><div className="progress-fill" style={{ width: progress + '%' }} /></div>
      )}

      {screen === 'hero' && (
        <div className="screen" key="hero">
          <div className="hero">
            <img className="hero-glasses" src="/assets/trippin-glasses.png" alt="trippin'" />
            <p className="eyebrow">The trippin' barkada quiz</p>
            <h1>Sino Ka<br />Sa <span className="o">Barkada?</span></h1>
            <p>Every group chat has its characters. Answer {TOTAL} very Pinoy questions and find out which travel persona you really are — then drag the whole barkada in to find out theirs.</p>
            <div className="hero-meta">
              <span>{TOTAL} questions</span><span className="dot" /><span>~2 minutes</span><span className="dot" /><span>Shareable result</span>
            </div>
            <button className="btn btn-primary" onClick={() => { setScreen('quiz'); setQi(0) }}>
              Start the quiz <Arrow />
            </button>
          </div>
        </div>
      )}

      {screen === 'quiz' && q && (
        <div className="screen" key={'q' + qi}>
          <div className="qscreen">
            <div className="qmeta"><span className="qnum">Q{qi + 1}</span><span className="qsection">{q.section}</span></div>
            <h2 className="qtext">{q.text}</h2>
            <div className="opts">
              {qOptions.map((opt, i) => (
                <button key={opt.id} className={'opt' + (answers[qi] === i ? ' sel' : '')} onClick={() => pick(i)}>
                  <span className="opt-letter">{LETTERS[i]}</span>{opt.label}
                </button>
              ))}
            </div>
            <div className="qnav">
              <button className="btn btn-ghost" onClick={back}><Arrow dir="left" /> Back</button>
            </div>
          </div>
        </div>
      )}

      {screen === 'gate' && (
        <div className="screen" key="gate">
          <div className="gate">
            <p className="eyebrow">One last thing</p>
            <h2>Where should we<br />send your result?</h2>
            <p className="sub">Pop in your details and we'll reveal your travel persona — plus a special itinerary built around it.</p>
            <div className="field">
              <label htmlFor="nm">Your name</label>
              <input id="nm" type="text" placeholder="Juan Dela Cruz" value={name} onChange={e => { setName(e.target.value); setErrors(x => ({ ...x, name: '' })) }} />
              {errors.name && <p className="err">{errors.name}</p>}
            </div>
            <div className="field">
              <label htmlFor="em">Email address</label>
              <input id="em" type="email" placeholder="you@email.com" value={email} onChange={e => { setEmail(e.target.value); setErrors(x => ({ ...x, email: '' })) }} />
              {errors.email && <p className="err">{errors.email}</p>}
            </div>
            <div className="privacy"><IconLock /><span>We'll never share or sell your data. We only use it to send you a special itinerary based on your persona.</span></div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={submitGate}>
              Reveal my persona <Arrow />
            </button>
          </div>
        </div>
      )}

      {screen === 'result' && persona && (
        <div className="screen" key="result" style={{ alignItems: 'stretch' }}>
          <div className="rscreen">
            <p className="r-eyebrow">Your travel persona is</p>
            <p className="r-sent">Full guide sent free to your inbox — check {email || 'your email'}</p>
            <p className="r-lead">Save your card below and post it straight to your Instagram story.</p>
            <div className="r-grid">
              <ShareCard persona={persona} cardRef={cardRef} />
              <div className="r-detail">
                <h2>{persona.name}</h2>
                <p className="tagline">{persona.tagline}</p>
                <p className="blurb">{persona.blurb}</p>
                <div className="traits">{persona.traits.map((t, i) => <span key={i} className="trait">{t}</span>)}</div>
                <div className="trip-box">
                  <div className="lbl"><img src="/assets/trippin-glasses.png" style={{ height: 15, width: 'auto' }} alt="" /> Your ideal trippin' trip</div>
                  <div className="txt">{persona.trip}</div>
                </div>
                <div className="r-actions">
                  <button className="btn btn-primary" style={{ justifyContent: 'center' }} onClick={postToInstagram}><IconInsta /> Post to Instagram</button>
                  <a className="btn btn-teal" style={{ justifyContent: 'center' }} href={viberUrl} target="_blank" rel="noopener">Join the trippin' Viber group <Arrow /></a>
                  <div className="share-row">
                    <button className="share-btn" onClick={downloadCard}><IconDownload /> Save image</button>
                    <button className="share-btn" onClick={copyLink}><IconLink /> Copy link</button>
                  </div>
                  <button className="retake" onClick={retake}>Retake the quiz</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  )
}
