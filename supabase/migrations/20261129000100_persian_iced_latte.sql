-- Chef App — Persian (Sohan) Iced Latte, from an Instagram reel.
--
-- Source: https://www.instagram.com/reel/DcAAiTmgH9O/ (Barista in Pajamas).
-- The ingredient list and quantities come from the reel's caption. The method
-- comes from what the video shows, in our own words: espresso pulled over the
-- pistachio cream and cardamom, a rose-water cold foam frothed separately, then
-- milk and saffron syrup over ice, the espresso, the foam, and crushed sohan.
-- The video does not show how the saffron syrup is made (the caption lists
-- only its ingredients), so that step is the usual bloom-and-dissolve method.
--
-- Filed under Drinks, like the other Persian drinks. Ice and the sohan garnish
-- are required = false so they never cost a pantry match.
--
-- IDEMPOTENT: skipped if a recipe with this title already exists, so a rerun
-- adds nothing and never overwrites edits made through the admin form.

insert into public.recipes (title, instructions, cuisine, source_url)
select 'Persian Iced Latte (Sohan Iced Latte)',
       $m$Make the saffron syrup: grind the saffron strands to a powder, then bloom them in the water, warmed, for a few minutes. Stir in the sweetener until it dissolves and let cool. It makes more than you need; keep the rest in the fridge.
Put the pistachio cream and ground cardamom in a small heatproof pitcher or glass.
Pull a double shot of espresso straight over the pistachio cream, then stir until the cream has fully dissolved into the coffee.
Make the cold foam: in a separate jug, combine the whipping cream, 1 tbsp milk and the rose water (or orange blossom water). Froth with a handheld frother until thick and creamy.
Fill a glass with ice. Pour in the 2 oz milk, add the saffron syrup and stir to combine.
Pour the pistachio espresso over the milk.
Spoon or pour the rose cold foam on top.
Finish with a sprinkle of crushed sohan, if you like.$m$,
       'Drinks', 'https://www.instagram.com/reel/DcAAiTmgH9O/'
where not exists (select 1 from public.recipes where title = 'Persian Iced Latte (Sohan Iced Latte)');

insert into public.ingredients (recipe_id, group_label, sort_order, name, required)
select r.id, v.grp, v.ord, v.name, v.req
from public.recipes r,
     (values (0,  'Latte',         '1 1/2 tsp (15g) pistachio cream', true),
             (1,  'Latte',         '1/8 tsp (0.25g) ground cardamom', true),
             (2,  'Latte',         'Double shot of espresso', true),
             (3,  'Latte',         '2 oz (60ml) milk', true),
             (4,  'Latte',         '1 tbsp (15g) saffron syrup', true),
             (5,  'Latte',         'Ice', false),
             (6,  'Cold foam',     '2 tbsp (30g) whipping cream', true),
             (7,  'Cold foam',     '1 tbsp (15g) milk', true),
             (8,  'Cold foam',     '1/2 tsp rose water or orange blossom water', true),
             (9,  'Saffron syrup', '10–15 saffron strands, ground', true),
             (10, 'Saffron syrup', '4 oz (120ml) water', true),
             (11, 'Saffron syrup', '2 tbsp (30g) sweetener', true),
             (12, 'Garnish',       'Crushed sohan (Persian saffron brittle)', false)) as v(ord, grp, name, req)
where r.title = 'Persian Iced Latte (Sohan Iced Latte)'
  and not exists (select 1 from public.ingredients i where i.recipe_id = r.id);
