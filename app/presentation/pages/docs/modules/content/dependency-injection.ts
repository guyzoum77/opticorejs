import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-dependency-inject`;

const basic = `import { SContainer, type TDependency } from "opticore-dependency-inject";

class UserRepository {
    findById(id: number) {
        return { id, name: "John" };
    }
}

class UserService {
    constructor(private readonly repo: UserRepository) {}
    get(id: number) {
        return this.repo.findById(id);
    }
}

const dependencies: TDependency[] = [
    // singleton by default
    { key: "UserRepository", factory: () => new UserRepository() },
    // the factory receives the container
    {
        key: "UserService",
        factory: (c: SContainer) => new UserService(c.resolve<UserRepository>("UserRepository")),
        scope: "singleton",
    },
];

// ⚠ the language comes first, then the dependencies
const container = new SContainer("en", dependencies);

container.getService<UserService>("UserService").get(1);`;

const scopes = `import { SContainer } from "opticore-dependency-inject";

const container = new SContainer("en", [
    { key: "Config", factory: () => loadConfig() },                                   // singleton
    { key: "RequestId", factory: () => crypto.randomUUID(), scope: "transient" },     // new value each time
]);

container.resolve("Config") === container.resolve("Config");          // true  (same instance)
container.resolve("RequestId") !== container.resolve("RequestId");    // true  (new instance)`;

const api = `container.register("Clock", () => new Date(), "transient");

container.isRegistered("Clock");          // true
container.resolve<Date>("Clock");         // a new Date
container.getService<Date>("Clock");      // same as resolve()
container.listDependencies();             // registered keys
container.getServices();                  // { key: instance } — resolves everything`;

const featureRepo = `// src/features/invoice/application/ports/repositories/invoice.repository.interface.ts
export interface IInvoiceRepository {
    findById(id: string): Promise<InvoiceEntity | null>;
    save(invoice: InvoiceEntity): Promise<void>;
}`;

const featureProvider = `// src/helpers/providers/dependencies.provider.ts
import type { TDependency } from "opticore-dependency-inject";
import { PostgresInvoiceRepository } from "../../features/invoice/infrastructure/adapters/repositories/invoice.repository";
import { InvoiceUseCase } from "../../features/invoice/application/use-cases/invoice.usecase";
import { InvoiceController } from "../../features/invoice/infrastructure/adapters/controllers/invoice.controller";

export const dependenciesProvider: TDependency[] = [
    // infrastructure → behind the port
    { key: "InvoiceRepository", factory: () => new PostgresInvoiceRepository(db) },

    // application → depends on the port only
    { key: "InvoiceUseCase", factory: (c) => new InvoiceUseCase(c.resolve("InvoiceRepository")) },

    // presentation → depends on the use case
    { key: "InvoiceController", factory: (c) => new InvoiceController(c.resolve("InvoiceUseCase")) },
];`;

const bootstrap = `// src/app.config.ts
import { IWebServerConfig } from "opticore-webapp";
import { dependenciesProvider } from "./helpers/providers/dependencies.provider";

export const appConfig: IWebServerConfig = {
    // ...server, routers
    dependencies: dependenciesProvider,   // registered once the server is listening
};`;

const testing = `// invoice.usecase.spec.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { SContainer } from "opticore-dependency-inject";
import { InvoiceUseCase } from "./invoice.usecase";

class InMemoryInvoiceRepository {
    private rows = new Map<string, InvoiceEntity>();
    async findById(id: string) { return this.rows.get(id) ?? null; }
    async save(invoice: InvoiceEntity) { this.rows.set(invoice.id, invoice); }
}

test("returns null for an unknown invoice", async () => {
    const container = new SContainer("en", [
        // same key as in production, different implementation
        { key: "InvoiceRepository", factory: () => new InMemoryInvoiceRepository() },
        { key: "InvoiceUseCase", factory: (c) => new InvoiceUseCase(c.resolve("InvoiceRepository")) },
    ]);

    const useCase = container.resolve<InvoiceUseCase>("InvoiceUseCase");
    assert.equal(await useCase.findById("missing"), null);
});`;

const errors = `container.resolve("Unknown");
// logs a translated error, then throws:
// Error: Dependency with key 'Unknown' not found

new SContainer("en", [
    { key: "A", factory: (c) => c.resolve("B") },
    { key: "B", factory: (c) => c.resolve("A") },
]);
// Error: Circular dependency detected: A -> B -> A`;

