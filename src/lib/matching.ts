/**
 * Ingredient matching — the shared utility behind "What can I make?".
 *
 * The spec requires one implementation used by both the public and admin
 * flows, so everything here is pure and takes its data as arguments.
 */

import type { BASE_STAPLES } from "@/lib/pantry"

/**
 * The qualifier list exactly as the spec gives it. Kept verbatim and separate
 * from the additions below, so the deviation stays visible.
 */
const SPEC_QUALIFIERS = [
  "boneless", "skinless", "skin-on", "fresh", "frozen", "dried", "ground",
  "chopped", "diced", "minced", "sliced", "shredded", "grated", "crushed",
  "whole", "large", "medium", "small", "extra-large", "low-sodium",
  "unsalted", "salted", "raw", "cooked", "ripe", "fine", "coarse", "packed",
]

/**
 * Additions the spec does not list, without which this feature matches nothing.
 *
 * The spec's list assumes names like "boneless skinless chicken thighs". The
 * real data is "1/2 cup low sodium soy sauce (see notes for alternatives)" —
 * 1,248 of 1,420 names begin with a number. Stripping only adjectives leaves
 * the quantity, unit, parenthetical and trailing prep clause, none of which can
 * ever equal a pantry entry.
 *
 * "low sodium" appears unhyphenated in the data, so both spellings are handled.
 */
const UNIT_WORDS = [
  "cup", "cups", "tbsp", "tbsps", "tsp", "tsps", "tablespoon", "tablespoons",
  "teaspoon", "teaspoons", "oz", "ounce", "ounces", "lb", "lbs", "pound",
  "pounds", "gram", "grams", "kg", "ml", "litre", "liter", "quart", "quarts",
  "pint", "pints", "pinch", "dash", "bunch", "bunches", "clove", "cloves",
  "stalk", "stalks", "can", "cans", "jar", "jars", "package", "packages",
  "handful", "handfuls", "sprig", "sprigs", "slice", "slices", "piece",
  "pieces", "head", "heads", "stick", "sticks", "of",
]

/**
 * Preparation words, now that the comma rule no longer takes the tail off.
 *
 * These are the words that used to be discarded wholesale along with whatever
 * real ingredient happened to sit behind them. Naming them is both safer and
 * more precise.
 */
const PREP_WORDS = [
  "peeled", "seeded", "stemmed", "trimmed", "halved", "quartered", "cubed",
  "julienned", "finely", "roughly", "thinly", "coarsely", "lightly", "well",
  "divided", "softened", "melted", "beaten", "rinsed", "drained", "washed",
  "plus", "more", "optional", "garnish", "serving", "taste", "needed",
  "room", "temperature", "cut", "into", "bite", "sized", "inch", "thick",
]

const STRIP_WORDS = new Set([...SPEC_QUALIFIERS, ...UNIT_WORDS, ...PREP_WORDS])

/**
 * A token that is purely a measurement: "2", "1/2", "½", "2-3", "350g", "1c".
 *
 * Applied to every token, not just the first, because the data commonly gives
 * two units at once — "350g or 3c bread flour", "225g or 1c warm water".
 * Stripping only a leading quantity leaves "or 3c bread flour".
 */
const QUANTITY_TOKEN = /^[\d¼½¾⅓⅔⅛⅜⅝⅞][\d¼½¾⅓⅔⅛⅜⅝⅞/.,\-–—]*[a-z]{0,6}$/

/** Connectors that are noise once the quantities around them are gone. */
const EDGE_CONNECTORS = new Set(["or", "and", "&", "plus", "about", "approx"])

/**
 * Crude singulariser, applied to both sides of every comparison.
 *
 * Correctness matters less than consistency here: "molasses" becoming
 * "molasse" is harmless because the pantry entry becomes "molasse" too. What
 * matters is that a recipe asking for "1 egg" finds a pantry holding "Eggs",
 * which was a real miss before this existed.
 *
 * "ss", "us" and "is" endings are left alone so "glass", "hummus" and "anis"
 * are not mangled into something that then fails to match itself.
 */
