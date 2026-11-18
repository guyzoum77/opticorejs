import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const useCase = `import { IBooksRepository } from "../ports/repositories/books.repository.interface";
import { BooksEntity } from "../../domain/entities/books.entity";
import { CreateBooksDto, UpdateBooksDto, BooksResponseDto, BooksDtoMapper } from "../dtos/books.dto";

export class BooksUseCase {
    constructor(private readonly repository: IBooksRepository) {}

    async findAll(): Promise<BooksResponseDto[]> {
        const entities: BooksEntity[] = await this.repository.findAll();
        return BooksDtoMapper.toResponseList(entities);
    }

    async findById(id: string): Promise<BooksResponseDto | null> {
        const entity: BooksEntity | null = await this.repository.findById(id);
        return entity ? BooksDtoMapper.toResponse(entity) : null;
    }

    async create(dto: CreateBooksDto): Promise<BooksResponseDto> {
        const entity: BooksEntity = new BooksEntity({ id: crypto.randomUUID(), ...dto });
        const saved: BooksEntity = await this.repository.create(entity);
        return BooksDtoMapper.toResponse(saved);
    }

    async update(dto: UpdateBooksDto): Promise<BooksResponseDto | null> {
        const { id, ...changes } = dto;
        const existing: BooksEntity | null = await this.repository.findById(id);
        if (!existing) {
            return null;
        }

        existing.apply(changes);

        const updated: BooksEntity | null = await this.repository.update(existing);
        return updated ? BooksDtoMapper.toResponse(updated) : null;
    }

    async delete(id: string): Promise<boolean> {
        return this.repository.delete(id);
    }
}`;

const controller = `import { Request, Response } from "opticore-express";
import { ResponseHandler, HttpStatusCode, IResponseHandlerSuccessData } from "opticore-http-response";
import { BooksUseCase } from "../../../application/use-cases/books.usecase";
import { BooksPresenter } from "../presenters/books.presenter";
import { BooksRepository } from "../repositories/books.repository";

type TBooksResponse = IResponseHandlerSuccessData | ReturnType<typeof ResponseHandler.error>;

export class BooksController {
    private static buildUseCase(): BooksUseCase {
        return new BooksUseCase(new BooksRepository());
    }

    private static buildPresenter(): BooksPresenter {
        return new BooksPresenter();
    }

    static async create(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const result = await BooksController.buildUseCase().create(req.body);
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentOne(result), "created", HttpStatusCode.CREATED
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    static async findAll(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const results = await BooksController.buildUseCase().findAll();
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentMany(results), "success", HttpStatusCode.OK
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    static async findById(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const id: string = req.params.id as string;
            const result = await BooksController.buildUseCase().findById(id);
            if (!result) {
                return BooksController.reply(res, ResponseHandler.error(\`Not found: \${id}\`, HttpStatusCode.NOT_FOUND));
            }
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentOne(result), "success", HttpStatusCode.OK
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    static async update(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const id: string = req.params.id as string;
            const result = await BooksController.buildUseCase().update({ ...req.body, id });
            if (!result) {
                return BooksController.reply(res, ResponseHandler.error(\`Not found: \${id}\`, HttpStatusCode.NOT_FOUND));
            }
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentOne(result), "success", HttpStatusCode.OK
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    static async delete(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const id: string = req.params.id as string;
            const deleted: boolean = await BooksController.buildUseCase().delete(id);
            if (!deleted) {
                return BooksController.reply(res, ResponseHandler.error(\`Not found: \${id}\`, HttpStatusCode.NOT_FOUND));
            }
            return BooksController.reply(res, ResponseHandler.success(null, "deleted", HttpStatusCode.NO_CONTENT));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    private static reply(res: Response, body: TBooksResponse): TBooksResponse {
        res.status(body.statusCode);
        return body;
    }

    private static handleError(error: unknown): ReturnType<typeof ResponseHandler.error> {
        const message: string = error instanceof Error ? error.message : "Internal server error";
        return ResponseHandler.error(message, HttpStatusCode.INTERNAL_SERVER_ERROR);
    }
}`;

const routerHandler = `import { OpticoreRoutingFactory, ICustomContext, IMultipleRouteDefinition } from "opticore-router";
import { validate } from "opticore-validator";
import { BooksController } from "../adapters/controllers/books.controller";
import { createBooksSchema, updateBooksSchema } from "../../application/validators/books.validator";

export const BooksHandlerRouter: () => IMultipleRouteDefinition = () => {
    return OpticoreRoutingFactory.routes(
        BooksController,
        [
            {
                path: "/books",
                method: "post",
                middlewares: [validate(createBooksSchema)],
                handler: async (ctx: ICustomContext) => await BooksController.create(ctx.req, ctx.res)
            },
            {
                path: "/books",
                method: "get",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.findAll(ctx.req, ctx.res)
            },
            {
                path: "/books/:id",
                method: "get",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.findById(ctx.req, ctx.res)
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

const router = `import { BooksHandlerRouter } from "./books.router.handler";
import { TFeatureRoutes } from "opticore-router";

