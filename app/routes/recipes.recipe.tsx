import { data } from "react-router";
import type { Route } from "./+types/recipes.recipe";
import { RecipePage } from "~/presentation/pages/docs/recipes/RecipesPages";
import { findRecipe, type Recipe } from "~/presentation/pages/docs/recipes/recipes";

export function loader({ params }: Route.LoaderArgs) {
    const recipe: Recipe | undefined = findRecipe(params.slug);
    if (!recipe) {
        throw data(null, { status: 404 });
    }
    return { slug: recipe.slug };
}

export function meta({ loaderData }: Route.MetaArgs) {
    const recipe: Recipe | undefined = findRecipe(loaderData?.slug);
    return [{ title: `${recipe?.content.en.title ?? "Recipe"} OptiCoreJS Recipes` }];
}

export default function RecipeRoute({ loaderData }: Route.ComponentProps) {
    const recipe: Recipe = findRecipe(loaderData.slug)!;
    return <RecipePage key={recipe.slug} recipe={recipe} />;
}
