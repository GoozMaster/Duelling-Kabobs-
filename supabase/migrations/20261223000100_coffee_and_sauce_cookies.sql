-- Coffee and the "Sauce" cookies were stubs: in the Recipes doc both are
-- pictures, so the import found no text. Transcribed from those pictures.
--
-- A line with " | " in it is a table row (see lib/instructions.ts).
-- Guarded on the TODO placeholder, so a rerun or a later hand edit is safe.

begin;

update public.recipes set
  source_url = 'Moccamaster',
  needs_review = false,
  instructions = $t$Measure the ground coffee for the water you are brewing, using this table. A cup here is a European cup, 4 oz.
Water | Coffee | 2 Tbsp scoops | Tablespoons | Roughly
1.8 L (15 cups) | 99 g | 10 | 20 | 10 level scoops
1.25 L (10 cups) | 68.75 g | 6.66 | 13.32 | 7 level scoops
1 L (8 cups) | 55 g | 5.33 | 10.66 | 5 heaping scoops
3/4 L (6 cups) | 41.25 g | 4 | 8 | 4 level scoops
5/8 L (5 cups, half a pot) | 34.4 g | 3.33 | 6.66 | 3 heaping scoops
1/2 L (4 cups) | 27.5 g | 2.66 | 5.32 | 3 level scoops
0.3 L (Cup-One) | 16.5 g | 1.66 | 3.32 | 2 level scoops
Set the grind size for the roast. Cafe Lusso Dark Sumatra: 27.
Too strong? Keep the ratio and add hot water to your cup. That weakens the coffee and protects the taste.
Too weak? Change the coffee variety or the roast. Adding more coffee than the table says is not recommended.$t$
where id = '1398f0bd-b6b0-4b7e-9d39-7f4f75cf8a0b'
  and exists (select 1 from public.ingredients i where i.recipe_id = recipes.id and i.name like 'TODO%');

update public.recipes set
  needs_review = false,
  instructions = $t$Step 1: Make the dough
Start with a clean, dry work surface.
Put the butter and both sugars in a stand mixer. Mix on speed 2 for 2 minutes, then scrape the bowl.
Mix on speed 2 for another 4 minutes and scrape the bowl again.
Still on speed 2, slowly pour in the eggs. Scrape the bowl, mix for 2 more minutes, and scrape again.
Combine the flour, baking soda, salt and vanilla in a bowl. Add to the mixer and mix on speed 2 until just incorporated.
Scrape the bowl and mix for 10 seconds. Add all the chocolate chips, mix until just combined, and scrape once more.
Portion the dough into 4 oz pieces on a parchment-lined baking sheet, up to 10 across.
Cover with paper, label with the date, and refrigerate. Shelf life is 4 days.
Step 2: Bake
Preheat a convection oven to 325°F with the fan on low. Line a half sheet pan with a silicone mat.
Place the cookies on the pan at least 4 inches apart.
Bake for 7 minutes, rotate the pan, and bake for another 7 minutes.$t$
where id = '1a99e966-50c5-4d0c-b918-70396310f010'
  and exists (select 1 from public.ingredients i where i.recipe_id = recipes.id and i.name like 'TODO%');

with stubs as (
  delete from public.ingredients
  where recipe_id in ('1398f0bd-b6b0-4b7e-9d39-7f4f75cf8a0b', '1a99e966-50c5-4d0c-b918-70396310f010')
    and name like 'TODO%'
  returning recipe_id
)
insert into public.ingredients (recipe_id, group_label, sort_order, name)
select v.recipe_id::uuid, v.group_label, v.sort_order, v.name
from (values
  ('1398f0bd-b6b0-4b7e-9d39-7f4f75cf8a0b', null, 0, '55 g ground coffee for every 1 L of water'),
  ('1398f0bd-b6b0-4b7e-9d39-7f4f75cf8a0b', null, 1, 'Water'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 0, '1 1/2 lb unsalted butter, room temperature'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 1, '1 1/2 lb white granulated sugar'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 2, '1 1/2 lb brown sugar'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 3, '10 oz eggs, beaten'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 4, '2 1/2 lb all-purpose flour'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 5, '1 oz baking soda'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 6, '0.3 oz table salt'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 7, '1/2 oz vanilla extract'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 8, '1 lb dark chocolate chips'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 9, '1 lb milk chocolate chips'),
  ('1a99e966-50c5-4d0c-b918-70396310f010', null, 10, '1 lb white chocolate chips')
) as v(recipe_id, group_label, sort_order, name)
where v.recipe_id::uuid in (select recipe_id from stubs);

commit;
