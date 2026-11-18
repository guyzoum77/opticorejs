import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-cache

# only if you use clientType: "axios"
npm install axios`;

const httpClient = `import { HttpCacheFactory, type IHttpCacheService } from "opticore-cache";

const github: IHttpCacheService = HttpCacheFactory.create("github", {
    clientType: "fetch",        // "fetch" | "axios" | "node-http" | "curl"
    storageType: "memory",      // "memory" | "disk" | "hybrid"
    defaultTTL: 60_000,         // ms
    maxSize: 500,
    clientOptions: { timeout: 5_000, headers: { Accept: "application/json" } },
});

const repos = await github.getWithCache<any[]>(
    "https://api.github.com/users/octocat/repos",
    {},
    { timeToLive: 30_000, bypassCache: false }
);

console.log(repos._metadata);   // where the data came from: cache or API`;

const httpInvalidate = `// POST responses are only cached if you ask for it
const quote = await shipping.postWithCache("https://api.carrier.com/quotes", { weight: 2 }, {}, true, {
    timeToLive: 10_000,
});

// invalidate one URL or a wildcard pattern — returns the number of removed entries
await github.invalidateCache("*octocat*");
await github.clearHttpCache();

console.log(await github.getStats());
// { totalRequests, cacheHits, cacheMisses, cacheSize, hitRate, cachedUrls, timestamp, enabled }`;

const middlewareEnv = `# .env  (project root — read with dotenv when opticore-cache is imported)
CACHE_ENABLED=true
CACHE_STORAGE_TYPE=memory          # memory | disk | hybrid (default: hybrid)
CACHE_DEFAULT_TTL=300000           # ms
CACHE_MAX_SIZE=1000
CACHE_STRATEGY=lru                 # lru | fifo | lfu
CACHE_NAMESPACE=shop-api
CACHE_SKIP_ROUTES=/api/auth/*,/health,POST:/api/cart
CACHE_SKIP_WILDCARDS=true
CACHE_USER_AWARE=false
CACHE_DEBUG=false
CACHE_CLEANUP_INTERVAL=60000
CACHE_DISK_DIR=src/core/cache/shop-api`;

const middlewareApp = `import { express } from "opticore-express";
import { SCacheMiddleware } from "opticore-cache";

const app = express();
const isAdmin = (req: express.Request) => req.headers["x-admin"] === process.env.ADMIN_KEY;

// GET /api/cache/stats and DELETE /api/cache/clear?pattern=...
app.use(SCacheMiddleware.createStatsMiddleware({ authorize: isAdmin }));
app.use(SCacheMiddleware.createClearMiddleware({ authorize: isAdmin }));

// cache the JSON responses of every GET under /api/products
app.use("/api/products", SCacheMiddleware.cacheMiddleware());`;

const middlewareCustom = `import { CacheFactoryRepository, CacheMiddleware } from "opticore-cache";

const repository = new CacheFactoryRepository().createCache({ enabled: true, storageType: "memory" });

const productCache = new CacheMiddleware().createMiddleware(repository!, {
    timeToLive: 120_000,
    keyGenerator: (req) => \`products:\${req.query.category ?? "all"}:\${req.query.page ?? 1}\`,
    shouldSkip: (req) => req.query.preview === "true",
});

app.get("/api/products", productCache, ProductsController.findAll);`;

const responseHeaders = `HTTP/1.1 200 OK
X-Cache-Status: HIT
X-Cache-Key: shop-api:GET:/api/products:qs:category=books&page=2
X-Cache-TTL: 300000
X-Cache-Expires: 2026-11-18T10:05:00.000Z`;

const keyValue = `import { SCacheMiddleware } from "opticore-cache";

const cache = SCacheMiddleware.cacheService({
    enabled: true,
    storageType: "memory",
    maxSize: 1000,
});

export class UserService {
    async findById(id: string) {
        // returns the cached value, or calls the fetcher and stores the result for 2 minutes
        return cache.getOrSet(\`user:\${id}\`, () => userRepository.findById(id), 120_000);
    }

    async update(id: string, data: UpdateUserDto) {
        const user = await userRepository.update(id, data);
        await cache.invalidate("user:*");
        return user;
    }
}

console.log(cache.getStatistics());
// { hits, misses, writes, size, maxSize, hitRate, usagePercentage }`;

