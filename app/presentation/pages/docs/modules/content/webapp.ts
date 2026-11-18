import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-webapp opticore-express opticore-router opticore-logger`;

const appConfig = `// src/app.config.ts
import { express } from "opticore-express";
import { LoggerCore } from "opticore-logger";
import { OpticoreRegisterRouter } from "opticore-router";
import { bootstrapWebServer, envPath, IWebServerConfig } from "opticore-webapp";
import { UsersRouter } from "./features/users/users.router";
import { OrdersRouter } from "./features/orders/orders.router";

export const appConfig: IWebServerConfig = {
    // 1. Fail fast before anything starts
    guards: [
        () => {
            if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET missing");
        },
    ],

    // 2. The web server itself (object or factory)
    server: () => ({
        app: express(),
        environmentPath: envPath,              // <cwd>/config/env/.env
        localLanguage: "en",                   // "en" | "fr"
        loggerConfig: new LoggerCore(),
        corsOriginOptions: { origin: ["https://app.example.com"] },
        hotReload: process.env.NODE_ENV === "development",
    }),

    // 3. Body parsers scoped to a path
    bodyParsers: [{ path: "/api/v1/uploads", handler: express.json({ limit: "8mb" }) }],

    // 4. Feature routers
    routers: new OpticoreRegisterRouter().registered([UsersRouter, OrdersRouter]),

    // 5. Database bootstrap, receives the context (environment, app, ...)
    database: (ctx) => {
        /* open your pool with ctx.environment */
    },

    // 6. Graceful shutdown hooks (SIGINT / SIGTERM)
    shutdown: [
        async () => {
            /* close pools, flush queues */
        },
    ],
};`;

const serverTs = `// src/server.ts
import { bootstrapWebServer } from "opticore-webapp";
import { appConfig } from "./app.config";

const { app, server, context } = bootstrapWebServer(appConfig);`;

const envFile = `# config/env/.env
APP_HOST=localhost
APP_PORT=5506
PROTOCOL_TRANSFER=http
DEFAULT_LOCAL_LANG=en

# Hot reload (development)
HMR_ENABLED=true
HMR_DEBOUNCE_MS=300
HMR_AUTO_RESTART=false
HMR_MAX_RESTARTS=5

# Request logs (never in production)
LOG_REQUEST_CONTENT=true`;

const background = `import { defineScheduledJobs, IJobScheduler, IWebServerConfig } from "opticore-webapp";

declare const scheduler: IJobScheduler<{ name: string }>;

export const appConfig: IWebServerConfig = {
    // ...server, routers
    intervals: [
        {
            name: "cache-refresh",
            everyMs: 5 * 60_000,
            enabledBy: "CACHE_REFRESH_ENABLED",   // disabled when CACHE_REFRESH_ENABLED=false
            run: async () => {
                /* refresh */
            },
        },
    ],
    scheduledJobs: [
        defineScheduledJobs(scheduler, [{ name: "nightly-report" }], { enabledBy: "SCHEDULER_ENABLED" }),
    ],
    workers: [
        {
            name: "mail-consumer",
            enabledBy: "MAIL_WORKER_ENABLED",
            start: (ctx) => {
                /* subscribe to a queue */
            },
        },
    ],
    serverAttachments: [
        {
            name: "websocket",
            attach: (server, ctx) => {
                /* new WebSocketServer({ server }) */
            },
        },
    ],
};`;

const intervalRunner = `import { IntervalRunner } from "opticore-webapp";

const runner = new IntervalRunner("purge-sessions", async () => {
    await sessions.purgeExpired();
});

runner.start(60_000);   // never runs twice concurrently, timer is unref()'d
// ...
await runner.stop();`;

const lowLevel = `import { express } from "opticore-express";
import { LoggerCore } from "opticore-logger";
import { WebServer, envPath } from "opticore-webapp";
import { UsersRouter } from "./features/users/users.router";

