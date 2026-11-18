import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const generateCommand = `npx create-feature-module`;

const generatedTree = `src/features/books/
├── domain/
│   ├── entities/
│   │   └── books.entity.ts
│   ├── events/
│   │   └── books.event.ts
│   └── exceptions/
│       └── books.exception.ts
├── application/
│   ├── dtos/
│   │   └── books.dto.ts
│   ├── use-cases/
│   │   └── books.usecase.ts
│   └── ports/
│       ├── repositories/
│       │   └── books.repository.interface.ts
│       ├── presenters/
│       │   └── books.presenter.interface.ts
│       └── services/
│           └── books.service.ts
└── infrastructure/
    ├── adapters/
    │   ├── controllers/
    │   │   └── books.controller.ts
    │   ├── repositories/
    │   │   └── books.repository.ts
    │   └── presenters/
    │       └── books.presenter.ts
    └── routes/
        ├── books.router.handler.ts
        └── books.router.ts`;

const registerRouter = `import { OpticoreRegisterRouter, TFeatureRoutes } from "opticore-router";
import { UsersTestRouter } from "../../features/users-test/routes/users.router";
import { BooksRouter } from "../../features/books/infrastructure/routes/books.router"

export const registerRouter: (extraRoutes?: TFeatureRoutes[]) => TFeatureRoutes[] = (extraRoutes = []): TFeatureRoutes[] => {

    return new OpticoreRegisterRouter().registered([
        ...extraRoutes,
        UsersTestRouter,
        BooksRouter,
    ]);
}`;

const routerHandler = `import { OpticoreRoutingFactory, ICustomContext, IMultipleRouteDefinition } from "opticore-router";
import { BooksController } from "../adapters/controllers/books.controller";

export const BooksHandlerRouter: () => IMultipleRouteDefinition = () => {
    return OpticoreRoutingFactory.routes(
        BooksController,
        [
            {
                path: \`/books\`,
                method: "post",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.create(ctx.req, ctx.res)
            },
            {
                path: \`/books\`,
                method: "get",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.findAll(ctx.req, ctx.res)
            },
            {
                path: \`/books/:id\`,
                method: "get",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.findById(ctx.req, ctx.res)
            },
            {
                path: \`/books/:id\`,
                method: "put",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.update(ctx.req, ctx.res)
            },
            {
                path: \`/books/:id\`,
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

const controller = `import { Request, Response } from "express";
import { ResponseHandler, HttpStatusCode, IResponseHandlerSuccessData } from "opticore-http-response";
import { BooksUseCase } from "../../../application/use-cases/books.usecase";
import { BooksPresenter } from "../presenters/books.presenter";
import { BooksRepository } from "../repositories/books.repository";

export class BooksController {
    private static buildUseCase(): BooksUseCase {
        const repository = new BooksRepository();
        return new BooksUseCase(repository);
    }

    private static buildPresenter(): BooksPresenter {
        return new BooksPresenter();
    }

    static async create(req: Request, res: Response): Promise<IResponseHandlerSuccessData | ReturnType<typeof ResponseHandler.error>> {
        try {
            const dto = req.body;
            const useCase = BooksController.buildUseCase();
            const presenter = BooksController.buildPresenter();

            const result = await useCase.create(dto);
            return ResponseHandler.success(presenter.presentOne(result), "created", HttpStatusCode.CREATED);
        } catch (error) {
            return BooksController.handleError(error);
        }
    }

    static async findAll(req: Request, res: Response): Promise<IResponseHandlerSuccessData | ReturnType<typeof ResponseHandler.error>> {
        try {
            const useCase = BooksController.buildUseCase();
            const presenter = BooksController.buildPresenter();

            const results = await useCase.findAll();
            return ResponseHandler.success(presenter.presentMany(results), "success", HttpStatusCode.OK);
        } catch (error) {
            return BooksController.handleError(error);
        }
    }

