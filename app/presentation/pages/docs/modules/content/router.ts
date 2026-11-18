import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-router opticore-express`;

const featureRouter = `// src/features/users/infrastructure/routes/users.router.handler.ts
import {
    ICustomContext,
    IMultipleRouteDefinition,
    OpticoreRoutingFactory,
} from "opticore-router";
import { UsersController } from "../adapters/controllers/users.controller";

export const UsersHandlerRouter = (): IMultipleRouteDefinition =>
    OpticoreRoutingFactory.routes(
        { basePath: "/api/v1/users" },
        [
            {
                path: "/",
                method: "get",
                handler: async (ctx: ICustomContext) => await UsersController.findAll(ctx.req, ctx.res),
            },
            {
                path: "/:id",
                method: "get",
                handler: async ({ req, res }: ICustomContext) => await UsersController.findById(req, res),
            },
            {
                path: "/:id",
                method: "delete",
                middlewares: [],
                handler: async ({ req }: ICustomContext) => ({ deleted: req.params.id }),
            },
        ]
    );`;

const featureRouterIndex = `// src/features/users/infrastructure/routes/users.router.ts
import { TFeatureRoutes } from "opticore-router";
import { UsersHandlerRouter } from "./users.router.handler";

export const UsersRouter: TFeatureRoutes = { routes: [UsersHandlerRouter()] };`;

const registerRouter = `// src/app/router/register.router.ts
import { OpticoreRegisterRouter } from "opticore-router";
import { UsersRouter } from "../../features/users/infrastructure/routes/users.router";
import { OrdersRouter } from "../../features/orders/infrastructure/routes/orders.router";

export const registerRouter = () =>
    new OpticoreRegisterRouter().registered([
        UsersRouter,
        OrdersRouter,
    ]);`;

const returnValues = `import { ICustomContext, OpticoreRoutingFactory } from "opticore-router";

OpticoreRoutingFactory.routes({ basePath: "/api/v1/ping" }, [
    // a value → res.json(value) with HTTP 200
    { path: "/", method: "get", handler: () => ({ msg: "pong" }) },

    // undefined → 204 No Content
    { path: "/", method: "delete", handler: async () => undefined },

    // a thrown error → next(err) → the global error handler
    {
        path: "/boom",
        method: "get",
        handler: () => {
            throw new Error("Something went wrong");
        },
    },
]);`;

const statusExplicit = `import { HttpStatusCode, ResponseHandler } from "opticore-http-response";
import { ICustomContext } from "opticore-router";

export const createUser = async ({ req, res }: ICustomContext) => {
    const user = await createUserUseCase.execute(req.body);

    // ResponseHandler only builds the JSON envelope: set the real HTTP status yourself
    res.status(HttpStatusCode.CREATED);
    return ResponseHandler.success(user, "User created", HttpStatusCode.CREATED);
};`;

const authenticator = `import { ICustomContext, OpticoreRoutingFactory } from "opticore-router";