const web = new WebServer({
    app: express(),
    environmentPath: envPath,
    localLanguage: "fr",
    loggerConfig: new LoggerCore(),
    corsOriginOptions: null,
});

web.useAfterRoutes({
    handler: (req, res) => {
        res.status(404).json({ message: "Not found" });
    },
});

const server = web.onStartServer([UsersRouter], (env) => {
    /* connect the database with env */
});
web.onListeningOnServerEvent(server);
web.onRequestOnServerEvent(server);   // plugs the request logger`;

const watcherStandalone = `import { WatcherService, type IFileChangeEvent } from "opticore-watcher";

const watcher = new WatcherService({
    extensions: [".ts", ".json"],
    directories: ["src", "config"],
    excludePatterns: ["node_modules", "*.spec.ts"],
    pollInterval: 1000,
    debounceDelay: 300,
    recursive: true,
});

watcher.on("fileChanged", (e: IFileChangeEvent) => console.log(e.eventType, e.filePath));
watcher.start();
process.on("SIGINT", () => watcher.stop());`;

const masking = `import { maskSensitiveData, maskSensitiveUrl } from "opticore-request-call-event";

maskSensitiveData({ email: "a@b.c", password: "x", nested: { accessToken: "y" } });
// { email: "a@b.c", password: "[REDACTED]", nested: { accessToken: "[REDACTED]" } }

maskSensitiveUrl("/oauth/callback?code=abc&state=xyz&page=2");
// "/oauth/callback?code=[REDACTED]&state=[REDACTED]&page=2"`;

const expressReexport = `import { express, MExpressRoutes, type Request, type Response } from "opticore-express";

const app = express();
app.get("/health", (req: Request, res: Response) => {
    res.json({ ok: true });
});

console.table(new MExpressRoutes().expressListRoutes(app, { prefix: "" }));`;

