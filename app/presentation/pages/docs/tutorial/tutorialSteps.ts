import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";
import { authenticationStep } from "./content/authentication";
import { createProjectStep } from "./content/create-project";
import { databaseStep } from "./content/database";
import { domainStep } from "./content/domain";
import { errorsStep } from "./content/errors";
import { firstFeatureStep } from "./content/first-feature";
import { httpStep } from "./content/http";
import { introductionStep } from "./content/introduction";
import { productionStep } from "./content/production";
import { testingStep } from "./content/testing";

export interface TutorialStep {
    slug: string;
    path: string;
    number: number;
    content: ModuleDocI18n;
}

const STEPS: [string, ModuleDocI18n][] = [
    ["introduction", introductionStep],
    ["create-project", createProjectStep],
    ["first-feature", firstFeatureStep],
    ["domain", domainStep],
    ["database", databaseStep],
    ["http", httpStep],
    ["errors", errorsStep],
    ["authentication", authenticationStep],
    ["testing", testingStep],
    ["production", productionStep],
];

/** The tutorial, in order. The first step is also served at /tutorial. */
export const TUTORIAL_STEPS: TutorialStep[] = STEPS.map(([slug, content], index) => ({
    slug,
    path: index === 0 ? "/tutorial" : "/tutorial/" + slug,
    number: index + 1,
    content,
}));

export function findTutorialStep(slug: string | undefined): TutorialStep | undefined {
    if (slug === undefined) return TUTORIAL_STEPS[0];
    return TUTORIAL_STEPS.find((step) => step.slug === slug);
}
