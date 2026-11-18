import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const containerTs = `import { SContainer, TDependency } from "opticore-dependency-inject";
import { IBooksRepository } from "../features/books/application/ports/repositories/books.repository.interface";
import { BooksUseCase } from "../features/books/application/use-cases/books.usecase";
import { BooksRepository } from "../features/books/infrastructure/adapters/repositories/books.repository";

export const BOOKS_REPOSITORY = "BooksRepository";
export const BOOKS_USE_CASE = "BooksUseCase";
export const REQUEST_ID = "RequestId";

const providers: TDependency[] = [
    {
        key: BOOKS_REPOSITORY,
        factory: (): IBooksRepository => new BooksRepository(),
        scope: "singleton",
    },
    {
        key: BOOKS_USE_CASE,
        factory: (container?: SContainer): BooksUseCase =>
            new BooksUseCase(container!.resolve<IBooksRepository>(BOOKS_REPOSITORY)),
        scope: "singleton",
    },
    {
        key: REQUEST_ID,
        factory: (): string => crypto.randomUUID(),
        scope: "transient",
    },
];

export const createContainer = (overrides: TDependency[] = []): SContainer =>
    new SContainer("en", [...overrides, ...providers]);

export const container: SContainer = createContainer();`;

const controllerTs = `import { container, BOOKS_USE_CASE } from "../../../../../core/container";

export class BooksController {
    private static buildUseCase(): BooksUseCase {
        return container.getService<BooksUseCase>(BOOKS_USE_CASE);
    }
}`;

const testTs = `import { test } from "node:test";
import assert from "node:assert/strict";
import { BOOKS_REPOSITORY, BOOKS_USE_CASE, REQUEST_ID, createContainer } from "../../../src/core/container";
import { BooksUseCase } from "../../../src/features/books/application/use-cases/books.usecase";
import { InMemoryBooksRepository } from "../books/in-memory-books.repository";

test("the use case gets the fake repository registered first", async () => {
    const repository = new InMemoryBooksRepository();
    const container = createContainer([{ key: BOOKS_REPOSITORY, factory: () => repository }]);

    const useCase = container.getService<BooksUseCase>(BOOKS_USE_CASE);
    await useCase.create({ title: "Dune", author: "Frank Herbert" });

    assert.equal((await repository.findAll()).length, 1);
});

test("a singleton is shared, a transient is rebuilt", () => {
    const container = createContainer([{ key: BOOKS_REPOSITORY, factory: () => new InMemoryBooksRepository() }]);

    assert.equal(container.resolve(BOOKS_USE_CASE), container.resolve(BOOKS_USE_CASE));
    assert.notEqual(container.resolve<string>(REQUEST_ID), container.resolve<string>(REQUEST_ID));
});

test("an unknown key throws", () => {
    const container = createContainer();
    assert.throws(() => container.resolve("Missing"), /Dependency with key 'Missing' not found/);
});`;

const checkpoint = `npm test`;

const checkpointOutput = `✔ the use case gets the fake repository registered first
✔ a singleton is shared, a transient is rebuilt
✔ an unknown key throws`;

