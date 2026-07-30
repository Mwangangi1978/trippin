// Renders the result email for every persona to ./email-preview/*.html so you can
// eyeball the design without sending anything.
//
//   deno run --allow-read --allow-write --allow-net supabase/functions/_shared/preview.ts
//
// By default it uses the seeded persona copy below. Pass --live to pull the real
// rows from Supabase instead (needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set):
//
//   deno run --allow-all --env supabase/functions/_shared/preview.ts --live

import { buildResultEmail, type PersonaForEmail } from './resultEmail.ts'

const SAMPLE: PersonaForEmail[] = [
  {
    key: 'liability', name: 'The Liability',
    tagline: "We love you — but you're not holding the passports.",
    blurb: "Phone at 2%, power bank forgotten, somehow already lost a shoe. You're a walking plot twist and the group would be boring without you. Chaos, but iconic chaos.",
    traits: ['Chaos magnet', 'Phone at 2%', 'Iconic'],
    trip: 'Anywhere in the Philippines — as long as the Mom of the Group tags along.',
    resource_page: 27, resource_section: 'Barkada Games to Bring',
    resource_action: 'turn the 2am downtime into the night everyone retells for years',
  },
  {
    key: 'gutumin', name: 'Si Gutumin',
    tagline: 'Your itinerary is just a list of places to eat.',
    blurb: 'You booked the trip for the food and everything else is a bonus. Snacks pre-packed for the drive, second lunch scheduled, and you know exactly where the good stuff is before you land.',
    traits: ['Snacks packed', 'Food-first', 'Second lunch'],
    trip: 'A carinderia-hopping street-food crawl across Cebu.',
    resource_page: 14, resource_section: 'Where to Eat — The Barkada Directory',
    resource_action: 'find the carinderias with honest prices and zero tourist markup',
  },
  {
    key: 'diva', name: 'The Diva',
    tagline: '4-star minimum. And the bathroom must be clean.',
    blurb: 'Standards? Non-negotiable. You found the speakeasy on TikTok, enforce the dress code, and refuse to let floodwater touch your shoes. High maintenance, but you’re worth it and you know it.',
    traits: ['Aesthetic-first', 'High standards', 'Worth it'],
    trip: 'A boutique infinity-pool resort in El Nido, Palawan.',
    resource_page: 13, resource_section: 'Where to Stay — The Barkada Directory',
    resource_action: "book a stay that's actually worth photographing, at every price tier",
  },
  {
    key: 'life', name: 'Life of the Party',
    tagline: "The trip doesn't officially start until you arrive.",
    blurb: 'Human hype-man, karaoke closer, last one standing. You turn a delayed flight into a singalong and a normal dinner into a night everyone retells for years.',
    traits: ['Karaoke champ', 'Human hype-man', 'Last to sleep'],
    trip: 'Surf-by-day, sunset-sessions-by-night week in Siargao.',
    resource_page: 16, resource_section: 'Nightlife — The Barkada Directory',
    resource_action: "find the island's biggest dance floor — and the Tuesday trivia night that's become a barkada staple",
  },
  {
    key: 'mom', name: 'The Mom of the Group',
    tagline: 'No itinerary, no trip. You keep this whole barkada alive.',
    blurb: 'Spreadsheet? Made. Meds? Packed. Head count? Done twice. Without you the group would miss every flight and lose at least one passport.',
    traits: ['The planner', 'Has the meds', 'Counts heads'],
    trip: 'A flawlessly organised Baguio weekend — itinerary colour-coded.',
    resource_page: 5, resource_section: 'Pick Your Trip By Budget',
    resource_action: 'end the group chat budget debate before it starts',
  },
  {
    key: 'adrenaline', name: 'The Adrenaline Junkie',
    tagline: "If it doesn't get the heart racing, you're not interested.",
    blurb: 'You’re the reason the group chat has a "who’s in?" poll at 2am. Cliff dives, kitesurf sessions, that questionable rope swing — you said G before anyone finished typing.',
    traits: ['Fearless', 'First to say "G"', 'Never still'],
    trip: 'A freedive-and-cliff-jump week in Coron — skydive booked for the rest day.',
    resource_page: 10, resource_section: 'Coron — The Anti-Palawan Trip',
    resource_action: 'freedive Black Island and time the Mt. Tapyas climb right for sunset',
  },
  {
    key: 'photographer', name: 'The Photographer',
    tagline: "If it's not on the camera roll, did it even happen?",
    blurb: "You'll climb the sketchy rock for the shot and make everyone wait for golden hour. 4,000 photos of the trip — and roughly zero of yourself.",
    traits: ['Golden-hour chaser', '4,000 photos', 'None of yourself'],
    trip: 'A scenic Siargao road trip plotted entirely around hidden viewpoints.',
    resource_page: 7, resource_section: 'Siargao — Beyond Cloud 9',
    resource_action: 'shoot the seven hidden spots the tour groups never reach',
  },
  {
    key: 'serial', name: 'The Serial Chiller',
    tagline: 'Bed weather is a lifestyle, not a forecast.',
    blurb: "No stress, no rush, no notes. You've mastered napping upright and can turn any plan into a lie-in. The group needs your calm.",
    traits: ['Master napper', 'Low-key legend', 'Zero stress'],
    trip: 'A slow beach-hut escape a few hours from Manila — absolutely no plans.',
    resource_page: 18, resource_section: 'A Few Hours from Manila',
    resource_action: 'pull off a whole barkada trip without booking a single flight',
  },
]

async function loadPersonas(): Promise<PersonaForEmail[]> {
  if (!Deno.args.includes('--live')) return SAMPLE

  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2')
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )
  const { data, error } = await supabase
    .from('personas')
    .select('key, name, tagline, blurb, traits, trip, resource_page, resource_section, resource_action')
    .order('priority')
  if (error) throw error
  return (data ?? []) as PersonaForEmail[]
}

const personas = await loadPersonas()
await Deno.mkdir('email-preview', { recursive: true })

const index: string[] = []

for (const persona of personas) {
  const { subject, html } = buildResultEmail({
    name: 'Denis Mwangi',
    persona,
    siteUrl: 'https://trippinapp.co.uk',
    viberUrl: 'https://invite.viber.com/?g2=example',
    guideTitle: 'The Ultimate Barkada Trip Guide',
    guidePdfUrl: 'https://trippinapp.co.uk/trippin-barkada-guide.pdf',
    guidePages: '34',
    fromName: "trippin'",
  })

  await Deno.writeTextFile(`email-preview/${persona.key}.html`, html)
  index.push(`<li><a href="./${persona.key}.html">${persona.name}</a> — <em>${subject}</em></li>`)
  console.log(`✓ ${persona.key.padEnd(13)} p${persona.resource_page ?? '—'}  ${subject}`)
}

await Deno.writeTextFile(
  'email-preview/index.html',
  `<!doctype html><meta charset="utf-8"><title>Email previews</title>
<body style="font-family:system-ui;max-width:640px;margin:48px auto;line-height:1.7">
<h1>Result email previews</h1><ol>${index.join('')}</ol></body>`,
)

console.log(`\nOpen email-preview/index.html`)
