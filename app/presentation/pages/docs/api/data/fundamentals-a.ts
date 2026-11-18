import type { ApiPackage } from "~/core/entities/ApiReference";

export const apiFundamentalsA: ApiPackage[] = [
    {
        name: "opticore-webapp",
        version: "1.0.96",
        slug: "opticore-webapp",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/webapp",
        summary: {
            en: "The HTTP entry point of an OptiCoreJS application: a web server built on Express 5, started from one declarative configuration with hot reload, background jobs and graceful shutdown.",
            fr: "Le point d'entrée HTTP d'une application OptiCoreJS : un serveur web bâti sur Express 5, démarré depuis une configuration déclarative unique, avec rechargement à chaud, tâches de fond et arrêt propre.",
        },
        install: "npm install opticore-webapp",
        entries: [
            {
                name: "WebServer",
                kind: "class",
                signature: `class WebServer {
    constructor(paramsConstructor: WebServerConstructorInterface);
    getExpressApp(): express.Application;
    getEnvironment(): IEnvVariables;
    useAfterRoutes(...definitions: IMiddlewareDefinition[]): this;
    registerDependencies(dependencies: TDependency[]): void;
    onStartServer(
        routers: TFeatureRoutes[],
        databaseCallback: (env: any) => void,
        dependenciesProvider?: TDependency[]
    ): Server | undefined;
    onListeningOnServerEvent(serverWeb: Server | undefined): void;
    onRequestOnServerEvent(serverWeb: Server | undefined): void;
}`,
                description: {
                    en: "The low-level web server wrapped around Express: security headers, body parsers, CORS, `public/template` static files and an error handler mounted last. `onStartServer()` returns `undefined` in the hot reload supervisor process. Prefer `bootstrapWebServer()` unless you need full control.",
                    fr: "Le serveur web bas niveau qui enveloppe Express : en-têtes de sécurité, parsers du corps, CORS, fichiers statiques de `public/template` et gestionnaire d'erreurs monté en dernier. `onStartServer()` renvoie `undefined` dans le processus superviseur du rechargement à chaud. Préférez `bootstrapWebServer()` sauf besoin de tout contrôler.",
                },
            },
            {
                name: "IntervalRunner",
                kind: "class",
                signature: `class IntervalRunner {
    constructor(
        name: string,
        task: () => Promise<unknown>,
        logError?: (message: string, error: unknown) => void
    );
    start(intervalMs: number): void;
    stop(): Promise<void>;
    run(): Promise<void>;
}`,
                description: {
                    en: "Runs a task every `intervalMs` milliseconds, never twice at the same time. The timer is `unref()`'d, so it never keeps the process alive; `stop()` waits for the current run. Used by the `intervals` key of `IWebServerConfig`.",
                    fr: "Exécute une tâche toutes les `intervalMs` millisecondes, jamais deux fois en même temps. Le timer est `unref()`, il ne maintient donc jamais le processus en vie ; `stop()` attend la fin de l'exécution en cours. Utilisé par la clé `intervals` de `IWebServerConfig`.",
                },
            },
            {
                name: "bootstrapWebServer",
                kind: "function",
                signature: `function bootstrapWebServer(config: IWebServerConfig): IBootstrappedWebServer;`,
                description: {
                    en: "Starts the whole application from one configuration object, running its keys in a fixed order (guards, server, instrumentation, profiler, body parsers, pre-middlewares, then routers, database and dependencies once the port is bound) and wiring the graceful shutdown.",
                    fr: "Démarre toute l'application depuis un objet de configuration, en exécutant ses clés dans un ordre fixe (guards, server, instrumentation, profiler, body parsers, pre-middlewares, puis routers, database et dependencies une fois le port ouvert) et branche l'arrêt propre.",
                },
            },
            {
                name: "defineScheduledJobs",
                kind: "function",
                signature: `function defineScheduledJobs<TJob>(
    scheduler: IJobScheduler<TJob>,
    jobs: TJob[],
    options?: { name?: string; enabledBy?: string }
): IScheduledJobsDefinition;`,
                description: {
                    en: "Plugs any scheduler implementing `IJobScheduler` into the `scheduledJobs` key: the jobs are registered then the scheduler is started once the server listens. `name` defaults to `\"scheduler\"`.",
                    fr: "Branche n'importe quel ordonnanceur implémentant `IJobScheduler` dans la clé `scheduledJobs` : les tâches sont enregistrées puis l'ordonnanceur démarré une fois le serveur en écoute. `name` vaut `\"scheduler\"` par défaut.",
                },
            },
            {
                name: "expressErrorHandler",
                kind: "function",
                signature: `function expressErrorHandler(localeLanguage: string): ErrorRequestHandler;`,
                description: {
                    en: "The Express error handler mounted after the routes: a 4xx error keeps its status, anything else becomes a 500 without leaking details to the client. Messages are logged in `en` or `fr`.",
                    fr: "Le gestionnaire d'erreurs Express monté après les routes : une erreur 4xx garde son code, tout le reste devient un 500 sans divulguer de détail au client. Les messages sont journalisés en `en` ou `fr`.",
                },
            },
            {
                name: "IWebServerConfig",
                kind: "interface",
                signature: `interface IWebServerConfig {
    guards?: TGuard[];
    server: TWebServerOptions | (() => TWebServerOptions);
    instrumentation?: TGuard[];
    profiler?: TProfilerConfig;
    bodyParsers?: IMiddlewareDefinition[];
    preMiddlewares?: TProvider<IMiddlewareDefinition | IRegisterMiddlewareDefinition>[];
    routers: TFeatureRoutes[];
    database?: (context: IWebServerContext) => unknown;
    dependencies?: TDependency[];
    postMiddlewares?: TProvider<IMiddlewareDefinition>[];
    eventSubscribers?: TStartupTask[];
    startupTasks?: TStartupTask[];
    scheduledJobs?: IScheduledJobsDefinition[];
    intervals?: IIntervalDefinition[];
    workers?: IWorkerDefinition[];
    serverAttachments?: IServerAttachmentDefinition[];
    serverEvents?: TServerEvent[];
    shutdown?: TShutdownTask[];
}`,
                description: {
                    en: "The startup configuration passed to `bootstrapWebServer()`. Only `server` and `routers` are required. The runtime keys (`eventSubscribers` to `serverEvents`) only run in the process that serves requests; `shutdown` runs on SIGINT / SIGTERM.",
                    fr: "La configuration de démarrage passée à `bootstrapWebServer()`. Seules `server` et `routers` sont obligatoires. Les clés d'exécution (de `eventSubscribers` à `serverEvents`) ne tournent que dans le processus qui sert les requêtes ; `shutdown` s'exécute sur SIGINT / SIGTERM.",
                },
            },
            {
                name: "IBootstrappedWebServer",
                kind: "interface",
                signature: `interface IBootstrappedWebServer {
    app: WebServer;
    server: Server | undefined;
    context: IWebServerContext;
}`,
                description: {
                    en: "What `bootstrapWebServer()` returns: the `WebServer`, the `http.Server` (`undefined` in the hot reload supervisor) and the startup context.",
                    fr: "Ce que renvoie `bootstrapWebServer()` : le `WebServer`, le `http.Server` (`undefined` dans le superviseur du rechargement à chaud) et le contexte de démarrage.",
                },
            },
            {
                name: "IWebServerContext",
                kind: "interface",
                signature: `interface IWebServerContext {
    app: WebServer;
    expressApp: express.Application;
    environment: IEnvVariables;
    environmentPath: string;
    localLanguage: string;
    profiler?: OpticoreProfiler;
}`,
                description: {
                    en: "The context given to `database`, startup tasks, workers and server events: the Express app, the parsed environment, the `.env` path, the language and the profiler when enabled.",
                    fr: "Le contexte donné à `database`, aux tâches de démarrage, aux workers et aux événements serveur : l'application Express, l'environnement chargé, le chemin du `.env`, la langue et le profiler s'il est activé.",
                },
            },
            {
                name: "WebServerConstructorInterface",
                kind: "interface",
                signature: `interface WebServerConstructorInterface {
    app: express.Application;
    loggerConfig: LoggerCore;
    localLanguage: string;
    environmentPath: any;
    corsOriginOptions?: Partial<CorsOptions> | null;
    hotReload?: boolean | HotReloadConfig;
    bodyParsers?: IMiddlewareDefinition[];
}`,
                description: {
                    en: "The options of `new WebServer()`. `corsOriginOptions` is passed to `cors()`; `hotReload` (or `HMR_ENABLED=true`) starts the built-in hot reload supervisor.",
                    fr: "Les options de `new WebServer()`. `corsOriginOptions` est passé à `cors()` ; `hotReload` (ou `HMR_ENABLED=true`) démarre le superviseur de rechargement à chaud intégré.",
                },
            },
            {
                name: "IMiddlewareDefinition",
                kind: "interface",
                signature: `interface IMiddlewareDefinition {
    path?: string;
    handler: RequestHandler | ErrorRequestHandler;
}`,
                description: {
                    en: "A middleware mounted with `app.use(path, handler)`, or `app.use(handler)` without `path`. Used by `bodyParsers`, `preMiddlewares`, `postMiddlewares` and `useAfterRoutes()`.",
                    fr: "Un middleware monté par `app.use(path, handler)`, ou `app.use(handler)` sans `path`. Utilisé par `bodyParsers`, `preMiddlewares`, `postMiddlewares` et `useAfterRoutes()`.",
                },
            },
            {
                name: "IRegisterMiddlewareDefinition",
                kind: "interface",
                signature: `interface IRegisterMiddlewareDefinition {
    register: (expressApp: express.Application) => void;
}`,
                description: {
                    en: "A pre-middleware that registers itself on the Express app, for libraries that need more than one `app.use()` call.",
                    fr: "Un pre-middleware qui s'enregistre lui-même sur l'application Express, pour les bibliothèques qui demandent plus d'un appel à `app.use()`.",
                },
            },
            {
                name: "IIntervalDefinition",
                kind: "interface",
                signature: `interface IIntervalDefinition {
    name: string;
    everyMs: number;
    enabledBy?: string;
    run: () => Promise<unknown>;
}`,
                description: {
                    en: "A task run every `everyMs` milliseconds by an `IntervalRunner`. It is skipped when `process.env[enabledBy] === \"false\"`.",
                    fr: "Une tâche exécutée toutes les `everyMs` millisecondes par un `IntervalRunner`. Elle est ignorée quand `process.env[enabledBy] === \"false\"`.",
                },
            },
            {
                name: "IWorkerDefinition",
                kind: "interface",
                signature: `interface IWorkerDefinition {
    name: string;
    enabledBy?: string;
    start: (context: IWebServerContext) => void;
}`,
                description: {
                    en: "A long-running worker (a queue consumer, for example) started once the server listens.",
                    fr: "Un worker de longue durée (un consommateur de file, par exemple) démarré une fois le serveur en écoute.",
                },
            },
            {
                name: "IServerAttachmentDefinition",
                kind: "interface",
                signature: `interface IServerAttachmentDefinition {
    name: string;
    enabledBy?: string;
    attach: (server: Server, context: IWebServerContext) => void;
}`,
                description: {
                    en: "Attaches something to the `http.Server` itself, such as a WebSocket server.",
                    fr: "Branche quelque chose sur le `http.Server` lui-même, comme un serveur WebSocket.",
                },
            },
            {
                name: "IJobScheduler",
                kind: "interface",
                signature: `interface IJobScheduler<TJob> {
    register(job: TJob): void;
    start(): void;
}`,
                description: {
                    en: "The contract a scheduler implements to be used with `defineScheduledJobs()`.",
                    fr: "Le contrat qu'un ordonnanceur implémente pour être utilisé avec `defineScheduledJobs()`.",
                },
            },
            {
                name: "IScheduledJobsDefinition",
                kind: "interface",
                signature: `interface IScheduledJobsDefinition {
    name: string;
    enabledBy?: string;
    register: () => void;
    start: () => void;
}`,
                description: {
                    en: "An entry of the `scheduledJobs` key, usually built by `defineScheduledJobs()`.",
                    fr: "Une entrée de la clé `scheduledJobs`, construite en général par `defineScheduledJobs()`.",
                },
            },
            {
                name: "TWebServerOptions",
                kind: "type",
                signature: `type TWebServerOptions = Omit<WebServerConstructorInterface, "bodyParsers">;`,
                description: {
                    en: "The `server` key of `IWebServerConfig`: the constructor options without `bodyParsers`, which have their own key.",
                    fr: "La clé `server` de `IWebServerConfig` : les options du constructeur sans `bodyParsers`, qui ont leur propre clé.",
                },
            },
            {
                name: "TProfilerConfig",
                kind: "type",
                signature: `type TProfilerConfig = Partial<ProfilerOptions> & { storage: ProfilerOptions["storage"] };`,
                description: {
                    en: "The `profiler` key: the options of `opticore-profiler`, where only `storage` is required.",
                    fr: "La clé `profiler` : les options d'`opticore-profiler`, dont seule `storage` est obligatoire.",
                },
            },
            {
                name: "TProvider",
                kind: "type",
                signature: `type TProvider<T> = T | ((context: IWebServerContext) => T);`,
                description: {
                    en: "A value, or a function that builds it from the startup context.",
                    fr: "Une valeur, ou une fonction qui la construit à partir du contexte de démarrage.",
                },
            },
            {
                name: "TGuard",
                kind: "type",
                signature: `type TGuard = () => void;`,
                description: {
                    en: "A synchronous check run before anything starts; throw to abort the startup. Also the type of `instrumentation` entries.",
                    fr: "Une vérification synchrone exécutée avant tout démarrage ; levez une erreur pour l'interrompre. C'est aussi le type des entrées d'`instrumentation`.",
                },
            },
            {
                name: "TStartupTask",
                kind: "type",
                signature: `type TStartupTask = (context: IWebServerContext) => unknown;`,
                description: {
                    en: "A task run once the server listens (`eventSubscribers`, `startupTasks`).",
                    fr: "Une tâche exécutée une fois le serveur en écoute (`eventSubscribers`, `startupTasks`).",
                },
            },
            {
                name: "TServerEvent",
                kind: "type",
                signature: `type TServerEvent = (server: Server, context: IWebServerContext) => void;`,
                description: {
                    en: "A listener added to the `http.Server` (`serverEvents`).",
                    fr: "Un écouteur ajouté au `http.Server` (`serverEvents`).",
                },
            },
            {
                name: "TShutdownTask",
                kind: "type",
                signature: `type TShutdownTask = () => Promise<unknown> | void;`,
                description: {
                    en: "A task run on graceful shutdown; each one has at most 10 seconds.",
                    fr: "Une tâche exécutée à l'arrêt propre ; chacune dispose d'au plus 10 secondes.",
                },
            },
            {
                name: "KernelModuleType",
                kind: "type",
                signature: `type KernelModuleType = [any[], () => void];`,
                description: {
                    en: "A tuple of routers and a database callback.",
                    fr: "Un tuple de routeurs et d'un callback de base de données.",
                },
            },
            {
                name: "envPath",
                kind: "const",
                signature: `const envPath: string;`,
                description: {
                    en: "The absolute path of the project's `.env` file: `process.cwd() + \"/config/env/.env\"`.",
                    fr: "Le chemin absolu du fichier `.env` du projet : `process.cwd() + \"/config/env/.env\"`.",
                },
            },
        ],
    },
    {
        name: "opticore-express",
        version: "1.0.10",
        slug: "opticore-express",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/webapp",
        summary: {
            en: "Re-exports Express 5 and its types so every OptiCore package shares the same version, plus helpers to list the mounted routes.",
            fr: "Réexporte Express 5 et ses types pour que tous les packages OptiCore partagent la même version, avec des helpers pour lister les routes montées.",
        },
        install: "npm install opticore-express",
        entries: [
            {
                name: "MExpressRoutes",
                kind: "class",
                signature: `class MExpressRoutes {
    static getPathFromRegex(regexp: RegExp): string;
    expressListRoutes(app: express.Application, opts: any): any[];
}`,
                description: {
                    en: "Lists the routes of an Express app as `{ method, path }` objects. `opts` accepts `prefix`, `spacer`, `logger` and `color`. Works with Express 3, 4 and 5.",
                    fr: "Liste les routes d'une application Express sous forme d'objets `{ method, path }`. `opts` accepte `prefix`, `spacer`, `logger` et `color`. Fonctionne avec Express 3, 4 et 5.",
                },
            },
            {
                name: "SRequestsStored",
                kind: "function",
                signature: `function SRequestsStored(
    app: express.Application,
    loadingTime: any,
    host: string,
    port: number
): void[] | undefined;`,
                description: {
                    en: "Prints every GET, POST, PUT and DELETE route of the app in colour in the console (PATCH routes are not printed).",
                    fr: "Affiche en couleur dans la console chaque route GET, POST, PUT et DELETE de l'application (les routes PATCH ne sont pas affichées).",
                },
            },
            {
                name: "Express types",
                kind: "type",
                signature: `export type {
    Router, Express, NextFunction, Application, Response, CookieOptions, Errback,
    ErrorRequestHandler, Send, Request, Handler, IRoute, IRouterHandler, IRouterMatcher,
    RouterOptions, MediaType, RequestHandler, Locals, RequestParamHandler
} from "express";`,
                description: {
                    en: "The Express types, re-exported: import them from `opticore-express` rather than from `express`.",
                    fr: "Les types d'Express, réexportés : importez-les depuis `opticore-express` plutôt que depuis `express`.",
                },
            },
            {
                name: "express",
                kind: "const",
                signature: `import express from "opticore-express";
import { express } from "opticore-express";

const express: typeof import("express");`,
                description: {
                    en: "Express 5 itself, as the default export and as a named export.",
                    fr: "Express 5 lui-même, en export par défaut et en export nommé.",
                },
            },
        ],
    },
    {
        name: "opticore-router",
        version: "1.0.27",
        slug: "opticore-router",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/router",
        summary: {
            en: "Builds Express routes as data from context handlers, answers JSON or 204 automatically, protects routes with Passport or an authenticator and produces the feature routes the web server mounts.",
            fr: "Construit les routes Express sous forme de données à partir de handlers de contexte, répond en JSON ou en 204 automatiquement, protège les routes par Passport ou par un authenticator et produit les routes de features montées par le serveur web.",
        },
        install: "npm install opticore-router",
        entries: [
            {
                name: "OpticoreRoutingFactory",
                kind: "class",
                signature: `class OpticoreRoutingFactory {
    static route(arg: IRouteParams): IRouteDefinition;
    static routes(
        controller: any,
        routes: IMultipleRouterConfig<ICustomContext>[],
        authenticator?: TAuthenticatorFunction<ICustomContext>
    ): IMultipleRouteDefinition;
}`,
                description: {
                    en: "`routes()` builds a feature router: each handler receives `{ req, res, next }`; a returned value is sent with `res.json()`, `undefined` gives a 204. A falsy, throwing or rejecting `authenticator` answers 401 for every route of the group. `route()` builds a single route, optionally protected by a Passport `strategy` (required when `middleware` is `true`).",
                    fr: "`routes()` construit un routeur de feature : chaque handler reçoit `{ req, res, next }` ; une valeur renvoyée part avec `res.json()`, `undefined` donne un 204. Un `authenticator` qui renvoie faux, lève ou rejette répond 401 pour toutes les routes du groupe. `route()` construit une route seule, éventuellement protégée par une `strategy` Passport (obligatoire quand `middleware` vaut `true`).",
                },
            },
            {
                name: "OpticoreRouterCollectionRouterFactory",
                kind: "class",
                signature: `class OpticoreRouterCollectionRouterFactory<TContext> {
    constructor(
        controller: any,
        routes: IMultipleRouterConfig<TContext>[],
        authenticator?: TAuthenticatorFunction<TContext>
    );
    addRoutes(routes: IMultipleRouterConfig<TContext>[]): void;
    getRoute(): IMultipleRouteDefinition;
}`,
                description: {
                    en: "The builder behind `OpticoreRoutingFactory.routes()`. `controller` only provides `basePath`, used as the mount path of the returned router.",
                    fr: "Le constructeur derrière `OpticoreRoutingFactory.routes()`. `controller` ne sert qu'à fournir `basePath`, utilisé comme chemin de montage du routeur renvoyé.",
                },
            },
            {
                name: "OpticoreStandaloneRouterFactory",
                kind: "class",
                signature: `class OpticoreStandaloneRouterFactory {
    constructor();
    storeRoute(
        method: TRouteConfigHttpMethod,
        path: string,
        handler: TRouteHandler,
        middleware?: boolean
    ): void;
    getRoute(strategy?: string, options?: IAuthPassportOptions): IRouteDefinition;
}`,
                description: {
                    en: "Collects single routes, then returns them as one router mounted on `/`, the protected ones going through the given Passport strategy.",
                    fr: "Rassemble des routes isolées, puis les renvoie sous forme d'un routeur monté sur `/`, les routes protégées passant par la stratégie Passport donnée.",
                },
            },
            {
                name: "OpticoreRegisterRouter",
                kind: "class",
                signature: `class OpticoreRegisterRouter {
    registered(oPTFeaturesRoutes: TFeatureRoutes[]): TFeatureRoutes[];
}`,
                description: {
                    en: "Gathers every feature router of the application in `src/app/router/register.router.ts`; the result goes to the `routers` key of the web server.",
                    fr: "Regroupe tous les routeurs de features de l'application dans `src/app/router/register.router.ts` ; le résultat va dans la clé `routers` du serveur web.",
                },
            },
            {
                name: "OpticoreAppRouterFactory",
                kind: "class",
                signature: `class OpticoreAppRouterFactory {
    static store(items: { path: string; handler: express.Router }[]): { path: string; handler: express.Router }[];
}`,
                description: {
                    en: "Returns the given `{ path, handler }` routers unchanged.",
                    fr: "Renvoie tels quels les routeurs `{ path, handler }` donnés.",
                },
            },
            {
                name: "ICustomContext",
                kind: "interface",
                signature: `interface ICustomContext {
    req: express.Request;
    res: express.Response;
    next: express.NextFunction;
    session: {
        id: string;
        data: Record<any, unknown>;
    };
    currentLocale: string;
}`,
                description: {
                    en: "The context received by the handlers of `OpticoreRoutingFactory.routes()`. At runtime only `req`, `res` and `next` are provided.",
                    fr: "Le contexte reçu par les handlers d'`OpticoreRoutingFactory.routes()`. À l'exécution, seuls `req`, `res` et `next` sont fournis.",
                },
            },
            {
                name: "IMultipleRouterConfig",
                kind: "interface",
                signature: `interface IMultipleRouterConfig<TContext> {
    path: string;
    method: TRouteConfigHttpMethod;
    middlewares?: any[];
    handler: (context: TContext) => any;
}`,
                description: {
                    en: "One route of a feature router: path, method, optional Express middlewares and the context handler.",
                    fr: "Une route d'un routeur de feature : chemin, méthode, middlewares Express optionnels et handler de contexte.",
                },
            },
            {
                name: "IRouteParams",
                kind: "interface",
                signature: `interface IRouteParams {
    method: TRouteConfigHttpMethod;
    path: string;
    handler: TRouteHandler;
    middleware?: boolean;
    strategy?: string;
    options?: IAuthPassportOptions;
}`,
                description: {
                    en: "The argument of `OpticoreRoutingFactory.route()`. `middleware: true` without `strategy` throws when the route is built.",
                    fr: "L'argument d'`OpticoreRoutingFactory.route()`. `middleware: true` sans `strategy` lève une erreur à la construction de la route.",
                },
            },
            {
                name: "IRoutesParams",
                kind: "interface",
                signature: `interface IRoutesParams {
    controller: any;
    routes: IMultipleRouterConfig<ICustomContext>[];
    authenticator?: TAuthenticatorFunction<ICustomContext>;
}`,
                description: {
                    en: "The arguments of `OpticoreRoutingFactory.routes()` grouped in one object.",
                    fr: "Les arguments d'`OpticoreRoutingFactory.routes()` regroupés dans un objet.",
                },
            },
            {
                name: "ISingleRouterConfig",
                kind: "interface",
                signature: `interface ISingleRouterConfig {
    path: string;
    method: TRouteConfigHttpMethod;
    handler: TRouteHandler;
    middleware?: boolean;
}`,
                description: {
                    en: "A route stored by `OpticoreStandaloneRouterFactory.storeRoute()`.",
                    fr: "Une route enregistrée par `OpticoreStandaloneRouterFactory.storeRoute()`.",
                },
            },
            {
                name: "IRouteDefinition",
                kind: "interface",
                signature: `interface IRouteDefinition {
    path: string;
    handler: express.Router | ((context: ICustomContext) => Promise<any> | any);
}`,
                description: {
                    en: "A route ready to mount: the web server calls `app.use(path, handler)`.",
                    fr: "Une route prête à monter : le serveur web appelle `app.use(path, handler)`.",
                },
            },
            {
                name: "IMultipleRouteDefinition",
                kind: "interface",
                signature: `interface IMultipleRouteDefinition {
    path: string;
    handler: express.Router | ((context: ICustomContext) => Promise<any> | any);
}`,
                description: {
                    en: "The router returned by `OpticoreRoutingFactory.routes()`, mounted on the controller's `basePath`.",
                    fr: "Le routeur renvoyé par `OpticoreRoutingFactory.routes()`, monté sur le `basePath` du contrôleur.",
                },
            },
            {
                name: "IAuthPassportOptions",
                kind: "interface",
                signature: `interface IAuthPassportOptions extends AuthenticateOptions {
    authInfo?: boolean;
    assignProperty?: string;
    failureFlash?: string | boolean;
    failureMessage?: boolean | string;
    failureRedirect?: string;
    failWithError?: boolean;
    keepSessionInfo?: boolean;
    session?: boolean;
    scope?: string | string[];
    successFlash?: string | boolean;
    successMessage?: boolean | string;
    successRedirect?: string;
    successReturnToOrRedirect?: string;
    state?: string;
    pauseStream?: boolean;
    userProperty?: string;
    passReqToCallback?: boolean;
    prompt?: string;
}`,
                description: {
                    en: "The options given to `passport.authenticate()` for protected routes.",
                    fr: "Les options passées à `passport.authenticate()` pour les routes protégées.",
                },
            },
            {
                name: "TFeatureRoutes",
                kind: "type",
                signature: `type TFeatureRoutes = { routes: IRouteDefinition[] | IMultipleRouteDefinition[] };`,
                description: {
                    en: "The routes of one feature, as exported by its `<feature>.router.ts` and registered with `OpticoreRegisterRouter`.",
                    fr: "Les routes d'une feature, telles qu'exportées par son `<feature>.router.ts` et enregistrées avec `OpticoreRegisterRouter`.",
                },
            },
            {
                name: "TAuthenticatorFunction",
                kind: "type",
                signature: `type TAuthenticatorFunction<TContext> = (context: TContext) => boolean | Promise<boolean>;`,
                description: {
                    en: "Decides whether a request may reach the routes of a group; awaited before every handler.",
                    fr: "Décide si une requête peut atteindre les routes d'un groupe ; attendue avant chaque handler.",
                },
            },
            {
                name: "TRouteHandler",
                kind: "type",
                signature: `type TRouteHandler = (req: express.Request, res: express.Response, next: express.NextFunction) => any | Promise<any>;`,
                description: {
                    en: "The handler type of single routes. At runtime `OpticoreRoutingFactory.route()` calls it with one `{ req, res, next }` object.",
                    fr: "Le type de handler des routes isolées. À l'exécution, `OpticoreRoutingFactory.route()` l'appelle avec un seul objet `{ req, res, next }`.",
                },
            },
            {
                name: "TRouteConfigHttpMethod",
                kind: "type",
                signature: `type TRouteConfigHttpMethod = "get" | "post" | "put" | "delete" | "patch" | "options" | "head";`,
                description: {
                    en: "The HTTP methods a route can declare.",
                    fr: "Les méthodes HTTP qu'une route peut déclarer.",
                },
            },
        ],
    },
    {
        name: "opticore-dependency-inject",
        version: "1.0.14",
        slug: "opticore-dependency-inject",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/dependency-injection",
        summary: {
            en: "A small inversion-of-control container with singleton and transient scopes, used by the web server and most OptiCore packages.",
            fr: "Un petit conteneur d'inversion de contrôle avec les scopes singleton et transient, utilisé par le serveur web et la plupart des packages OptiCore.",
        },
        install: "npm install opticore-dependency-inject",
        entries: [
            {
                name: "SContainer",
                kind: "class",
                signature: `class SContainer {
    constructor(localLanguage: any, dependencies?: TDependency[]);
    register<T>(key: TDependencyKey, factory: (container: SContainer) => T, scope?: TScopeConstant): void;
    resolve<T>(key: TDependencyKey): T;
    getService<T>(key: TDependencyKey): T;
    resolveWithDependencies<T>(constructor: new (...args: any[]) => T): T;
    loadServices(): void;
    listDependencies(): TDependencyKey[];
    getServices(): Record<string, any>;
    isRegistered(key: TDependencyKey): boolean;
}`,
                description: {
                    en: "The language comes first, then the dependencies; every singleton is created as soon as the container is built. An unknown key throws `Dependency with key 'X' not found`, a cycle throws `Circular dependency detected`. Keys are compared as strings, so two symbols with the same description collide. `resolveWithDependencies()` needs `reflect-metadata` and `emitDecoratorMetadata`.",
                    fr: "La langue vient d'abord, puis les dépendances ; chaque singleton est créé dès la construction du conteneur. Une clé inconnue lève `Dependency with key 'X' not found`, un cycle lève `Circular dependency detected`. Les clés sont comparées sous forme de chaînes, donc deux symboles de même description entrent en collision. `resolveWithDependencies()` exige `reflect-metadata` et `emitDecoratorMetadata`.",
                },
            },
            {
                name: "IContainerOptions",
                kind: "interface",
                signature: `interface IContainerOptions {
    defaultScope: "singleton" | "transient";
}`,
                description: {
                    en: "Container options: the scope used when a dependency does not set one.",
                    fr: "Options du conteneur : le scope utilisé quand une dépendance n'en précise pas.",
                },
            },
            {
                name: "IDependencyRegistration",
                kind: "interface",
                signature: `interface IDependencyRegistration<T> {
    factory: () => T;
    instance?: T;
    scope: "singleton" | "transient";
}`,
                description: {
                    en: "How the container stores a registration: the factory, the cached singleton instance and the scope.",
                    fr: "La façon dont le conteneur stocke un enregistrement : la factory, l'instance singleton en cache et le scope.",
                },
            },
            {
                name: "TDependency",
                kind: "type",
                signature: `type TDependency = {
    key: string | symbol | Function;
    factory: () => any;
    scope?: TScopeConstant;
};`,
                description: {
                    en: "A provider: its key, the factory that builds it (called with the container) and its scope, `\"singleton\"` by default.",
                    fr: "Un provider : sa clé, la factory qui le construit (appelée avec le conteneur) et son scope, `\"singleton\"` par défaut.",
                },
            },
            {
                name: "TDependencyKey",
                kind: "type",
                signature: `type TDependencyKey = string | symbol | Function;`,
                description: {
                    en: "A dependency key: a string, a symbol or a class (its `name` is used).",
                    fr: "Une clé de dépendance : une chaîne, un symbole ou une classe (son `name` est utilisé).",
                },
            },
            {
                name: "TScopeConstant",
                kind: "type",
                signature: `type TScopeConstant = "singleton" | "transient";`,
                description: {
                    en: "`singleton`: one instance shared by every resolution. `transient`: a new instance on each `resolve()`.",
                    fr: "`singleton` : une seule instance partagée par toutes les résolutions. `transient` : une nouvelle instance à chaque `resolve()`.",
                },
            },
        ],
    },
    {
        name: "opticore-validator",
        version: "1.0.11",
        slug: "opticore-validator",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/validation",
        summary: {
            en: "Declarative schema validation with a list of rules per field and custom messages, an Express `validate()` middleware and a `make:validator` generator.",
            fr: "Validation par schéma déclaratif avec une liste de règles par champ et des messages personnalisés, un middleware Express `validate()` et un générateur `make:validator`.",
        },
        install: "npm install opticore-validator",
        entries: [
            {
                name: "Validator",
                kind: "class",
                signature: `class Validator {
    constructor(schema: ValidationSchemaInterface);
    validate(data: { [key: string]: any }, options?: ValidatorOptionsInterface): ValidationResultInterface;
}`,
                description: {
                    en: "Runs every rule of every field and returns the messages of the failed ones, `{}` when the data is valid. An unknown rule name throws `Validation rule X is not defined.`. Without `skipAbsentOptional`, an absent field fails its rules.",
                    fr: "Exécute toutes les règles de tous les champs et renvoie les messages de celles qui échouent, `{}` si les données sont valides. Un nom de règle inconnu lève `Validation rule X is not defined.`. Sans `skipAbsentOptional`, un champ absent échoue à ses règles.",
                },
            },
            {
                name: "validate",
                kind: "function",
                signature: `function validate(
    schema: ValidationSchemaInterface,
    enums?: EnumWhitelist,
    options?: ValidateOptions
): (req: Request, res: Response, next: NextFunction) => void;`,
                description: {
                    en: "Express middleware validating `req.body` with `skipAbsentOptional: true` and the `enums` whitelist. On failure it answers 400 with `ResponseHandler.error(\"Validation failed\", 400, errors, apiVersion)`.",
                    fr: "Middleware Express qui valide `req.body` avec `skipAbsentOptional: true` et la liste blanche `enums`. En cas d'échec, il répond 400 avec `ResponseHandler.error(\"Validation failed\", 400, errors, apiVersion)`.",
                },
            },
            {
                name: "registerValidatorCommand",
                kind: "function",
                signature: `import { registerValidatorCommand } from "opticore-validator/cli";

function registerValidatorCommand(program: Command): Command;`,
                description: {
                    en: "Adds the `validator` command (with `make:validator`) to your own Commander program; this is how `opticore-cli` embeds it.",
                    fr: "Ajoute la commande `validator` (avec `make:validator`) à votre propre programme Commander ; c'est ainsi qu'`opticore-cli` l'intègre.",
                },
            },
            {
                name: "ValidationRuleInterface",
                kind: "interface",
                signature: `interface ValidationRuleInterface {
    rule: string;
    args?: any[];
    message?: string;
    options?: any;
}

type ValidationRule = ValidationRuleInterface;`,
                description: {
                    en: "One rule of a field: its name (`required`, `email`, `minLength`, `enum`, `matches`...), the arguments passed after the value and an optional custom message. `options` is not used.",
                    fr: "Une règle d'un champ : son nom (`required`, `email`, `minLength`, `enum`, `matches`...), les arguments passés après la valeur et un message personnalisé optionnel. `options` n'est pas utilisé.",
                },
            },
            {
                name: "ValidationSchemaInterface",
                kind: "interface",
                signature: `interface ValidationSchemaInterface {
    [field: string]: ValidationRuleInterface[];
}

type ValidationSchema = ValidationSchemaInterface;`,
                description: {
                    en: "A schema: the rules of each top-level field. Nested paths and array elements are not validated.",
                    fr: "Un schéma : les règles de chaque champ de premier niveau. Les chemins imbriqués et les éléments de tableaux ne sont pas validés.",
                },
            },
            {
                name: "ValidationResultInterface",
                kind: "interface",
                signature: `interface ValidationResultInterface {
    [field: string]: string[];
}`,
                description: {
                    en: "The error messages of each invalid field.",
                    fr: "Les messages d'erreur de chaque champ invalide.",
                },
            },
            {
                name: "ValidatorOptionsInterface",
                kind: "interface",
                signature: `interface ValidatorOptionsInterface {
    skipAbsentOptional?: boolean;
}`,
                description: {
                    en: "`skipAbsentOptional`: an absent field is only checked when it has a `required` rule.",
                    fr: "`skipAbsentOptional` : un champ absent n'est vérifié que s'il a une règle `required`.",
                },
            },
            {
                name: "ValidateOptions",
                kind: "interface",
                signature: `interface ValidateOptions {
    apiVersion?: string;
    onValidationFailed?: (context: { method: string; url: string; errors: ValidationResultInterface }) => void;
}`,
                description: {
                    en: "Options of `validate()`: the `apiVersion` written in the error envelope and a callback called on every refused request.",
                    fr: "Options de `validate()` : l'`apiVersion` écrite dans l'enveloppe d'erreur et un callback appelé à chaque requête refusée.",
                },
            },
            {
                name: "EnumWhitelist",
                kind: "type",
                signature: `type EnumWhitelist = Record<string, readonly string[]>;`,
                description: {
                    en: "The allowed values of fields checked by `validate()`; a refused value gives `Field f must be one of: a, b.`.",
                    fr: "Les valeurs autorisées des champs vérifiés par `validate()` ; une valeur refusée donne `Field f must be one of: a, b.`.",
                },
            },
            {
                name: "opticore-validator make:validator",
                kind: "cli",
                signature: `npx opticore-validator make:validator
npx opticore-validator generate
npx opticore-validator mv
opticore validator make:validator`,
                description: {
                    en: "Asks for an existing feature under `src/features`, then writes `src/features/<feature>/application/validators/<name>.validator.ts` exporting a `ValidationSchema`.",
                    fr: "Demande une feature existante sous `src/features`, puis écrit `src/features/<feature>/application/validators/<name>.validator.ts` qui exporte un `ValidationSchema`.",
                },
            },
        ],
    },
    {
        name: "opticore-http-response",
        version: "1.0.14",
        slug: "opticore-http-response",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/errors",
        summary: {
            en: "The response and error contract of OptiCoreJS APIs: JSON envelopes, an HTTP exception, an error handler and the full enum of HTTP status codes.",
            fr: "Le contrat de réponse et d'erreur des API OptiCoreJS : enveloppes JSON, exception HTTP, gestionnaire d'erreurs et enum complète des codes HTTP.",
        },
        install: "npm install opticore-http-response",
        entries: [
            {
                name: "ResponseHandler",
                kind: "class",
                signature: `class ResponseHandler {
    static success<T>(
        data: T,
        message?: string | any,
        statusCode?: number,
        apiVersion?: any
    ): IResponseHandlerSuccessData;
    static error(
        message: string | any,
        statusCode?: number,
        errors?: any,
        apiVersion?: any
    ): { status: string; message: any; statusCode: number; errors: any; apiVersion: any };
}`,
                description: {
                    en: "Builds the standard envelopes `{ status: \"success\", message, statusCode, data, apiVersion }` and `{ status: \"error\", message, statusCode, errors, apiVersion }`. Defaults: `\"Success\"` / 200 and 400. It only builds an object: set the HTTP status yourself with `res.status()`.",
                    fr: "Construit les enveloppes standard `{ status: \"success\", message, statusCode, data, apiVersion }` et `{ status: \"error\", message, statusCode, errors, apiVersion }`. Par défaut : `\"Success\"` / 200 et 400. Il ne fait que construire un objet : fixez le code HTTP vous-même avec `res.status()`.",
                },
            },
            {
                name: "HttpExceptionService",
                kind: "class",
                signature: `class HttpExceptionService extends Error {
    statusCode: number;
    errors?: any;
    constructor(message: string, statusCode: number, errors?: any);
}`,
                description: {
                    en: "An error carrying an HTTP status and details. `errorHandler` answers with its message, status and `errors` when the status is an integer between 400 and 599.",
                    fr: "Une erreur qui porte un code HTTP et des détails. `errorHandler` répond avec son message, son code et ses `errors` quand le code est un entier entre 400 et 599.",
                },
            },
            {
                name: "errorHandler",
                kind: "function",
                signature: `const errorHandler: (params: IErrorHandler) => Response;`,
                description: {
                    en: "Turns an error into a JSON answer: an `HttpExceptionService` keeps its status, anything else becomes a 500 `Internal Server Error` without details. It takes one object, so wrap it: `app.use((err, req, res, next) => errorHandler({ err, req, res, next }))`.",
                    fr: "Transforme une erreur en réponse JSON : une `HttpExceptionService` garde son code, tout le reste devient un 500 `Internal Server Error` sans détail. Il prend un seul objet, il faut donc l'envelopper : `app.use((err, req, res, next) => errorHandler({ err, req, res, next }))`.",
                },
            },
            {
                name: "statusForErrorCode",
                kind: "function",
                signature: `function statusForErrorCode(code: unknown, fallback?: HttpStatusCode): HttpStatusCode;`,
                description: {
                    en: "Maps a domain error code of `ErrorCodeStatusConstant` to its HTTP status; any other value gives `fallback`, 400 by default.",
                    fr: "Associe un code d'erreur métier d'`ErrorCodeStatusConstant` à son code HTTP ; toute autre valeur donne `fallback`, 400 par défaut.",
                },
            },
            {
                name: "IResponseHandlerSuccessData",
                kind: "interface",
                signature: `interface IResponseHandlerSuccessData {
    status: string;
    message: any;
    statusCode: number;
    data: any;
    apiVersion: any;
}`,
                description: {
                    en: "The success envelope returned by `ResponseHandler.success()`.",
                    fr: "L'enveloppe de succès renvoyée par `ResponseHandler.success()`.",
                },
            },
            {
                name: "IErrorHandler",
                kind: "interface",
                signature: `interface IErrorHandler {
    err: any;
    req: Request;
    res: Response;
    next: NextFunction;
}`,
                description: {
                    en: "The single argument of `errorHandler`.",
                    fr: "L'argument unique d'`errorHandler`.",
                },
            },
            {
                name: "TErrorHandler",
                kind: "type",
                signature: `type TErrorHandler = Response<any, Record<string, any>>;`,
                description: {
                    en: "What `errorHandler` returns: the Express response.",
                    fr: "Ce que renvoie `errorHandler` : la réponse Express.",
                },
            },
            {
                name: "TErrorHandlerReturn",
                kind: "type",
                signature: `type TErrorHandlerReturn<T extends IErrorHandler> = (params: T) => TErrorHandler;`,
                description: {
                    en: "The function type of `errorHandler`.",
                    fr: "Le type de fonction d'`errorHandler`.",
                },
            },
            {
                name: "TErrorCode",
                kind: "type",
                signature: `type TErrorCode = keyof typeof ErrorCodeStatusConstant;`,
                description: {
                    en: "A domain error code known by `statusForErrorCode()`.",
                    fr: "Un code d'erreur métier connu de `statusForErrorCode()`.",
                },
            },
            {
                name: "ErrorCodeStatusConstant",
                kind: "const",
                signature: `const ErrorCodeStatusConstant: {
    readonly INVALID_CREDENTIALS: HttpStatusCode.UNAUTHORIZED;
    readonly INVALID_REFRESH_TOKEN: HttpStatusCode.UNAUTHORIZED;
    readonly REFRESH_TOKEN_REUSED: HttpStatusCode.UNAUTHORIZED;
    readonly SOCIAL_AUTH_FAILED: HttpStatusCode.UNAUTHORIZED;
    readonly UNAUTHORIZED: HttpStatusCode.UNAUTHORIZED;
    readonly ACCOUNT_BANNED: HttpStatusCode.FORBIDDEN;
    readonly ACCOUNT_INACTIVE: HttpStatusCode.FORBIDDEN;
    readonly FORBIDDEN: HttpStatusCode.FORBIDDEN;
    readonly SOCIAL_EMAIL_CONFLICT: HttpStatusCode.CONFLICT;
};`,
                description: {
                    en: "The authentication error codes and their HTTP status: 401, 403 and 409.",
                    fr: "Les codes d'erreur d'authentification et leur code HTTP : 401, 403 et 409.",
                },
            },
            {
                name: "HttpStatusCode",
                kind: "enum",
                signature: `enum HttpStatusCode {
    CONTINUE = 100,
    SWITCHING_PROTOCOLS = 101,
    PROCESSING = 102,
    OK = 200,
    CREATED = 201,
    ACCEPTED = 202,
    NON_AUTHORITATIVE_INFORMATION = 203,
    NO_CONTENT = 204,
    RESET_CONTENT = 205,
    PARTIAL_CONTENT = 206,
    MULTI_STATUS = 207,
    ALREADY_REPORTED = 208,
    IM_USED = 226,
    MULTIPLE_CHOICES = 300,
    MOVED_PERMANENTLY = 301,
    FOUND = 302,
    SEE_OTHER = 303,
    NOT_MODIFIED = 304,
    USE_PROXY = 305,
    SWITCH_PROXY = 306,
    TEMPORARY_REDIRECT = 307,
    PERMANENT_REDIRECT = 308,
    BAD_REQUEST = 400,
    UNAUTHORIZED = 401,
    PAYMENT_REQUIRED = 402,
    FORBIDDEN = 403,
    NOT_FOUND = 404,
    METHOD_NOT_ALLOWED = 405,
    NOT_ACCEPTABLE = 406,
    PROXY_AUTHENTICATION_REQUIRED = 407,
    REQUEST_TIMEOUT = 408,
    CONFLICT = 409,
    GONE = 410,
    LENGTH_REQUIRED = 411,
    PRECONDITION_FAILED = 412,
    PAYLOAD_TOO_LARGE = 413,
    URI_TOO_LONG = 414,
    UNSUPPORTED_MEDIA_TYPE = 415,
    RANGE_NOT_SATISFIABLE = 416,
    EXPECTATION_FAILED = 417,
    I_AM_A_TEAPOT = 418,
    MISDIRECTED_REQUEST = 421,
    UNPROCESSABLE_ENTITY = 422,
    LOCKED = 423,
    FAILED_DEPENDENCY = 424,
    UPGRADE_REQUIRED = 426,
    PRECONDITION_REQUIRED = 428,
    TOO_MANY_REQUESTS = 429,
    REQUEST_HEADER_FIELDS_TOO_LARGE = 431,
    UNAVAILABLE_FOR_LEGAL_REASONS = 451,
    INTERNAL_SERVER_ERROR = 500,
    NOT_IMPLEMENTED = 501,
    BAD_GATEWAY = 502,
    SERVICE_UNAVAILABLE = 503,
    GATEWAY_TIMEOUT = 504,
    HTTP_VERSION_NOT_SUPPORTED = 505,
    VARIANT_ALSO_NEGOTIATES = 506,
    INSUFFICIENT_STORAGE = 507,
    LOOP_DETECTED = 508,
    NOT_EXTENDED = 510,
    NETWORK_AUTHENTICATION_REQUIRED = 511
}`,
                description: {
                    en: "Every HTTP status code, from 100 to 511, to avoid magic numbers in controllers.",
                    fr: "Tous les codes de statut HTTP, de 100 à 511, pour éviter les nombres magiques dans les contrôleurs.",
                },
            },
        ],
    },
    {
        name: "opticore-catch-exception-error",
        version: "1.0.35",
        slug: "opticore-catch-exception-error",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/errors",
        summary: {
            en: "Translated (en / fr) logging of Node process events, server events and error families, plus an Express error handler that never leaks details to the client.",
            fr: "Journalisation traduite (en / fr) des événements du processus Node, des événements serveur et des familles d'erreurs, avec un gestionnaire d'erreurs Express qui ne divulgue jamais de détail au client.",
        },
        install: "npm install opticore-catch-exception-error",
        entries: [
            {
                name: "ServerListenEventError",
                kind: "class",
                signature: `class ServerListenEventError {
    constructor(defaultLocalLang: string);
    hostPortUndefined(appPort: any): void;
    hostUndefined(appHost: string): void;
    portUndefined(): void;
    onEventError(err: Error): void;
    listenerError(error: Error): void;
    processBeforeExit(code: number): void;
    processDisconnected(): void;
    exited(code: number): void;
    promiseRejectionHandled(promise: Promise<any>): void;
    uncaughtException(error: any): void;
    uncaughtExceptionMonitor(error: any): void;
    unhandledRejection(reason: any, promise: Promise<any>): void;
    warning(warning: any): void;
    message(message: any): void;
    multipleResolves(type: string, promise: Promise<any>, reason: any): void;
    workerCreated(worker: Worker): void;
    workerError(threadId: number, error: Error): void;
    workerExited(threadId: number, code: number): void;
    workerMessage(value: any, source: number): void;
    sighupSignalReceived(signal: NodeJS.Signals): void;
    sigquitSignalReceived(signal: NodeJS.Signals): void;
    sigusr2SignalReceived(signal: NodeJS.Signals): void;
    sigbreakSignalReceived(signal: NodeJS.Signals): void;
    resourceLimitSignalReceived(signal: NodeJS.Signals): void;
    processInterrupted(): void;
    sigtermSignalReceived(signal: any): void;
    serverClosing(): void;
    dropNewConnection(): void;
    expressErrorHandlingMiddleware(
        errorEmitter: EventEmitter,
        err: Error,
        req: Request,
        res: Response,
        next: NextFunction
    ): void;
}`,
                description: {
                    en: "Listeners for process, signal, worker and server events, never throwing whatever they receive. `uncaughtException` logs without exiting; signal listeners log then exit (code `128 + n` for SIGXCPU / SIGXFSZ). The Express handler keeps a 4xx `status` / `statusCode`, answers any other error with a fixed 500 text and calls `next(err)` when headers are already sent.",
                    fr: "Écouteurs pour les événements du processus, les signaux, les workers et le serveur, qui ne lèvent jamais d'exception quoi qu'ils reçoivent. `uncaughtException` journalise sans quitter ; les écouteurs de signaux journalisent puis quittent (code `128 + n` pour SIGXCPU / SIGXFSZ). Le gestionnaire Express garde un `status` / `statusCode` 4xx, répond à toute autre erreur par un texte 500 fixe et appelle `next(err)` si les en-têtes sont déjà envoyés.",
                },
            },
            {
                name: "StackTraceError",
                kind: "class",
                signature: `class StackTraceError extends Error {
    readonly name: string;
    readonly httpCode: HttpStatusCode | any;
    readonly isOperational: boolean;
    constructor(props: string | undefined, name: string, httpCode: HttpStatusCode | any, isOperational: boolean);
}`,
                description: {
                    en: "An error with a name, an HTTP code and an `isOperational` flag telling expected errors (bad input, missing config) from programming errors.",
                    fr: "Une erreur avec un nom, un code HTTP et un indicateur `isOperational` qui distingue les erreurs attendues (entrée invalide, configuration manquante) des erreurs de programmation.",
                },
            },
            {
                name: "JavaScriptErrors",
                kind: "class",
                signature: `class JavaScriptErrors {
    constructor(defaultLocalLang: string);
    allError(error: any): void;
    evalError(error: any): void;
    rangeError(error: any): void;
    referenceError(error: any): void;
    syntaxError(error: any): void;
    typeError(error: any): void;
    uRIError(error: any): void;
}`,
                description: {
                    en: "Logs the standard JavaScript errors with a translated title.",
                    fr: "Journalise les erreurs JavaScript standard avec un titre traduit.",
                },
            },
            {
                name: "AssertionErrors",
                kind: "class",
                signature: `class AssertionErrors {
    constructor(defaultLocalLang: string);
    assertionError(error: any): void;
    allError(error: any): void;
    evalError(error: any): void;
    rangeError(error: any): void;
    referenceError(error: any): void;
    syntaxError(error: any): void;
    typeError(error: any): void;
    uRIError(error: any): void;
}`,
                description: {
                    en: "Logs `AssertionError`s, plus the same JavaScript error families as `JavaScriptErrors`.",
                    fr: "Journalise les `AssertionError`, ainsi que les mêmes familles d'erreurs JavaScript que `JavaScriptErrors`.",
                },
            },
            {
                name: "SystemErrors",
                kind: "class",
                signature: `class SystemErrors {
    constructor(defaultLocalLang: string);
    eAcces(error: any): void;
    eAddrInUse(error: any): void;
    eConnRefused(error: any): void;
    eConnReset(error: any): void;
    eExist(error: any): void;
    eIsDir(error: any): void;
    eMFile(error: any): void;
    eNoEnt(error: any): void;
    eNotDir(error: any): void;
    eNotEmpty(error: any): void;
    ePerm(error: any): void;
    ePipe(error: any): void;
    eTimedOut(error: any): void;
}`,
                description: {
                    en: "Logs the system errors of Node (`EACCES`, `EADDRINUSE`, `ECONNREFUSED`, `ENOENT`...) with a translated explanation.",
                    fr: "Journalise les erreurs système de Node (`EACCES`, `EADDRINUSE`, `ECONNREFUSED`, `ENOENT`...) avec une explication traduite.",
                },
            },
            {
                name: "OpenSSLErrors",
                kind: "class",
                signature: `class OpenSSLErrors {
    constructor(defaultLocalLang: string);
    errOsSLEvpUnsupported(error: any): void;
    errOsSLBadDecrypt(error: any): void;
    errOsSLWrongFinalBlockLength(error: any): void;
}`,
                description: {
                    en: "Logs the OpenSSL errors raised by `crypto` (unsupported algorithm, bad decrypt, wrong final block length).",
                    fr: "Journalise les erreurs OpenSSL levées par `crypto` (algorithme non pris en charge, déchiffrement impossible, mauvaise longueur de bloc final).",
                },
            },
            {
                name: "InternalErrors",
                kind: "class",
                signature: `class InternalErrors {
    constructor(defaultLocalLang: string);
    errInvalidArgType(error: any): void;
    errInvalidCallback(error: any): void;
    errHttpHeadersSent(error: any): void;
    errStreamDestroyed(error: any): void;
    errTlsCertAltNameInvalid(error: any): void;
    errUnsupportedEsmUrlScheme(error: any): void;
}`,
                description: {
                    en: "Logs common internal `ERR_*` errors of Node, such as headers sent twice or a destroyed stream.",
                    fr: "Journalise des erreurs internes `ERR_*` courantes de Node, comme des en-têtes envoyés deux fois ou un flux détruit.",
                },
            },
            {
                name: "CEvent",
                kind: "const",
                signature: `const CEvent: {
    beforeExit: "beforeExit";
    disconnect: "disconnect";
    exit: "exit";
    rejectionHandled: "rejectionHandled";
    uncaughtException: "uncaughtException";
    uncaughtExceptionMonitor: "uncaughtExceptionMonitor";
    unhandledRejection: "unhandledRejection";
    warning: "warning";
    message: "message";
    multipleResolves: "multipleResolves";
    worker: "worker";
    workerMessage: "workerMessage";
    sigint: "SIGINT";
    sigterm: "SIGTERM";
    sighup: "SIGHUP";
    sigquit: "SIGQUIT";
    sigusr2: "SIGUSR2";
    sigbreak: "SIGBREAK";
    sigxcpu: "SIGXCPU";
    sigxfsz: "SIGXFSZ";
};`,
                description: {
                    en: "The names of the process events and signals, to pass to `process.on()`.",
                    fr: "Les noms des événements du processus et des signaux, à passer à `process.on()`.",
                },
            },
            {
                name: "CEventNameError",
                kind: "const",
                signature: `const CEventNameError: {
    error: "error";
    listening: "listening";
    close: "close";
    connection: "connection";
    drop: "drop";
    request: "request";
};`,
                description: {
                    en: "The names of the `http.Server` events.",
                    fr: "Les noms des événements du `http.Server`.",
                },
            },
            {
                name: "CErrorName",
                kind: "const",
                signature: `const CErrorName: {
    assertionError: "AssertionError";
    beforeExit: "beforeExit";
    eacces: "EACCES";
    eaddrinuse: "EADDRINUSE";
    econnrefused: "ECONNREFUSED";
    econnreset: "ECONNRESET";
    eexist: "EEXIST";
    error: "Error";
    eisdir: "EISDIR";
    emfile: "EMFILE";
    enoent: "ENOENT";
    enotdir: "ENOTDIR";
    enotEmpty: "ENOTEMPTY";
    eperm: "EPERM";
    epipe: "EPIPE";
    etimedout: "ETIMEDOUT";
    evalError: "EvalError";
    errOsslEvpUnsupported: "ERR_OSSL_EVP_UNSUPPORTED";
    errOsslBadDecrypt: "ERR_OSSL_BAD_DECRYPT";
    errOsslWrongFinalBlockLength: "ERR_OSSL_WRONG_FINAL_BLOCK_LENGTH";
    errInvalidArgType: "ERR_INVALID_ARG_TYPE";
    errInvalidCallback: "ERR_INVALID_CALLBACK";
    errHttpHeadersSent: "ERR_HTTP_HEADERS_SENT";
    errStreamDestroyed: "ERR_STREAM_DESTROYED";
    errTlsCertAltnameInvalid: "ERR_TLS_CERT_ALTNAME_INVALID";
    errUnsupportedEsmUrlScheme: "ERR_UNSUPPORTED_ESM_URL_SCHEME";
    exit: "exit";
    generalError: "GeneralError";
    openSSLError: "OpenSSLError";
    rangeError: "RangeError";
    referenceError: "ReferenceError";
    systemError: "SystemError";
    syntaxError: "SyntaxError";
    typeError: "TypeError";
    uriError: "URIError";
    uncaughtException: "uncaughtException";
    unhandledRejection: "unhandledRejection";
    transformError: "TransformError";
};`,
                description: {
                    en: "Error names and system codes, handy to route an error to the right logging class (`error.code === CErrorName.eaddrinuse`).",
                    fr: "Noms d'erreurs et codes système, pratiques pour diriger une erreur vers la bonne classe de journalisation (`error.code === CErrorName.eaddrinuse`).",
                },
            },
            {
                name: "CCodeError",
                kind: "const",
                signature: `const CCodeError: {
    [code: string]: string;
};`,
                description: {
                    en: "The 407 error codes of Node.js, each mapped to itself (`ABORT_ERR`, `ERR_INVALID_ARG_TYPE`, `ERR_HTTP_HEADERS_SENT`, `ERR_MODULE_NOT_FOUND`, the TLS certificate codes...), to compare `error.code` without typos.",
                    fr: "Les 407 codes d'erreur de Node.js, chacun associé à lui-même (`ABORT_ERR`, `ERR_INVALID_ARG_TYPE`, `ERR_HTTP_HEADERS_SENT`, `ERR_MODULE_NOT_FOUND`, les codes de certificats TLS...), pour comparer `error.code` sans faute de frappe.",
                },
            },
        ],
    },
];
