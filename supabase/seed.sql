-- Sino Ka Sa Barkada Quiz: Seed Data
-- Personas, questions, and answer options from the design prototype

-- ─── PERSONAS ─────────────────────────────────────────────────────────────────
-- priority: tie-break order when two+ personas tally equally (lower wins)
insert into public.personas (key, name, tagline, blurb, traits, trip, img_url, priority) values
  ('liability', 'The Liability', 'We love you — but you''re not holding the passports.',
    'Phone at 2%, power bank forgotten, somehow already lost a shoe. You''re a walking plot twist and the group would be boring without you. Chaos, but iconic chaos.',
    array['Chaos magnet','Phone at 2%','Iconic'], 'Anywhere in the Philippines — as long as the Mom of the Group tags along.', '/assets/liability.png', 1),
  ('gutumin', 'Si Gutumin', 'Your itinerary is just a list of places to eat.',
    'You booked the trip for the food and everything else is a bonus. Snacks pre-packed for the drive, second lunch scheduled, and you know exactly where the good stuff is before you land.',
    array['Snacks packed','Food-first','Second lunch'], 'A carinderia-hopping street-food crawl across Cebu.', '/assets/si-gutumin.jpeg', 2),
  ('diva', 'The Diva', '4-star minimum. And the bathroom must be clean.',
    'Standards? Non-negotiable. You found the speakeasy on TikTok, enforce the dress code, and refuse to let floodwater touch your shoes. High maintenance, but you''re worth it and you know it.',
    array['Aesthetic-first','High standards','Worth it'], 'A boutique infinity-pool resort in El Nido, Palawan.', '/assets/the-diva.png', 3),
  ('life', 'Life of the Party', 'The trip doesn''t officially start until you arrive.',
    'Human hype-man, karaoke closer, last one standing. You turn a delayed flight into a singalong and a normal dinner into a night everyone retells for years.',
    array['Karaoke champ','Human hype-man','Last to sleep'], 'Surf-by-day, sunset-sessions-by-night week in Siargao.', '/assets/life-of-party.jpeg', 4),
  ('mom', 'The Mom of the Group', 'No itinerary, no trip. You keep this whole barkada alive.',
    'Spreadsheet? Made. Meds? Packed. Head count? Done twice. Without you the group would miss every flight and lose at least one passport. You are the main character''s manager.',
    array['The planner','Has the meds','Counts heads'], 'A flawlessly organised Baguio weekend — itinerary colour-coded.', '/assets/mom.jpeg', 5),
  ('adrenaline', 'The Adrenaline Junkie', 'If it doesn''t get the heart racing, you''re not interested.',
    'You''re the reason the group chat has a "who''s in?" poll at 2am. Cliff dives, kitesurf sessions, that questionable rope swing — you said G before anyone finished typing.',
    array['Fearless','First to say "G"','Never still'], 'A freedive-and-cliff-jump week in Coron — skydive booked for the rest day.', '/assets/adrenaline-junkie.jpeg', 6),
  ('photographer', 'The Photographer', 'If it''s not on the camera roll, did it even happen?',
    'You''ll climb the sketchy rock for the shot and make everyone wait for golden hour. 4,000 photos of the trip — and roughly zero of yourself. The group''s whole IG dump is your doing.',
    array['Golden-hour chaser','4,000 photos','None of yourself'], 'A scenic Siargao road trip plotted entirely around hidden viewpoints.', '/assets/photographer.jpeg', 7),
  ('serial', 'The Serial Chiller', 'Bed weather is a lifestyle, not a forecast.',
    'No stress, no rush, no notes. You''ve mastered napping upright and can turn any plan into a lie-in. The group needs your calm — someone has to remind them it''s a holiday.',
    array['Master napper','Low-key legend','Zero stress'], 'A slow beach-hut escape a few hours from Manila — absolutely no plans.', '/assets/serial-chiller.png', 8)
on conflict (key) do nothing;

-- ─── PERSONA → TRIP GUIDE PAGE MAPPING ────────────────────────────────────────
-- Powers the "start on page N" block in the result email. Page numbers are PDF
-- page positions (page N of 34) — what every PDF viewer shows. The guide's own
-- contents page uses different, inconsistent numbering; these are the real ones.
-- Duplicated from migration 20260727130000 because seed.sql runs AFTER migrations,
-- so a fresh `supabase db reset` would otherwise insert personas with no mapping.
update public.personas set
  resource_page = v.page, resource_section = v.section, resource_action = v.action
