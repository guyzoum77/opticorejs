import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";
import { backgroundJobsRecipe } from "./content/background-jobs";
import { cachingRecipe } from "./content/caching";
import { dockerRecipe } from "./content/docker";
import { googleLoginRecipe } from "./content/google-login";
import { i18nMessagesRecipe } from "./content/i18n-messages";
import { microservicesGatewayRecipe } from "./content/microservices-gateway";
import { mongodbRecipe } from "./content/mongodb";
import { mysqlRecipe } from "./content/mysql";
import { prismaRecipe } from "./content/prisma";
import { profilingRecipe } from "./content/profiling";
import { rsaJwtRecipe } from "./content/rsa-jwt";
import { testingDiRecipe } from "./content/testing-di";
import { websocketsRecipe } from "./content/websockets";

export interface Recipe {
    slug: string;
    path: string;
    /** Translation key of the group. */
    groupKey: string;
    content: ModuleDocI18n;
}

function recipe(slug: string, groupKey: string, content: ModuleDocI18n): Recipe {
    return { slug, path: "/recipes/" + slug, groupKey, content };
}

export const RECIPES: Recipe[] = [
    recipe("mongodb", "rec_group_data", mongodbRecipe),
    recipe("mysql", "rec_group_data", mysqlRecipe),
    recipe("prisma", "rec_group_data", prismaRecipe),
    recipe("caching", "rec_group_data", cachingRecipe),
    recipe("google-login", "rec_group_security", googleLoginRecipe),
    recipe("rsa-jwt", "rec_group_security", rsaJwtRecipe),
    recipe("microservices-gateway", "rec_group_runtime", microservicesGatewayRecipe),
    recipe("background-jobs", "rec_group_runtime", backgroundJobsRecipe),
    recipe("websockets", "rec_group_runtime", websocketsRecipe),
    recipe("i18n-messages", "rec_group_runtime", i18nMessagesRecipe),
    recipe("profiling", "rec_group_tooling", profilingRecipe),
    recipe("docker", "rec_group_tooling", dockerRecipe),
    recipe("testing-di", "rec_group_tooling", testingDiRecipe),
];

export function findRecipe(slug: string | undefined): Recipe | undefined {
    return RECIPES.find((r) => r.slug === slug);
}

export function recipeGroups(): { groupKey: string; recipes: Recipe[] }[] {
    const groups: { groupKey: string; recipes: Recipe[] }[] = [];
    for (const r of RECIPES) {
        const last = groups[groups.length - 1];
        if (last && last.groupKey === r.groupKey) last.recipes.push(r);
        else groups.push({ groupKey: r.groupKey, recipes: [r] });
    }
    return groups;
}
