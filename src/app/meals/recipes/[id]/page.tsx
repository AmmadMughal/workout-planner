'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';
import { getRecipe } from '@/data/recipes';
import { scaleRecipeNutrition, todayISO, uid } from '@/lib/domain';
import type { PlannedMeal } from '@/lib/types';

export default function RecipeDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const recipe = getRecipe(id);
  const { state, update } = useStore();
  const router = useRouter();
  const hideCalories = state.profile.hideCalories;
  const excluded = state.onboarding.allergens;

  if (!recipe) return <p>Recipe not found. <Link href="/meals" className="underline">Back to meals</Link></p>;

  const isExcluded = excluded.length > 0 && (recipe.allergenStatus === 'unknown' || recipe.allergens.some((a) => excluded.includes(a)));

  const addToPlan = (slot: 'breakfast' | 'lunch' | 'dinner' | 'snack') => {
    const meal: PlannedMeal = { id: uid(), recipeId: recipe.id, customLabel: null, grams: null, servings: 1, nutrition: { ...recipe.perServing } };
    const date = todayISO();
    update((prev) => ({
      ...prev,
      mealPlan: { ...prev.mealPlan, [date]: { ...(prev.mealPlan[date] ?? {}), [slot]: [...((prev.mealPlan[date] ?? {})[slot] ?? []), meal] } },
    }));
    router.push(`/meals?date=${date}`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/meals" className="text-sm font-semibold text-[#133632] underline">← Meals</Link>
      <PageTitle title={recipe.name} sub={recipe.description} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Chip tone="accent" >{recipe.slot === 'any' ? 'Any meal' : recipe.slot}</Chip>
        <Chip>{recipe.prepMin + recipe.cookMin} min total ({recipe.prepMin} prep)</Chip>
        <Chip>{recipe.servings} serving{recipe.servings === 1 ? '' : 's'}</Chip>
        {recipe.dietTags.map((t) => <Chip key={t}>{t}</Chip>)}
      </div>

      {isExcluded && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
          Excluded by your allergen settings — this recipe {recipe.allergenStatus === 'unknown' ? 'has unknown allergen information' : `contains ${recipe.allergens.filter((a) => excluded.includes(a)).join(', ')}`} and is hidden from suggestions.
        </p>
      )}
      {recipe.allergenStatus === 'unknown' && !isExcluded && (
        <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          Allergen information for this recipe is not fully verified — check ingredients and packaging before eating.
        </p>
      )}

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Nutrition per serving</h2>
        {hideCalories ? (
          <p className="mt-1 text-sm text-[#172B29]/70">Calories and macros are hidden — turn them on in Settings.</p>
        ) : (
          <p className="mt-1 text-base">
            {recipe.perServing.kcal ?? '—'} kcal · {recipe.perServing.proteinG ?? '—'} g protein · {recipe.perServing.carbG ?? '—'} g carbs · {recipe.perServing.fatG ?? '—'} g fat
          </p>
        )}
        <p className="mt-1 text-sm text-[#172B29]/60">
          Estimates from the reviewed recipe. A 1.5-serving portion keeps its snapshot when logged, even if this recipe is edited later.
        </p>
      </Card>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Ingredients</h2>
        <ul className="mt-2 space-y-1 text-[#172B29]/85">
          {recipe.ingredients.map((ing, i) => (
            <li key={i}>
              {ing.name} — {ing.grams} g{ing.note ? ` (${ing.note})` : ''}
            </li>
          ))}
        </ul>
        <h3 className="mt-4 font-bold">Method</h3>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-[#172B29]/85">
          {recipe.instructions.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </Card>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Allergens &amp; source</h2>
        <p className="text-sm">
          Known allergens: {recipe.allergens.length > 0 ? recipe.allergens.join(', ') : 'none listed'} · Status: {recipe.allergenStatus === 'known' ? 'verified' : 'unknown — check packaging'}
        </p>
        <p className="mt-1 text-sm text-[#172B29]/60">
          {recipe.source} · Reviewed {recipe.reviewedAt}
        </p>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Add to today&apos;s plan</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((slot) => (
            <Btn key={slot} variant="secondary" onClick={() => addToPlan(slot)} disabled={isExcluded}>
              {slot}
            </Btn>
          ))}
        </div>
        {isExcluded && <p className="mt-2 text-sm text-[#172B29]/60">Adding is blocked while this recipe is excluded by your allergen settings.</p>}
      </Card>
    </div>
  );
}
