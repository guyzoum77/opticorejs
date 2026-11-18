import { data } from "react-router";
import type { Route } from "./+types/api.package";
import { ApiPackagePage } from "~/presentation/pages/docs/api/ApiPackagePage";
import { findApiPackage } from "~/presentation/pages/docs/api/apiPackages";

export function loader({ params }: Route.LoaderArgs) {
    const pkg = findApiPackage(params.slug);
    if (!pkg) throw data(null, { status: 404 });
    return { slug: pkg.slug };
}

export function meta({ loaderData }: Route.MetaArgs) {
    const pkg = findApiPackage(loaderData?.slug);
    return [{ title: `${pkg?.name ?? "API"} — OptiCoreJS API reference` }];
}

export default function ApiPackageRoute({ loaderData }: Route.ComponentProps) {
    const pkg = findApiPackage(loaderData.slug)!;
    return <ApiPackagePage key={pkg.slug} pkg={pkg} />;
}
