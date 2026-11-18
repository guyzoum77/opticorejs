import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npx --package=opticore-installer opticore-new bookshelf-gateway
cd bookshelf-gateway
npm install opticore-api-gateway`;

const envFile = `APP_HOST=localhost
APP_PORT=4200
GATEWAY_API_KEYS=key-for-the-web-app,key-for-the-mobile-app
CATALOG_URLS=http://localhost:4101,http://localhost:4102
ORDERS_URL=http://localhost:4201`;

const healthRouter = `import { OpticoreRoutingFactory, TFeatureRoutes } from "opticore-router";

export const HealthRouter: TFeatureRoutes = {
    routes: [
        OpticoreRoutingFactory.routes({ basePath: "/" }, [
            {
                path: "/health",
                method: "get",
                handler: async () => ({ status: "ok" }),
            },
        ]),
    ],
};`;

const gatewayFile = `import {
    APIGateway,
    AuthMiddleware,
    flattenServiceRoutes,
    IServiceConfig,
    IServiceRoutes,
    LoggingMiddleware,
    RateLimitMiddleware,
} from "opticore-api-gateway";

const list = (value: string | undefined): string[] =>
    (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);

export const createGateway = (): { gateway: APIGateway; requireApiKey: AuthMiddleware } => {
    const requireApiKey: AuthMiddleware = new AuthMiddleware(list(process.env.GATEWAY_API_KEYS));
    const catalogUrls: string[] = list(process.env.CATALOG_URLS);
    const ordersUrl: string = process.env.ORDERS_URL ?? "";

    const catalogInstances: IServiceConfig[] = catalogUrls.map((url) => ({
        name: "catalog-service",
        url,
        healthCheck: "/health",
        healthCheckInterval: 10_000,
        timeout: 3_000,
        circuitBreaker: { failureThreshold: 3, resetTimeout: 15_000, halfOpenMaxAttempts: 2 },
    }));

    const catalogRoutes: IServiceRoutes = {
        "catalog-service": [
            { path: "/api/catalog/books", method: "get", target: catalogUrls, serviceName: "catalog-service", retries: 2 },
            {
                path: "/api/catalog/books",
                method: "post",
                target: catalogUrls,
                serviceName: "catalog-service",
                retries: 1,
                middlewares: [requireApiKey],
            },
        ],
    };

    const ordersRoutes: IServiceRoutes = {
        "orders-service": [
            {
                path: "/api/orders",
                method: "post",
                target: ordersUrl,
                serviceName: "orders-service",
                timeout: 5_000,
                middlewares: [requireApiKey],
            },
        ],
    };

    const gateway: APIGateway = new APIGateway({
        port: Number(process.env.APP_PORT),
        loadBalancer: "least-connections",
        enableMetrics: true,
        globalMiddlewares: [new LoggingMiddleware("info"), new RateLimitMiddleware(300, 60_000)],
        services: [...catalogInstances, { name: "orders-service", url: ordersUrl, healthCheck: "/health" }],
        routes: flattenServiceRoutes(catalogRoutes, ordersRoutes),
    });

    return { gateway, requireApiKey };
};`;

const appConfig = `import { envPath, IWebServerConfig } from "opticore-webapp";
import { getEnvironmentValue } from "opticore-env-access";
import { registerRouter } from "../../app/router/register.router";
import { webServerOptions } from "../providers/webServerOptions.provider";
import { createGateway } from "../gateway/gateway";

getEnvironmentValue(envPath);

const { gateway, requireApiKey } = createGateway();

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    preMiddlewares: [
        {
            register: (app): void => {
                app.get("/gateway/metrics", requireApiKey.handle(), (req, res) => {
                    res.json(gateway.getMetrics());
                });
            },
        },
    ],
    routers: [...registerRouter(), ...gateway.getOpticoreRoutes()],
    shutdown: [() => gateway.stop()],
};`;

const metricsOutput = `{
  "catalog-service": { "requests": 128, "errors": 2, "retries": 3, "averageDurationMs": 14 },
  "orders-service": { "requests": 9, "errors": 0, "retries": 0, "averageDurationMs": 41 }
}`;

const checkpoint = `curl -i http://localhost:4200/api/catalog/books

curl -i -X POST http://localhost:4200/api/orders -H "Content-Type: application/json" -d '{"bookId":"42"}'

curl -i -X POST http://localhost:4200/api/orders -H "x-api-key: key-for-the-web-app" -H "Content-Type: application/json" -d '{"bookId":"42"}'

curl -s http://localhost:4200/gateway/metrics -H "x-api-key: key-for-the-web-app"`;

