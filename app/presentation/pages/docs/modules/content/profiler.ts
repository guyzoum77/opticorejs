import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install --save-dev opticore-profiler`;

const withWebapp = `// src/app.config.ts
import { FileStorage } from "opticore-profiler";
import { IWebServerConfig } from "opticore-webapp";

export const appConfig: IWebServerConfig = {
    server: () => ({ /* ... */ }),
    profiler: {
        enabled: process.env.NODE_ENV === "development",
        storage: new FileStorage(".opticore-profiler-cache"),
        allowedIps: ["127.0.0.1", "::1"],
    },
    routers: [/* ... */],
};`;

const manual = `import { express } from "opticore-express";
import { LoggerCore } from "opticore-logger";
import { OptiCoreMySQLDriver } from "opticore-mysqldb";
import {
    createProfilerRouter,
    FileStorage,
    instrumentLogger,
    instrumentMySQL,
    opticoreProfiler,
    profilerErrorHandler,
    registerProfilerViews,
} from "opticore-profiler";

instrumentMySQL(OptiCoreMySQLDriver);   // once, at startup
instrumentLogger(LoggerCore);

const app = express();
const profiler = opticoreProfiler({
    enabled: process.env.NODE_ENV === "development",
    storage: new FileStorage(".opticore-profiler-cache"),
});

app.use(profiler);
registerProfilerViews(app, profiler);
for (const route of createProfilerRouter(profiler).routes as any[]) {
    route.path ? app.use(route.path, route.handler) : app.use(route.handler);
}

// ... your application routes

app.use(profilerErrorHandler());   // before your own error handler`;

const instrumentation = `import { Collection } from "mongodb";
import { Pool } from "pg";
import { LoggerCore } from "opticore-logger";
import { OptiCoreMySQLDriver } from "opticore-mysqldb";
import { OpticoreLogger } from "opticore-server-logger";
import {
    instrumentLogger,
    instrumentMongoDB,
    instrumentMySQL,
    instrumentPostgres,
    instrumentServerLogger,
} from "opticore-profiler";

instrumentMySQL(OptiCoreMySQLDriver);     // wraps makeQuery()
instrumentPostgres(Pool);                 // "pg"-style query()
instrumentMongoDB(Collection);            // Collection commands (optional { methods })
instrumentLogger(LoggerCore);             // info, warn, error, debug, success
instrumentServerLogger(OpticoreLogger);   // serverLog, opticoreLog, ...`;

const customDriver = `import { instrumentDatabase } from "opticore-profiler";
import { MyReportingClient } from "./reporting.client";

// Any driver: tell the profiler which method runs the query and how to read it
instrumentDatabase(MyReportingClient, {
    type: "clickhouse",
    method: "runQuery",
    extract: (sql: string, params?: unknown[]) => ({ sql, bindings: params }),
});`;

const customCollector = `import { MemoryStorage, opticoreProfiler, type DataCollector } from "opticore-profiler";

const profiler = opticoreProfiler({
    enabled: true,
    storage: new MemoryStorage(50),
    retentionMs: 60 * 60 * 1000,
});

// add your own panel data
profiler.registry.register(
    (): DataCollector => ({
        getName: () => "feature-flags",
        collect() {},
        getData: () => ({ newCheckout: true, darkMode: false }),
        reset() {},
    })
);

// react to every stored profile (metrics, slow-request alerts...)
profiler.events.on("profile", (p) => {
    if (p.duration > 500) console.warn("slow request", p.method, p.url, p.token);
});`;

const urls = `GET /                       → profiler home page (registerProfilerViews)
GET /_profiler              → list of the last requests
GET /_profiler/:token       → full profile of one request
GET /_profiler/wdt/:token   → toolbar fragment (loaded in AJAX)
GET /_profiler/latest       → most recent profile
GET /_profiler/stream       → live stream (Server-Sent Events)
GET /_profiler/assets/*     → toolbar assets`;

