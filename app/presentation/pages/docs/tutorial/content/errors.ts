import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const exceptions = `export class BooksDomainException extends Error {
    readonly code: string;

    constructor(message: string, code: string) {
        super(message);
        this.name = "BooksDomainException";
        this.code = code;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

export class BooksNotFoundException extends BooksDomainException {
    constructor(id: string) {
        super(\`Books with id "\${id}" does not exist.\`, "BOOKS_NOT_FOUND");
        this.name = "BooksNotFoundException";
    }
}

export class BooksAlreadyExistsException extends BooksDomainException {
    constructor(field: string, value: string) {
        super(\`A books with \${field} "\${value}" already exists.\`, "BOOKS_ALREADY_EXISTS");
        this.name = "BooksAlreadyExistsException";
    }
}

export class BooksInvalidDataException extends BooksDomainException {
    constructor(reason: string) {
        super(\`Invalid books data: \${reason}\`, "BOOKS_INVALID_DATA");
        this.name = "BooksInvalidDataException";
    }
}

export const isBooksDomainException = (error: unknown): error is BooksDomainException =>
    error instanceof BooksDomainException;`;

const entityValidate = `import { BooksInvalidDataException } from "../exceptions/books.exception";

    private validate(): void {
        if (!this._id || this._id.trim().length === 0) {
            throw new BooksInvalidDataException("id must not be empty.");
        }
        if (this._title.trim().length === 0) {
            throw new BooksInvalidDataException("title must not be empty.");
        }
        if (this._publishedYear !== null && this._publishedYear > new Date().getFullYear()) {
            throw new BooksInvalidDataException("publishedYear cannot be in the future.");
        }
    }`;

const useCase = `import { IBooksRepository } from "../ports/repositories/books.repository.interface";
import { BooksEntity } from "../../domain/entities/books.entity";
import { BooksNotFoundException } from "../../domain/exceptions/books.exception";
import { CreateBooksDto, UpdateBooksDto, BooksResponseDto, BooksDtoMapper } from "../dtos/books.dto";

export class BooksUseCase {
    constructor(private readonly repository: IBooksRepository) {}

    async findAll(): Promise<BooksResponseDto[]> {
        const entities: BooksEntity[] = await this.repository.findAll();
        return BooksDtoMapper.toResponseList(entities);
    }

    async findById(id: string): Promise<BooksResponseDto> {
        return BooksDtoMapper.toResponse(await this.getOrFail(id));
    }

    async create(dto: CreateBooksDto): Promise<BooksResponseDto> {
        const entity: BooksEntity = new BooksEntity({ id: crypto.randomUUID(), ...dto });
        const saved: BooksEntity = await this.repository.create(entity);
        return BooksDtoMapper.toResponse(saved);
    }

    async update(dto: UpdateBooksDto): Promise<BooksResponseDto> {
        const { id, ...changes } = dto;
        const existing: BooksEntity = await this.getOrFail(id);

        existing.apply(changes);

        const updated: BooksEntity | null = await this.repository.update(existing);
        if (!updated) {
            throw new BooksNotFoundException(id);
        }
        return BooksDtoMapper.toResponse(updated);
    }

    async delete(id: string): Promise<void> {
        if (!(await this.repository.delete(id))) {
            throw new BooksNotFoundException(id);
        }
    }

    private async getOrFail(id: string): Promise<BooksEntity> {
        const entity: BooksEntity | null = await this.repository.findById(id);
        if (!entity) {
            throw new BooksNotFoundException(id);
        }
        return entity;
    }
}`;

const repository = `import { BooksAlreadyExistsException } from "../../../domain/exceptions/books.exception";

const UNIQUE_VIOLATION = "23505";

export class BooksRepository implements IBooksRepository {
    async create(entity: BooksEntity): Promise<BooksEntity> {
        try {
            const row: BookRow | null = await new QueryBuilder<BookRow>("books").insert(this.sql, this.toPersistence(entity));
            return this.toDomain(row!);
        } catch (error) {
            throw this.translate(error, entity);
        }
    }

    async update(entity: BooksEntity): Promise<BooksEntity | null> {
        const { id, created_at, ...changes } = this.toPersistence(entity);
        try {
            const rows: BookRow[] = await new QueryBuilder<BookRow>("books").where("id", id).update(this.sql, changes);
            return rows[0] ? this.toDomain(rows[0]) : null;
        } catch (error) {
            throw this.translate(error, entity);
        }
    }

    private translate(error: unknown, entity: BooksEntity): unknown {
        if ((error as { code?: string } | null)?.code === UNIQUE_VIOLATION) {
            return new BooksAlreadyExistsException("isbn", entity.isbn ?? "");
        }
        return error;
    }
}`;

