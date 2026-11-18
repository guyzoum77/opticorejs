import type { SearchResult } from "~/core/entities/SearchResult";
import { MODULE_PAGES } from "~/presentation/pages/docs/modules/modulePages";
import { API_PACKAGES, apiEntryId } from "~/presentation/pages/docs/api/apiPackages";
import { TUTORIAL_STEPS } from "~/presentation/pages/docs/tutorial/tutorialSteps";
import { RECIPES } from "~/presentation/pages/docs/recipes/recipes";

export const SEARCH_CORPUS: SearchResult[] = [
    {
        group: "Getting Started",
        title: "Introduction",
        crumb: "docs › intro",
        href: "/docs#introduction",
    },
    {
        group: "Getting Started",
        title: "Installation",
        crumb: "docs › install",
        href: "/docs#installation",
    },
    {
        group: "Getting Started",
        title: "Your first module",
        crumb: "docs › first-module",
        href: "/docs#first-module",
    },
    {
        group: "Getting Started",
        title: "Project structure",
        crumb: "docs › structure",
        href: "/docs#structure",
    },
    {
        group: "Concepts",
        title: "Entities & Use Cases",
        crumb: "docs › concepts",
        href: "/docs#entities",
    },
    {
        group: "Concepts",
        title: "Adapters & Ports",
        crumb: "docs › concepts",
        href: "/docs#adapters",
    },
    {
        group: "Concepts",
        title: "Dependency injection",
        crumb: "docs › concepts",
        href: "/docs#di",
    },
    { group: "API", title: "@UseCase()", crumb: "api › decorators", href: "/docs#decorators" },
    { group: "API", title: "@Adapter()", crumb: "api › decorators", href: "/docs#decorators" },
    { group: "API", title: "createApp()", crumb: "api › runtime", href: "/docs#runtime" },
    {
        group: "Recipes",
        title: "Testing use cases",
        crumb: "recipes › testing",
        href: "/docs#testing",
    },
    {
        group: "Recipes",
        title: "PostgreSQL adapter",
        crumb: "recipes › data",
        href: "/docs#postgres",
    },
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