export const AdminRouter = () =>
    OpticoreRoutingFactory.routes(
        { basePath: "/api/v1/admin" },
        [
            { path: "/stats", method: "get", handler: async () => await statsUseCase.execute() },
            { path: "/cache", method: "delete", handler: async () => await cache.clear() },
        ],
        // Applied to every route of the group.
        // false, an exception or a rejected promise → 401 "Authentication failed"
        async ({ req }: ICustomContext) =>
            req.headers.authorization === \`Bearer \${process.env.ADMIN_TOKEN}\`
    );`;

const passportRoute = `import { express } from "opticore-express";
import { OpticoreRoutingFactory } from "opticore-router";

const app = express();

const ping = OpticoreRoutingFactory.route({
    method: "get",
    path: "/ping",
    handler: () => ({ msg: "pong" }),
});

const removeAd = OpticoreRoutingFactory.route({
    method: "delete",
    path: "/ads/:id",
    handler: () => undefined,      // → 204
    middleware: true,              // protect the route...
    strategy: "jwt",               // ...with a registered Passport strategy (required!)
    options: { session: false },   // passport.authenticate() options
});

app.use(ping.path, ping.handler as express.Router);
app.use(removeAd.path, removeAd.handler as express.Router);`;

const standalone = `import { OpticoreStandaloneRouterFactory } from "opticore-router";

const factory = new OpticoreStandaloneRouterFactory();
factory.storeRoute("get", "/health", () => ({ status: "ok" }));
factory.storeRoute("get", "/metrics", () => metricsService.snapshot(), true);   // protected

// { path: "/", handler: Router }
export const HealthRouter = { routes: [factory.getRoute("jwt", { session: false })] };`;

export const routerDoc: ModuleDocI18n = {
    en: {
        title: "Routing",
        lede:
            "`opticore-router` turns your controllers into Express routes described as plain data. Handlers receive a context " +
            "object, their return value becomes the response, and route groups can be protected by an authenticator or a Passport strategy.",
        packages: ["opticore-router"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A feature exposes its routes as a `TFeatureRoutes` object (`{ routes: [...] }`). The web application collects " +
                            "these objects and mounts each one with `app.use(route.path, route.handler)`. You never touch the Express `Router` directly: " +
                            "you describe paths, methods and handlers, and the factory builds the router for you.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`OpticoreRoutingFactory.routes(controller, routes, authenticator?)` — a group of routes sharing a `basePath` (the most common API).",
                            "`OpticoreRoutingFactory.route(params)` — a single route, optionally protected by a Passport strategy.",
                            "`OpticoreStandaloneRouterFactory` — store routes one by one, then build a router.",
                            "`OpticoreRegisterRouter` — lists every feature router of the application.",
                        ],
                    },
                ],
            },
            {
                id: "feature-router",
                title: "Defining a feature router",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "This is the pattern generated by the CLI for every feature: a **router handler** that declares the routes, and a **router** that wraps it in a `TFeatureRoutes` object.",
                    },
                    {
                        kind: "code",
                        tabs: ["users.router.handler.ts", "users.router.ts"],
                        codes: [featureRouter, featureRouterIndex],
                    },
                    {
                        kind: "list",
                        items: [
                            "The first argument only provides the `basePath` (`{ basePath: \"/api/v1/users\" }` or a controller class with a static `basePath`).",
                            "Each route is `{ path, method, handler, middlewares? }`; `method` is one of `get`, `post`, `put`, `patch`, `delete`, `options`, `head`.",
                            "`middlewares` are regular Express middlewares executed before the handler (validation, rate limiting...).",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "the `ICustomContext` type declares `session` and `currentLocale`, but at runtime the handler only receives `{ req, res, next }`. Read the session or the locale from `req`.",
                    },
                ],
            },
            {
                id: "responses",
                title: "Handler return values",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A handler doesn't have to call `res.json()`: whatever it returns is sent for you. If the handler already sent the response itself, nothing more is sent.",
                    },
                    { kind: "code", tabs: ["ping.router.ts"], codes: [returnValues] },
                    {
                        kind: "list",
                        items: [
                            "A value → `res.json(value)`.",
                            "`undefined` → `204 No Content`.",
                            "A thrown error or rejected promise → `next(err)`, handled by the global error handler (see Responses & errors).",
                        ],
                    },
                ],
            },
            {
                id: "status-codes",
                title: "Setting the HTTP status",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The router answers with `res.json(result)`, so the HTTP status is **200 by default**, even if the returned envelope contains another `statusCode`. " +
                            "Set the real status with `res.status()` before returning:",
                    },
                    { kind: "code", tabs: ["users.handlers.ts"], codes: [statusExplicit] },
                ],
            },
            {
                id: "authenticator",
                title: "Protecting a group with an authenticator",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The third argument of `routes()` is a function `(ctx) => boolean | Promise<boolean>` run before **every** route of the group. " +
                            "Returning `false`, throwing or rejecting answers `401 \"Authentication failed\"`.",
                    },
                    { kind: "code", tabs: ["admin.router.handler.ts"], codes: [authenticator] },
                    {
                        kind: "callout",
                        title: "Tip:",
                        text:
                            "put routes with different access rules in different groups: one public group, one group protected by the authenticator.",
                    },
                ],
            },
            {
                id: "passport",
                title: "Single routes & Passport strategies",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`OpticoreRoutingFactory.route()` builds one route. Set `middleware: true` to protect it with `passport.authenticate(strategy, options)`.",
                    },
                    { kind: "code", tabs: ["ads.routes.ts"], codes: [passportRoute] },
                    {
                        kind: "callout",
                        title: "Note:",
                        text:
                            "`middleware: true` without a `strategy` throws as soon as the route is built. The strategy (`jwt`, `local`...) must be registered with Passport beforehand.",
                    },
                    {
                        kind: "p",
                        text: "To store routes one by one, use `OpticoreStandaloneRouterFactory`:",
                    },
                    { kind: "code", tabs: ["health.router.ts"], codes: [standalone] },
                ],
            },
            {
                id: "registering",
                title: "Registering the routers",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "All feature routers are listed in `src/app/router/register.router.ts`. The feature generator adds each new router to this list automatically. " +
                            "The result is passed to the `routers` key of `bootstrapWebServer()` (see Web application).",
                    },
                    { kind: "code", tabs: ["register.router.ts"], codes: [registerRouter] },
                ],
            },
        ],
    },
    fr: {
        title: "Routage",
        lede:
            "`opticore-router` transforme vos contrôleurs en routes Express décrites comme de simples données. Les handlers reçoivent un objet " +
            "de contexte, leur valeur de retour devient la réponse, et un groupe de routes peut être protégé par un authenticator ou une stratégie Passport.",
        packages: ["opticore-router"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Une feature expose ses routes sous la forme d'un objet `TFeatureRoutes` (`{ routes: [...] }`). L'application web rassemble " +
                            "ces objets et monte chacun d'eux avec `app.use(route.path, route.handler)`. Vous ne manipulez jamais directement le `Router` d'Express : " +
                            "vous décrivez les chemins, les méthodes et les handlers, et la factory construit le routeur pour vous.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`OpticoreRoutingFactory.routes(controller, routes, authenticator?)` — un groupe de routes partageant un `basePath` (l'API la plus courante).",
                            "`OpticoreRoutingFactory.route(params)` — une route unique, éventuellement protégée par une stratégie Passport.",
                            "`OpticoreStandaloneRouterFactory` — enregistre les routes une par une, puis construit un routeur.",
                            "`OpticoreRegisterRouter` — liste tous les routeurs de features de l'application.",
                        ],
                    },
                ],
            },
            {
                id: "feature-router",
                title: "Définir le routeur d'une feature",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "C'est le modèle généré par la CLI pour chaque feature : un **router handler** qui déclare les routes, et un **router** qui l'enveloppe dans un objet `TFeatureRoutes`.",
                    },
                    {
                        kind: "code",
                        tabs: ["users.router.handler.ts", "users.router.ts"],
                        codes: [featureRouter, featureRouterIndex],
                    },
                    {
                        kind: "list",
                        items: [
                            "Le premier argument sert uniquement à fournir le `basePath` (`{ basePath: \"/api/v1/users\" }` ou une classe de contrôleur avec un `basePath` statique).",
                            "Chaque route est un objet `{ path, method, handler, middlewares? }` ; `method` vaut `get`, `post`, `put`, `patch`, `delete`, `options` ou `head`.",
                            "`middlewares` sont des middlewares Express classiques exécutés avant le handler (validation, limitation de débit...).",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "le type `ICustomContext` déclare `session` et `currentLocale`, mais à l'exécution le handler reçoit uniquement `{ req, res, next }`. Lisez la session ou la langue depuis `req`.",
                    },
                ],
            },
            {
                id: "responses",
                title: "Valeur de retour des handlers",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un handler n'a pas besoin d'appeler `res.json()` : ce qu'il renvoie est envoyé pour lui. Si le handler a déjà envoyé la réponse lui-même, rien d'autre n'est envoyé.",
                    },
                    { kind: "code", tabs: ["ping.router.ts"], codes: [returnValues] },
                    {
                        kind: "list",
                        items: [
                            "Une valeur → `res.json(valeur)`.",
                            "`undefined` → `204 No Content`.",
                            "Une erreur levée ou une promesse rejetée → `next(err)`, traitée par le gestionnaire d'erreurs global (voir Réponses & erreurs).",
                        ],
                    },
                ],
            },
            {
                id: "status-codes",
                title: "Fixer le code HTTP",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le routeur répond avec `res.json(result)` : le code HTTP vaut donc **200 par défaut**, même si l'enveloppe renvoyée contient un autre `statusCode`. " +
                            "Fixez le vrai code avec `res.status()` avant de renvoyer la valeur :",
                    },
                    { kind: "code", tabs: ["users.handlers.ts"], codes: [statusExplicit] },
                ],
            },
            {
                id: "authenticator",
                title: "Protéger un groupe avec un authenticator",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le troisième argument de `routes()` est une fonction `(ctx) => boolean | Promise<boolean>` exécutée avant **chaque** route du groupe. " +
                            "Renvoyer `false`, lever une erreur ou rejeter la promesse répond `401 \"Authentication failed\"`.",
                    },
                    { kind: "code", tabs: ["admin.router.handler.ts"], codes: [authenticator] },
                    {
                        kind: "callout",
                        title: "Astuce :",
                        text:
                            "placez les routes qui n'ont pas les mêmes règles d'accès dans des groupes différents : un groupe public, un groupe protégé par l'authenticator.",
                    },
                ],
            },
            {
                id: "passport",
                title: "Routes uniques & stratégies Passport",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`OpticoreRoutingFactory.route()` construit une seule route. Passez `middleware: true` pour la protéger avec `passport.authenticate(strategy, options)`.",
                    },
                    { kind: "code", tabs: ["ads.routes.ts"], codes: [passportRoute] },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "`middleware: true` sans `strategy` lève une erreur dès la construction de la route. La stratégie (`jwt`, `local`...) doit être enregistrée auprès de Passport au préalable.",
                    },
                    {
                        kind: "p",
                        text: "Pour enregistrer les routes une par une, utilisez `OpticoreStandaloneRouterFactory` :",
                    },
                    { kind: "code", tabs: ["health.router.ts"], codes: [standalone] },
                ],
            },
            {
                id: "registering",
                title: "Enregistrer les routeurs",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Tous les routeurs de features sont listés dans `src/app/router/register.router.ts`. Le générateur de features y ajoute automatiquement chaque nouveau routeur. " +
                            "Le résultat est passé à la clé `routers` de `bootstrapWebServer()` (voir Application web).",
                    },
                    { kind: "code", tabs: ["register.router.ts"], codes: [registerRouter] },
                ],
            },
        ],
    },
};