const reflect = `// tsconfig.json → "experimentalDecorators": true, "emitDecoratorMetadata": true
import "reflect-metadata";
import { SContainer } from "opticore-dependency-inject";

function Injectable(): ClassDecorator {
    return () => {};   // any decorator makes TypeScript emit "design:paramtypes"
}

@Injectable()
class ReportService {
    constructor(private readonly repo: UserRepository) {}
}

const container = new SContainer("en", [{ key: UserRepository, factory: () => new UserRepository() }]);
const service = container.resolveWithDependencies(ReportService);`;

export const diDoc: ModuleDocI18n = {
    en: {
        title: "Dependency injection",
        lede:
            "`opticore-dependency-inject` is the lightweight IoC container of OptiCoreJS. It keeps your use cases independent from their " +
            "implementations: you declare **providers** once, and each layer only asks for the abstraction it needs.",
        packages: ["opticore-dependency-inject"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A provider is a `TDependency`: `{ key, factory, scope? }`. The `key` is a string (recommended), a symbol or a class; " +
                            "the `factory` builds the instance and receives the container, so it can resolve its own dependencies; the `scope` is `singleton` (default) or `transient`.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    { kind: "code", tabs: ["container.ts"], codes: [basic] },
                    {
                        kind: "callout",
                        title: "Note:",
                        text:
                            "the constructor signature is `new SContainer(localLanguage, dependencies?)`. The language (`\"en\"` or `\"fr\"`) is used for the error messages.",
                    },
                ],
            },
            {
                id: "scopes",
                title: "Scopes",
                blocks: [
                    { kind: "code", tabs: ["scopes.ts"], codes: [scopes] },
                    {
                        kind: "list",
                        items: [
                            "`singleton` — one instance for the whole application. Singletons are created **eagerly**, as soon as the container is built: an error in a factory shows up at startup.",
                            "`transient` — a new instance on every `resolve()`. Use it for stateful objects (request id, unit of work...).",
                        ],
                    },
                ],
            },
            {
                id: "api",
                title: "Container API",
                blocks: [
                    { kind: "code", tabs: ["api.ts"], codes: [api] },
                    {
                        kind: "list",
                        items: [
                            "`register<T>(key, factory, scope = \"singleton\")` — adds a provider after construction.",
                            "`resolve<T>(key)` / `getService<T>(key)` — returns the instance.",
                            "`isRegistered(key)` — `true` if a provider exists for the key.",
                            "`listDependencies()` — the registered keys, handy for debugging.",
                            "`getServices()` — resolves every provider and returns a `{ key: instance }` map.",
                        ],
                    },
                ],
            },
            {
                id: "clean-architecture",
                title: "Use case: wiring a clean-architecture feature",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The use case only knows the repository **port** (an interface). The concrete Postgres repository is chosen in a single place, the providers file, " +
                            "and the controller receives the use case already built.",
                    },
                    {
                        kind: "code",
                        tabs: ["invoice.repository.interface.ts", "dependencies.provider.ts", "app.config.ts"],
                        codes: [featureRepo, featureProvider, bootstrap],
                    },
                    {
                        kind: "p",
                        text:
                            "Passing the providers to the `dependencies` key of `bootstrapWebServer()` registers them in the application container (see Web application).",
                    },
                ],
            },
            {
                id: "testing",
                title: "Use case: swapping a provider in tests",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Because everything goes through keys, a test builds its own container with the same keys and in-memory implementations. No mocking library is required.",
                    },
                    { kind: "code", tabs: ["invoice.usecase.spec.ts"], codes: [testing] },
                ],
            },
            {
                id: "errors",
                title: "Errors",
                blocks: [
                    { kind: "code", tabs: ["errors.ts"], codes: [errors] },
                    {
                        kind: "list",
                        items: [
                            "An unknown key logs a translated error (English or French) and throws `Dependency with key 'X' not found`.",
                            "A cycle between factories throws `Circular dependency detected: A -> B -> A`, with the full path.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "keys are converted to strings: a class becomes its name and a symbol becomes `Symbol(description)`. Two symbols with the same description therefore collide — prefer unique string keys.",
                    },
                ],
            },
            {
                id: "auto-resolve",
                title: "Advanced: resolving constructor parameters",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`resolveWithDependencies(Class)` instantiates a class by resolving its constructor parameters from their types. It relies on the `design:paramtypes` metadata, so you must " +
                            "install and import `reflect-metadata`, enable `emitDecoratorMetadata`, and put a decorator on the class (the package doesn't provide one).",
                    },
                    { kind: "code", tabs: ["report.service.ts"], codes: [reflect] },
                ],
            },
        ],
    },
    fr: {
        title: "Injection de dépendances",
        lede:
            "`opticore-dependency-inject` est le conteneur IoC léger d'OptiCoreJS. Il garde vos cas d'usage indépendants de leurs " +
            "implémentations : vous déclarez vos **providers** une seule fois, et chaque couche ne demande que l'abstraction dont elle a besoin.",
        packages: ["opticore-dependency-inject"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un provider est un `TDependency` : `{ key, factory, scope? }`. La `key` est une chaîne (recommandé), un symbole ou une classe ; " +
                            "la `factory` construit l'instance et reçoit le conteneur, ce qui lui permet de résoudre ses propres dépendances ; le `scope` vaut `singleton` (par défaut) ou `transient`.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    { kind: "code", tabs: ["container.ts"], codes: [basic] },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "la signature du constructeur est `new SContainer(localLanguage, dependencies?)`. La langue (`\"en\"` ou `\"fr\"`) sert aux messages d'erreur.",
                    },
                ],
            },
            {
                id: "scopes",
                title: "Scopes",
                blocks: [
                    { kind: "code", tabs: ["scopes.ts"], codes: [scopes] },
                    {
                        kind: "list",
                        items: [
                            "`singleton` — une seule instance pour toute l'application. Les singletons sont créés **immédiatement**, dès la construction du conteneur : une erreur dans une factory apparaît donc au démarrage.",
                            "`transient` — une nouvelle instance à chaque `resolve()`. À utiliser pour les objets porteurs d'état (identifiant de requête, unit of work...).",
                        ],
                    },
                ],
            },
            {
                id: "api",
                title: "API du conteneur",
                blocks: [
                    { kind: "code", tabs: ["api.ts"], codes: [api] },
                    {
                        kind: "list",
                        items: [
                            "`register<T>(key, factory, scope = \"singleton\")` — ajoute un provider après la construction.",
                            "`resolve<T>(key)` / `getService<T>(key)` — renvoie l'instance.",
                            "`isRegistered(key)` — `true` si un provider existe pour cette clé.",
                            "`listDependencies()` — les clés enregistrées, pratique pour déboguer.",
                            "`getServices()` — résout tous les providers et renvoie un objet `{ clé: instance }`.",
                        ],
                    },
                ],
            },
            {
                id: "clean-architecture",
                title: "Cas d'usage : câbler une feature Clean Architecture",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le cas d'usage ne connaît que le **port** du repository (une interface). Le repository Postgres concret est choisi à un seul endroit, le fichier des providers, " +
                            "et le contrôleur reçoit le cas d'usage déjà construit.",
                    },
                    {
                        kind: "code",
                        tabs: ["invoice.repository.interface.ts", "dependencies.provider.ts", "app.config.ts"],
                        codes: [featureRepo, featureProvider, bootstrap],
                    },
                    {
                        kind: "p",
                        text:
                            "Passer les providers à la clé `dependencies` de `bootstrapWebServer()` les enregistre dans le conteneur de l'application (voir Application web).",
                    },
                ],
            },
            {
                id: "testing",
                title: "Cas d'usage : remplacer un provider dans les tests",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Comme tout passe par des clés, un test construit son propre conteneur avec les mêmes clés et des implémentations en mémoire. Aucune librairie de mock n'est nécessaire.",
                    },
                    { kind: "code", tabs: ["invoice.usecase.spec.ts"], codes: [testing] },
                ],
            },
            {
                id: "errors",
                title: "Erreurs",
                blocks: [
                    { kind: "code", tabs: ["errors.ts"], codes: [errors] },
                    {
                        kind: "list",
                        items: [
                            "Une clé inconnue journalise une erreur traduite (anglais ou français) puis lève `Dependency with key 'X' not found`.",
                            "Un cycle entre factories lève `Circular dependency detected: A -> B -> A`, avec le chemin complet.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "les clés sont converties en chaînes : une classe devient son nom et un symbole devient `Symbol(description)`. Deux symboles de même description entrent donc en collision — préférez des clés texte uniques.",
                    },
                ],
            },
            {
                id: "auto-resolve",
                title: "Avancé : résoudre les paramètres du constructeur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`resolveWithDependencies(Classe)` instancie une classe en résolvant les paramètres de son constructeur d'après leur type. Elle s'appuie sur la métadonnée `design:paramtypes` : il faut donc " +
                            "installer et importer `reflect-metadata`, activer `emitDecoratorMetadata` et poser un décorateur sur la classe (le package n'en fournit pas).",
                    },
                    { kind: "code", tabs: ["report.service.ts"], codes: [reflect] },
                ],
            },
        ],
    },
};
