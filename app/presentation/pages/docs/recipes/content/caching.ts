import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-cache`;

const rootEnv = `CACHE_ENABLED=true
CACHE_STORAGE_TYPE=memory
CACHE_DEFAULT_TTL=60000
CACHE_MAX_SIZE=1000
CACHE_STRATEGY=lru
CACHE_NAMESPACE=bookshelf`;

const booksCache = `import { CacheFactoryRepository, CacheMiddleware, CacheService, type ICacheRepository } from "opticore-cache";
import { Request } from "opticore-express";

const repository: ICacheRepository | null = CacheFactoryRepository.createCache({ storageType: "memory" });

export const booksCache: CacheService = new CacheService(repository, "en");

export const cacheBooksResponses = new CacheMiddleware().createMiddleware(repository, {
    timeToLive: 60_000,
    keyGenerator: (req: Request): string => "books:" + req.originalUrl,
});

export const invalidateBooksCache = (): Promise<number> => booksCache.invalidate("books:*");`;

const routes = `import { OpticoreRoutingFactory, ICustomContext, IMultipleRouteDefinition } from "opticore-router";
import { validate } from "opticore-validator";
import { BooksController } from "../adapters/controllers/books.controller";
import { createBooksSchema, updateBooksSchema } from "../../application/validators/books.validator";
import { cacheBooksResponses } from "../cache/books.cache";

export const BooksHandlerRouter: () => IMultipleRouteDefinition = () => {
    return OpticoreRoutingFactory.routes(
        BooksController,
        [
            {
                path: "/books",
                method: "get",
                middlewares: [cacheBooksResponses],
                handler: async (ctx: ICustomContext) => await BooksController.findAll(ctx.req, ctx.res)
            },
            {
                path: "/books/:id",
                method: "get",
                middlewares: [cacheBooksResponses],
                handler: async (ctx: ICustomContext) => await BooksController.findById(ctx.req, ctx.res)
            },
            {
                path: "/books",
                method: "post",
                middlewares: [validate(createBooksSchema)],
                handler: async (ctx: ICustomContext) => await BooksController.create(ctx.req, ctx.res)
            },
            {
                path: "/books/:id",
                method: "put",
                middlewares: [validate(updateBooksSchema)],
                handler: async (ctx: ICustomContext) => await BooksController.update(ctx.req, ctx.res)
            },
            {
                path: "/books/:id",
                method: "delete",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.delete(ctx.req, ctx.res)
            }
        ]
    );
};`;

const invalidation = `import { invalidateBooksCache } from "../../cache/books.cache";

export class BooksController {
    static async create(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const result = await BooksController.buildUseCase().create(req.body);
            await invalidateBooksCache();
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentOne(result), "created", HttpStatusCode.CREATED
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }
}`;

const httpClient = `import { HttpCacheFactory, IHttpCacheService } from "opticore-cache";

export interface OpenLibraryEdition {
    title: string;
    number_of_pages?: number;
    publishers?: string[];
    publish_date?: string;
}

const openLibrary: IHttpCacheService = HttpCacheFactory.create("open-library", {
    storageType: "memory",
    clientType: "fetch",
    defaultTTL: 3_600_000,
    maxSize: 500,
});

export async function findEditionByIsbn(isbn: string): Promise<OpenLibraryEdition> {
    const url: string = "https://openlibrary.org/isbn/" + encodeURIComponent(isbn) + ".json";
    const edition = await openLibrary.getWithCache<OpenLibraryEdition>(url, {}, { timeToLive: 86_400_000 });
    return edition;
}`;

const getOrSet = `import { booksCache } from "../cache/books.cache";

export async function countAvailableBooks(useCase: BooksUseCase): Promise<number> {
    return booksCache.getOrSet(
        "books:stats:available",
        async () => (await useCase.findAll()).filter((book) => book.available).length,
        30_000
    );
}`;

const checkpoint = `curl -s -D - -o /dev/null http://localhost:4200/books | grep -i -E "x-cache-(status|key)"
curl -s -D - -o /dev/null http://localhost:4200/books | grep -i -E "x-cache-(status|key)"
curl -s -D - -o /dev/null http://localhost:4200/books -H "x-cache-bypass: true" | grep -i -E "x-cache-(status|key)"`;

const checkpointOutput = `X-Cache-Status: MISS
X-Cache-Key: books:/books
X-Cache-Status: HIT
X-Cache-Key: books:/books`;

