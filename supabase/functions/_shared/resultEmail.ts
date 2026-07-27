// Result email template for the "Sino Ka Sa Barkada" quiz.
//
// Kept as a standalone, dependency-free module so it can be rendered outside the
// edge function (see scripts/preview-email.ts) without touching Supabase or Resend.
//
// Email HTML rules being followed here, deliberately:
//   • Tables for layout, not flex/grid — Outlook (Word engine) ignores modern CSS.
//   • All styles inline — Gmail strips <style> blocks in many clients.
//   • 600px max width, single column, 100% fluid below that.
//   • Web fonts are NOT used (Anton/Archivo won't load in Outlook, Gmail, or Yahoo).
//     Arial Black stands in for the display face — it's the closest ubiquitous match.
//   • Bulletproof buttons: padded <a> inside a <table>, never a styled <div>.
//   • A hidden preheader controls the inbox preview line.

export interface PersonaForEmail {
  key: string
  name: string
  tagline: string
  blurb: string
  traits: string[]
  trip: string
  resource_page: number | null
  resource_section: string
  resource_action: string
}

export interface ResultEmailInput {
  name: string
  persona: PersonaForEmail
  siteUrl: string
  viberUrl?: string
  guideTitle: string
  guidePdfUrl: string
  guidePages: string
  fromName: string
}

export interface RenderedEmail {
  subject: string
  html: string
  text: string
}

// ── Brand tokens (mirrors app/src/index.css :root) ────────────────────────────
const C = {
  orange: '#E85E2B',
  orangeDark: '#D24D1E',
  teal: '#1B7896',
  tealDark: '#145E77',
  cream: '#FBF4E9',
  sand: '#F3EADA',
  ink: '#1A1712',
  inkSoft: '#6B655C',
  line: '#E4DBCB',
  white: '#FFFFFF',
}

const DISPLAY = "'Arial Black','Arial Bold',Arial,Helvetica,sans-serif"
const SANS = "Arial,Helvetica,sans-serif"