from (values
  ('liability',    27, 'Barkada Games to Bring',
     'turn the 2am downtime into the night everyone retells for years'),
  ('gutumin',      14, 'Where to Eat — The Barkada Directory',
     'find the carinderias with honest prices and zero tourist markup'),
  ('diva',         13, 'Where to Stay — The Barkada Directory',
     'book a stay that''s actually worth photographing, at every price tier'),
  ('life',         16, 'Nightlife — The Barkada Directory',
     'find the island''s biggest dance floor — and the Tuesday trivia night that''s become a barkada staple'),
  ('mom',           5, 'Pick Your Trip By Budget',
     'end the group chat budget debate before it starts'),
  ('adrenaline',   10, 'Coron — The Anti-Palawan Trip',
     'freedive Black Island and time the Mt. Tapyas climb right for sunset'),
  ('photographer',  7, 'Siargao — Beyond Cloud 9',
     'shoot the seven hidden spots the tour groups never reach'),
  ('serial',       18, 'A Few Hours from Manila',
     'pull off a whole barkada trip without booking a single flight')
) as v(key, page, section, action)
where public.personas.key = v.key;

-- ─── SETTINGS ─────────────────────────────────────────────────────────────────
insert into public.settings (key, value) values
  ('viber_group_url', 'https://invite.viber.com/?g2=AQBe3kbs5ywucVbaOLDe8tONG%2F%2B58hPZ1jmoB0AL%2Fh6AcToBTQ14nEjxftL58g6t'),
  ('site_url', 'https://trippinapp.co.uk'),
  ('from_name', 'trippin'''),
  ('from_email', 'quiz@trippinapp.co.uk'),
  ('guide_title', 'The Ultimate Barkada Trip Guide'),
  ('guide_pdf_url', 'https://trippinapp.co.uk/trippin-barkada-guide.pdf'),
  ('guide_filename', 'Trippin-Ultimate-Barkada-Trip-Guide.pdf'),
  ('guide_pages', '34')
on conflict (key) do nothing;

-- ─── QUESTIONS + ANSWER OPTIONS ───────────────────────────────────────────────
with q1 as (
  insert into public.questions (order_position, section, text)
  values (1, 'Payday traffic', 'It''s a Friday payday and you''re stuck in heavy traffic. What are you doing inside the car or bus?')
  returning id
),
q2 as (
  insert into public.questions (order_position, section, text)
  values (2, 'Family reunion', 'You''re at a big family reunion. Where can someone find you?')
  returning id
),
q3 as (
  insert into public.questions (order_position, section, text)
  values (3, 'Tiangge night market', 'You''re navigating a packed, chaotic tiangge or night market on a weekend. What''s your strategy?')
  returning id
),
q4 as (
  insert into public.questions (order_position, section, text)
  values (4, 'Your birthday treat', 'It''s your turn to treat the barkada for your birthday. What''s the plan?')
  returning id
),
q5 as (
  insert into public.questions (order_position, section, text)
  values (5, 'Lunchtime', 'It''s exactly 12:00 PM at work or school. How are you handling lunch?')
  returning id
),
q6 as (
  insert into public.questions (order_position, section, text)
  values (6, 'Taho vendor', 'You hear the taho vendor shouting outside early in the morning. What do you do?')
  returning id
),
q7 as (
  insert into public.questions (order_position, section, text)
  values (7, 'The group chat', 'The GC is deciding on a long-weekend activity. What''s your contribution?')
  returning id
),
q8 as (
  insert into public.questions (order_position, section, text)
  values (8, 'Inuman night', 'You''re at an inuman and the pulutan arrives. What''s your status?')
  returning id
),

