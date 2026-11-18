import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const testScript = `{
  "scripts": {
    "test": "tsx --test \\"tests/**/*.test.ts\\""
  }
}`;

const testsTree = `tests/
├── unit/
│   └── books/
│       ├── in-memory-books.repository.ts
│       └── books.usecase.test.ts
└── integration/
    └── http/
        └── books.http.test.ts`;

const inMemoryRepository = `import { IBooksRepository } from "../../../src/features/books/application/ports/repositories/books.repository.interface";
import { BooksEntity } from "../../../src/features/books/domain/entities/books.entity";

export class InMemoryBooksRepository implements IBooksRepository {
    private readonly store: Map<string, BooksEntity> = new Map();

    async findAll(): Promise<BooksEntity[]> {
        return Array.from(this.store.values());
    }

    async findById(id: string): Promise<BooksEntity | null> {
        return this.store.get(id) ?? null;
    }

    async create(entity: BooksEntity): Promise<BooksEntity> {
        this.store.set(entity.id, entity);
        return entity;
    }

    async update(entity: BooksEntity): Promise<BooksEntity | null> {
        if (!this.store.has(entity.id)) {
            return null;
        }
        this.store.set(entity.id, entity);
        return entity;
    }

    async delete(id: string): Promise<boolean> {
        return this.store.delete(id);
    }
}`;

const useCaseTest = `import { test } from "node:test";
import assert from "node:assert/strict";
import { BooksUseCase } from "../../../src/features/books/application/use-cases/books.usecase";
import {
    BooksInvalidDataException,
    BooksNotFoundException,
} from "../../../src/features/books/domain/exceptions/books.exception";
import { InMemoryBooksRepository } from "./in-memory-books.repository";

const newUseCase = (): BooksUseCase => new BooksUseCase(new InMemoryBooksRepository());

test("BooksUseCase creates, reads, updates and deletes a book", async () => {
    const useCase = newUseCase();

    const created = await useCase.create({ title: "Dune", author: "Frank Herbert", publishedYear: 1965 });
    assert.match(created.id, /^[0-9a-f-]{36}$/);
    assert.equal(created.available, true);
    assert.equal(created.isbn, null);

    assert.equal((await useCase.findById(created.id)).title, "Dune");
    assert.equal((await useCase.findAll()).length, 1);

    const updated = await useCase.update({ id: created.id, available: false });
    assert.equal(updated.available, false);
    assert.equal(updated.title, "Dune");

    await useCase.delete(created.id);
    assert.equal((await useCase.findAll()).length, 0);
});

test("BooksUseCase reports an unknown book with BooksNotFoundException", async () => {
    const useCase = newUseCase();

    await assert.rejects(useCase.findById("missing"), BooksNotFoundException);
    await assert.rejects(useCase.update({ id: "missing", title: "Emma" }), BooksNotFoundException);
    await assert.rejects(useCase.delete("missing"), BooksNotFoundException);
});

test("BooksUseCase refuses a book published in the future", async () => {
    const useCase = newUseCase();
    const nextYear: number = new Date().getFullYear() + 1;

    await assert.rejects(
        useCase.create({ title: "Not yet", author: "Nobody", publishedYear: nextYear }),
        BooksInvalidDataException
    );
});`;

const httpTest = `import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { express } from "opticore-express";
import { HttpStatusCode } from "opticore-http-response";
import { JWToken } from "opticore-jwt";
import { BooksHandlerRouter } from "../../../src/features/books/infrastructure/routes/books.router.handler";

const SECRET = "test-secret-with-at-least-32-bytes!";

let server: Server;
let baseUrl: string;

before(async () => {
    process.env.JWT_ACCESS_SECRET = SECRET;
    const app = express();
    const books = BooksHandlerRouter();
    app.use(express.json());
    app.use(books.path || "/", books.handler);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", () => resolve()));
    baseUrl = \`http://127.0.0.1:\${(server.address() as AddressInfo).port}\`;
});

after(() => new Promise<void>((resolve) => server.close(() => resolve())));

const tokenSignedWith = (secret: string): string =>
    JWToken.sign({ sub: "test-user" }, secret, "HS256", "sha256", { expiresIn: "5m" });

const send = (method: string, path: string, body?: unknown, token?: string): Promise<Response> =>
    fetch(\`\${baseUrl}\${path}\`, {
        method,
        headers: {
            ...(body === undefined ? {} : { "content-type": "application/json" }),
            ...(token === undefined ? {} : { authorization: \`Bearer \${token}\` }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });

test("HTTP: the write routes refuse a request without a valid token (401)", async () => {
    const anonymous = await send("POST", "/books", { title: "Dune", author: "Frank Herbert" });
    assert.equal(anonymous.status, HttpStatusCode.UNAUTHORIZED);
    assert.equal((await anonymous.json()).statusCode, HttpStatusCode.UNAUTHORIZED);

    const forged = await send("POST", "/books", { title: "Dune", author: "Frank Herbert" }, tokenSignedWith("another-secret-with-32-bytes-at-least"));
    assert.equal(forged.status, HttpStatusCode.UNAUTHORIZED);

    const deletion = await send("DELETE", "/books/0b8f3d2c-7a41-4c4f-9a43-2f1d8c6e5b10");
    assert.equal(deletion.status, HttpStatusCode.UNAUTHORIZED);
});

test("HTTP: an invalid body is refused by the validation (400) once authenticated", async () => {
    const response = await send("POST", "/books", { author: "Frank Herbert" }, tokenSignedWith(SECRET));
    assert.equal(response.status, HttpStatusCode.BAD_REQUEST);

    const body = await response.json();
    assert.equal(body.message, "Validation failed");
    assert.ok(Array.isArray(body.errors.title));
});`;

