import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'

export function SettingsPage() {
  const [viberUrl, setViberUrl] = useState('')
  const [siteUrl, setSiteUrl] = useState('')
  const [fromName, setFromName] = useState('')
  const [fromEmail, setFromEmail] = useState('')
  const [guideTitle, setGuideTitle] = useState('')
  const [guidePdfUrl, setGuidePdfUrl] = useState('')
  const [guideFilename, setGuideFilename] = useState('')
  const [guidePages, setGuidePages] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('settings')
        .select('key, value')
        .in('key', [
          'viber_group_url', 'site_url', 'from_name', 'from_email',
          'guide_title', 'guide_pdf_url', 'guide_filename', 'guide_pages',
        ])

      if (error) {
        setError(error.message)
      } else {
        for (const row of data ?? []) {
          if (row.key === 'viber_group_url') setViberUrl(row.value)
          if (row.key === 'site_url') setSiteUrl(row.value)
          if (row.key === 'from_name') setFromName(row.value)
          if (row.key === 'from_email') setFromEmail(row.value)
          if (row.key === 'guide_title') setGuideTitle(row.value)
          if (row.key === 'guide_pdf_url') setGuidePdfUrl(row.value)
          if (row.key === 'guide_filename') setGuideFilename(row.value)
          if (row.key === 'guide_pages') setGuidePages(row.value)
        }
      }
      setLoading(false)
    }
    load()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    setError(null)

    const rows = [
      { key: 'viber_group_url', value: viberUrl.trim() },
      { key: 'site_url', value: siteUrl.trim() },
      { key: 'from_name', value: fromName.trim() },
      { key: 'from_email', value: fromEmail.trim() },
      { key: 'guide_title', value: guideTitle.trim() },
      { key: 'guide_pdf_url', value: guidePdfUrl.trim() },
      { key: 'guide_filename', value: guideFilename.trim() },
      { key: 'guide_pages', value: guidePages.trim() },
    ]

    const { error } = await supabase.from('settings').upsert(rows, { onConflict: 'key' })

    if (error) setError(error.message)
    else { setSaved(true); setTimeout(() => setSaved(false), 3000) }
    setSaving(false)
  }

  if (loading) {
    return <div className="loading-screen"><span className="spinner" /> Loading settings…</div>
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header"><h1>Settings</h1></div>

      <div className="admin-card" style={{ maxWidth: 560 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Quiz links</h2>
        <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 24, lineHeight: 1.6 }}>
          The Viber group invite and site URL used on the result screen and in shared links.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
          <div className="form-field">
            <label htmlFor="viber-url">Viber group invite URL</label>
            <input id="viber-url" type="text" value={viberUrl} onChange={e => setViberUrl(e.target.value)} placeholder="https://invite.viber.com/?g2=..." />
          </div>

          <div className="form-field">
            <label htmlFor="site-url">Site URL</label>
            <input id="site-url" type="text" value={siteUrl} onChange={e => setSiteUrl(e.target.value)} placeholder="https://trippinapp.co.uk" />
          </div>
        </div>

        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Email sender</h2>
        <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 24, lineHeight: 1.6 }}>
          Used by the result email in the submit-quiz function. The domain must be verified in your
          Resend account or emails will fail.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
          <div className="form-field">
            <label htmlFor="from-name">Sender name</label>
            <input id="from-name" type="text" value={fromName} onChange={e => setFromName(e.target.value)} placeholder="trippin'" />
          </div>

          <div className="form-field">
            <label htmlFor="from-email">Sender email address</label>
            <input id="from-email" type="email" value={fromEmail} onChange={e => setFromEmail(e.target.value)} placeholder="quiz@trippinapp.co.uk" />
          </div>
        </div>

        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Trip guide attachment</h2>
        <p style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 24, lineHeight: 1.6 }}>
          The PDF attached to every result email. The URL must be <strong>publicly reachable</strong> —
          Resend fetches it server-side to build the attachment. Per-persona page numbers live on the{' '}
          <a href="/admin/personas">Personas</a> page.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
          <div className="form-field">
            <label htmlFor="guide-title">Guide title</label>
            <input id="guide-title" type="text" value={guideTitle} onChange={e => setGuideTitle(e.target.value)} placeholder="The Ultimate Barkada Trip Guide" />
          </div>

          <div className="form-field">
            <label htmlFor="guide-url">Public PDF URL</label>
            <input id="guide-url" type="text" value={guidePdfUrl} onChange={e => setGuidePdfUrl(e.target.value)} placeholder="https://trippinapp.co.uk/trippin-barkada-guide.pdf" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 16 }}>
            <div className="form-field">
              <label htmlFor="guide-filename">Attachment filename</label>
              <input id="guide-filename" type="text" value={guideFilename} onChange={e => setGuideFilename(e.target.value)} placeholder="Trippin-Ultimate-Barkada-Trip-Guide.pdf" />
            </div>
            <div className="form-field">
              <label htmlFor="guide-pages">Total pages</label>
              <input id="guide-pages" type="number" min={1} value={guidePages} onChange={e => setGuidePages(e.target.value)} placeholder="34" />
            </div>
          </div>
        </div>

        {error && <p style={{ fontSize: 13, color: 'var(--orange-dark)', marginBottom: 16 }}>Error: {error}</p>}

        <button className="btn btn-primary" onClick={handleSave} disabled={saving} type="button" style={{ minWidth: 120 }}>
          {saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