const fullDoc = {
    install,
    httpClient,
    httpInvalidate,
    middlewareEnv,
    middlewareApp,
    middlewareCustom,
    responseHeaders,
    keyValue,
};

export const cacheDoc: ModuleDocI18n = {
    en: {
        title: "Cache",
        lede:
            "`opticore-cache` is a configurable cache (memory, disk or hybrid) that covers three needs: caching calls to **external HTTP APIs**, " +
            "caching the **JSON responses of your own GET routes** with an Express middleware, and a **key/value service** for anything else.",
        packages: ["opticore-cache"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [fullDoc.install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`HttpCacheFactory` — an HTTP client (fetch, axios, node-http or curl) with a built-in cache.",
                            "`SCacheMiddleware` / `CacheMiddleware` — Express middlewares to cache responses and expose stats / clear routes.",
                            "`CacheService` — `getOrSet`, `get`, `set`, `delete`, `invalidate(pattern)` and statistics.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "All three share the same storage engines: `memory` (fast, per process), `disk` (survives restarts) and `hybrid` " +
                            "(20% in memory as L1, 80% on disk as L2). Eviction follows `CACHE_STRATEGY`: `lru`, `fifo` or `lfu`.",
                    },
                ],
            },
            {
                id: "http-client",
                title: "Caching external HTTP calls",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Use case: your API calls a slow or rate-limited third party (exchange rates, GitHub, a carrier). `HttpCacheFactory.create(appName, config)` " +
                            "returns a client whose GET responses are cached for `defaultTTL` milliseconds. The instance is a singleton per `appName` and `clientType`.",
                    },
                    { kind: "code", tabs: ["github.client.ts", "invalidate.ts"], codes: [fullDoc.httpClient, fullDoc.httpInvalidate] },
                    {
                        kind: "list",
                        items: [
                            "`namespace` — defaults to `http-cache-<appName>`.",
                            "`storageType` — `\"disk\"` by default for the HTTP client.",
                            "`maxSize` (10000) and `defaultTTL` (300000 ms).",
                            "`clientType` and `clientOptions` (`timeout`, `headers`, `baseURL`...).",
                            "`getWithCache(url, init?, { timeToLive?, bypassCache?, customKey?, namespace? })` — the result carries `_metadata`.",
                            "`invalidateCache(urlOrPattern)` accepts `*` wildcards; `clearHttpCache()` empties the namespace.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Note:",
                        text: "The HTTP client is always enabled, whatever `CACHE_ENABLED` says. `HttpCacheFactory.destroy(appName, clientType?)` releases an instance.",
                    },
                ],
            },
            {
                id: "middleware",
                title: "Caching your GET routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Use case: a public catalogue endpoint is hit thousands of times with the same parameters. The cache middleware stores the JSON response " +
                            "of GET requests and serves it directly on the next call. It is configured through environment variables:",
                    },
                    { kind: "code", tabs: [".env", "app.ts"], codes: [fullDoc.middlewareEnv, fullDoc.middlewareApp] },
                    { kind: "h3", id: "what-is-cached", text: "What is cached — and what is not" },
                    {
                        kind: "list",
                        items: [
                            "Only `GET` requests answered with `res.json`, a 2xx status, no `Set-Cookie` and no `Cache-Control: private / no-store / no-cache`.",
                            "Skipped: requests with `x-cache-bypass: true` or `x-no-cache: true`, paths containing `/api/admin/` or `/api/debug/`, `/health`, `/metrics` and the routes of `CACHE_SKIP_ROUTES`.",
                            "Requests carrying an `Authorization` header or a cookie are not cached, unless `CACHE_USER_AWARE=true` and `req.user.id` exists — the user id then becomes part of the key.",
                            "The key format is `namespace:METHOD:path[:uid:...][:qs:...]`, with the query string sorted.",
                        ],
                    },
                    { kind: "p", text: "Every cached response tells you what happened:" },
                    { kind: "code", tabs: ["response headers"], codes: [fullDoc.responseHeaders], lang: "sh" },
                    { kind: "h3", id: "admin-routes", text: "Stats and clear routes" },
                    {
                        kind: "p",
                        text:
                            "`createStatsMiddleware` answers `GET /api/cache/stats` and `createClearMiddleware` answers `DELETE /api/cache/clear?pattern=...`. " +
                            "Without an `authorize` callback they are open outside production and return 403 in production — always pass `authorize` in real deployments.",
                    },
                    { kind: "h3", id: "custom-key", text: "Custom keys and skip rules" },
                    {
                        kind: "p",
                        text:
                            "`SCacheMiddleware.cacheMiddleware()` does not forward middleware options. To control the key or skip some requests, build the middleware yourself:",
                    },
                    { kind: "code", tabs: ["products.cache.ts"], codes: [fullDoc.middlewareCustom] },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "the response middleware always checks `CACHE_ENABLED` in the environment, even if you pass `enabled: true` in code. " +
                            "The disk folder comes from `CACHE_DISK_DIR` (default `src/core/cache/<namespace>`), and the `.env` read is the one at the **project root**, not `config/env/.env`. " +
                            "With memory storage, the stats and clear middlewares use their own repository.",
                    },
                ],
            },
            {
                id: "key-value",
                title: "Key/value cache service",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Use case: cache the result of an expensive use case or repository call. `getOrSet` returns the cached value or calls your fetcher and stores the result.",
                    },
                    { kind: "code", tabs: ["user.service.ts"], codes: [fullDoc.keyValue] },
                    {
                        kind: "list",
                        items: [
                            "`getOrSet(key, fetcher, ttl?)`, `get`, `set`, `has`, `delete`, `getKeys`.",
                            "`invalidate(pattern)` removes every key matching a wildcard pattern; `clear()` empties the cache.",
                            "`getStatistics()` and `healthCheck()` for monitoring.",
                            "When the cache is disabled the service becomes a no-op: `getOrSet` simply calls the fetcher, so your code never needs an `if`.",
                        ],
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Cache",
        lede:
            "`opticore-cache` est un cache configurable (mémoire, disque ou hybride) qui couvre trois besoins : mettre en cache les appels à des **API HTTP externes**, " +
            "mettre en cache les **réponses JSON de vos propres routes GET** avec un middleware Express, et un **service clé/valeur** pour tout le reste.",
        packages: ["opticore-cache"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [fullDoc.install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`HttpCacheFactory` — un client HTTP (fetch, axios, node-http ou curl) avec cache intégré.",
                            "`SCacheMiddleware` / `CacheMiddleware` — middlewares Express pour mettre en cache les réponses et exposer des routes de statistiques / purge.",
                            "`CacheService` — `getOrSet`, `get`, `set`, `delete`, `invalidate(pattern)` et statistiques.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Les trois partagent les mêmes moteurs de stockage : `memory` (rapide, propre au processus), `disk` (survit aux redémarrages) et `hybrid` " +
                            "(20 % en mémoire en L1, 80 % sur disque en L2). L'éviction suit `CACHE_STRATEGY` : `lru`, `fifo` ou `lfu`.",
                    },
                ],
            },
            {
                id: "http-client",
                title: "Mettre en cache les appels HTTP externes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Cas d'usage : votre API appelle un service tiers lent ou limité en débit (taux de change, GitHub, un transporteur). `HttpCacheFactory.create(appName, config)` " +
                            "renvoie un client dont les réponses GET sont mises en cache pendant `defaultTTL` millisecondes. L'instance est unique par `appName` et `clientType`.",
                    },
                    { kind: "code", tabs: ["github.client.ts", "invalidate.ts"], codes: [fullDoc.httpClient, fullDoc.httpInvalidate] },
                    {
                        kind: "list",
                        items: [
                            "`namespace` — vaut `http-cache-<appName>` par défaut.",
                            "`storageType` — `\"disk\"` par défaut pour le client HTTP.",
                            "`maxSize` (10000) et `defaultTTL` (300000 ms).",
                            "`clientType` et `clientOptions` (`timeout`, `headers`, `baseURL`...).",
                            "`getWithCache(url, init?, { timeToLive?, bypassCache?, customKey?, namespace? })` — le résultat porte `_metadata`.",
                            "`invalidateCache(urlOrPattern)` accepte les jokers `*` ; `clearHttpCache()` vide l'espace de noms.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text: "Le client HTTP est toujours actif, quelle que soit la valeur de `CACHE_ENABLED`. `HttpCacheFactory.destroy(appName, clientType?)` libère une instance.",
                    },
                ],
            },
            {
                id: "middleware",
                title: "Mettre en cache vos routes GET",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Cas d'usage : un endpoint public de catalogue est appelé des milliers de fois avec les mêmes paramètres. Le middleware de cache stocke la réponse JSON " +
                            "des requêtes GET et la renvoie directement à l'appel suivant. Il se configure par variables d'environnement :",
                    },
                    { kind: "code", tabs: [".env", "app.ts"], codes: [fullDoc.middlewareEnv, fullDoc.middlewareApp] },
                    { kind: "h3", id: "what-is-cached", text: "Ce qui est mis en cache — et ce qui ne l'est pas" },
                    {
                        kind: "list",
                        items: [
                            "Uniquement les requêtes `GET` répondues par `res.json`, avec un statut 2xx, sans `Set-Cookie` et sans `Cache-Control: private / no-store / no-cache`.",
                            "Ignorés : les requêtes avec `x-cache-bypass: true` ou `x-no-cache: true`, les chemins contenant `/api/admin/` ou `/api/debug/`, `/health`, `/metrics` et les routes de `CACHE_SKIP_ROUTES`.",
                            "Les requêtes portant un en-tête `Authorization` ou un cookie ne sont pas mises en cache, sauf si `CACHE_USER_AWARE=true` et que `req.user.id` existe — l'identifiant utilisateur entre alors dans la clé.",
                            "Le format de clé est `namespace:METHOD:path[:uid:...][:qs:...]`, avec la query string triée.",
                        ],
                    },
                    { kind: "p", text: "Chaque réponse indique ce qui s'est passé :" },
                    { kind: "code", tabs: ["en-têtes de réponse"], codes: [fullDoc.responseHeaders], lang: "sh" },
                    { kind: "h3", id: "admin-routes", text: "Routes de statistiques et de purge" },
                    {
                        kind: "p",
                        text:
                            "`createStatsMiddleware` répond sur `GET /api/cache/stats` et `createClearMiddleware` sur `DELETE /api/cache/clear?pattern=...`. " +
                            "Sans callback `authorize`, elles sont ouvertes hors production et renvoient 403 en production — passez toujours `authorize` en déploiement réel.",
                    },
                    { kind: "h3", id: "custom-key", text: "Clés personnalisées et règles d'exclusion" },
                    {
                        kind: "p",
                        text:
                            "`SCacheMiddleware.cacheMiddleware()` ne transmet pas d'options au middleware. Pour maîtriser la clé ou exclure certaines requêtes, construisez le middleware vous-même :",
                    },
                    { kind: "code", tabs: ["products.cache.ts"], codes: [fullDoc.middlewareCustom] },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "le middleware de réponse vérifie toujours `CACHE_ENABLED` dans l'environnement, même si vous passez `enabled: true` dans le code. " +
                            "Le dossier disque vient de `CACHE_DISK_DIR` (par défaut `src/core/cache/<namespace>`), et le `.env` lu est celui de la **racine du projet**, pas `config/env/.env`. " +
                            "En stockage mémoire, les middlewares de statistiques et de purge utilisent leur propre dépôt.",
                    },
                ],
            },
            {
                id: "key-value",
                title: "Service de cache clé/valeur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Cas d'usage : mettre en cache le résultat d'un cas d'usage ou d'un appel de repository coûteux. `getOrSet` renvoie la valeur en cache, ou appelle votre fonction et stocke le résultat.",
                    },
                    { kind: "code", tabs: ["user.service.ts"], codes: [fullDoc.keyValue] },
                    {
                        kind: "list",
                        items: [
                            "`getOrSet(key, fetcher, ttl?)`, `get`, `set`, `has`, `delete`, `getKeys`.",
                            "`invalidate(pattern)` supprime toutes les clés correspondant à un motif avec jokers ; `clear()` vide le cache.",
                            "`getStatistics()` et `healthCheck()` pour la supervision.",
                            "Quand le cache est désactivé, le service ne fait rien : `getOrSet` appelle simplement la fonction, votre code n'a donc jamais besoin d'un `if`.",
                        ],
                    },
                ],
            },
        ],
    },
};
