/**
 * Recipes whose ingredient list can be resized, by recipe id.
 *
 * Only the "Sauce" cookies for now: the recipe is written for a restaurant and
 * makes about 45. Amounts are read from the ingredient names, so an edit in the
 * admin form scales too. A line that does not start with a weight stays as is.
 */
export type Batch = {
  /** What the recipe makes as written. */
  makes: number
  /** min, max and makes should all be multiples of step. */
  min: number
  max: number
  step: number
  noun: string
  /** One line under the slider. */
  note: string
}

const BATCHES: Record<string, Batch> = {
  "1a99e966-50c5-4d0c-b918-70396310f010": {
    makes: 45,
    min: 6,
    max: 90,
    step: 3,
    noun: "cookies",
    note: "Large cookies, 4 oz of dough each.",
  },
}

export function batchFor(recipeId: string): Batch | null {
  return BATCHES[recipeId] ?? null
}

const GRAMS_PER_OZ = 28.35

/**
 * Small amounts are awkward to weigh at home, so these also show a kitchen
 * measure. Grams per teaspoon are the USDA's for soda and salt. Vanilla is a
 * liquid, so its ounce is read as a fluid ounce, 2 Tbsp. A large egg out of its
 * shell is about 50 g.
 */
const SPOONED: { match: RegExp; gramsPerTsp: number }[] = [
  { match: /baking soda/i, gramsPerTsp: 4.6 },
  { match: /\bsalt$/i, gramsPerTsp: 6 },
  { match: /vanilla/i, gramsPerTsp: 4.73 },
]
const GRAMS_PER_EGG = 50

/** "1 1/2 lb unsalted butter" at 12 of 45 -> "6.4 oz (181 g) unsalted butter". */
export function scaleIngredient(name: string, factor: number): string {
  const match = name.match(/^(\d+ \d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?) (lb|oz) (.+)$/)
  if (!match) return name

  const [, amount, unit, food] = match
  const oz = readAmount(amount) * (unit === "lb" ? 16 : 1) * factor
  const grams = oz * GRAMS_PER_OZ

  const weight = oz >= 16 ? `${trim(oz / 16, 2)} lb` : `${trim(oz, oz < 1 ? 2 : 1)} oz`
  const metric = `${grams < 10 ? trim(grams, 1) : Math.round(grams)} g`

  return `${weight} (${metric}${kitchenMeasure(food, grams)}) ${food}`
}

function kitchenMeasure(food: string, grams: number): string {
  if (/^eggs?\b/i.test(food)) {
    const eggs = Math.max(0.5, Math.round((grams / GRAMS_PER_EGG) * 2) / 2)
    return `, about ${fraction(eggs)} large`
  }
  const spoon = SPOONED.find(({ match }) => match.test(food))
  if (!spoon) return ""

  const tsp = grams / spoon.gramsPerTsp
  if (tsp >= 3) return `, about ${fraction(Math.round((tsp / 3) * 2) / 2)} Tbsp`
  // Eighths below a teaspoon, quarters above: the spoons people own.
  const part = tsp < 1 ? 8 : 4
  return `, about ${fraction(Math.max(1, Math.round(tsp * part)) / part)} tsp`
}

function readAmount(text: string): number {
  return text.split(" ").reduce((sum, part) => {
    const [top, bottom] = part.split("/").map(Number)
    return sum + (bottom ? top / bottom : top)
  }, 0)
}

function trim(value: number, places: number): string {
  return String(Number(value.toFixed(places)))
}

const EIGHTHS = ["", "1/8", "1/4", "3/8", "1/2", "5/8", "3/4", "7/8"]

/** A multiple of 1/8 as a cook would write it: 2.5 -> "2 1/2". */
function fraction(value: number): string {
  const whole = Math.floor(value)
  const part = EIGHTHS[Math.round((value - whole) * 8)]
  return [whole || "", part].filter(Boolean).join(" ")
}