export const microservicesGatewayRecipe: ModuleDocI18n = {
    en: {
        title: "Put a gateway in front of microservices",
        lede:
            "Expose several services behind a single entry point: `opticore-api-gateway` balances the load over the instances of each service, " +
            "retries on another instance, takes failing ones out with health checks and circuit breakers, checks API keys and reports metrics.",
        packages: ["opticore-api-gateway", "opticore-webapp", "opticore-router", "opticore-env-access"],
        sections: [
            {
                id: "what-we-build",
                title: "What we build",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "A **catalog** service running twice (`localhost:4101` and `localhost:4102`) and an **orders** service (`localhost:4201`), each an OptiCore project with a `/health` route.",
                            "A **gateway** project on `localhost:4200`: `GET /api/catalog/books` is public, `POST /api/catalog/books` and `POST /api/orders` need an API key.",
                            "The gateway runs inside `opticore-webapp`, so it gets the request logs, the error handler and the graceful shutdown of the framework.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Version.",
                        text:
                            "`retries`, polled health checks (`healthCheck`, `healthCheckInterval`), a `circuitBreaker` set on the service, `enableMetrics` / `getMetrics()` " +
                            "and a `stop()` that clears the health checks come with the release of `opticore-api-gateway` following 1.0.8.",
                    },
                ],
            },
            {
                id: "services",
                title: "Prepare the services",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The gateway forwards the **full request path** to the instance (`/api/catalog/books` stays `/api/catalog/books`), so each service serves its own routes " +
                            "under the same paths. Add a health route to each service and register it in its `register.router.ts`:",
                    },
                    { kind: "code", tabs: ["catalog/src/features/health/health.router.ts"], codes: [healthRouter] },
                    {
                        kind: "p",
                        text: "Start the catalog twice, on `APP_PORT=4101` and `APP_PORT=4102`, and the orders service on `APP_PORT=4201`.",
                    },
                ],
            },
            {
                id: "gateway",
                title: "Configure the gateway",
                blocks: [
                    { kind: "code", tabs: ["shell", ".env"], codes: [install, envFile], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Two `services` entries with the **same name** are two instances of one service. Routes are grouped by service with `IServiceRoutes`, then flattened. " +
                            "The configuration is built in a function so that it reads `process.env` after `config/env/.env` is loaded:",
                    },
                    { kind: "code", tabs: ["src/bootstrap/gateway/gateway.ts"], codes: [gatewayFile] },
                    {
                        kind: "list",
                        items: [
                            "`loadBalancer: \"least-connections\"` picks the instance with the fewest requests in flight; `round-robin` (default), `weighted` and `random` also exist.",
                            "`retries` sends a failed attempt again to another healthy instance: a GET after a network error, a timeout or a 502 / 503 / 504; a POST only when the connection was refused, so an order is never created twice.",
                            "`healthCheck` polls `GET /health` every `healthCheckInterval`: an instance that does not answer 2xx / 3xx leaves the load balancer until it answers again.",
                            "`circuitBreaker`: after 3 failures an instance is skipped for 15 seconds, then 2 successful probes close the circuit again.",
                            "`AuthMiddleware` reads the `x-api-key` header: missing → **401**, unknown → **403**. `RateLimitMiddleware` allows 300 requests per minute and per IP (**429** above).",
                        ],
                    },
                ],
            },
            {
                id: "mount",
                title: "Mount it in the web app",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`getOpticoreRoutes()` turns the gateway routes into feature routes for the startup configuration. A small `preMiddlewares` entry exposes the metrics, " +
                            "behind the same API key, and `shutdown` stops the health checks with the server:",
                    },
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [appConfig] },
                    { kind: "code", tabs: ["GET /gateway/metrics"], codes: [metricsOutput] },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`GET /api/catalog/books` answers **200** with the catalog's data and an `x-gateway-service: catalog-service` header on the upstream request;",
                            "stop the instance on 4102: within 10 seconds its health check takes it out and every request still answers **200** from 4101;",
                            "`POST /api/orders` without key answers **401**, with a known key it reaches the orders service;",
                            "stop both catalog instances: `GET /api/catalog/books` answers **502** `Bad Gateway` until the health checks notice it, then **503** `Service unavailable`;",
                            "`/gateway/metrics` shows the requests, errors and retries of each service.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Going further: every option is in `/docs/modules/api-gateway` and `/api/opticore-api-gateway`. To check JWTs at the gateway with a public key only, " +
                            "see the recipe Sign JWTs with RSA keys.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Une gateway devant des microservices",
        lede:
            "Exposer plusieurs services derrière un point d'entrée unique : `opticore-api-gateway` répartit la charge sur les instances de chaque service, " +
            "rejoue sur une autre instance, écarte celles en panne grâce aux health checks et aux disjoncteurs, contrôle les clés d'API et fournit des métriques.",
        packages: ["opticore-api-gateway", "opticore-webapp", "opticore-router", "opticore-env-access"],
        sections: [
            {
                id: "what-we-build",
                title: "Ce que nous construisons",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Un service **catalog** lancé deux fois (`localhost:4101` et `localhost:4102`) et un service **orders** (`localhost:4201`), chacun étant un projet OptiCore avec une route `/health`.",
                            "Un projet **gateway** sur `localhost:4200` : `GET /api/catalog/books` est public, `POST /api/catalog/books` et `POST /api/orders` exigent une clé d'API.",
                            "La gateway tourne dans `opticore-webapp` : elle profite des logs de requêtes, du gestionnaire d'erreurs et de l'arrêt propre du framework.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Version.",
                        text:
                            "`retries`, les health checks réellement interrogés (`healthCheck`, `healthCheckInterval`), un `circuitBreaker` posé sur le service, `enableMetrics` / `getMetrics()` " +
                            "et un `stop()` qui arrête les health checks arrivent avec la version d'`opticore-api-gateway` qui suit la 1.0.8.",
                    },
                ],
            },
            {
                id: "services",
                title: "Préparer les services",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La gateway transmet le **chemin complet** de la requête à l'instance (`/api/catalog/books` reste `/api/catalog/books`) : chaque service sert donc ses routes " +
                            "sous les mêmes chemins. Ajoutez une route de santé à chaque service et enregistrez-la dans son `register.router.ts` :",
                    },
                    { kind: "code", tabs: ["catalog/src/features/health/health.router.ts"], codes: [healthRouter] },
                    {
                        kind: "p",
                        text: "Lancez le catalogue deux fois, avec `APP_PORT=4101` et `APP_PORT=4102`, et le service orders avec `APP_PORT=4201`.",
                    },
                ],
            },
            {
                id: "gateway",
                title: "Configurer la gateway",
                blocks: [
                    { kind: "code", tabs: ["shell", ".env"], codes: [install, envFile], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Deux entrées `services` portant le **même nom** sont deux instances d'un même service. Les routes sont regroupées par service avec `IServiceRoutes`, puis aplaties. " +
                            "La configuration est construite dans une fonction pour lire `process.env` après le chargement de `config/env/.env` :",
                    },
                    { kind: "code", tabs: ["src/bootstrap/gateway/gateway.ts"], codes: [gatewayFile] },
                    {
                        kind: "list",
                        items: [
                            "`loadBalancer: \"least-connections\"` choisit l'instance qui a le moins de requêtes en cours ; `round-robin` (par défaut), `weighted` et `random` existent aussi.",
                            "`retries` renvoie une tentative échouée vers une autre instance saine : un GET après une erreur réseau, un timeout ou un 502 / 503 / 504 ; un POST seulement si la connexion a été refusée, pour ne jamais créer deux fois une commande.",
                            "`healthCheck` interroge `GET /health` toutes les `healthCheckInterval` ms : une instance qui ne répond pas en 2xx / 3xx sort de la répartition jusqu'à ce qu'elle réponde de nouveau.",
                            "`circuitBreaker` : après 3 échecs, une instance est écartée 15 secondes, puis 2 essais réussis referment le circuit.",
                            "`AuthMiddleware` lit l'en-tête `x-api-key` : absente → **401**, inconnue → **403**. `RateLimitMiddleware` autorise 300 requêtes par minute et par IP (**429** au-delà).",
                        ],
                    },
                ],
            },
            {
                id: "mount",
                title: "La monter dans l'application web",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`getOpticoreRoutes()` transforme les routes de la gateway en routes de features pour la configuration de démarrage. Une petite entrée `preMiddlewares` expose les métriques, " +
                            "derrière la même clé d'API, et `shutdown` arrête les health checks avec le serveur :",
                    },
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [appConfig] },
                    { kind: "code", tabs: ["GET /gateway/metrics"], codes: [metricsOutput] },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`GET /api/catalog/books` répond **200** avec les données du catalogue, et la requête amont porte l'en-tête `x-gateway-service: catalog-service` ;",
                            "arrêtez l'instance 4102 : en moins de 10 secondes son health check l'écarte et chaque requête répond toujours **200** depuis 4101 ;",
                            "`POST /api/orders` sans clé répond **401**, avec une clé connue il atteint le service orders ;",
                            "arrêtez les deux instances du catalogue : `GET /api/catalog/books` répond **502** `Bad Gateway` tant que les health checks ne l'ont pas vu, puis **503** `Service unavailable` ;",
                            "`/gateway/metrics` affiche les requêtes, erreurs et retries de chaque service.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Pour aller plus loin : toutes les options sont dans `/docs/modules/api-gateway` et `/api/opticore-api-gateway`. Pour vérifier les JWT au niveau de la gateway avec une seule clé publique, " +
                            "voir la recette Signer des JWT avec des clés RSA.",
                    },
                ],
            },
        ],
    },
};