    static async findById(req: Request, res: Response): Promise<IResponseHandlerSuccessData | ReturnType<typeof ResponseHandler.error>> {
        try {
            const { id } = req.params;
            const useCase = BooksController.buildUseCase();
            const presenter = BooksController.buildPresenter();

            const result = await useCase.findById(id);
            if (!result) {
                return ResponseHandler.error(\`Not found: \${id}\`, HttpStatusCode.NOT_FOUND);
            }
            return ResponseHandler.success(presenter.presentOne(result), "success", HttpStatusCode.OK);
        } catch (error) {
            return BooksController.handleError(error);
        }
    }

    private static handleError(error: unknown) {
        const message = error instanceof Error
            ? error.message
            : "Internal server error";
        return ResponseHandler.error(message, HttpStatusCode.INTERNAL_SERVER_ERROR);
    }
}`;

const useCase = `import { IBooksRepository } from "../ports/repositories/books.repository.interface";
import { BooksEntity } from "../../domain/entities/books.entity";
import {
    CreateBooksDto,
    UpdateBooksDto,
    BooksResponseDto,
    BooksDtoMapper,
} from "../dtos/books.dto";

export class BooksUseCase {

    constructor(private readonly repository: IBooksRepository) {}

    async findAll(): Promise<BooksResponseDto[]> {
        const entities = await this.repository.findAll();
        return BooksDtoMapper.toResponseList(entities);
    }

    async findById(id: string): Promise<BooksResponseDto | null> {
        const entity = await this.repository.findById(id);
        if (!entity) {
            return null;
        }
        return BooksDtoMapper.toResponse(entity);
    }

    async create(dto: CreateBooksDto): Promise<BooksResponseDto> {
        const id = crypto.randomUUID();
        const entity = new BooksEntity(
            id,
        );

        const saved = await this.repository.create(entity);
        return BooksDtoMapper.toResponse(saved);
    }

    async update(dto: UpdateBooksDto): Promise<BooksResponseDto | null> {
        const existing = await this.repository.findById(dto.id);
        if (!existing) {
            return null;
        }

        existing.touch();

        const updated = await this.repository.update(existing);
        if (!updated) {
            return null;
        }
        return BooksDtoMapper.toResponse(updated);
    }

    async delete(id: string): Promise<boolean> {
        return this.repository.delete(id);
    }
}`;

const checkCommand = `curl http://localhost:4200/books`;

const checkOutput = `{"status":"success","message":"success","statusCode":200,"data":{"success":true,"count":0,"data":[]},"apiVersion":null}`;

export const firstFeatureStep: ModuleDocI18n = {
    en: {
        title: "Generate the books feature",
        lede:
            "Rather than creating a dozen files by hand, you let the feature generator scaffold the `books` feature with every Clean " +
            "Architecture layer, its routes and its registration in the application.",
        packages: ["opticore-feature-component", "opticore-router", "opticore-http-response"],
        sections: [
            {
                id: "run-generator",
                title: "Run the generator",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Run it from the root of the project (it needs the `src/features` folder). `opticore feature` and `npm run opticore -- feature` start the same generator.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [generateCommand], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**Principle** — `OptiCoreJs CLEAN Module`.",
                            "**Feature name** — `books` (it must start with a lowercase letter and the folder must not exist yet).",
                            "**Component type** — `Full CLEAN Architecture component`.",
                            "**Do you want to add methods to the controller?** — yes, then `create, findAll, findById, update, delete`.",
                        ],
                    },
                ],
            },
            {
                id: "generated-files",
                title: "The generated files",
                blocks: [
                    { kind: "tree", tabs: ["books"], trees: [generatedTree] },
                    {
                        kind: "list",
                        items: [
                            "`BooksEntity` — the domain entity, with an `id`, `createdAt`, `updatedAt` and a `touch()` method.",
                            "`books.exception.ts` — the domain exceptions: `BooksNotFoundException`, `BooksAlreadyExistsException`, `BooksInvalidDataException`.",
                            "`CreateBooksDto`, `UpdateBooksDto`, `BooksResponseDto` and `BooksDtoMapper` — the shapes that cross the application boundary.",
                            "`IBooksRepository` — the port the use case depends on; `BooksRepository` implements it with an in-memory `Map`.",
                            "`BooksUseCase`, `BooksController`, `BooksPresenter` — the business operations, the HTTP adapter and the response format.",
                            "`BooksHandlerRouter` and `BooksRouter` — the routes of the feature.",
                        ],
                    },
                ],
            },
            {
                id: "routes",
                title: "Routes and registration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The generator turns each controller method into a route from its name: `findAll` → `GET /books`, `findById` → " +
                            "`GET /books/:id`, `create` → `POST /books`, `update` → `PUT /books/:id`, `delete` → `DELETE /books/:id`.",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts", "books.router.ts"], codes: [routerHandler, router] },
                    {
                        kind: "p",
                        text:
                            "It also adds `BooksRouter` to `src/app/router/register.router.ts`, so the routes are mounted when the server starts:",
                    },
                    { kind: "code", tabs: ["register.router.ts"], codes: [registerRouter] },
                ],
            },
            {
                id: "generated-code",
                title: "A look at the generated code",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The controller builds the use case with its repository and wraps each result in a `ResponseHandler` envelope; the " +
                            "use case only talks to the `IBooksRepository` port. The `update` and `delete` methods of the controller follow the same pattern.",
                    },
                    { kind: "code", tabs: ["books.controller.ts", "books.usecase.ts"], codes: [controller, useCase] },
                    {
                        kind: "callout",
                        title: "A starting point.",
                        text:
                            "The generated code is a skeleton that compiles and runs. The next steps complete it: the entity, the DTOs and the " +
                            "validation schemas in **Model the domain**; a PostgreSQL `BooksRepository` in **Persist with PostgreSQL**; the use case, " +
                            "the real HTTP status codes and the request validation in **Expose the HTTP API**; the domain exceptions in **Handle errors**.",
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
                            "With hot reload on, the server restarted by itself. The new route answers with the generated presenter's format:",
                    },
                    { kind: "code", tabs: ["shell", "output"], codes: [checkCommand, checkOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "In the next step, you model what a book is: its fields, its business rules and the validation of incoming data.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Générer la feature books",
        lede:
            "Plutôt que de créer une douzaine de fichiers à la main, vous laissez le générateur de features créer la feature `books` avec " +
            "toutes les couches de la Clean Architecture, ses routes et son enregistrement dans l'application.",
        packages: ["opticore-feature-component", "opticore-router", "opticore-http-response"],
        sections: [
            {
                id: "run-generator",
                title: "Lancer le générateur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Lancez-le depuis la racine du projet (il a besoin du dossier `src/features`). `opticore feature` et `npm run opticore -- feature` lancent le même générateur.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [generateCommand], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**Principe** — `OptiCoreJs CLEAN Module`.",
                            "**Nom de la feature** — `books` (il doit commencer par une minuscule et le dossier ne doit pas encore exister).",
                            "**Type de composant** — `Full CLEAN Architecture component`.",
                            "**Do you want to add methods to the controller?** — oui, puis `create, findAll, findById, update, delete`.",
                        ],
                    },
                ],
            },
            {
                id: "generated-files",
                title: "Les fichiers générés",
                blocks: [
                    { kind: "tree", tabs: ["books"], trees: [generatedTree] },
                    {
                        kind: "list",
                        items: [
                            "`BooksEntity` — l'entité du domaine, avec un `id`, `createdAt`, `updatedAt` et une méthode `touch()`.",
                            "`books.exception.ts` — les exceptions du domaine : `BooksNotFoundException`, `BooksAlreadyExistsException`, `BooksInvalidDataException`.",
                            "`CreateBooksDto`, `UpdateBooksDto`, `BooksResponseDto` et `BooksDtoMapper` — les formes qui traversent la frontière de l'application.",
                            "`IBooksRepository` — le port dont dépend le use case ; `BooksRepository` l'implémente avec une `Map` en mémoire.",
                            "`BooksUseCase`, `BooksController`, `BooksPresenter` — les opérations métier, l'adaptateur HTTP et le format des réponses.",
                            "`BooksHandlerRouter` et `BooksRouter` — les routes de la feature.",
                        ],
                    },
                ],
            },
            {
                id: "routes",
                title: "Routes et enregistrement",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le générateur transforme chaque méthode du contrôleur en route d'après son nom : `findAll` → `GET /books`, `findById` → " +
                            "`GET /books/:id`, `create` → `POST /books`, `update` → `PUT /books/:id`, `delete` → `DELETE /books/:id`.",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts", "books.router.ts"], codes: [routerHandler, router] },
                    {
                        kind: "p",
                        text:
                            "Il ajoute aussi `BooksRouter` dans `src/app/router/register.router.ts`, pour que les routes soient montées au démarrage du serveur :",
                    },
                    { kind: "code", tabs: ["register.router.ts"], codes: [registerRouter] },
                ],
            },
            {
                id: "generated-code",
                title: "Un coup d'œil au code généré",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le contrôleur construit le use case avec son repository et enveloppe chaque résultat dans un `ResponseHandler` ; le use case " +
                            "ne parle qu'au port `IBooksRepository`. Les méthodes `update` et `delete` du contrôleur suivent le même modèle.",
                    },
                    { kind: "code", tabs: ["books.controller.ts", "books.usecase.ts"], codes: [controller, useCase] },
                    {
                        kind: "callout",
                        title: "Un point de départ.",
                        text:
                            "Le code généré est un squelette qui compile et fonctionne. Les étapes suivantes le complètent : l'entité, les DTO et les " +
                            "schémas de validation dans **Modéliser le domaine** ; un `BooksRepository` PostgreSQL dans **Persister avec PostgreSQL** ; le use case, " +
                            "les vrais codes HTTP et la validation des requêtes dans **Exposer l'API HTTP** ; les exceptions du domaine dans **Gérer les erreurs**.",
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
                            "Avec le rechargement à chaud, le serveur a redémarré tout seul. La nouvelle route répond au format du presenter généré :",
                    },
                    { kind: "code", tabs: ["shell", "sortie"], codes: [checkCommand, checkOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "À l'étape suivante, vous modélisez ce qu'est un livre : ses champs, ses règles métier et la validation des données entrantes.",
                    },
                ],
            },
        ],
    },
};