const controller = `import { Request, Response } from "opticore-express";
import { ResponseHandler, HttpStatusCode, IResponseHandlerSuccessData } from "opticore-http-response";
import { LoggerCore } from "opticore-logger";
import { BooksUseCase } from "../../../application/use-cases/books.usecase";
import { isBooksDomainException } from "../../../domain/exceptions/books.exception";
import { BooksPresenter } from "../presenters/books.presenter";
import { BooksRepository } from "../repositories/books.repository";

type TBooksResponse = IResponseHandlerSuccessData | ReturnType<typeof ResponseHandler.error>;

const DOMAIN_ERROR_STATUS: Record<string, HttpStatusCode> = {
    BOOKS_NOT_FOUND: HttpStatusCode.NOT_FOUND,
    BOOKS_ALREADY_EXISTS: HttpStatusCode.CONFLICT,
    BOOKS_INVALID_DATA: HttpStatusCode.UNPROCESSABLE_ENTITY,
};

export class BooksController {
    private static readonly logger: LoggerCore = new LoggerCore();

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
            const result = await BooksController.buildUseCase().findById(req.params.id as string);
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentOne(result), "success", HttpStatusCode.OK
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    static async update(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            const result = await BooksController.buildUseCase().update({ ...req.body, id: req.params.id as string });
            return BooksController.reply(res, ResponseHandler.success(
                BooksController.buildPresenter().presentOne(result), "success", HttpStatusCode.OK
            ));
        } catch (error) {
            return BooksController.reply(res, BooksController.handleError(error));
        }
    }

    static async delete(req: Request, res: Response): Promise<TBooksResponse> {
        try {
            await BooksController.buildUseCase().delete(req.params.id as string);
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
        if (isBooksDomainException(error)) {
            const status: HttpStatusCode = DOMAIN_ERROR_STATUS[error.code] ?? HttpStatusCode.BAD_REQUEST;
            return ResponseHandler.error(error.message, status, { code: error.code });
        }

        BooksController.logger.error({
            title: "BooksController",
            message: error instanceof Error ? error.message : String(error),
            errorType: error instanceof Error ? error.name : "UnknownError",
            stackTrace: error instanceof Error ? error.stack : undefined,
            httpCodeValue: HttpStatusCode.INTERNAL_SERVER_ERROR,
        });
        return ResponseHandler.error("Internal server error", HttpStatusCode.INTERNAL_SERVER_ERROR);
    }
}`;

const conflictResponse = `{
    "status": "error",
    "message": "A books with isbn \\"978-0134494166\\" already exists.",
    "statusCode": 409,
    "errors": { "code": "BOOKS_ALREADY_EXISTS" },
    "apiVersion": null
}`;

const checkpoint = `curl -i http://localhost:4200/books/00000000-0000-0000-0000-000000000000

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"title":"Refactoring","author":"Martin Fowler","isbn":"978-0134757599"}'

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"title":"Refactoring, 2nd copy","author":"Martin Fowler","isbn":"978-0134757599"}'

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"title":"From the future","author":"Nobody","publishedYear":2099}'`;