function singularize(token: string): string {
  if (token.length <= 3) return token
  if (/(ss|us|is)$/.test(token)) return token
  return token.endsWith("s") ? token.slice(0, -1) : token
}

export function normalizeIngredient(raw: string): string {
  let text = raw.toLowerCase()

  // "(see notes for alternatives)", "(120ml)", "(minced)" — asides, never the
  // ingredient itself.
  text = text.replace(/\([^)]*\)/g, " ")

  // Commas are NOT a preparation boundary, though they were treated as one.
  //
  // "4 garlic cloves, peeled and finely chopped" put the prep after the comma,
  // which is what the rule was written for. But the data just as often puts
  // qualifiers there instead: "4 to 6 bone-in, skinless chicken thighs" cut
  // down to "to bone in", losing the chicken altogether, and no pantry on earth
  // matches that. The prep words are stripped by name below, which handles both
  // orders without ever discarding the ingredient itself.
  //
  // Leaving the tail in is safe now that matching looks for a whole word
  // anywhere in the name rather than at the end: extra words can only add
  // chances to match, never remove one.
  text = text.replace(/\bto taste\b/g, " ")

  // Multi-word and hyphenated qualifiers have to go before tokenising, since
  // splitting on whitespace would leave "extra-large" as one unmatched token
  // and "low sodium" as two. The spec hyphenates "low-sodium"; the data does
  // not, so both spellings are handled.
  for (const phrase of ["skin-on", "extra-large", "low-sodium", "low sodium"]) {
    text = text.replace(new RegExp(`\\b${phrase}\\b`, "g"), " ")
  }

  // Hyphens become spaces so "all-purpose flour" and "all purpose flour" are
  // the same thing. The pantry writes one, recipes write the other, and before
  // this they never matched.
  text = text.replace(/[-–—]/g, " ")

  const kept = text
    .split(/\s+/)
    .map((token) => token.replace(/^[^a-z0-9&½¼¾⅓⅔⅛]+|[^a-z0-9&]+$/g, ""))
    .filter(
      (token) =>
        token !== "" && !STRIP_WORDS.has(token) && !QUANTITY_TOKEN.test(token),
    )
    .map(singularize)

  // Only at the edges: "or 3c bread flour" -> "bread flour", while the "&" in
  // "salt & pepper" is load-bearing and stays.
  while (kept.length > 0 && EDGE_CONNECTORS.has(kept[0])) kept.shift()
  while (kept.length > 0 && EDGE_CONNECTORS.has(kept[kept.length - 1])) kept.pop()

  return kept.join(" ").trim()
}

/** Answers "does this pantry entry cover that (normalised) ingredient?" */
export type PantryMatcher = (ingredient: string) => boolean

function phraseMatcher(phrase: string): PantryMatcher {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const pattern = new RegExp(`(^| )${escaped}( |$)`)
  return (ingredient) => pattern.test(ingredient)
}

/**
 * What each assumed staple really covers.
 *
 * The staples are single words that also turn up inside other foods, and unlike
 * something a person typed they apply to everybody, so the loose whole-word
 * rule told every visitor they already had bell peppers, peanut butter and
 * coconut milk. `not` lists the foods that only share the word.
 *
 * Cooking oil has the opposite problem: no recipe says "general cooking oil",
 * so it covered nothing at all. It is listed by the oils it stands for. Olive,
 * sesame and chili oil are bought for their flavour and are not among them.
 */