export function buildResultEmail(input: ResultEmailInput): RenderedEmail {
  const { name, persona, siteUrl, viberUrl, guideTitle, guidePdfUrl, guidePages, fromName } = input

  const firstName = escapeHtml((name ?? '').trim().split(/\s+/)[0] || 'there')
  const pName = escapeHtml(persona.name)
  const page = persona.resource_page

  // "Based on X you'd enjoy page Y on how to Z" — only rendered if a page is mapped.
  const hasResourcePointer = Boolean(page && persona.resource_action)

  const preheader = hasResourcePointer
    ? `You're ${persona.name}. Your guide is attached — start on page ${page}.`
    : `You're ${persona.name}. Your Ultimate Barkada Trip Guide is attached.`

  const traitPills = persona.traits.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;"><tr>${persona.traits
        .map(
          t => `<td style="padding:0 6px 6px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${C.sand};border-radius:100px;padding:6px 13px;font-family:${SANS};font-size:11px;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;color:${C.teal};white-space:nowrap;">${escapeHtml(t)}</td></tr></table></td>`,
        )
        .join('')}</tr></table>`
    : ''

  // ── The resource block: the whole point of this email ────────────────────────
  const resourceBlock = `
  <tr>
    <td style="padding:0 32px 8px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.teal};border-radius:16px;">
        <tr>
          <td style="padding:26px 26px 22px;">
            <p style="margin:0 0 6px;font-family:${SANS};font-size:11px;font-weight:bold;letter-spacing:0.18em;text-transform:uppercase;color:#A8D8E8;">Attached to this email</p>
            <p style="margin:0 0 18px;font-family:${DISPLAY};font-size:22px;line-height:1.15;color:${C.white};">${escapeHtml(guideTitle)}</p>
            ${
              hasResourcePointer
                ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:rgba(255,255,255,0.10);border-radius:12px;margin:0 0 20px;">
                     <tr>
                       <td width="62" valign="top" style="padding:16px 0 16px 16px;">
                         <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="background:${C.orange};border-radius:10px;">
                           <tr><td align="center" style="padding:8px 0 9px;width:46px;">
                             <div style="font-family:${SANS};font-size:8px;font-weight:bold;letter-spacing:0.14em;color:#FFD9C9;line-height:1;">PAGE</div>
                             <div style="font-family:${DISPLAY};font-size:22px;color:${C.white};line-height:1.1;">${page}</div>
                           </td></tr>
                         </table>
                       </td>
                       <td valign="middle" style="padding:16px 16px 16px 12px;">
                         <p style="margin:0 0 4px;font-family:${SANS};font-size:13px;font-weight:bold;color:${C.white};line-height:1.35;">${escapeHtml(persona.resource_section)}</p>
                         <p style="margin:0;font-family:${SANS};font-size:13px;line-height:1.5;color:#DCEEF5;">Because you're <strong style="color:${C.white};">${pName}</strong>, start here — it's how to ${escapeHtml(persona.resource_action)}.</p>
                       </td>
                     </tr>
                   </table>`
                : `<p style="margin:0 0 20px;font-family:${SANS};font-size:14px;line-height:1.6;color:#DCEEF5;">${escapeHtml(guidePages)} pages of hidden spots, real budgets, and barkada-tested itineraries. No tourist traps.</p>`
            }
            ${button(guidePdfUrl, 'Open the guide', C.orange, C.white)}
            <p style="margin:14px 0 0;font-family:${SANS};font-size:11px;line-height:1.5;color:#A8D8E8;">The PDF is attached above. If your email app hides attachments, use the button — same file, ${escapeHtml(guidePages)} pages.</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>`

  const viberBlock = viberUrl
    ? `<tr>
         <td style="padding:4px 32px 0;">
           <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1.5px solid ${C.line};border-radius:14px;">
             <tr><td style="padding:20px 22px;">
               <p style="margin:0 0 4px;font-family:${SANS};font-size:14px;font-weight:bold;color:${C.ink};">Now find the barkada that matches.</p>
               <p style="margin:0 0 14px;font-family:${SANS};font-size:13px;line-height:1.55;color:${C.inkSoft};">Our Viber group is where the trips actually get planned instead of dying in the group chat.</p>
               ${button(viberUrl, 'Join the Viber group', C.teal, C.white, 13)}
             </td></tr>
           </table>
         </td>
       </tr>`
    : ''

  const html = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="x-apple-disable-message-reformatting" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light only" />
<title>You're ${pName}</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<style type="text/css">
  body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
  table,td{mso-table-lspace:0pt;mso-table-rspace:0pt;}
  img{-ms-interpolation-mode:bicubic;border:0;outline:none;text-decoration:none;}
  body{margin:0!important;padding:0!important;width:100%!important;}
  a{text-decoration:none;}
  @media screen and (max-width:600px){
    .wrap{width:100%!important;}
    .pad{padding-left:20px!important;padding-right:20px!important;}
    .hero-name{font-size:32px!important;}
    .btn a{display:block!important;text-align:center!important;}
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${C.cream};">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;font-family:${SANS};color:${C.cream};">${escapeHtml(preheader)}</div>
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${C.cream};">
<tr><td align="center" style="padding:28px 12px 40px;">

  <table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">

    <!-- Brand bar -->
    <tr><td align="center" style="padding:0 0 18px;">
      <span style="font-family:${SANS};font-size:19px;font-weight:bold;letter-spacing:-0.02em;color:${C.orange};">trippin'</span>
    </td></tr>

    <!-- Card -->
    <tr><td>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.white};border-radius:20px;overflow:hidden;">

        <!-- Hero -->
        <tr><td class="pad" style="padding:34px 32px 6px;">
          <p style="margin:0 0 10px;font-family:${SANS};font-size:11px;font-weight:bold;letter-spacing:0.20em;text-transform:uppercase;color:${C.teal};">Hi ${firstName} — sa barkada, ikaw si</p>
          <h1 class="hero-name" style="margin:0 0 10px;font-family:${DISPLAY};font-size:40px;line-height:1.0;letter-spacing:0.01em;text-transform:uppercase;color:${C.ink};">${pName}</h1>
          <p style="margin:0 0 20px;font-family:${SANS};font-size:16px;line-height:1.5;font-weight:bold;color:${C.orange};">${escapeHtml(persona.tagline)}</p>
          ${traitPills}
          <p style="margin:0 0 22px;font-family:${SANS};font-size:15px;line-height:1.65;color:${C.ink};">${escapeHtml(persona.blurb)}</p>
        </td></tr>

        ${
          persona.trip
            ? `<tr><td class="pad" style="padding:0 32px 26px;">
                 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};border-radius:12px;">
                   <tr><td style="padding:16px 18px;border-left:4px solid ${C.orange};">
                     <p style="margin:0 0 3px;font-family:${SANS};font-size:10px;font-weight:bold;letter-spacing:0.16em;text-transform:uppercase;color:${C.inkSoft};">Your ideal trip</p>
                     <p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.5;color:${C.ink};">${escapeHtml(persona.trip)}</p>
                   </td></tr>
                 </table>
               </td></tr>`
            : ''
        }

        ${resourceBlock}

        <!-- Share / retake -->
        <tr><td class="pad" align="center" style="padding:26px 32px 6px;">
          <p style="margin:0 0 14px;font-family:${SANS};font-size:14px;line-height:1.55;color:${C.inkSoft};">Send it to the barkada and see who gets <strong style="color:${C.ink};">The Liability</strong>.</p>
          ${button(siteUrl, 'Share the quiz', C.orange, C.white)}
        </td></tr>

        ${viberBlock}

        <!-- Footer -->
        <tr><td class="pad" style="padding:26px 32px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="border-top:1px solid ${C.line};padding-top:18px;">
              <p style="margin:0;font-family:${SANS};font-size:11px;line-height:1.6;color:#9A938A;">
                Sent by ${escapeHtml(fromName)}. You're getting this because you took the Sino Ka Sa Barkada quiz and asked us to email your result.
                <br /><a href="${escapeAttr(siteUrl)}" style="color:${C.teal};text-decoration:underline;">trippin'</a> — stop letting the group chat kill your barkada trip.
              </p>
            </td></tr>
          </table>
        </td></tr>

      </table>
    </td></tr>

  </table>

</td></tr>
</table>
</body>
</html>`

  const text = [
    `Hi ${(name ?? '').trim().split(/\s+/)[0] || 'there'} — sa barkada, ikaw si ${persona.name}.`,
    ``,
    persona.tagline,
    ``,
    persona.blurb,
    ``,
    persona.trip ? `YOUR IDEAL TRIP: ${persona.trip}` : '',
    ``,
    `── ${guideTitle} (attached) ──`,
    hasResourcePointer
      ? `Because you're ${persona.name}, start on page ${page} — ${persona.resource_section} — it's how to ${persona.resource_action}.`
      : `${guidePages} pages of hidden spots, real budgets, and barkada-tested itineraries.`,
    `Open it here: ${guidePdfUrl}`,
    ``,
    `Share the quiz: ${siteUrl}`,
    viberUrl ? `Join the Viber group: ${viberUrl}` : '',
    ``,
    `Sent by ${fromName}. You took the Sino Ka Sa Barkada quiz and asked us to email your result.`,
  ]
    .filter(l => l !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')

  const subject = hasResourcePointer
    ? `${persona.name} — your guide's attached (start on page ${page})`
    : `You're ${persona.name} — your barkada trip guide is attached`

  return { subject, html, text }
}

// ── Bulletproof button ────────────────────────────────────────────────────────
function button(href: string, label: string, bg: string, fg: string, size = 14): string {
  return `<table role="presentation" class="btn" cellpadding="0" cellspacing="0" border="0" style="margin:0;"><tr>
    <td align="center" style="background:${bg};border-radius:100px;">
      <a href="${escapeAttr(href)}" target="_blank" style="display:inline-block;padding:14px 30px;font-family:${SANS};font-size:${size}px;font-weight:bold;color:${fg};text-decoration:none;border-radius:100px;">${escapeHtml(label)}</a>
    </td></tr></table>`
}

export function escapeHtml(s: string): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeAttr(s: string): string {
  return String(s ?? '').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
