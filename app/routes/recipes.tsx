import { RecipesIndexPage } from "~/presentation/pages/docs/recipes/RecipesPages";

export function meta() {
    return [{ title: "Recipes — OptiCoreJS Documentation" }];
}

export default function RecipesRoute() {
    return <RecipesIndexPage />;
}