export const testingDiRecipe: ModuleDocI18n = {
    en: {
        title: "Swap dependencies in tests",
        lede:
            "Resolve your services from an `SContainer` and replace any of them in a test — a fake repository instead of PostgreSQL — " +
            "without touching the use case or the controller.",
        packages: ["opticore-dependency-inject"],
        sections: [
            {
                id: "why",
                title: "Why a container of your own",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The `dependencies` key of `app.config.ts` registers providers in the web server's own container, which the startup context does not expose. " +
                            "To resolve your services (and replace them in tests), build your container in one module, `src/core/container.ts`, with a factory that accepts **overrides**.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`new SContainer(language, dependencies)` — the language comes first; it is used for the container's own error messages.",
                            "**The first registration of a key wins**: the constructor skips a key already registered. Putting the overrides first is enough to replace a provider.",
                            "Singletons are built as soon as the container is created (and once): the use case receives the repository that was registered for its key at that moment.",
                        ],
                    },
                ],
            },
            {
                id: "container",
                title: "The application container",
                blocks: [
                    { kind: "code", tabs: ["src/core/container.ts"], codes: [containerTs] },
                    {
                        kind: "list",
                        items: [
                            "A factory receives the container when it runs: declare it as `(container?: SContainer) => ...` (the `TDependency` type declares `factory: () => any`, so the parameter must be optional).",
                            "`scope: \"singleton\"` (default) — one instance per container; `\"transient\"` — a new value at every `resolve()`.",
                            "`getService<T>(key)` and `resolve<T>(key)` both throw `Dependency with key '...' not found` for an unknown key; a dependency cycle throws `Circular dependency detected: A -> B -> A`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "The controller now takes its use case from the container instead of building it:",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [controllerTs] },
                ],
            },
            {
                id: "tests",
                title: "Replace a provider in a test",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Each test builds its own container with `createContainer([...])`. The fake repository is the `InMemoryBooksRepository` of the tutorial's testing step: " +
                            "the use case under test is the real one, only its storage changes.",
                    },
                    { kind: "code", tabs: ["tests/unit/container/container.test.ts"], codes: [testTs] },
                    {
                        kind: "callout",
                        title: "Do not swap after construction.",
                        text:
                            "`container.register(key, factory)` does replace a registration, but singletons that already depend on the old one keep it (the use case was built with the real repository). " +
                            "Build a new container with the override instead, as above.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell", "output"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "No database is needed: in the tests' containers the override takes the key, so the use case only ever talks to the in-memory repository. " +
                            "The module's default `container` does build a real `BooksRepository` when it is imported, but postgres.js only connects on the first query, which never comes. " +
                            "Going further: `/docs/modules/dependency-injection` and `/api/opticore-dependency-inject`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Remplacer des dépendances dans les tests",
        lede:
            "Résoudre vos services depuis un `SContainer` et en remplacer n'importe lequel dans un test — un faux repository au lieu de PostgreSQL — " +
            "sans toucher au cas d'usage ni au contrôleur.",
        packages: ["opticore-dependency-inject"],
        sections: [
            {
                id: "why",
                title: "Pourquoi un conteneur à vous",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La clé `dependencies` d'`app.config.ts` enregistre des providers dans le conteneur propre du serveur web, que le contexte de démarrage n'expose pas. " +
                            "Pour résoudre vos services (et les remplacer dans les tests), construisez votre conteneur dans un module, `src/core/container.ts`, avec une fabrique qui accepte des **remplacements**.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`new SContainer(langue, dépendances)` — la langue vient en premier ; elle sert aux messages d'erreur du conteneur.",
                            "**Le premier enregistrement d'une clé gagne** : le constructeur ignore une clé déjà enregistrée. Placer les remplacements en tête suffit à remplacer un provider.",
                            "Les singletons sont construits dès la création du conteneur (et une seule fois) : le cas d'usage reçoit le repository enregistré pour sa clé à ce moment-là.",
                        ],
                    },
                ],
            },
            {
                id: "container",
                title: "Le conteneur de l'application",
                blocks: [
                    { kind: "code", tabs: ["src/core/container.ts"], codes: [containerTs] },
                    {
                        kind: "list",
                        items: [
                            "Une factory reçoit le conteneur quand elle s'exécute : déclarez-la `(container?: SContainer) => ...` (le type `TDependency` déclare `factory: () => any`, le paramètre doit donc être optionnel).",
                            "`scope: \"singleton\"` (par défaut) — une instance par conteneur ; `\"transient\"` — une nouvelle valeur à chaque `resolve()`.",
                            "`getService<T>(key)` et `resolve<T>(key)` lèvent tous deux `Dependency with key '...' not found` pour une clé inconnue ; un cycle de dépendances lève `Circular dependency detected: A -> B -> A`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Le contrôleur prend maintenant son cas d'usage dans le conteneur au lieu de le construire :",
                    },
                    { kind: "code", tabs: ["books.controller.ts"], codes: [controllerTs] },
                ],
            },
            {
                id: "tests",
                title: "Remplacer un provider dans un test",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chaque test construit son propre conteneur avec `createContainer([...])`. Le faux repository est l'`InMemoryBooksRepository` de l'étape de tests du tutoriel : " +
                            "le cas d'usage testé est le vrai, seul son stockage change.",
                    },
                    { kind: "code", tabs: ["tests/unit/container/container.test.ts"], codes: [testTs] },
                    {
                        kind: "callout",
                        title: "Ne remplacez pas après la construction.",
                        text:
                            "`container.register(key, factory)` remplace bien un enregistrement, mais les singletons qui dépendent déjà de l'ancien le gardent (le cas d'usage a été construit avec le vrai repository). " +
                            "Construisez plutôt un nouveau conteneur avec le remplacement, comme ci-dessus.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell", "sortie"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Aucune base de données n'est nécessaire : dans les conteneurs des tests, le remplacement prend la clé, donc le cas d'usage ne parle qu'au repository en mémoire. " +
                            "Le `container` par défaut du module construit bien un vrai `BooksRepository` à l'import, mais postgres.js ne se connecte qu'à la première requête, qui n'arrive jamais. " +
                            "Pour aller plus loin : `/docs/modules/dependency-injection` et `/api/opticore-dependency-inject`.",
                    },
                ],
            },
        ],
    },
};
