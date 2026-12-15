import { describe, expect, it } from 'vitest';
import { buildStarterWeek, eligibleRecipes, MEAL_SLOTS } from '@/lib/starterMeals';

const filled = (week: ReturnType<typeof buildStarterWeek>) =>
  week.days.flatMap((day) => MEAL_SLOTS.map((slot) => day[slot]).filter((r) => r !== null));

describe('starter meal week', () => {
  it('never seeds an excluded allergen or a meat dish for a vegetarian', () => {
    const excluded = ['egg', 'gluten', 'dairy'];
    const week = buildStarterWeek(excluded, ['vegetarian']);
    expect(week.days).toHaveLength(7);
    for (const recipe of filled(week)) {
      expect(recipe.allergenStatus).toBe('known');
      expect(recipe.allergens.filter((a) => excluded.includes(a))).toEqual([]);
      expect(recipe.dietTags).toContain('vegetarian');
    }
    // No breakfast recipe matches, so breakfast stays empty instead of
    // being filled with an omelette, roti or yogurt.
    expect(week.emptySlots).toContain('breakfast');
    expect(week.days.every((day) => day.breakfast === null)).toBe(true);
    expect(week.filledSlots).toBeLessThan(week.totalSlots);
    expect(week.filledSlots).toBeGreaterThan(0);
    const ids = filled(week).map((r) => r.id);
    for (const banned of [
      'masala-omelette-roti',
      'yogurt-raita-cucumber',
      'whole-wheat-roti',
      'chicken-tikka-salad',
      'chapli-kebab',
      'chicken-karahi',
    ]) {
      expect(ids).not.toContain(banned);
    }
  });

  it('respects vegan, halal and gluten-free together, plus allergens', () => {
    const week = buildStarterWeek(['soy'], ['vegan', 'halal', 'gluten-free']);
    for (const recipe of filled(week)) {
      expect(recipe.dietTags).toEqual(expect.arrayContaining(['vegan', 'halal', 'gluten-free']));
      expect(recipe.allergens).not.toContain('soy');
      expect(recipe.allergens).not.toContain('gluten');
      expect(recipe.allergenStatus).toBe('known');
    }
  });

  it('treats a dairy-free preference as an exclusion, unknown recipes included', () => {
    for (const recipe of eligibleRecipes([], ['dairy-free'])) {
      expect(recipe.allergens).not.toContain('dairy');
      expect(recipe.allergenStatus).toBe('known');
    }
  });

  it('only offers recipes actually tagged halal as halal', () => {
    const halal = eligibleRecipes([], ['halal']);
    expect(halal.length).toBeGreaterThan(0);
    expect(halal.every((r) => r.dietTags.includes('halal'))).toBe(true);
  });

  it('fills a full week with no exclusions, without unknown-allergen recipes', () => {
    const week = buildStarterWeek([], []);
    expect(week.filledSlots).toBe(week.totalSlots);
    expect(week.emptySlots).toEqual([]);
    const ids = filled(week).map((r) => r.id);
    expect(ids).not.toContain('takeaway-chicken-biryani');
    expect(ids).not.toContain('bakery-chocolate-muffin');
    for (const day of week.days) {
      expect(day.breakfast?.slot).toBe('breakfast');
      expect(day.lunch?.slot).toBe('lunch');
      expect(day.dinner?.slot).toBe('dinner');
    }
  });
});
