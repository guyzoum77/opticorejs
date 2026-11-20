import type { SearchResult } from "~/core/entities/SearchResult";
import { MODULE_PAGES } from "~/presentation/pages/docs/modules/modulePages";
import { API_PACKAGES, apiEntryId } from "~/presentation/pages/docs/api/apiPackages";
import { TUTORIAL_STEPS } from "~/presentation/pages/docs/tutorial/tutorialSteps";
import { RECIPES } from "~/presentation/pages/docs/recipes/recipes";

export const SEARCH_CORPUS: SearchResult[] = [
    { group: "Getting Started", title: "Introduction", crumb: "docs › intro", href: "/docs#introduction" },
    { group: "Getting Started", title: "Installation", crumb: "docs › install", href: "/docs#installation" },
    { group: "Getting Started", title: "Your first module", crumb: "docs › features", href: "/docs/features#first-module" },
    { group: "Getting Started", title: "Project structure", crumb: "docs › features", href: "/docs/features#structure" },
    { group: "Getting Started", title: "Running the app", crumb: "docs › features", href: "/docs/features#running" },
    { group: "Concepts", title: "Entities", crumb: "docs › core-concepts", href: "/docs/core-concepts#entities" },
    { group: "Concepts", title: "Use cases", crumb: "docs › core-concepts", href: "/docs/core-concepts#use-cases" },
    { group: "Concepts", title: "Ports & adapters", crumb: "docs › core-concepts", href: "/docs/core-concepts#ports" },
    { group: "Concepts", title: "Routing & controllers", crumb: "docs › core-concepts", href: "/docs/core-concepts#routing" },
    { group: "Concepts", title: "Dependency injection", crumb: "docs › core-concepts", href: "/docs/core-concepts#di" },
    { group: "Helpers", title: "HTTP responses", crumb: "docs › helpers", href: "/docs/helpers#http" },
    { group: "Helpers", title: "Databases", crumb: "docs › helpers", href: "/docs/helpers#databases" },
    { group: "Configuration", title: "Environment variables", crumb: "docs › config", href: "/docs/config#env-vars" },
    { group: "Components", title: "Middlewares", crumb: "docs › components", href: "/docs/components#middlewares" },
    { group: "Components", title: "Exception handling", crumb: "docs › components", href: "/docs/components#exceptions" },
    ...MODULE_PAGES.flatMap((p): SearchResult[] => [
        {
            group: "Ecosystem",
            title: p.content.en.title,
            crumb: "docs › modules › " + p.slug,
            href: p.path,
        },
        ...p.content.en.sections.map((s) => ({
            group: "Ecosystem",
            title: p.content.en.title + " — " + s.title,
            crumb: "docs › modules › " + p.slug,
            href: p.path + "#" + s.id,
        })),
    ]),
    ...TUTORIAL_STEPS.map(
        (step): SearchResult => ({
            group: "Tutorial",
            title: `${step.number}. ${step.content.en.title}`,
            crumb: "tutorial › " + step.slug,
            href: step.path,
        })
    ),
    ...RECIPES.map(
        (r): SearchResult => ({
            group: "Recipes",
            title: r.content.en.title,
            crumb: "recipes › " + r.slug,
            href: r.path,
        })
    ),
    { group: "API", title: "API reference", crumb: "api", href: "/api" },
    ...API_PACKAGES.flatMap((p): SearchResult[] => [
        { group: "API", title: p.name, crumb: "api › " + p.slug, href: "/api/" + p.slug },
        ...p.entries.map((e) => ({
            group: "API",
            title: e.name + " — " + p.name,
            crumb: "api › " + p.slug,
            href: "/api/" + p.slug + "#" + apiEntryId(e.kind, e.name),
        })),
    ]),
];
