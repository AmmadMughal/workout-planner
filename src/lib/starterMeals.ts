import { suggestableRecipes, type Recipe } from '@/data/recipes';

export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealSlotName = (typeof MEAL_SLOTS)[number];

const DIET_TAGS = ['halal', 'vegetarian', 'vegan', 'dairy-free', 'gluten-free'] as const;

/**
 * The one recipe pool used by both meal suggestions and the starter week.
 *
 * Allergen exclusions go through suggestableRecipes, which also drops
 * recipes whose allergen information is unknown. "Dairy-free" and
 * "gluten-free" preferences are treated as allergen exclusions too, so an
 * unknown-status recipe can never slip in under a diet label alone, and
 * every selected diet preference must be present in the recipe's own tags
 * (a recipe is only offered as halal, vegetarian or vegan when it is
 * actually tagged that way).
 */
export function eligibleRecipes(excludedAllergens: string[], dietTags: string[]): Recipe[] {
  const allergens = new Set(excludedAllergens);
  if (dietTags.includes('dairy-free')) allergens.add('dairy');
  if (dietTags.includes('gluten-free')) allergens.add('gluten');
  const required = DIET_TAGS.filter((tag) => dietTags.includes(tag));
  return suggestableRecipes([...allergens]).filter((recipe) =>
    required.every((tag) => recipe.dietTags.includes(tag)),
  );
}

/* Curated rotation order only — every id still has to survive the same
   allergen/diet filter above, and eligible recipes not listed here are
   appended as fallbacks. Nothing is ever substituted across the filter. */
const PREFERRED: Record<MealSlotName, string[]> = {
  breakfast: [
    'masala-omelette-roti',
    'overnight-oats-berries',
    'spinach-mushroom-scramble',
    'tomato-egg-shakshuka',
    'peanut-butter-banana-toast',
  ],
  lunch: [
    'daal-and-rice',
    'chicken-tikka-salad',
    'lentil-soup',
    'chickpea-spinach-curry',
    'tuna-bean-salad',
    'chicken-satay-skewers',
  ],
  dinner: [
    'chicken-karahi',
    'aloo-gobi',
    'chapli-kebab',
    'salmon-roasted-vegetables',
    'vegetable-tofu-stir-fry',
    'beef-stir-fry-noodles',
  ],
  snack: ['chana-chaat', 'greek-yogurt-berries', 'herb-roasted-chickpeas', 'yogurt-raita-cucumber'],
};

export interface StarterWeek {
  /** Seven days; a slot is null when no recipe matches the exclusions. */
  days: Record<MealSlotName, Recipe | null>[];
  filledSlots: number;
  totalSlots: number;
  /** Slots left empty on every day because nothing matched. */
  emptySlots: MealSlotName[];
}

/**
 * Build a seven-day starter week from the filtered pool only. Recipes with
 * unknown allergen information are never seeded, a slot with no matching
 * recipe stays empty rather than being filled with an excluded one, and the
 * caller can say plainly how much of the week could be filled.
 */
export function buildStarterWeek(excludedAllergens: string[], dietTags: string[]): StarterWeek {
  const pool = eligibleRecipes(excludedAllergens, dietTags).filter(
    (recipe) => recipe.allergenStatus === 'known',
  );
  const bySlot = {} as Record<MealSlotName, Recipe[]>;
  for (const slot of MEAL_SLOTS) {
    // Exact meal slot, plus "any meal" items for snacks only — a side dish
    // is not presented as breakfast just because it is eligible.
    const fits = pool.filter((r) => r.slot === slot || (slot === 'snack' && r.slot === 'any'));
    const preferred = PREFERRED[slot]
      .map((id) => fits.find((r) => r.id === id))
      .filter((r): r is Recipe => Boolean(r));
    bySlot[slot] = [...preferred, ...fits.filter((r) => !preferred.includes(r))];
  }

  const days = Array.from({ length: 7 }, (_, day) => {
    const entry = {} as Record<MealSlotName, Recipe | null>;
    for (const slot of MEAL_SLOTS) {
      const options = bySlot[slot];
      entry[slot] = options.length > 0 ? options[day % options.length] : null;
    }
    return entry;
  });

  return {
    days,
    filledSlots: days.reduce(
      (n, day) => n + MEAL_SLOTS.filter((slot) => day[slot] !== null).length,
      0,
    ),
    totalSlots: 7 * MEAL_SLOTS.length,
    emptySlots: MEAL_SLOTS.filter((slot) => bySlot[slot].length === 0),
  };
}
