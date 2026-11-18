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
            target: ["http://product-1:4002", "http://product-2:4002"], // balanced over both "product-service" instances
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
    enableMetrics?: boolean;     // per-service counters, read with gateway.getMetrics()
    maxBodySize?: number;        // standalone mode only, default 1 MiB
}

interface IServiceConfig {
    name: string;                // instances sharing a name are load-balanced
    url: string;
    healthCheck?: string;        // e.g. "/health", polled with GET (same origin only)
    healthCheckInterval?: number;// ms between two checks, default 30000
    healthCheckTimeout?: number; // default: the interval, at most 5000
    weight?: number;             // used by the "weighted" strategy
    timeout?: number;            // forwarding timeout (ms), unless the route sets one
    retries?: number;            // unless the route sets its own
    circuitBreaker?: { failureThreshold: number; resetTimeout: number; halfOpenMaxAttempts: number };
}

interface IRouteConfig {
    path: string;                // matched by segments
    method: "get" | "post" | "put" | "delete" | "patch" | "options" | "head";
    target: string | string[];
    serviceName?: string;        // always set it
    middlewares?: any[];
    timeout?: number;            // wins over the service's timeout
    retries?: number;            // extra attempts on another instance (max 10)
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
                            "`stop()` — stops the health checks and closes the server (call it on shutdown in web-app mode too).",
                            "`getMetrics()` — requests, errors, retries and average duration per service, when `enableMetrics` is set.",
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
                            "Instances are taken from the **service registry by `serviceName`**: every `services` entry sharing the route's service `name` is an instance. To balance between several instances, declare several `services` entries with the **same `name`**.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`round-robin` (default), `weighted` (uses `weight`), `random`, `least-connections`.",
                            "Whether `target` is a string or an array, the strategy is applied over **every healthy instance** of the service.",
                            "Without `serviceName`, the declared service whose `url` has the origin of `target` is used (then the hostname of `target`): setting it explicitly stays clearer.",
                            "The request path is forwarded as-is on the instance origin (a base path in `url` is not kept); a target leaving that origin is refused (SSRF protection).",
                            "Forwarding timeout: the `timeout` of the route being served, then `service.timeout`, then 30 000 ms.",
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
                            "`new LoggingMiddleware(level)` — logs method, path (without query string), status and duration: `\"info\"` (default) every request, `\"debug\"` also a line on arrival, `\"error\"` only the 5xx answers.",
                            "`new ValidationMiddleware(schema, \"body\" | \"query\" | \"params\" | \"all\")` — validates with an `opticore-validator` schema and answers 400 `{ message: \"Validation failed\", errors }`, mounted in a web app as well as with `start()`.",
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
                            "Every instance has its own circuit breaker, configured by the service's `circuitBreaker`, else by the `circuitBreaker` of the routes targeting the service, else by the defaults: after **5** failures it opens and the instance leaves the healthy pool; after **30 s** it goes half-open and needs **3** successful probes to close again. " +
                            "A failure is a network error, a timeout or a **502 / 503 / 504** answer; a 500 is an application error, passed to the client without counting against the instance.",
                    },
                    { kind: "h3", id: "retries", text: "Retries" },
                    {
                        kind: "list",
                        items: [
                            "`retries: n` (route, else service; max 10) sends a failed attempt again, each time to a healthy instance not tried yet when there is one.",
                            "`GET`, `HEAD`, `OPTIONS`, `PUT`, `DELETE` are retried after a network error, a timeout or a 502 / 503 / 504.",
                            "`POST` and `PATCH` are retried **only when the connection was refused**: the service never received the request, so it cannot be applied twice.",
                        ],
                    },
                    { kind: "h3", id: "health-checks", text: "Health checks" },
                    {
                        kind: "p",
                        text:
                            "With `healthCheck: \"/health\"`, each instance is polled with GET right away, then every `healthCheckInterval` ms (30 s by default). A 2xx / 3xx answer marks it healthy; anything else, an error or a timeout takes it out of the load balancer until a later check succeeds. " +
                            "The URL must stay on the instance's origin, and the timers never keep the process alive — `stop()` clears them.",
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
                        title: "Version note.",
                        text:
                            "Configurable circuit breakers, `retries`, polled `healthCheck` URLs, `getMetrics()`, log levels and `ValidationMiddleware` with `start()` come with the release following v1.0.8. " +
                            "In v1.0.8 the breaker uses fixed 5 / 30 s / 3 values, failed calls are not retried, health checks are not polled and a string `target` always uses the first instance.",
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
                            "`stop()` — arrête les health checks et ferme le serveur (à appeler aussi à l'arrêt quand la gateway est montée dans une application web).",
                            "`getMetrics()` — requêtes, erreurs, retries et durée moyenne par service, quand `enableMetrics` est activé.",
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
                            "Les instances viennent du **registre de services, par `serviceName`** : chaque entrée `services` portant le `name` du service de la route est une instance. Pour répartir sur plusieurs instances, déclarez plusieurs entrées `services` portant le **même `name`**.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`round-robin` (par défaut), `weighted` (utilise `weight`), `random`, `least-connections`.",
                            "Que `target` soit une chaîne ou un tableau, la stratégie s'applique à **toutes les instances saines** du service.",
                            "Sans `serviceName`, c'est le service déclaré dont l'`url` a l'origine de `target` qui est utilisé (sinon le nom d'hôte de `target`) : le renseigner explicitement reste plus clair.",
                            "Le chemin de la requête est transmis tel quel sur l'origine de l'instance (un chemin de base dans `url` n'est pas conservé) ; une cible qui sortirait de cette origine est refusée (protection SSRF).",
                            "Délai de transfert : le `timeout` de la route appelée, puis `service.timeout`, puis 30 000 ms.",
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
                            "`new LoggingMiddleware(level)` — journalise la méthode, le chemin (sans query string), le statut et la durée : `\"info\"` (par défaut) chaque requête, `\"debug\"` aussi une ligne à l'arrivée, `\"error\"` uniquement les réponses 5xx.",
                            "`new ValidationMiddleware(schema, \"body\" | \"query\" | \"params\" | \"all\")` — valide avec un schéma `opticore-validator` et répond 400 `{ message: \"Validation failed\", errors }`, aussi bien montée dans une application web qu'avec `start()`.",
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
                            "Chaque instance possède son propre disjoncteur, configuré par le `circuitBreaker` du service, sinon par celui des routes qui ciblent ce service, sinon par les valeurs par défaut : après **5** échecs il s'ouvre et l'instance sort du pool sain ; au bout de **30 s** il passe en semi-ouvert et doit réussir **3** essais pour se refermer. " +
                            "Un échec, c'est une erreur réseau, un timeout ou une réponse **502 / 503 / 504** ; un 500 est une erreur applicative, transmise au client sans pénaliser l'instance.",
                    },
                    { kind: "h3", id: "retries", text: "Nouvelles tentatives (retries)" },
                    {
                        kind: "list",
                        items: [
                            "`retries: n` (route, sinon service ; 10 au maximum) renvoie une tentative échouée, à chaque fois vers une instance saine pas encore essayée quand il y en a une.",
                            "`GET`, `HEAD`, `OPTIONS`, `PUT`, `DELETE` sont rejoués après une erreur réseau, un timeout ou un 502 / 503 / 504.",
                            "`POST` et `PATCH` ne sont rejoués **que si la connexion a été refusée** : le service n'a jamais reçu la requête, elle ne peut donc pas être appliquée deux fois.",
                        ],
                    },
                    { kind: "h3", id: "health-checks", text: "Health checks" },
                    {
                        kind: "p",
                        text:
                            "Avec `healthCheck: \"/health\"`, chaque instance est interrogée en GET tout de suite, puis toutes les `healthCheckInterval` ms (30 s par défaut). Une réponse 2xx / 3xx la marque saine ; toute autre réponse, une erreur ou un timeout la retire de la répartition jusqu'à ce qu'un check suivant réussisse. " +
                            "L'URL doit rester sur l'origine de l'instance, et les timers ne maintiennent jamais le processus en vie — `stop()` les arrête.",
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
                        title: "Note de version.",
                        text:
                            "Les disjoncteurs configurables, `retries`, les URL `healthCheck` réellement interrogées, `getMetrics()`, les niveaux de log et `ValidationMiddleware` avec `start()` arrivent avec la version qui suit la v1.0.8. " +
                            "En v1.0.8, le disjoncteur utilise les valeurs fixes 5 / 30 s / 3, les appels échoués ne sont pas rejoués, les health checks ne sont pas interrogés et une `target` sous forme de chaîne utilise toujours la première instance.",
                    },
                ],
            },
        ],
    },
};