ins_q1 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q1, (values
    ('Asleep. You''ve mastered sleeping sitting up without your head dropping.', 'serial', 1),
    ('Panicking — your phone''s at 2% and you forgot your power bank.', 'liability', 2),
    ('Eating the snacks you bought specifically for the traffic jam.', 'gutumin', 3),
    ('Checking the map every 5 minutes and handing out inhalers to anyone dizzy.', 'mom', 4),
    ('Blasting music and loudly singing along to the whole playlist.', 'life', 5),
    ('Complaining about the aircon and booking a private car for next time.', 'diva', 6),
    ('Wishing you were on a motorcycle weaving through the cars instead.', 'adrenaline', 7),
    ('Filming a moody time-lapse of the red taillights for your stories.', 'photographer', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q2 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q2, (values
    ('At the karaoke machine, fighting your Tito for the mic.', 'life', 1),
    ('Organising all 50 relatives by height for the "perfect" group shot.', 'photographer', 2),
    ('Helping the Titas pack the take-home food into containers.', 'mom', 3),
    ('Getting scolded for knocking over the pitcher of iced tea.', 'liability', 4),
    ('Nodding politely, then sneaking off to an empty room to chill.', 'serial', 5),
    ('Convincing your younger cousins to climb the mango tree.', 'adrenaline', 6),
    ('By the electric fan, refusing the lechon because it''s "too oily."', 'diva', 7),
    ('Guarding the lumpia tray for first dibs before it runs out.', 'gutumin', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q3 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q3, (values
    ('Haggling aggressively for a discount because "sayang naman," then immediately looking for the street food stall with the longest line.', 'gutumin', 1),
    ('Keeping your hand over your bag, holding a small bottle of alcohol spray, and making sure everyone in your group stays together.', 'mom', 2),
    ('Finding a spot with good neon lighting or colorful stalls to take an aesthetic photo of the crowd.', 'photographer', 3),
    ('Complaining that it''s too hot, refusing to touch anything that isn''t brand-name, and asking if there''s an air-conditioned mall nearby.', 'diva', 4),
    ('Barging through the crowd like a human bulldozer to get to the front of every stall first.', 'adrenaline', 5),
    ('Wandering off to look at a random item, getting separated from the group within 2 minutes, and then realizing you dropped your wallet.', 'liability', 6),
    ('Finding a plastic stool near a boba or drinks stand, sitting down, and telling everyone, "Babalikan niyo na lang ako dito."', 'serial', 7),
    ('Making friends with the vendors, cracking jokes to get freebies, and getting the crowd to laugh with you.', 'life', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q4 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q4, (values
    ('Reserving a high-end speakeasy from TikTok. Dress code enforced.', 'diva', 1),
    ('Booking an eat-all-you-can buffet so everyone gets stuffed.', 'gutumin', 2),
    ('"Just come over, let''s order pizza. I don''t want to go out."', 'serial', 3),
    ('Buckets of beer, bottles of tequila, and a VIP table at a club.', 'life', 4),
    ('A picturesque glamping spot with lots of natural lighting.', 'photographer', 5),
    ('Treating everyone to wakeboarding, paintball, or an escape room.', 'adrenaline', 6),
    ('You promised to treat, but your GCash is down — someone front it?', 'liability', 7),
    ('A curated potluck list with assignments — and you cook the pasta.', 'mom', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q5 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q5, (values
    ('You left your wallet at home and have to borrow money from a friend.', 'liability', 1),
    ('Skipping lunch to go play basketball or hit the gym nearby.', 'adrenaline', 2),
    ('A neatly packed bento box — plus a spare umbrella just in case.', 'mom', 3),
    ('Ordering a 300-peso iced coffee and a salad on delivery.', 'diva', 4),
    ('You ate your packed lunch at 10:30 — now hunting a second lunch.', 'gutumin', 5),
    ('Sleeping on your desk for 55 minutes, biscuit in the last 5.', 'serial', 6),
    ('Arranging your desk so the coffee and lunch look perfect for a photo.', 'photographer', 7),
    ('Organising a massive group order and collecting everyone''s payments.', 'life', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q6 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q6, (values
    ('Run out with your own mug to save plastic — and buy for the house.', 'mom', 1),
    ('Ignore it. Sleep is more important than sago.', 'serial', 2),
    ('Wait for the syrup pour and take a slow-mo video of the drizzle.', 'photographer', 3),
    ('Buy two large cups and ask for extra syrup and sago.', 'gutumin', 4),
    ('Sprint downstairs three steps at a time to catch him in time.', 'adrenaline', 5),
    ('Shout "wait lang!" but can''t find your slippers — he''s gone.', 'liability', 6),
    ('Buy taho and end up chatting with the vendor for 20 minutes.', 'life', 7),
    ('Pass. You only do matcha lattes with oat milk in the morning.', 'diva', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q7 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q7, (values
    ('Dropping food-review links and asking "saan tayo kakain?"', 'gutumin', 1),
    ('Refusing anywhere under 4 stars with a clean bathroom.', 'diva', 2),
    ('"Wait, may lakad tayo?" — you never read the backread.', 'liability', 3),
    ('Sending a Reel of a cliff dive: "Let''s do this guys!!"', 'adrenaline', 4),
    ('Making a Google Sheet for expenses and a minute-by-minute plan.', 'mom', 5),
    ('Suggesting a private resort so you can be loud with no curfew.', 'life', 6),
    ('Replying "G" to whatever the final plan is. No suggestions.', 'serial', 7),
    ('Reminding everyone to coordinate outfits for cohesive photos.', 'photographer', 8)
  ) as v(label, persona, pos)
  returning id
),
ins_q8 as (
  insert into public.answer_options (question_id, label, persona_key, order_position)
  select id, v.label, v.persona, v.pos from q8, (values
    ('"Wait, don''t eat yet!" — you need the flash photo of the food.', 'photographer', 1),
    ('Making sure everyone gets a plate and handing out tissue.', 'mom', 2),
    ('Daring someone to eat the spiciest chili on the plate.', 'adrenaline', 3),
    ('Complaining about the smoke smell clinging to your clothes.', 'diva', 4),
    ('Mixing drinks as the tanggero and starting a drinking game.', 'life', 5),
    ('Sitting quietly in the corner, nursing one beer all night.', 'serial', 6),
    ('Eating more pulutan than drinking — it''s a dinner buffet to you.', 'gutumin', 7),
    ('Already asleep on the monobloc chair — or you broke a glass.', 'liability', 8)
  ) as v(label, persona, pos)
  returning id
)
select 1; -- finalise CTE chain
