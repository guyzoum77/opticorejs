import { data } from "react-router";
import type { Route } from "./+types/tutorial";
import { TutorialPage } from "~/presentation/pages/docs/tutorial/TutorialPage";
import { findTutorialStep } from "~/presentation/pages/docs/tutorial/tutorialSteps";

export function loader({ params }: Route.LoaderArgs) {
    const step = findTutorialStep(params.slug);
    if (!step) throw data(null, { status: 404 });
    return { slug: step.slug };
}

export function meta({ loaderData }: Route.MetaArgs) {
    const step = findTutorialStep(loaderData?.slug);
    const title = step ? `${step.number}. ${step.content.en.title}` : "Tutorial";
    return [{ title: `${title} — OptiCoreJS Tutorial` }];
}

export default function TutorialRoute({ loaderData }: Route.ComponentProps) {
    const step = findTutorialStep(loaderData.slug)!;
    return <TutorialPage key={step.slug} step={step} />;
}