export const errorsStep: ModuleDocI18n = {
    en: {
        title: "Handle errors",
        lede:
            "Right now a missing book is a `null`, a duplicate ISBN is a raw PostgreSQL error and anything unexpected becomes a 500 that leaks its message. " +
            "In this step the domain says what went wrong with its own exceptions, the infrastructure translates database errors into them, and the controller maps each one to an HTTP status — without ever exposing internal details.",
        packages: ["opticore-http-response", "opticore-logger", "opticore-postgres"],
        sections: [
            {
                id: "exceptions",
                title: "The generated domain exceptions",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The Full CLEAN generator already created `src/features/books/domain/exceptions/books.exception.ts`. It holds plain `Error` subclasses with a machine-readable `code`, and no HTTP at all: the domain stays independent of the transport.",
                    },
                    { kind: "code", tabs: ["books.exception.ts"], codes: [exceptions] },
                    {
                        kind: "list",
                        items: [
                            "`BooksNotFoundException` — `BOOKS_NOT_FOUND`, the book does not exist.",
                            "`BooksAlreadyExistsException` — `BOOKS_ALREADY_EXISTS`, a uniqueness rule is broken (the ISBN here).",
                            "`BooksInvalidDataException` — `BOOKS_INVALID_DATA`, an invariant of the entity is broken.",
                            "`isBooksDomainException()` — a type guard the controller uses to tell domain errors from bugs.",
                        ],
                    },
                ],
            },
            {
                id: "domain",
                title: "Throw them from the domain and the use case",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "In `books.entity.ts`, replace the three `throw new Error(...)` of `validate()` with `BooksInvalidDataException` (the rest of the entity is unchanged):",
                    },
                    { kind: "code", tabs: ["books.entity.ts"], codes: [entityValidate] },
                    {
                        kind: "p",
                        text:
                            "The use case stops returning `null` / `false`: a private `getOrFail()` throws `BooksNotFoundException`, so `findById()`, `update()` and `delete()` always return a result or fail with a meaningful error.",
                    },
                    { kind: "code", tabs: ["books.usecase.ts"], codes: [useCase] },
                ],
            },
            {
                id: "database-errors",
                title: "Translate database errors",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The `UNIQUE` constraint on `isbn` makes PostgreSQL reject a duplicate with the error code `23505`. Only the repository knows about PostgreSQL, so it is the one that turns this code into `BooksAlreadyExistsException`. " +
                            "Here are the parts of `books.repository.ts` that change; the queries and the mappers of step 5 stay the same:",
                    },
                    { kind: "code", tabs: ["books.repository.ts"], codes: [repository] },
                    {
                        kind: "p",
                        text: "Any other database error is rethrown untouched: it is not a business rule, it is an incident.",
                    },
                ],
            },
            {
                id: "controller",
                title: "Map errors to HTTP in the controller",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The controller is the only layer that speaks HTTP. `handleError()` maps each domain code to a status with `HttpStatusCode`, and returns the message and the code in the `ResponseHandler.error` envelope. " +
                            "Anything else is logged in full with `LoggerCore` and answered with a fixed message: the client never sees a stack trace, an SQL error or a host name.",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [controller] },
                    {
                        kind: "list",
                        items: [
                            "`BOOKS_NOT_FOUND` → **404**, `BOOKS_ALREADY_EXISTS` → **409**, `BOOKS_INVALID_DATA` → **422**, as the generated exception file recommends: a **400** means the request is malformed (rejected by `validate()`), a **422** that it is well formed but breaks a business rule.",
                            "Unexpected errors → **500** `\"Internal server error\"`; the details go to the logs (console and `logs/app.log`).",
                            "The `null` checks of step 6 are gone: the use case throws instead.",
                        ],
                    },
                    { kind: "code", tabs: ["409 response"], codes: [conflictResponse] },
                    {
                        kind: "callout",
                        title: "And outside the controller?",
                        text:
                            "An error thrown by a middleware or a route without `try / catch` reaches the error handler that `opticore-webapp` mounts after the routes: a 4xx keeps its status, anything else becomes a 500 with a generic message. " +
                            "`statusForErrorCode()` of `opticore-http-response` does the same kind of mapping for the authentication codes (`INVALID_CREDENTIALS`, `ACCOUNT_BANNED`...); we will meet them in the next step.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "reading an unknown id answers `404 Not Found` with `\"code\": \"BOOKS_NOT_FOUND\"`;",
                            "the first `Refactoring` answers `201 Created`, the second one with the same ISBN `409 Conflict`;",
                            "the book published in 2099 passes the validator (`max: 2100`) but breaks the entity invariant: `422 Unprocessable Entity` with `\"code\": \"BOOKS_INVALID_DATA\"`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Anyone can still create or delete books. The next step adds accounts, a login that issues JWTs and a guard on every write route.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Gérer les erreurs",
        lede:
            "Pour l'instant, un livre introuvable est un `null`, un ISBN en double est une erreur PostgreSQL brute et tout imprévu devient un 500 qui laisse fuiter son message. " +
            "Dans cette étape, le domaine dit ce qui ne va pas avec ses propres exceptions, l'infrastructure y traduit les erreurs de la base, et le contrôleur fait correspondre chacune à un code HTTP — sans jamais exposer de détail interne.",
        packages: ["opticore-http-response", "opticore-logger", "opticore-postgres"],
        sections: [
            {
                id: "exceptions",
                title: "Les exceptions du domaine générées",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le générateur Full CLEAN a déjà créé `src/features/books/domain/exceptions/books.exception.ts`. Il contient de simples sous-classes d'`Error` avec un `code` lisible par la machine, et aucune notion HTTP : le domaine reste indépendant du transport.",
                    },
                    { kind: "code", tabs: ["books.exception.ts"], codes: [exceptions] },
                    {
                        kind: "list",
                        items: [
                            "`BooksNotFoundException` — `BOOKS_NOT_FOUND`, le livre n'existe pas.",
                            "`BooksAlreadyExistsException` — `BOOKS_ALREADY_EXISTS`, une règle d'unicité est violée (ici l'ISBN).",
                            "`BooksInvalidDataException` — `BOOKS_INVALID_DATA`, un invariant de l'entité est violé.",
                            "`isBooksDomainException()` — un garde de type qui permet au contrôleur de distinguer les erreurs du domaine des bugs.",
                        ],
                    },
                ],
            },
            {
                id: "domain",
                title: "Les lever depuis le domaine et le cas d'usage",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Dans `books.entity.ts`, remplacez les trois `throw new Error(...)` de `validate()` par `BooksInvalidDataException` (le reste de l'entité ne change pas) :",
                    },
                    { kind: "code", tabs: ["books.entity.ts"], codes: [entityValidate] },
                    {
                        kind: "p",
                        text:
                            "Le cas d'usage ne renvoie plus `null` / `false` : une méthode privée `getOrFail()` lève `BooksNotFoundException`, si bien que `findById()`, `update()` et `delete()` renvoient toujours un résultat ou échouent avec une erreur parlante.",
                    },
                    { kind: "code", tabs: ["books.usecase.ts"], codes: [useCase] },
                ],
            },
            {
                id: "database-errors",
                title: "Traduire les erreurs de la base",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La contrainte `UNIQUE` sur `isbn` fait rejeter un doublon par PostgreSQL avec le code d'erreur `23505`. Seul le repository connaît PostgreSQL : c'est donc lui qui transforme ce code en `BooksAlreadyExistsException`. " +
                            "Voici les parties de `books.repository.ts` qui changent ; les requêtes et les fonctions de conversion de l'étape 5 restent identiques :",
                    },
                    { kind: "code", tabs: ["books.repository.ts"], codes: [repository] },
                    {
                        kind: "p",
                        text: "Toute autre erreur de la base est relancée telle quelle : ce n'est pas une règle métier, c'est un incident.",
                    },
                ],
            },
            {
                id: "controller",
                title: "Convertir les erreurs en HTTP dans le contrôleur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le contrôleur est la seule couche qui parle HTTP. `handleError()` associe chaque code du domaine à un statut avec `HttpStatusCode`, et renvoie le message et le code dans l'enveloppe `ResponseHandler.error`. " +
                            "Tout le reste est journalisé en détail avec `LoggerCore` et reçoit un message fixe : le client ne voit jamais de pile d'appels, d'erreur SQL ni de nom d'hôte.",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [controller] },
                    {
                        kind: "list",
                        items: [
                            "`BOOKS_NOT_FOUND` → **404**, `BOOKS_ALREADY_EXISTS` → **409**, `BOOKS_INVALID_DATA` → **422**, comme le recommande le fichier d'exception généré : un **400** signifie que la requête est mal formée (rejetée par `validate()`), un **422** qu'elle est bien formée mais viole une règle métier.",
                            "Erreurs imprévues → **500** `\"Internal server error\"` ; les détails partent dans les logs (console et `logs/app.log`).",
                            "Les vérifications de `null` de l'étape 6 disparaissent : c'est le cas d'usage qui lève l'erreur.",
                        ],
                    },
                    { kind: "code", tabs: ["réponse 409"], codes: [conflictResponse] },
                    {
                        kind: "callout",
                        title: "Et en dehors du contrôleur ?",
                        text:
                            "Une erreur levée par un middleware ou par une route sans `try / catch` atteint le gestionnaire d'erreurs qu'`opticore-webapp` monte après les routes : une 4xx garde son code, tout le reste devient un 500 avec un message générique. " +
                            "`statusForErrorCode()` d'`opticore-http-response` fait le même genre de correspondance pour les codes d'authentification (`INVALID_CREDENTIALS`, `ACCOUNT_BANNED`...) ; nous les retrouverons à l'étape suivante.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "lire un id inconnu répond `404 Not Found` avec `\"code\": \"BOOKS_NOT_FOUND\"` ;",
                            "le premier `Refactoring` répond `201 Created`, le second avec le même ISBN `409 Conflict` ;",
                            "le livre publié en 2099 passe le validateur (`max: 2100`) mais viole l'invariant de l'entité : `422 Unprocessable Entity` avec `\"code\": \"BOOKS_INVALID_DATA\"`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "N'importe qui peut encore créer ou supprimer des livres. L'étape suivante ajoute des comptes, une connexion qui délivre des JWT et une garde sur chaque route d'écriture.",
                    },
                ],
            },
        ],
    },
};