export const BooksRouter: TFeatureRoutes = {
    routes: [
        {
            path: BooksHandlerRouter().path,
            handler: BooksHandlerRouter().handler
        }
    ]
};`;

const validationError = `{
    "status": "error",
    "message": "Validation failed",
    "statusCode": 400,
    "errors": {
        "title": ["title is required"]
    },
    "apiVersion": null
}`;

const checkpoint = `curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"title":"Clean Architecture","author":"Robert C. Martin","isbn":"978-0134494166","publishedYear":2017}'

curl -i http://localhost:4200/books

curl -i http://localhost:4200/books/<id>

curl -i -X PUT http://localhost:4200/books/<id> \\
     -H "Content-Type: application/json" \\
     -d '{"available":false}'

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"author":"Anonymous"}'

curl -i -X DELETE http://localhost:4200/books/<id>

curl -i http://localhost:4200/books/<id>`;

export const httpStep: ModuleDocI18n = {
    en: {
        title: "Expose the HTTP API",
        lede:
            "The data now lives in PostgreSQL. In this step we finish the application layer (the use case) and the HTTP layer (controller and routes), " +
            "plug the validation schemas of step 4 into the routes and make every route answer its real HTTP status code.",
        packages: ["opticore-router", "opticore-validator", "opticore-http-response", "opticore-express"],
        sections: [
            {
                id: "use-case",
                title: "Complete the use case",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The generated `BooksUseCase` already has the five methods and depends only on the `IBooksRepository` port. " +
                            "Fill in the two `TODO`s: `create()` builds the entity from the DTO with a new UUID, and `update()` applies the changes through the entity, which re-validates its invariants.",
                    },
                    { kind: "code", tabs: ["books.usecase.ts"], codes: [useCase] },
                    {
                        kind: "list",
                        items: [
                            "The use case never imports PostgreSQL, Express or HTTP codes: it receives a repository and returns `BooksResponseDto` objects.",
                            "`const { id, ...changes } = dto` separates the target from the changes; `existing.apply(changes)` updates only the fields that were sent and calls `touch()`.",
                            "`null` / `false` still mean \"not found\" here; step 7 replaces them with domain exceptions.",
                        ],
                    },
                ],
            },
            {
                id: "controller",
                title: "Fix the controller",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The generated controller is almost ready, with two things to change. First, import `Request` and `Response` from `opticore-express`, the single Express version of the ecosystem. " +
                            "Second, `opticore-router` sends what a handler returns with `res.json()`: the `statusCode` inside the `ResponseHandler` envelope does not set the HTTP status, so every answer would be a 200. " +
                            "A small `reply()` helper sets the real status before returning the envelope.",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [controller] },
                    {
                        kind: "list",
                        items: [
                            "`buildUseCase()` wires the use case with the PostgreSQL `BooksRepository` of step 5: this is the only place where the layers meet.",
                            "Every method wraps its work in `try / catch` and passes through `reply()`, so the status line and the envelope always agree (201, 200, 404, 204).",
                            "`req.body` is used as is in `create()` and `update()`: the routes validate it before the controller runs.",
                        ],
                    },
                ],
            },
            {
                id: "routes",
                title: "Validate in the routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-router` runs the `middlewares` of a route before its handler. Add the `validate()` middleware of `opticore-validator` with the schemas of step 4 on the two routes that receive a body.",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts", "books.router.ts"], codes: [routerHandler, router] },
                    {
                        kind: "p",
                        text:
                            "`validate()` reads `req.body`, skips the optional fields that are absent and answers **400** on the first invalid request, before the controller is reached:",
                    },
                    { kind: "code", tabs: ["400 response"], codes: [validationError] },
                    {
                        kind: "p",
                        text:
                            "`books.router.ts` does not change: the generator already registered `BooksRouter` in `src/app/router/register.router.ts`, so the routes are mounted when the server starts.",
                    },
                ],
            },
            {
                id: "status-codes",
                title: "What each route answers",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`POST /books` — **201** with the created book, **400** if the body is invalid.",
                            "`GET /books` — **200** with `{ success, count, data }` (at most 100 books, newest first).",
                            "`GET /books/:id` — **200** with the book, **404** if it does not exist.",
                            "`PUT /books/:id` — **200** with the updated book, **400** if the body is invalid, **404** if it does not exist.",
                            "`DELETE /books/:id` — **204** without body, **404** if it does not exist.",
                        ],
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "With `npm run start:dev` running, create a book, then replace `<id>` with the `id` returned in `data`:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "the first `POST` answers `HTTP/1.1 201 Created`;",
                            "the list and the read answer `200 OK`;",
                            "the `PUT` answers `200 OK` with `\"available\": false`;",
                            "the `POST` without title answers `400 Bad Request` with `errors.title`;",
                            "the `DELETE` answers `204 No Content`, and reading the book again answers `404 Not Found`.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "The API works, but errors are still crude: a duplicate ISBN or a book published in the future becomes a 500 that leaks the database message. The next step turns them into clear domain errors.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Exposer l'API HTTP",
        lede:
            "Les données vivent maintenant dans PostgreSQL. Dans cette étape, on termine la couche application (le cas d'usage) et la couche HTTP (contrôleur et routes), " +
            "on branche les schémas de validation de l'étape 4 sur les routes et on fait répondre chaque route avec son vrai code HTTP.",
        packages: ["opticore-router", "opticore-validator", "opticore-http-response", "opticore-express"],
        sections: [
            {
                id: "use-case",
                title: "Compléter le cas d'usage",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le `BooksUseCase` généré a déjà les cinq méthodes et ne dépend que du port `IBooksRepository`. " +
                            "Remplissez les deux `TODO` : `create()` construit l'entité à partir du DTO avec un nouvel UUID, et `update()` applique les modifications via l'entité, qui revérifie ses invariants.",
                    },
                    { kind: "code", tabs: ["books.usecase.ts"], codes: [useCase] },
                    {
                        kind: "list",
                        items: [
                            "Le cas d'usage n'importe jamais PostgreSQL, Express ni les codes HTTP : il reçoit un repository et renvoie des objets `BooksResponseDto`.",
                            "`const { id, ...changes } = dto` sépare la cible des modifications ; `existing.apply(changes)` ne met à jour que les champs envoyés et appelle `touch()`.",
                            "`null` / `false` signifient encore « introuvable » ici ; l'étape 7 les remplace par des exceptions du domaine.",
                        ],
                    },
                ],
            },
            {
                id: "controller",
                title: "Corriger le contrôleur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le contrôleur généré est presque prêt, avec deux choses à changer. D'abord, importez `Request` et `Response` depuis `opticore-express`, l'unique version d'Express de l'écosystème. " +
                            "Ensuite, `opticore-router` envoie ce que renvoie un handler avec `res.json()` : le `statusCode` de l'enveloppe `ResponseHandler` ne fixe pas le code HTTP, donc toutes les réponses seraient des 200. " +
                            "Un petit helper `reply()` fixe le vrai code avant de renvoyer l'enveloppe.",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [controller] },
                    {
                        kind: "list",
                        items: [
                            "`buildUseCase()` assemble le cas d'usage avec le `BooksRepository` PostgreSQL de l'étape 5 : c'est le seul endroit où les couches se rejoignent.",
                            "Chaque méthode entoure son travail d'un `try / catch` et passe par `reply()` : la ligne de statut et l'enveloppe concordent toujours (201, 200, 404, 204).",
                            "`req.body` est utilisé tel quel dans `create()` et `update()` : les routes le valident avant que le contrôleur ne s'exécute.",
                        ],
                    },
                ],
            },
            {
                id: "routes",
                title: "Valider dans les routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-router` exécute les `middlewares` d'une route avant son handler. Ajoutez le middleware `validate()` d'`opticore-validator` avec les schémas de l'étape 4 sur les deux routes qui reçoivent un corps.",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts", "books.router.ts"], codes: [routerHandler, router] },
                    {
                        kind: "p",
                        text:
                            "`validate()` lit `req.body`, ignore les champs optionnels absents et répond **400** dès qu'une requête est invalide, avant d'atteindre le contrôleur :",
                    },
                    { kind: "code", tabs: ["réponse 400"], codes: [validationError] },
                    {
                        kind: "p",
                        text:
                            "`books.router.ts` ne change pas : le générateur a déjà inscrit `BooksRouter` dans `src/app/router/register.router.ts`, les routes sont donc montées au démarrage du serveur.",
                    },
                ],
            },
            {
                id: "status-codes",
                title: "Ce que répond chaque route",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`POST /books` — **201** avec le livre créé, **400** si le corps est invalide.",
                            "`GET /books` — **200** avec `{ success, count, data }` (100 livres au plus, les plus récents d'abord).",
                            "`GET /books/:id` — **200** avec le livre, **404** s'il n'existe pas.",
                            "`PUT /books/:id` — **200** avec le livre modifié, **400** si le corps est invalide, **404** s'il n'existe pas.",
                            "`DELETE /books/:id` — **204** sans corps, **404** s'il n'existe pas.",
                        ],
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Avec `npm run start:dev` lancé, créez un livre, puis remplacez `<id>` par l'`id` renvoyé dans `data` :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "le premier `POST` répond `HTTP/1.1 201 Created` ;",
                            "la liste et la lecture répondent `200 OK` ;",
                            "le `PUT` répond `200 OK` avec `\"available\": false` ;",
                            "le `POST` sans titre répond `400 Bad Request` avec `errors.title` ;",
                            "le `DELETE` répond `204 No Content`, et relire le livre répond `404 Not Found`.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "L'API fonctionne, mais les erreurs restent brutes : un ISBN en double ou un livre publié dans le futur devient un 500 qui laisse fuiter le message de la base. L'étape suivante les transforme en erreurs du domaine claires.",
                    },
                ],
            },
        ],
    },
};