export const cachingRecipe: ModuleDocI18n = {
    en: {
        title: "Cache responses and API calls",
        lede:
            "Serve repeated `GET` requests from a cache, invalidate it when the data changes, and cache the calls your API makes to an external service.",
        packages: ["opticore-cache", "opticore-router", "opticore-express"],
        sections: [
            {
                id: "overview",
                title: "What we build",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Response cache** — `GET /books` and `GET /books/:id` answered from memory, with `X-Cache-*` headers.",
                            "**Invalidation** — the cached book responses are dropped after every write.",
                            "**HTTP client cache** — book details fetched from the Open Library API once per ISBN and per day.",
                            "**Key/value cache** — an expensive computation memoised with `getOrSet()`.",
                        ],
                    },
                ],
            },
            {
                id: "setup",
                title: "Setup",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`opticore-cache` loads its `CACHE_*` variables with `dotenv` when it is imported, from the **`.env` file at the project root** — not from " +
                            "`config/env/.env`, which is only loaded later when the web server starts. Create this root file:",
                    },
                    { kind: "code", tabs: [".env"], codes: [rootEnv], lang: "sh" },
                    {
                        kind: "callout",
                        title: "CACHE_ENABLED decides.",
                        text:
                            "The response middleware checks `CACHE_ENABLED` itself: without `CACHE_ENABLED=true` it lets every request through, whatever the options. " +
                            "The HTTP client of `HttpCacheFactory` is always enabled.",
                    },
                ],
            },
            {
                id: "responses",
                title: "Cache the GET routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Create one repository for the books feature and build the middleware and the service on top of it, so both use the same store. " +
                            "A custom `keyGenerator` prefixes every key with `books:`, which makes invalidation a single pattern:",
                    },
                    { kind: "code", tabs: ["src/features/books/infrastructure/cache/books.cache.ts"], codes: [booksCache] },
                    {
                        kind: "p",
                        text: "Add the middleware to the two read routes of the generated route handler:",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts"], codes: [routes] },
                    {
                        kind: "list",
                        items: [
                            "Only `GET` requests answered with `res.json()` and a 2xx status are stored — which is what `opticore-router` sends.",
                            "Requests with an `Authorization` or `Cookie` header are never served from the shared cache, and neither are responses that set a cookie or carry `Cache-Control: private / no-store / no-cache`.",
                            "`x-cache-bypass: true` or `x-no-cache: true` skips the cache for one request.",
                            "Use `CacheMiddleware` rather than `SCacheMiddleware.cacheMiddleware()` here: the latter creates its own repository and does not accept `keyGenerator`, so you could not invalidate what it stores.",
                        ],
                    },
                ],
            },
            {
                id: "invalidation",
                title: "Invalidate after writes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "After a successful create, update or delete, drop every `books:*` entry. Here in `create()`; do the same in `update()` and `delete()`:",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [invalidation] },
                    {
                        kind: "callout",
                        title: "One process, one memory.",
                        text:
                            "A `memory` store lives in one Node process: with several instances (pm2 cluster), each one has its own cache and an invalidation only reaches the instance " +
                            "that handled the write. Keep short TTLs, or use the `disk` / `hybrid` storage (`CACHE_STORAGE_TYPE`, `CACHE_DISK_DIR`).",
                    },
                ],
            },
            {
                id: "http-client",
                title: "Cache calls to an external API",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`HttpCacheFactory.create()` returns an HTTP client with a cache in front of it, one instance per name. The response carries a `_metadata` " +
                            "object telling whether it came from the cache or from the API:",
                    },
                    { kind: "code", tabs: ["src/core/http/open-library.ts"], codes: [httpClient] },
                    {
                        kind: "p",
                        text:
                            "The default `storageType` of the factory is `disk`: set `memory` explicitly as above, or make sure the disk folder exists. " +
                            "`invalidateCache(\"*openlibrary*\")` and `getStats()` help when debugging.",
                    },
                    { kind: "h3", text: "Memoise a computation" },
                    {
                        kind: "p",
                        text: "`getOrSet()` returns the cached value, or runs the function and stores its result for the given time:",
                    },
                    { kind: "code", tabs: ["books.stats.ts"], codes: [getOrSet] },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell", "output"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "the first `GET /books` is a `MISS`, the second a `HIT` with the key `books:/books`;",
                            "with `x-cache-bypass: true` no `X-Cache-*` header is sent;",
                            "after a `POST /books`, the next `GET /books` is a `MISS` again and lists the new book.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Going further: `/docs/modules/cache` and `/api/opticore-cache`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Mettre en cache réponses et appels d'API",
        lede:
            "Servez les requêtes `GET` répétées depuis un cache, invalidez-le quand les données changent, et mettez en cache les appels que votre API fait à un service externe.",
        packages: ["opticore-cache", "opticore-router", "opticore-express"],
        sections: [
            {
                id: "overview",
                title: "Ce que l'on construit",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Cache de réponses** — `GET /books` et `GET /books/:id` servis depuis la mémoire, avec des en-têtes `X-Cache-*`.",
                            "**Invalidation** — les réponses de livres en cache sont supprimées après chaque écriture.",
                            "**Cache du client HTTP** — les détails d'un livre récupérés auprès de l'API Open Library une fois par ISBN et par jour.",
                            "**Cache clé/valeur** — un calcul coûteux mémorisé avec `getOrSet()`.",
                        ],
                    },
                ],
            },
            {
                id: "setup",
                title: "Mise en place",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`opticore-cache` charge ses variables `CACHE_*` avec `dotenv` dès son import, depuis le **fichier `.env` à la racine du projet** — et non depuis " +
                            "`config/env/.env`, qui n'est chargé que plus tard, au démarrage du serveur web. Créez ce fichier à la racine :",
                    },
                    { kind: "code", tabs: [".env"], codes: [rootEnv], lang: "sh" },
                    {
                        kind: "callout",
                        title: "CACHE_ENABLED décide.",
                        text:
                            "Le middleware de réponses vérifie lui-même `CACHE_ENABLED` : sans `CACHE_ENABLED=true`, il laisse passer toutes les requêtes, quelles que soient les options. " +
                            "Le client HTTP de `HttpCacheFactory`, lui, est toujours actif.",
                    },
                ],
            },
            {
                id: "responses",
                title: "Mettre en cache les routes GET",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Créez un repository pour la feature books et construisez dessus le middleware et le service, pour qu'ils partagent le même stockage. " +
                            "Un `keyGenerator` personnalisé préfixe chaque clé par `books:`, ce qui permet d'invalider avec un seul motif :",
                    },
                    { kind: "code", tabs: ["src/features/books/infrastructure/cache/books.cache.ts"], codes: [booksCache] },
                    {
                        kind: "p",
                        text: "Ajoutez le middleware aux deux routes de lecture du router handler généré :",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts"], codes: [routes] },
                    {
                        kind: "list",
                        items: [
                            "Seules les requêtes `GET` qui répondent par `res.json()` avec un code 2xx sont stockées — c'est ce qu'envoie `opticore-router`.",
                            "Une requête avec un en-tête `Authorization` ou `Cookie` n'est jamais servie depuis le cache partagé, pas plus qu'une réponse qui pose un cookie ou porte `Cache-Control: private / no-store / no-cache`.",
                            "`x-cache-bypass: true` ou `x-no-cache: true` contourne le cache pour une requête.",
                            "Utilisez ici `CacheMiddleware` plutôt que `SCacheMiddleware.cacheMiddleware()` : ce dernier crée son propre repository et n'accepte pas `keyGenerator`, vous ne pourriez donc pas invalider ce qu'il stocke.",
                        ],
                    },
                ],
            },
            {
                id: "invalidation",
                title: "Invalider après une écriture",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Après une création, une modification ou une suppression réussie, supprimez toutes les entrées `books:*`. Ici dans `create()` ; faites de même dans `update()` et `delete()` :",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [invalidation] },
                    {
                        kind: "callout",
                        title: "Un processus, une mémoire.",
                        text:
                            "Un stockage `memory` vit dans un seul processus Node : avec plusieurs instances (cluster pm2), chacune a son propre cache et une invalidation n'atteint que l'instance " +
                            "qui a traité l'écriture. Gardez des TTL courts, ou utilisez le stockage `disk` / `hybrid` (`CACHE_STORAGE_TYPE`, `CACHE_DISK_DIR`).",
                    },
                ],
            },
            {
                id: "http-client",
                title: "Mettre en cache les appels à une API externe",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`HttpCacheFactory.create()` renvoie un client HTTP précédé d'un cache, une instance par nom. La réponse porte un objet `_metadata` " +
                            "qui indique si elle vient du cache ou de l'API :",
                    },
                    { kind: "code", tabs: ["src/core/http/open-library.ts"], codes: [httpClient] },
                    {
                        kind: "p",
                        text:
                            "Le `storageType` par défaut de la fabrique est `disk` : indiquez `memory` explicitement comme ci-dessus, ou vérifiez que le dossier sur disque existe. " +
                            "`invalidateCache(\"*openlibrary*\")` et `getStats()` aident au débogage.",
                    },
                    { kind: "h3", text: "Mémoriser un calcul" },
                    {
                        kind: "p",
                        text: "`getOrSet()` renvoie la valeur en cache, ou exécute la fonction et stocke son résultat pour la durée donnée :",
                    },
                    { kind: "code", tabs: ["books.stats.ts"], codes: [getOrSet] },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell", "sortie"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "le premier `GET /books` est un `MISS`, le second un `HIT` avec la clé `books:/books` ;",
                            "avec `x-cache-bypass: true`, aucun en-tête `X-Cache-*` n'est envoyé ;",
                            "après un `POST /books`, le `GET /books` suivant est de nouveau un `MISS` et liste le nouveau livre.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Pour aller plus loin : `/docs/modules/cache` et `/api/opticore-cache`.",
                    },
                ],
            },
        ],
    },
};
