import { data } from "react-router";
import type { Route } from "./+types/docs.module";
import { ModuleDocPage } from "~/presentation/pages/docs/modules/ModuleDocPage";
import { findModulePageBySlug } from "~/presentation/pages/docs/modules/modulePages";

export function loader({ params }: Route.LoaderArgs) {
    const page = findModulePageBySlug(params.slug);
    if (!page) throw data(null, { status: 404 });
    return { slug: page.slug };
}

export function meta({ loaderData }: Route.MetaArgs) {
    const page = findModulePageBySlug(loaderData?.slug);
    return [{ title: `${page?.content.en.title ?? "Docs"} — OptiCoreJS Documentation` }];
}

export default function ModuleRoute({ loaderData }: Route.ComponentProps) {
    const page = findModulePageBySlug(loaderData.slug)!;
    return <ModuleDocPage key={page.slug} path={page.path} content={page.content} />;
}
