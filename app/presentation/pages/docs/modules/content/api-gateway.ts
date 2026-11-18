import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-api-gateway`;

const standalone = `// gateway.ts
import { APIGateway, AuthMiddleware, LoggingMiddleware, RateLimitMiddleware } from "opticore-api-gateway";

const apiKeys = (process.env.GATEWAY_API_KEYS ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

const gateway = new APIGateway({
    port: 3000,
    loadBalancer: "least-connections",
    maxBodySize: 1024 * 1024, // 1 MiB → 413 above
    services: [
        { name: "product-service", url: "http://product-1:4002", timeout: 5000 },
        { name: "product-service", url: "http://product-2:4002", timeout: 5000 }, // same name = 2nd instance
        { name: "user-service", url: "http://user:4001" },
    ],
    globalMiddlewares: [new LoggingMiddleware(), new RateLimitMiddleware(100, 60_000)],
    routes: [
        {
            path: "/api/products",
            method: "get",
            serviceName: "product-service",
            target: ["http://product-1:4002", "http://product-2:4002"], // array → strategy applied
        },
        {
            path: "/api/users",
            method: "post",
            serviceName: "user-service",
            target: "http://user:4001",
            middlewares: [new AuthMiddleware(apiKeys)],
        },
    ],
});

await gateway.start();
process.on("SIGTERM", () => gateway.stop());`;

const configRef = `interface IGatewayConfig {
    port: number;
    services: IServiceConfig[];
    routes: IRouteConfig[];
    globalMiddlewares?: any[];   // (req, res, next) functions or BaseMiddleware instances
    loadBalancer?: "round-robin" | "weighted" | "random" | "least-connections"; // default "round-robin"
    enableLogging?: boolean;     // logs the duration of every proxied call
    maxBodySize?: number;        // standalone mode only, default 1 MiB
}

interface IServiceConfig {
    name: string;                // instances sharing a name are load-balanced
    url: string;
    healthCheck?: string;
    weight?: number;             // used by the "weighted" strategy
    timeout?: number;            // forwarding timeout (ms)
    retries?: number;
}

interface IRouteConfig {
    path: string;                // matched by segments
    method: "get" | "post" | "put" | "delete" | "patch" | "options" | "head";
    target: string | string[];
    serviceName?: string;        // always set it
    middlewares?: any[];
    timeout?: number;
    retries?: number;
    circuitBreaker?: { failureThreshold: number; resetTimeout: number; halfOpenMaxAttempts: number };
}`;

const validation = `import { APIGateway, ValidationMiddleware } from "opticore-api-gateway";
import type { ValidationSchema } from "opticore-validator";

const createOrderSchema: ValidationSchema = {
    productId: [{ rule: "required" }, { rule: "string" }],
    quantity: [{ rule: "required" }, { rule: "int", args: [{ min: 1, max: 100 }] }],
};

// route definition
{
    path: "/api/orders",
    method: "post",
    serviceName: "order-service",
    target: "http://orders:4003",
    middlewares: [new ValidationMiddleware(createOrderSchema, "body")], // 400 { message, errors }
}`;

const custom = `import { BaseMiddleware, type TMiddlewareFunction } from "opticore-api-gateway";

export class RequestIdMiddleware extends BaseMiddleware {
    handle(): TMiddlewareFunction {
        return (req, res, next) => {
            res.setHeader("X-Request-Id", crypto.randomUUID());
            next();
        };
    }
}

// globalMiddlewares: [new RequestIdMiddleware()]`;

const routesByService = `// src/bootstrap/gateway/routes/user.routes.ts
import type { IServiceRoutes } from "opticore-api-gateway";

export const userRoutes: IServiceRoutes = {
    "user-service": [
        { path: "/api/v1/auth/login", method: "post", target: "http://localhost:4201", serviceName: "user-service" },
        { path: "/api/v1/users", method: "get", target: "http://localhost:4201", serviceName: "user-service" },
    ],
};`;

const webappMount = `// src/bootstrap/apiGateway.ts
import { APIGateway, flattenServiceRoutes } from "opticore-api-gateway";
import { userRoutes } from "./gateway/routes/user.routes";
import { productRoutes } from "./gateway/routes/product.routes";

export const gateway = new APIGateway({
    port: 4200, // informative when mounted in the web app
    services: [
        { name: "user-service", url: "http://localhost:4201" },
        { name: "product-service", url: "http://localhost:4202" },
    ],
    routes: flattenServiceRoutes(userRoutes, productRoutes),
});

// app.config.ts — the gateway routes replace your feature routers
// routers: gateway.getOpticoreRoutes(),`;

const postinstall = `src/bootstrap/
├── apiGateway.ts              # APIGateway instance, reads GATEWAY_API_KEYS
└── gateway/
    └── routes/
        ├── user.routes.ts
        └── product.routes.ts`;

const httpClient = `import { HttpClient } from "opticore-api-gateway";

const client = new HttpClient();
const { status, headers, body } = await client.request("https://inventory.internal/api/stock/42", {
    method: "GET",
    headers: { accept: "application/json" },
    timeout: 5000,            // default 10 s
    maxResponseSize: 1 << 20, // default 50 MiB
});
// Only http: / https:, redirects (3xx) are not followed.
// Shortcuts: client.get / post / put / patch / delete`;

const loadBalancer = `import { LoadBalancer, ServiceRegistry } from "opticore-api-gateway";

const registry = new ServiceRegistry();
registry.registerService({ name: "search", url: "http://search-1:5000" });
registry.registerService({ name: "search", url: "http://search-2:5000" });

const lb = new LoadBalancer("round-robin");
const instance = lb.selectInstance("search", registry.getHealthyInstances("search"));`;

export const apiGatewayDoc: ModuleDocI18n = {
    en: {
        title: "API Gateway",
        lede:
            "`opticore-api-gateway` is a reverse proxy for microservice architectures: a service registry, four load-balancing strategies, " +
            "a middleware chain (API keys, rate limiting, logging, validation) and a per-instance circuit breaker. It runs standalone " +
            "or mounted inside an `opticore-webapp` application.",
        packages: ["opticore-api-gateway"],
        sections: [
            {
                id: "installation",
                title: "Installation",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Installed inside an OptiCore web app (detected through `src/bootstrap/server/webApp.server.ts`), the postinstall script scaffolds a gateway and plugs it in place of `registerRouter()`. Existing files are never overwritten:",
                    },
                    { kind: "tree", tabs: ["postinstall"], trees: [postinstall] },
                ],
            },
            {
                id: "standalone",
                title: "Standalone gateway",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`start()` opens its own HTTP server on `port`. Each incoming request goes through the global middlewares, then the route middlewares, and is forwarded to a healthy instance of the route's service:",
                    },
                    { kind: "code", tabs: ["gateway.ts"], codes: [standalone] },
                    {
                        kind: "list",
                        items: [
                            "`addRoute(cfg)`, `registerService(svc)`, `addMiddleware(fn)` — modify the gateway at runtime.",
                            "`stop()` — closes the server.",
                            "`getExpressMiddleware()` — the same proxy as an Express middleware.",
                        ],
                    },
                ],
            },
            {
                id: "configuration",
                title: "Configuration reference",
                blocks: [{ kind: "code", tabs: ["types.ts"], codes: [configRef] }],
            },
            {
                id: "load-balancing",
                title: "Load balancing",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Instances are taken from the **service registry by `serviceName`**, not from the URLs listed in `target`. To balance between several instances, declare several `services` entries with the **same `name`**.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`round-robin` (default), `weighted` (uses `weight`), `random`, `least-connections`.",
                            "`target` as an **array** → the strategy is applied; as a **string** → always the first instance.",
                            "Without `serviceName`, the name is guessed from the hostname of `target`: always set it explicitly.",
                            "The request path is forwarded as-is on the instance origin (a base path in `url` is not kept); a target leaving that origin is refused (SSRF protection).",
                            "Forwarding timeout: `service.timeout`, then the route `timeout`, then 30 000 ms.",
                        ],
                    },
                    { kind: "p", text: "The registry and the balancer are exported for your own tooling:" },
                    { kind: "code", tabs: ["balancer.ts"], codes: [loadBalancer] },
                ],
            },
            {
                id: "middlewares",
                title: "Middlewares",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`new AuthMiddleware(apiKeys)` — reads the `x-api-key` header or `?apiKey=`. Missing → 401, unknown → 403. SHA-256 constant-time comparison; an empty list refuses everything.",
                            "`new RateLimitMiddleware(requestsPerWindow = 100, windowMs = 60000, { trustProxy })` — fixed window per IP, `X-RateLimit-Limit / Remaining / Reset` headers, 429 `{ error, retryAfter }` when exceeded. With `trustProxy`, the last `X-Forwarded-For` address is used.",
                            "`new LoggingMiddleware()` — logs method, path (without query string), status and duration.",
                            "`new ValidationMiddleware(schema, \"body\" | \"query\" | \"params\" | \"all\")` — validates with an `opticore-validator` schema and answers 400 `{ message: \"Validation failed\", errors }`.",
                        ],
                    },
                    { kind: "code", tabs: ["validation.ts", "request-id.middleware.ts"], codes: [validation, custom] },
                    {
                        kind: "p",
                        text: "Write your own middleware by extending `BaseMiddleware` and returning a `(req, res, next)` function from `handle()`.",
                    },
                ],
            },
            {
                id: "webapp",
                title: "Mounting in a web app",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Group routes by service with `IServiceRoutes`, merge them with `flattenServiceRoutes()`, then hand `getOpticoreRoutes()` to the web app instead of your feature routers. The gateway then benefits from everything `opticore-webapp` provides (logs, error handler, graceful shutdown):",
                    },
                    { kind: "code", tabs: ["user.routes.ts", "apiGateway.ts"], codes: [routesByService, webappMount] },
                ],
            },
            {
                id: "behaviour",
                title: "Routing, headers & errors",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Path matching by segments** — `/api/users` serves `/api/users/42` but not `/api/users-admin`. Only the configured method is forwarded (HEAD is served by a GET route).",
                            "**Headers** — hop-by-hop headers and client `X-Forwarded-*` are removed; the gateway adds `x-forwarded-for`, `x-forwarded-proto` and `x-gateway-service`.",
                            "**502** `{ error: \"Bad Gateway\" }` when the upstream fails (the message is added when `NODE_ENV=development`).",
                            "**503** `{ error: \"Service unavailable\" }` when no healthy instance is left.",
                            "**404** `{ error: \"Route not found\" }` in standalone mode; **413** / **400** on an oversized or malformed body.",
                        ],
                    },
                    {
                        kind: "h3",
                        id: "circuit-breaker",
                        text: "Circuit breaker",
                    },
                    {
                        kind: "p",
                        text:
                            "Every instance has its own circuit breaker: after **5** consecutive failures it opens and the instance is removed from the healthy pool; after **30 s** it goes half-open and lets **3** attempts through before closing again.",
                    },
                    { kind: "h3", id: "http-client", text: "HttpClient" },
                    {
                        kind: "p",
                        text: "The client used to forward requests is exported and handy for service-to-service calls:",
                    },
                    { kind: "code", tabs: ["http-client.ts"], codes: [httpClient] },
                ],
            },
            {
                id: "good-to-know",
                title: "Good to know",
                blocks: [
                    {
                        kind: "callout",
                        title: "Current limits (v1.0.8).",
                        text:
                            "The route-level `circuitBreaker` options and `retries` are not applied yet (the breaker uses the fixed 5 / 30 s / 3 values, and failed calls are not retried). " +
                            "`healthCheck` URLs are not polled yet: instances are marked healthy again every 30 s. `ValidationMiddleware` needs Express responses, so use it when the gateway is mounted in a web app, not with `start()`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "API Gateway",
        lede:
            "`opticore-api-gateway` est un reverse proxy pour les architectures microservices : registre de services, quatre stratégies de répartition de charge, " +
            "chaîne de middlewares (clés d'API, limitation de débit, logs, validation) et disjoncteur par instance. Il fonctionne seul " +
            "ou monté dans une application `opticore-webapp`.",
        packages: ["opticore-api-gateway"],
        sections: [
            {
                id: "installation",
                title: "Installation",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Installé dans une application web OptiCore (détectée via `src/bootstrap/server/webApp.server.ts`), le script postinstall génère une gateway et la branche à la place de `registerRouter()`. Les fichiers existants ne sont jamais écrasés :",
                    },
                    { kind: "tree", tabs: ["postinstall"], trees: [postinstall] },
                ],
            },
            {
                id: "standalone",
                title: "Gateway autonome",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`start()` ouvre son propre serveur HTTP sur `port`. Chaque requête passe par les middlewares globaux, puis ceux de la route, et est transmise à une instance saine du service de la route :",
                    },
                    { kind: "code", tabs: ["gateway.ts"], codes: [standalone] },
                    {
                        kind: "list",
                        items: [
                            "`addRoute(cfg)`, `registerService(svc)`, `addMiddleware(fn)` — modifient la gateway à chaud.",
                            "`stop()` — ferme le serveur.",
                            "`getExpressMiddleware()` — le même proxy sous forme de middleware Express.",
                        ],
                    },
                ],
            },
            {
                id: "configuration",
                title: "Référence de configuration",
                blocks: [{ kind: "code", tabs: ["types.ts"], codes: [configRef] }],
            },
            {
                id: "load-balancing",
                title: "Répartition de charge",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les instances viennent du **registre de services, par `serviceName`**, et non des URL listées dans `target`. Pour répartir sur plusieurs instances, déclarez plusieurs entrées `services` portant le **même `name`**.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`round-robin` (par défaut), `weighted` (utilise `weight`), `random`, `least-connections`.",
                            "`target` sous forme de **tableau** → la stratégie s'applique ; sous forme de **chaîne** → toujours la première instance.",
                            "Sans `serviceName`, le nom est déduit du nom d'hôte de `target` : renseignez-le toujours explicitement.",
                            "Le chemin de la requête est transmis tel quel sur l'origine de l'instance (un chemin de base dans `url` n'est pas conservé) ; une cible qui sortirait de cette origine est refusée (protection SSRF).",
                            "Délai de transfert : `service.timeout`, puis le `timeout` de la route, puis 30 000 ms.",
                        ],
                    },
                    { kind: "p", text: "Le registre et le répartiteur sont exportés pour vos propres outils :" },
                    { kind: "code", tabs: ["balancer.ts"], codes: [loadBalancer] },
                ],
            },
            {
                id: "middlewares",
                title: "Middlewares",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`new AuthMiddleware(apiKeys)` — lit l'en-tête `x-api-key` ou `?apiKey=`. Absente → 401, inconnue → 403. Comparaison SHA-256 en temps constant ; une liste vide refuse tout.",
                            "`new RateLimitMiddleware(requestsPerWindow = 100, windowMs = 60000, { trustProxy })` — fenêtre fixe par IP, en-têtes `X-RateLimit-Limit / Remaining / Reset`, 429 `{ error, retryAfter }` en cas de dépassement. Avec `trustProxy`, la dernière adresse de `X-Forwarded-For` est utilisée.",
                            "`new LoggingMiddleware()` — journalise la méthode, le chemin (sans query string), le statut et la durée.",
                            "`new ValidationMiddleware(schema, \"body\" | \"query\" | \"params\" | \"all\")` — valide avec un schéma `opticore-validator` et répond 400 `{ message: \"Validation failed\", errors }`.",
                        ],
                    },
                    { kind: "code", tabs: ["validation.ts", "request-id.middleware.ts"], codes: [validation, custom] },
                    {
                        kind: "p",
                        text: "Écrivez vos propres middlewares en étendant `BaseMiddleware` et en renvoyant une fonction `(req, res, next)` depuis `handle()`.",
                    },
                ],
            },
            {
                id: "webapp",
                title: "Monter dans une application web",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Regroupez les routes par service avec `IServiceRoutes`, fusionnez-les avec `flattenServiceRoutes()`, puis passez `getOpticoreRoutes()` à l'application web à la place de vos routeurs de features. La gateway profite alors de tout ce qu'apporte `opticore-webapp` (logs, gestionnaire d'erreurs, arrêt propre) :",
                    },
                    { kind: "code", tabs: ["user.routes.ts", "apiGateway.ts"], codes: [routesByService, webappMount] },
                ],
            },
            {
                id: "behaviour",
                title: "Routage, en-têtes & erreurs",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Correspondance par segments** — `/api/users` sert `/api/users/42` mais pas `/api/users-admin`. Seule la méthode configurée est relayée (HEAD est servi par une route GET).",
                            "**En-têtes** — les en-têtes hop-by-hop et les `X-Forwarded-*` du client sont supprimés ; la gateway ajoute `x-forwarded-for`, `x-forwarded-proto` et `x-gateway-service`.",
                            "**502** `{ error: \"Bad Gateway\" }` quand le service amont échoue (le message est ajouté si `NODE_ENV=development`).",
                            "**503** `{ error: \"Service unavailable\" }` quand plus aucune instance n'est saine.",
                            "**404** `{ error: \"Route not found\" }` en mode autonome ; **413** / **400** pour un corps trop gros ou mal formé.",
                        ],
                    },
                    { kind: "h3", id: "circuit-breaker", text: "Disjoncteur (circuit breaker)" },
                    {
                        kind: "p",
                        text:
                            "Chaque instance possède son propre disjoncteur : après **5** échecs consécutifs il s'ouvre et l'instance sort du pool sain ; au bout de **30 s** il passe en semi-ouvert et laisse passer **3** tentatives avant de se refermer.",
                    },
                    { kind: "h3", id: "http-client", text: "HttpClient" },
                    {
                        kind: "p",
                        text: "Le client qui sert à relayer les requêtes est exporté, pratique pour les appels entre services :",
                    },
                    { kind: "code", tabs: ["http-client.ts"], codes: [httpClient] },
                ],
            },
            {
                id: "good-to-know",
                title: "Bon à savoir",
                blocks: [
                    {
                        kind: "callout",
                        title: "Limites actuelles (v1.0.8).",
                        text:
                            "Les options `circuitBreaker` et `retries` d'une route ne sont pas encore appliquées (le disjoncteur utilise les valeurs fixes 5 / 30 s / 3 et les appels échoués ne sont pas rejoués). " +
                            "Les URL `healthCheck` ne sont pas encore interrogées : les instances redeviennent saines toutes les 30 s. `ValidationMiddleware` a besoin de réponses Express : utilisez-le quand la gateway est montée dans une application web, pas avec `start()`.",
                    },
                ],
            },
        ],
    },
};