const STAPLE_RULES: Record<(typeof BASE_STAPLES)[number], { is: RegExp; not?: RegExp }> = {
  Salt: { is: /\bsalt\b/, not: /\b(low|no) salt\b|\bsalt (packed )?anchovy\b/ },
  Pepper: {
    is: /\bpepper\b/,
    not: /\b(red|green|yellow|orange|bell|chil[ie]|jalapeno|cayenne|aleppo) pepper\b|\bpepper (flake|jelly)\b/,
  },
  Butter: { is: /\bbutter\b/, not: /\b(peanut|almond|cashew|nut|cocoa|apple) butter\b/ },
  Milk: {
    is: /\bmilk\b/,
    not: /\b(coconut|almond|oat|soy|rice|cashew|evaporated|condensed) milk\b|\bmilk (chocolate|yogurt|powder|alternative)\b/,
  },
  Eggs: { is: /\begg\b/, not: /\begg noodle\b/ },
  Water: {
    is: /\bwater\b/,
    not: /\b(rose|blossom|coconut) water\b|\bwater chestnut\b|\b(saffron|noodle|pasta|stock|paste)\b/,
  },
  "General cooking oil": {
    is: /^oil\b|\b(cooking|vegetable|canola|neutral|sunflower|rapeseed|grape ?seed) oil\b/,
  },
}

/** Undefined for anything that is not one of the assumed staples, by exact name. */
function stapleMatcher(entry: string): PantryMatcher | undefined {
  const rule = (STAPLE_RULES as Record<string, { is: RegExp; not?: RegExp } | undefined>)[entry]
  return rule && ((ingredient) => rule.is.test(ingredient) && !rule.not?.test(ingredient))
}

/**
 * Whether a pantry list covers one recipe ingredient.
 *
 * A pantry entry counts when it appears as a whole-word phrase anywhere in the
 * ingredient name. The assumed staples are the exception; see STAPLE_RULES.
 *
 * WHY THE HEAD-NOUN RULE IS GONE. This used to additionally require the entry
 * to cover the ingredient's last word, to stop "oil- or salt-packed anchovy
 * filets" counting as covered by Salt. It did stop that, and it also stopped
 * very nearly everything else: "chicken" did not cover "chicken thighs",
 * "chicken stock" or "chicken broth", because their last words are thigh,
 * stock and broth. Measured against the real data, a generous 25-item pantry
 * covered 34% of required ingredients, and since the median recipe needs 11 of
 * them, no real recipe could ever come within two of being cookable. The page
 * showed the same two staple-only recipes whatever you typed.
 *
 * The same measurement puts whole-word matching near 70%. It does let the
 * anchovy case through, which is the deliberate trade: the recipe page now
 * highlights each ingredient as had or needed, so an over-eager match is
 * visible before you shop rather than discovered in the kitchen.
 */
export function isOnHand(ingredientName: string, pantry: PantryMatcher[]): boolean {
  const ingredient = normalizeIngredient(ingredientName)
  if (!ingredient) return false

  // "water or broth", "oil or butter" offer alternatives: having either one is
  // enough, so each side is tested on its own.
  const alternatives = ingredient.split(/\s+or\s+/).filter(Boolean)

  return alternatives.some((alternative) =>
    pantry.some((covers) => covers(alternative)),
  )
}

/** Prepares a pantry once, for callers that then test many ingredients. */
export function pantryMatchers(pantry: string[]): PantryMatcher[] {
  return pantry.flatMap((entry) => {
    const staple = stapleMatcher(entry)
    if (staple) return staple
    const phrase = normalizeIngredient(entry)
    return phrase ? phraseMatcher(phrase) : []
  })
}

/**
 * Marks every ingredient of one recipe as on hand or not.
 *
 * The recipe page's "Can I cook this?" view is this and nothing else, so it
 * reaches the same verdict as the search page by construction rather than by
 * two implementations agreeing.
 */
export function markIngredients<T extends { name: string }>(
  ingredients: T[],
  pantry: string[],
): Array<T & { onHand: boolean }> {
  const matchers = pantryMatchers(pantry)
  return ingredients.map((item) => ({
    ...item,
    onHand: isOnHand(item.name, matchers),
  }))
}
