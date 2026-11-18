import { ApiIndexPage } from "~/presentation/pages/docs/api/ApiIndexPage";

export function meta() {
    return [{ title: "API reference — OptiCoreJS Documentation" }];
}

export default function ApiRoute() {
    return <ApiIndexPage />;
}
