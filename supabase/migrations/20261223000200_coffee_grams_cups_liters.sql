-- Coffee: the table shows only grams, cups and liters.
-- Guarded on the old scoops column, so a later hand edit is safe.

update public.recipes set
  instructions = $t$Measure the ground coffee for the water you are brewing, using the table. A cup here is a European cup, 4 oz.
Coffee | Cups | Liters
99 g | 15 | 1.8
68.75 g | 10 | 1.25
55 g | 8 | 1
41.25 g | 6 | 0.75
34.4 g | 5 | 0.625
27.5 g | 4 | 0.5
16.5 g | 1 mug | 0.3
Set the grind size for the roast. Cafe Lusso Dark Sumatra: 27.
Too strong? Keep the ratio and add hot water to your cup. That weakens the coffee and protects the taste.
Too weak? Change the coffee variety or the roast. Adding more coffee than the table says is not recommended.$t$
where id = '1398f0bd-b6b0-4b7e-9d39-7f4f75cf8a0b'
  and instructions like '%| 2 Tbsp scoops |%';