const run = `npm test`;

const output = `✔ BooksUseCase creates, reads, updates and deletes a book
✔ BooksUseCase reports an unknown book with BooksNotFoundException
✔ BooksUseCase refuses a book published in the future
✔ HTTP: the write routes refuse a request without a valid token (401)
✔ HTTP: an invalid body is refused by the validation (400) once authenticated`;

export const testingStep: ModuleDocI18n = {
    en: {
        title: "Test the application",
        lede:
            "The API works when we try it by hand; tests make sure it keeps working when we change it. The project created by the installer is " +
            "already set up for tests: Node's built-in runner (`node:test`) driven by `tsx`, no extra framework to install.",
        packages: ["opticore-express", "opticore-jwt", "opticore-http-response"],
        sections: [
            {
                id: "setup",
                title: "How tests run in the project",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`npm test` runs every `*.test.ts` file under `tests/` with `tsx`, which executes TypeScript directly. The template ships examples for " +
                            "the sample feature in `tests/unit/users-test/` and `tests/integration/http/users.http.test.ts`; we write ours the same way:",
                    },
                    { kind: "code", tabs: ["package.json"], codes: [testScript] },
                    { kind: "tree", tabs: ["tests"], trees: [testsTree] },
                    {
                        kind: "p",
                        text:
                            "Two kinds of tests fit the Clean Architecture split: **unit tests** for the use case, which only needs the repository port, and **HTTP tests** " +
                            "for what happens in front of the controller (guard and validation). Neither needs PostgreSQL.",
                    },
                ],
            },
            {
                id: "unit",
                title: "Unit tests: the use case with an in-memory repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`BooksUseCase` depends on `IBooksRepository`, not on PostgreSQL. A test can therefore give it a repository that keeps the books in a `Map` — " +
                            "the same contract, no database:",
                    },
                    { kind: "code", tabs: ["in-memory-books.repository.ts"], codes: [inMemoryRepository] },
                    {
                        kind: "p",
                        text:
                            "The tests go through the whole life of a book, then check the domain errors added in the error handling step: an unknown id raises " +
                            "`BooksNotFoundException`, a publication year in the future raises `BooksInvalidDataException`:",
                    },
                    { kind: "code", tabs: ["books.usecase.test.ts"], codes: [useCaseTest] },
                    {
                        kind: "callout",
                        title: "Why this is the payoff of the architecture.",
                        text:
                            "Swapping `BooksRepository` for `InMemoryBooksRepository` needs no mocking library and no change in the use case: it only knows the port. " +
                            "These tests run in milliseconds.",
                    },
                ],
            },
            {
                id: "http",
                title: "HTTP tests: guard and validation",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Like the template's `users.http.test.ts`, mount the feature's route handler on a bare `express()` app listening on a random port, then call it " +
                            "with `fetch`. The test sets its own `JWT_ACCESS_SECRET` and signs tokens with `JWToken.sign()`:",
                    },
                    { kind: "code", tabs: ["books.http.test.ts"], codes: [httpTest] },
                    {
                        kind: "list",
                        items: [
                            "a request without a token, or with a token signed by another secret, never reaches the controller: `requireJwt` answers `401`;",
                            "with a valid token, a body without `title` is stopped by `validate(createBooksSchema)`: `400` with `errors.title`;",
                            "both cases answer before the controller, so the database is never queried — `postgres.getConnection()` only connects on the first query.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Going further.",
                        text:
                            "To test the full path down to PostgreSQL, run the same HTTP test against a dedicated test database (a separate `DATA_BASE_NAME`) " +
                            "and apply the migrations before the run.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "p", text: "Run the whole suite:" },
                    { kind: "code", tabs: ["shell"], codes: [run], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Your five tests pass, next to the template's own tests for `users-test` (we remove that sample feature in the next step), and the summary reports `fail 0`. Among the results:",
                    },
                    { kind: "code", tabs: ["output"], codes: [output], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Everything is in place. The last step prepares the application for production: configuration, cleanup and deployment with pm2.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Tester l'application",
        lede:
            "L'API fonctionne quand on l'essaie à la main ; les tests garantissent qu'elle continue de fonctionner quand on la modifie. Le projet créé par " +
            "l'installeur est déjà prêt pour les tests : le runner intégré de Node (`node:test`) piloté par `tsx`, sans framework supplémentaire à installer.",
        packages: ["opticore-express", "opticore-jwt", "opticore-http-response"],
        sections: [
            {
                id: "setup",
                title: "Comment les tests s'exécutent dans le projet",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`npm test` exécute tous les fichiers `*.test.ts` de `tests/` avec `tsx`, qui lance directement le TypeScript. Le template fournit des exemples " +
                            "pour la feature d'exemple dans `tests/unit/users-test/` et `tests/integration/http/users.http.test.ts` ; on écrit les nôtres de la même façon :",
                    },
                    { kind: "code", tabs: ["package.json"], codes: [testScript] },
                    { kind: "tree", tabs: ["tests"], trees: [testsTree] },
                    {
                        kind: "p",
                        text:
                            "Deux types de tests suivent le découpage Clean Architecture : des **tests unitaires** pour le use case, qui n'a besoin que du port de repository, " +
                            "et des **tests HTTP** pour ce qui se passe devant le contrôleur (garde et validation). Aucun n'a besoin de PostgreSQL.",
                    },
                ],
            },
            {
                id: "unit",
                title: "Tests unitaires : le use case avec un repository en mémoire",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`BooksUseCase` dépend de `IBooksRepository`, pas de PostgreSQL. Un test peut donc lui donner un repository qui garde les livres dans une `Map` — " +
                            "même contrat, sans base de données :",
                    },
                    { kind: "code", tabs: ["in-memory-books.repository.ts"], codes: [inMemoryRepository] },
                    {
                        kind: "p",
                        text:
                            "Les tests parcourent toute la vie d'un livre, puis vérifient les erreurs de domaine ajoutées à l'étape de gestion des erreurs : un id inconnu " +
                            "lève `BooksNotFoundException`, une année de publication dans le futur lève `BooksInvalidDataException` :",
                    },
                    { kind: "code", tabs: ["books.usecase.test.ts"], codes: [useCaseTest] },
                    {
                        kind: "callout",
                        title: "C'est tout l'intérêt de l'architecture.",
                        text:
                            "Remplacer `BooksRepository` par `InMemoryBooksRepository` ne demande ni bibliothèque de mocks ni modification du use case : il ne connaît que le port. " +
                            "Ces tests s'exécutent en quelques millisecondes.",
                    },
                ],
            },
            {
                id: "http",
                title: "Tests HTTP : garde et validation",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Comme le `users.http.test.ts` du template, montez le route handler de la feature sur une application `express()` nue qui écoute sur un port " +
                            "aléatoire, puis appelez-la avec `fetch`. Le test définit son propre `JWT_ACCESS_SECRET` et signe ses jetons avec `JWToken.sign()` :",
                    },
                    { kind: "code", tabs: ["books.http.test.ts"], codes: [httpTest] },
                    {
                        kind: "list",
                        items: [
                            "une requête sans jeton, ou avec un jeton signé par un autre secret, n'atteint jamais le contrôleur : `requireJwt` répond `401` ;",
                            "avec un jeton valide, un corps sans `title` est arrêté par `validate(createBooksSchema)` : `400` avec `errors.title` ;",
                            "les deux cas répondent avant le contrôleur : la base n'est jamais interrogée — `postgres.getConnection()` ne se connecte qu'à la première requête.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Pour aller plus loin.",
                        text:
                            "Pour tester tout le chemin jusqu'à PostgreSQL, lancez le même test HTTP sur une base de test dédiée (un `DATA_BASE_NAME` séparé) " +
                            "et appliquez les migrations avant l'exécution.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point d'étape",
                blocks: [
                    { kind: "p", text: "Lancez toute la suite :" },
                    { kind: "code", tabs: ["shell"], codes: [run], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Vos cinq tests passent, à côté des tests du template pour `users-test` (on supprime cette feature d'exemple à l'étape suivante), et le résumé indique `fail 0`. Parmi les résultats :",
                    },
                    { kind: "code", tabs: ["sortie"], codes: [output], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Tout est en place. La dernière étape prépare l'application pour la production : configuration, nettoyage et déploiement avec pm2.",
                    },
                ],
            },
        ],
    },
};
