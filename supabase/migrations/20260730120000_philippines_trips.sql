-- The "Your ideal trip" copy (shown on the result screen and emailed to every
-- lead) was pointing at Europe (Alps, Biarritz, Tarifa) even though the guide
-- we send is 100% Philippines content. Rewrite each persona's `trip` field to
-- a Philippines destination, aligned with that persona's guide section where
-- one exists (see 20260727130000_guide_resource.sql for the mapping).
update public.personas set trip = v.trip
from (values
  ('liability',    'Anywhere in the Philippines — as long as the Mom of the Group tags along.'),
  ('gutumin',      'A carinderia-hopping street-food crawl across Cebu.'),
  ('diva',         'A boutique infinity-pool resort in El Nido, Palawan.'),
  ('life',         'Surf-by-day, sunset-sessions-by-night week in Siargao.'),
  ('mom',          'A flawlessly organised Baguio weekend — itinerary colour-coded.'),
  ('adrenaline',   'A freedive-and-cliff-jump week in Coron — skydive booked for the rest day.'),
  ('photographer', 'A scenic Siargao road trip plotted entirely around hidden viewpoints.'),
  ('serial',       'A slow beach-hut escape a few hours from Manila — absolutely no plans.')
) as v(key, trip)
where public.personas.key = v.key;