export const profilerDoc: ModuleDocI18n = {
    en: {
        title: "Profiler toolbar",
        lede:
            "`opticore-profiler` is a web debug toolbar and request profiler, in the spirit of the Symfony profiler. For every request it collects " +
            "timing, memory, logs, SQL queries, exceptions and request details, stores them under a token and displays them in a toolbar and detail pages.",
        packages: ["opticore-profiler"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Data is attached to the current request with `AsyncLocalStorage` and collected on `res.on(\"finish\")`, so the profiler adds no perceived latency. " +
                            "Each profiled response gets the `X-Debug-Token` and `X-Debug-Token-Link` headers; HTML responses also receive the toolbar snippet just before `</body>`.",
                    },
                    {
                        kind: "list",
                        items: [
                            "**Request** — headers, cookies, query, body, session and a ready-to-paste `curl` command.",
                            "**Performance** — total duration and timeline.",
                            "**Logs** — every `opticore-logger` / `opticore-server-logger` message of the request.",
                            "**Database** — SQL or Mongo commands, bindings and duration.",
                            "**Routing / Routes** — matched route and introspection of all routes.",
                            "**Configuration** — environment variables (masked), **Exception** and **Memory** panels.",
                        ],
                    },
                    { kind: "p", text: "The interface is available in English and French (`?lang=` parameter, then the `opticore_profiler_lang` cookie)." },
                ],
            },
            {
                id: "webapp",
                title: "Enabling it in a web application",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The profiler is built into `opticore-webapp`: add a `profiler` key to your `app.config.ts`. The web app mounts the middleware, the views, " +
                            "the profiler routes and its error handler at the right places for you.",
                    },
                    { kind: "code", tabs: ["app.config.ts"], codes: [withWebapp] },
                    {
                        kind: "callout",
                        title: "Note:",
                        text: "The profiler takes `/` for its home page when it is enabled. Keep it a development tool.",
                    },
                ],
            },
            {
                id: "manual",
                title: "Mounting it manually in Express",
                blocks: [
                    { kind: "p", text: "Outside `opticore-webapp`, mount each piece yourself, in this order:" },
                    { kind: "code", tabs: ["server.ts"], codes: [manual] },
                    { kind: "code", tabs: ["routes"], codes: [urls], lang: "sh" },
                ],
            },
            {
                id: "options",
                title: "Options and storage",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`storage` (**required**) — `new MemoryStorage(limit = 100)` or `new FileStorage(dir = \".opticore-profiler-cache\", maxIndexSize = 100)` (files written with mode 0600).",
                            "`enabled` — `false` by default.",
                            "`routePrefix` — `\"/_profiler\"` by default (a simple path).",
                            "`retentionMs` — 24 hours by default; old profiles are purged after each write.",
                            "`maxRequests` — 10 by default.",
                            "`excludePaths` — `[\"/favicon.ico\", \"/.well-known/*\"]` by default.",
                            "`collectors` — replaces the built-in collectors (`RequestCollector`, `TimeCollector`, `MemoryCollector`, `DatabaseCollector`, `LoggerCollector`, `ExceptionCollector`).",
                            "`security.sensitiveKeys` and `security.maxUrlLength` — what is masked and how long URLs are displayed.",
                            "`allowedIps` (`[\"127.0.0.1\", \"::1\"]`) and `allowInProduction` (`false`).",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Use `MemoryStorage` for a quick look, `FileStorage` when you want profiles to survive the hot-reload restarts.",
                    },
                ],
            },
            {
                id: "instrumentation",
                title: "Instrumenting databases and loggers",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The Database and Logs panels are filled by instrumenting the classes you use. Call the presets once, at startup, before creating any connection:",
                    },
                    { kind: "code", tabs: ["profiler.setup.ts", "custom-driver.ts"], codes: [instrumentation, customDriver] },
                    {
                        kind: "list",
                        items: [
                            "`instrumentMySQL` (`opticore-mysqldb`), `instrumentMariaDB`, `instrumentPostgres` (`pg`), `instrumentOracleDB`, `instrumentMongoDB(Collection, { methods? })`.",
                            "`instrumentDatabase(Class, { type, method, extract })` for any other driver; the `sqlQueryExtractor`, `postgresQueryExtractor`, `oracleQueryExtractor` and `mongoCommandExtractor` helpers are exported.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "`instrumentPostgres` targets the `pg` driver. There is no preset for `opticore-postgres` (postgres.js): use `instrumentDatabase` with the method you call.",
                    },
                ],
            },
            {
                id: "custom-collectors",
                title: "Custom collectors and events",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The object returned by `opticoreProfiler()` is the middleware itself, plus `.registry`, `.options`, `.clear()` and `.events`. " +
                            "Register your own collectors to show business data, or listen to the `profile` event:",
                    },
                    { kind: "code", tabs: ["profiler.ts"], codes: [customCollector] },
                ],
            },
            {
                id: "security",
                title: "Security",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Disabled by default** — when disabled, no route is mounted at all.",
                            "**Production guard** — if `NODE_ENV` is `prod` or `production` it stays disabled (with a warning) unless `allowInProduction: true`.",
                            "**IP allow-list** — only `allowedIps` can open the profiler; other clients get your application's 404. Behind a reverse proxy, configure Express `trust proxy` so the real client IP is used.",
                            "**Masking** — authorization, cookies, passwords, tokens, JWT, CSRF values and other `sensitiveKeys` are masked before being stored.",
                        ],
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Profiler toolbar",
        lede:
            "`opticore-profiler` est une barre de debug web et un profileur de requêtes, dans l'esprit du profiler Symfony. Pour chaque requête, il collecte " +
            "durée, mémoire, logs, requêtes SQL, exceptions et détails de la requête, les stocke sous un token et les affiche dans une barre et des pages de détail.",
        packages: ["opticore-profiler"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Les données sont rattachées à la requête courante via `AsyncLocalStorage` et collectées sur `res.on(\"finish\")` : le profileur n'ajoute aucune latence perceptible. " +
                            "Chaque réponse profilée reçoit les en-têtes `X-Debug-Token` et `X-Debug-Token-Link` ; les réponses HTML reçoivent aussi le snippet de la barre juste avant `</body>`.",
                    },
                    {
                        kind: "list",
                        items: [
                            "**Request** — en-têtes, cookies, query, body, session et une commande `curl` prête à copier.",
                            "**Performance** — durée totale et timeline.",
                            "**Logs** — tous les messages `opticore-logger` / `opticore-server-logger` de la requête.",
                            "**Database** — commandes SQL ou Mongo, paramètres liés et durée.",
                            "**Routing / Routes** — route correspondante et introspection de toutes les routes.",
                            "**Configuration** — variables d'environnement (masquées), panneaux **Exception** et **Mémoire**.",
                        ],
                    },
                    { kind: "p", text: "L'interface existe en anglais et en français (paramètre `?lang=`, puis cookie `opticore_profiler_lang`)." },
                ],
            },
            {
                id: "webapp",
                title: "L'activer dans une application web",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le profileur est intégré à `opticore-webapp` : ajoutez une clé `profiler` à votre `app.config.ts`. L'application web monte pour vous le middleware, les vues, " +
                            "les routes du profileur et son gestionnaire d'erreurs aux bons endroits.",
                    },
                    { kind: "code", tabs: ["app.config.ts"], codes: [withWebapp] },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text: "Le profileur occupe `/` pour sa page d'accueil lorsqu'il est actif. Gardez-le comme outil de développement.",
                    },
                ],
            },
            {
                id: "manual",
                title: "Le monter manuellement dans Express",
                blocks: [
                    { kind: "p", text: "En dehors d'`opticore-webapp`, montez chaque élément vous-même, dans cet ordre :" },
                    { kind: "code", tabs: ["server.ts"], codes: [manual] },
                    { kind: "code", tabs: ["routes"], codes: [urls], lang: "sh" },
                ],
            },
            {
                id: "options",
                title: "Options et stockage",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`storage` (**obligatoire**) — `new MemoryStorage(limit = 100)` ou `new FileStorage(dir = \".opticore-profiler-cache\", maxIndexSize = 100)` (fichiers écrits en mode 0600).",
                            "`enabled` — `false` par défaut.",
                            "`routePrefix` — `\"/_profiler\"` par défaut (un chemin simple).",
                            "`retentionMs` — 24 heures par défaut ; les anciens profils sont purgés après chaque écriture.",
                            "`maxRequests` — 10 par défaut.",
                            "`excludePaths` — `[\"/favicon.ico\", \"/.well-known/*\"]` par défaut.",
                            "`collectors` — remplace les collecteurs intégrés (`RequestCollector`, `TimeCollector`, `MemoryCollector`, `DatabaseCollector`, `LoggerCollector`, `ExceptionCollector`).",
                            "`security.sensitiveKeys` et `security.maxUrlLength` — ce qui est masqué et la longueur d'affichage des URL.",
                            "`allowedIps` (`[\"127.0.0.1\", \"::1\"]`) et `allowInProduction` (`false`).",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Utilisez `MemoryStorage` pour un coup d'œil rapide, `FileStorage` si les profils doivent survivre aux redémarrages du rechargement à chaud.",
                    },
                ],
            },
            {
                id: "instrumentation",
                title: "Instrumenter bases de données et loggers",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les panneaux Database et Logs se remplissent en instrumentant les classes que vous utilisez. Appelez les presets une seule fois, au démarrage, avant de créer la moindre connexion :",
                    },
                    { kind: "code", tabs: ["profiler.setup.ts", "custom-driver.ts"], codes: [instrumentation, customDriver] },
                    {
                        kind: "list",
                        items: [
                            "`instrumentMySQL` (`opticore-mysqldb`), `instrumentMariaDB`, `instrumentPostgres` (`pg`), `instrumentOracleDB`, `instrumentMongoDB(Collection, { methods? })`.",
                            "`instrumentDatabase(Class, { type, method, extract })` pour tout autre driver ; les extracteurs `sqlQueryExtractor`, `postgresQueryExtractor`, `oracleQueryExtractor` et `mongoCommandExtractor` sont exportés.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "`instrumentPostgres` cible le driver `pg`. Il n'existe pas de preset pour `opticore-postgres` (postgres.js) : utilisez `instrumentDatabase` avec la méthode que vous appelez.",
                    },
                ],
            },
            {
                id: "custom-collectors",
                title: "Collecteurs personnalisés et événements",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "L'objet renvoyé par `opticoreProfiler()` est le middleware lui-même, avec en plus `.registry`, `.options`, `.clear()` et `.events`. " +
                            "Enregistrez vos propres collecteurs pour afficher des données métier, ou écoutez l'événement `profile` :",
                    },
                    { kind: "code", tabs: ["profiler.ts"], codes: [customCollector] },
                ],
            },
            {
                id: "security",
                title: "Sécurité",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Désactivé par défaut** — désactivé, il ne monte aucune route.",
                            "**Garde-fou production** — si `NODE_ENV` vaut `prod` ou `production`, il reste désactivé (avec un avertissement) sauf avec `allowInProduction: true`.",
                            "**Liste blanche d'IP** — seules les `allowedIps` peuvent ouvrir le profileur ; les autres clients reçoivent la 404 de votre application. Derrière un proxy inverse, configurez `trust proxy` dans Express pour que l'IP réelle du client soit utilisée.",
                            "**Masquage** — authorization, cookies, mots de passe, tokens, JWT, valeurs CSRF et autres `sensitiveKeys` sont masqués avant d'être stockés.",
                        ],
                    },
                ],
            },
        ],
    },
};