export const webappDoc: ModuleDocI18n = {
    en: {
        title: "Web application",
        lede:
            "`opticore-webapp` is the HTTP entry point of every OptiCoreJS application. It wraps Express 5 and boots your " +
            "server from a single declarative configuration: guards, middlewares, routers, database, dependency injection, " +
            "background jobs, hot reload and graceful shutdown.",
        packages: ["opticore-webapp", "opticore-express", "opticore-watcher", "opticore-request-call-event"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Instead of writing an imperative `main.ts` that wires Express by hand, you describe your application in an " +
                            "`app.config.ts` object typed as `IWebServerConfig` and pass it to `bootstrapWebServer()`. Only `server` and " +
                            "`routers` are required; everything else is opt-in.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Under the hood the package composes several smaller OptiCore packages that you never have to call yourself: " +
                            "`opticore-express` (the single Express 5 version of the ecosystem), a file **watcher** for hot reload, " +
                            "`opticore-request-call-event` (request logs), `opticore-catch-exception-error` (process and error events) " +
                            "and `opticore-server-logger` (server lifecycle logs).",
                    },
                ],
            },
            {
                id: "bootstrap",
                title: "Bootstrapping the server",
                blocks: [
                    { kind: "code", tabs: ["app.config.ts", "server.ts", ".env"], codes: [appConfig, serverTs, envFile] },
                    {
                        kind: "p",
                        text: "`bootstrapWebServer(config)` returns `{ app, server, context }`. The configuration keys run in this order:",
                    },
                    {
                        kind: "list",
                        items: [
                            "`guards` — synchronous checks; throw to abort startup (missing secret, wrong Node version...).",
                            "`server` — the `WebServer` options (Express app, logger, language, `.env` path, CORS, `hotReload`).",
                            "`instrumentation` and `profiler` — optional tracing and the web debug toolbar (see Profiler toolbar).",
                            "`bodyParsers`, then `preMiddlewares` — mounted before the routes.",
                            "`routers`, `database(ctx)`, `dependencies` — executed once the server is listening.",
                            "`postMiddlewares` — mounted after the routes (404 handler, error formatting...).",
                            "Then, only in the process that serves requests: `eventSubscribers`, `startupTasks`, `scheduledJobs`, `intervals`, `workers`, `serverAttachments`, `serverEvents`.",
                            "`shutdown` — run on SIGINT / SIGTERM, each task has at most 10 seconds.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Note",
                        text:
                            "`APP_HOST` and `APP_PORT` are mandatory: if one of them is empty or `0`, the error is logged and the process exits. " +
                            "If the `database` callback throws, the error is logged and the routes are still mounted.",
                    },
                ],
            },
            {
                id: "defaults",
                title: "What you get by default",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Security headers** — `x-powered-by` is disabled and `X-Content-Type-Options: nosniff` is sent on every response.",
                            "**Body parsing** — `express.json()`, `raw()`, `text()` and `urlencoded({ extended: true })`, then `cors(corsOriginOptions)`.",
                            "**Static files** — the `public/template` folder is served.",
                            "**Error handler** — `expressErrorHandler(localLanguage)` is mounted last: 4xx errors keep their status, anything else becomes a 500 without leaking details (see Responses & errors).",
                            "**Process events** — `uncaughtException`, `unhandledRejection`, `warning`, worker events and signals are logged in English or French.",
                            "**Graceful shutdown** — SIGINT, SIGTERM, SIGHUP, SIGQUIT, SIGUSR2, SIGBREAK, SIGXCPU and SIGXFSZ run your `shutdown` tasks and stop the intervals before exiting.",
                        ],
                    },
                ],
            },
            {
                id: "hot-reload",
                title: "Hot reload (built-in watcher)",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Set `hotReload: true` (or `HMR_ENABLED=true`) and the web app embeds a **watcher**: a supervisor process re-runs " +
                            "your exact command (`node`, `tsx` or `ts-node`, no nodemon needed) in a child process and restarts it on every saved file, " +
                            "including `.env` and `.json` files.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`HMR_DEBOUNCE_MS` — debounce between changes (300 ms by default).",
                            "`HMR_WATCH_PATTERNS` / `HMR_IGNORE_PATTERNS` — what to watch / ignore; editor temp files and `PROFILE_CACHE_PATH` are always ignored.",
                            "`HMR_AUTO_RESTART` and `HMR_MAX_RESTARTS` — restart automatically after a crash (off by default, 5 attempts max). Otherwise the supervisor waits for the next save.",
                            "A child that ignores SIGTERM is killed with SIGKILL after 5 seconds.",
                            "`hotReload` also accepts a `HotReloadConfig` object (`rootDir`, `watchDirs`, `watchExtensions`, `ignore`, `envFile`, `debounceMs`, `restartOnCrash`, `maxCrashRestarts`).",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Standalone watcher.",
                        text:
                            "You don't need `opticore-watcher` to get hot reload. Use its `WatcherService` only if you want to react to file changes in your own tooling:",
                    },
                    { kind: "code", tabs: ["watch.ts"], codes: [watcherStandalone] },
                ],
            },
            {
                id: "request-logs",
                title: "Request logs & privacy",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Every finished request is logged with a coloured method, the route and the status code (2xx/3xx as info, 401 and 404 " +
                            "with a dedicated message, other 4xx as client errors, 5xx as server errors). The request content (query, params, " +
                            "response body) is only logged when `LOG_REQUEST_CONTENT=true` **and** `NODE_ENV` is not `production`; otherwise only its size is shown.",
                    },
                    {
                        kind: "p",
                        text:
                            "Sensitive keys (password, secret, token, authorization, cookie, api-key, jwt, session, otp...) are always masked. " +
                            "The masking helpers are exported if you need them elsewhere:",
                    },
                    { kind: "code", tabs: ["mask.ts"], codes: [masking] },
                ],
            },
            {
                id: "background",
                title: "Background jobs, workers & sockets",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Long-running work is declared next to the server so it starts after the routes and stops with the graceful shutdown. " +
                            "Every item accepts `enabledBy: \"VAR\"`: it is skipped when `process.env.VAR === \"false\"`, which lets you switch a job off per environment.",
                    },
                    { kind: "code", tabs: ["app.config.ts", "interval-runner.ts"], codes: [background, intervalRunner] },
                    {
                        kind: "list",
                        items: [
                            "`intervals` — `{ name, everyMs, enabledBy?, run }`, backed by `IntervalRunner` (never two runs at the same time).",
                            "`scheduledJobs` — `defineScheduledJobs(scheduler, jobs, options)` plugs any scheduler implementing `IJobScheduler` (`register(job)`, `start()`).",
                            "`workers` — `{ name, enabledBy?, start(ctx) }` for queue consumers.",
                            "`serverAttachments` — `{ name, enabledBy?, attach(server, ctx) }` to attach WebSockets or anything that needs the `http.Server`.",
                        ],
                    },
                ],
            },
            {
                id: "low-level",
                title: "Low-level API: WebServer",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`bootstrapWebServer` is built on the `WebServer` class. Use it directly when you need full control over the startup sequence:",
                    },
                    { kind: "code", tabs: ["server.ts"], codes: [lowLevel] },
                    {
                        kind: "list",
                        items: [
                            "`getExpressApp()` / `getEnvironment()` — access the Express app and the parsed environment.",
                            "`useAfterRoutes(...defs)` — middlewares mounted after the routes.",
                            "`registerDependencies(deps)` — registers providers in the DI container.",
                            "`onStartServer(routers, databaseCallback, dependencies?)` — returns the `http.Server` (or `undefined` in the hot-reload supervisor process).",
                        ],
                    },
                ],
            },
            {
                id: "express",
                title: "One Express for the whole ecosystem",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Always import Express and its types from `opticore-express`: it re-exports Express 5 so every OptiCore package shares the same " +
                            "version. It also ships `MExpressRoutes` to list the mounted routes.",
                    },
                    { kind: "code", tabs: ["health.ts"], codes: [expressReexport] },
                ],
            },
        ],
    },
    fr: {
        title: "Application web",
        lede:
            "`opticore-webapp` est le point d'entrée HTTP de toute application OptiCoreJS. Il encapsule Express 5 et démarre votre " +
            "serveur à partir d'une seule configuration déclarative : gardes, middlewares, routeurs, base de données, injection de " +
            "dépendances, tâches de fond, rechargement à chaud et arrêt propre.",
        packages: ["opticore-webapp", "opticore-express", "opticore-watcher", "opticore-request-call-event"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Au lieu d'écrire un `main.ts` impératif qui câble Express à la main, vous décrivez votre application dans un objet " +
                            "`app.config.ts` typé `IWebServerConfig` et vous le passez à `bootstrapWebServer()`. Seules les clés `server` et " +
                            "`routers` sont obligatoires ; tout le reste est optionnel.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "En interne, le package assemble plusieurs petits packages OptiCore que vous n'appelez jamais vous-même : " +
                            "`opticore-express` (l'unique version d'Express 5 de l'écosystème), un **watcher** de fichiers pour le rechargement à chaud, " +
                            "`opticore-request-call-event` (logs de requêtes), `opticore-catch-exception-error` (événements process et erreurs) " +
                            "et `opticore-server-logger` (logs du cycle de vie du serveur).",
                    },
                ],
            },
            {
                id: "bootstrap",
                title: "Démarrer le serveur",
                blocks: [
                    { kind: "code", tabs: ["app.config.ts", "server.ts", ".env"], codes: [appConfig, serverTs, envFile] },
                    {
                        kind: "p",
                        text: "`bootstrapWebServer(config)` renvoie `{ app, server, context }`. Les clés de configuration s'exécutent dans cet ordre :",
                    },
                    {
                        kind: "list",
                        items: [
                            "`guards` — vérifications synchrones ; levez une erreur pour bloquer le démarrage (secret manquant, mauvaise version de Node...).",
                            "`server` — les options du `WebServer` (app Express, logger, langue, chemin du `.env`, CORS, `hotReload`).",
                            "`instrumentation` et `profiler` — traçage optionnel et barre de debug web (voir Profiler toolbar).",
                            "`bodyParsers`, puis `preMiddlewares` — montés avant les routes.",
                            "`routers`, `database(ctx)`, `dependencies` — exécutés une fois le serveur en écoute.",
                            "`postMiddlewares` — montés après les routes (gestion des 404, formatage des erreurs...).",
                            "Puis, uniquement dans le processus qui sert les requêtes : `eventSubscribers`, `startupTasks`, `scheduledJobs`, `intervals`, `workers`, `serverAttachments`, `serverEvents`.",
                            "`shutdown` — exécuté sur SIGINT / SIGTERM, chaque tâche dispose d'au plus 10 secondes.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "`APP_HOST` et `APP_PORT` sont obligatoires : si l'une est vide ou vaut `0`, l'erreur est journalisée et le processus s'arrête. " +
                            "Si le callback `database` lève une erreur, elle est journalisée et les routes sont tout de même montées.",
                    },
                ],
            },
            {
                id: "defaults",
                title: "Ce que vous obtenez par défaut",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**En-têtes de sécurité** — `x-powered-by` est désactivé et `X-Content-Type-Options: nosniff` est envoyé sur chaque réponse.",
                            "**Parsing du corps** — `express.json()`, `raw()`, `text()` et `urlencoded({ extended: true })`, puis `cors(corsOriginOptions)`.",
                            "**Fichiers statiques** — le dossier `public/template` est servi.",
                            "**Gestionnaire d'erreurs** — `expressErrorHandler(localLanguage)` est monté en dernier : les erreurs 4xx gardent leur code, tout le reste devient un 500 sans divulguer de détail (voir Réponses & erreurs).",
                            "**Événements process** — `uncaughtException`, `unhandledRejection`, `warning`, les workers et les signaux sont journalisés en anglais ou en français.",
                            "**Arrêt propre** — SIGINT, SIGTERM, SIGHUP, SIGQUIT, SIGUSR2, SIGBREAK, SIGXCPU et SIGXFSZ exécutent vos tâches `shutdown` et arrêtent les intervalles avant de quitter.",
                        ],
                    },
                ],
            },
            {
                id: "hot-reload",
                title: "Rechargement à chaud (watcher intégré)",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Avec `hotReload: true` (ou `HMR_ENABLED=true`), l'application web embarque un **watcher** : un processus superviseur relance " +
                            "exactement votre commande (`node`, `tsx` ou `ts-node`, sans nodemon) dans un processus enfant et le redémarre à chaque fichier sauvegardé, " +
                            "y compris les fichiers `.env` et `.json`.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`HMR_DEBOUNCE_MS` — délai d'attente entre deux changements (300 ms par défaut).",
                            "`HMR_WATCH_PATTERNS` / `HMR_IGNORE_PATTERNS` — ce qu'il faut surveiller / ignorer ; les fichiers temporaires d'éditeur et `PROFILE_CACHE_PATH` sont toujours ignorés.",
                            "`HMR_AUTO_RESTART` et `HMR_MAX_RESTARTS` — redémarrage automatique après un crash (désactivé par défaut, 5 tentatives max). Sinon le superviseur attend la prochaine sauvegarde.",
                            "Un enfant qui ignore SIGTERM est tué par SIGKILL au bout de 5 secondes.",
                            "`hotReload` accepte aussi un objet `HotReloadConfig` (`rootDir`, `watchDirs`, `watchExtensions`, `ignore`, `envFile`, `debounceMs`, `restartOnCrash`, `maxCrashRestarts`).",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Watcher autonome.",
                        text:
                            "Vous n'avez pas besoin d'`opticore-watcher` pour le rechargement à chaud. Utilisez son `WatcherService` uniquement pour réagir aux changements de fichiers dans vos propres outils :",
                    },
                    { kind: "code", tabs: ["watch.ts"], codes: [watcherStandalone] },
                ],
            },
            {
                id: "request-logs",
                title: "Logs de requêtes & confidentialité",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chaque requête terminée est journalisée avec la méthode en couleur, la route et le code de statut (2xx/3xx en info, 401 et 404 " +
                            "avec un message dédié, les autres 4xx en erreurs client, les 5xx en erreurs serveur). Le contenu (query, params, corps " +
                            "de la réponse) n'est journalisé que si `LOG_REQUEST_CONTENT=true` **et** que `NODE_ENV` ne vaut pas `production` ; sinon seule sa taille est indiquée.",
                    },
                    {
                        kind: "p",
                        text:
                            "Les clés sensibles (password, secret, token, authorization, cookie, api-key, jwt, session, otp...) sont toujours masquées. " +
                            "Les fonctions de masquage sont exportées si vous en avez besoin ailleurs :",
                    },
                    { kind: "code", tabs: ["mask.ts"], codes: [masking] },
                ],
            },
            {
                id: "background",
                title: "Tâches de fond, workers & sockets",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les traitements de longue durée sont déclarés à côté du serveur : ils démarrent après les routes et s'arrêtent avec l'arrêt propre. " +
                            "Chaque élément accepte `enabledBy: \"VAR\"` : il est ignoré quand `process.env.VAR === \"false\"`, ce qui permet de désactiver une tâche par environnement.",
                    },
                    { kind: "code", tabs: ["app.config.ts", "interval-runner.ts"], codes: [background, intervalRunner] },
                    {
                        kind: "list",
                        items: [
                            "`intervals` — `{ name, everyMs, enabledBy?, run }`, s'appuie sur `IntervalRunner` (jamais deux exécutions simultanées).",
                            "`scheduledJobs` — `defineScheduledJobs(scheduler, jobs, options)` branche n'importe quel ordonnanceur implémentant `IJobScheduler` (`register(job)`, `start()`).",
                            "`workers` — `{ name, enabledBy?, start(ctx) }` pour les consommateurs de files de messages.",
                            "`serverAttachments` — `{ name, enabledBy?, attach(server, ctx) }` pour brancher des WebSockets ou tout ce qui a besoin du `http.Server`.",
                        ],
                    },
                ],
            },
            {
                id: "low-level",
                title: "API bas niveau : WebServer",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`bootstrapWebServer` repose sur la classe `WebServer`. Utilisez-la directement si vous voulez contrôler toute la séquence de démarrage :",
                    },
                    { kind: "code", tabs: ["server.ts"], codes: [lowLevel] },
                    {
                        kind: "list",
                        items: [
                            "`getExpressApp()` / `getEnvironment()` — accès à l'app Express et à l'environnement chargé.",
                            "`useAfterRoutes(...defs)` — middlewares montés après les routes.",
                            "`registerDependencies(deps)` — enregistre des providers dans le conteneur d'injection.",
                            "`onStartServer(routers, databaseCallback, dependencies?)` — renvoie le `http.Server` (ou `undefined` dans le processus superviseur du rechargement à chaud).",
                        ],
                    },
                ],
            },
            {
                id: "express",
                title: "Un seul Express pour tout l'écosystème",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Importez toujours Express et ses types depuis `opticore-express` : il réexporte Express 5 pour que tous les packages OptiCore " +
                            "partagent la même version. Il fournit aussi `MExpressRoutes` pour lister les routes montées.",
                    },
                    { kind: "code", tabs: ["health.ts"], codes: [expressReexport] },
                ],
            },
        ],
    },
};
