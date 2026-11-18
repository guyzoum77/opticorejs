import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const runCmd = `# standalone
npx create-feature-module

# through the unified CLI
opticore feature`;

const scriptJson = `{
    "scripts": {
        "feature": "create-feature-module"
    }
}`;

const treeFull = `src/features/<featureName>/
├── domain/
│   ├── entities/
│   │   └── <featureName>.entity.ts
│   ├── events/
│   │   └── <featureName>.event.ts
│   └── exceptions/
│       └── <featureName>.exception.ts
├── application/
│   ├── dtos/
│   │   └── <featureName>.dto.ts
│   ├── use-cases/
│   │   └── <featureName>.usecase.ts
│   └── ports/
│       ├── repositories/
│       │   └── <featureName>.repository.interface.ts
│       ├── presenters/
│       │   └── <featureName>.presenter.interface.ts
│       └── services/
│           └── <featureName>.service.ts
└── infrastructure/
    ├── adapters/
    │   ├── controllers/
    │   │   └── <featureName>.controller.ts
    │   ├── repositories/
    │   │   └── <featureName>.repository.ts
    │   └── presenters/
    │       └── <featureName>.presenter.ts
    └── routes/
        ├── <featureName>.router.handler.ts
        └── <featureName>.router.ts`;

const treeSimple = `src/features/<featureName>/
├── models/
│   └── <featureName>.model.ts
├── repositories/
│   └── <featureName>.repository.ts
├── services/
│   └── <featureName>.service.ts
├── controllers/
│   └── <featureName>.controller.ts
└── routes/
    ├── <featureName>.router.handler.ts
    └── <featureName>.router.ts`;

const treeMvc = `src/features/<featureName>/
├── models/
│   └── <featureName>.model.ts
├── views/
│   └── <featureName>.view.ts
├── controllers/
│   └── <featureName>.controller.ts
└── routes/
    ├── <featureName>.router.handler.ts
    └── <featureName>.router.ts`;

const treeLayered = `src/features/<featureName>/
├── entities/
│   └── <featureName>.entity.ts
├── dto/
│   └── <featureName>.dto.ts
├── repositories/
│   └── <featureName>.repository.ts
├── services/
│   └── <featureName>.service.ts
├── controllers/
│   └── <featureName>.controller.ts
└── routes/
    ├── <featureName>.router.handler.ts
    └── <featureName>.router.ts`;

const generatedController = `// infrastructure/adapters/controllers/product.controller.ts (simplified)
import { Request, Response } from "express";
import { ResponseHandler, HttpStatusCode } from "opticore-http-response";

export class ProductController {
    static async findAll(req: Request, res: Response) {
        // call your use case here
        return ResponseHandler.success([], "success", HttpStatusCode.OK);
    }

    static async create(req: Request, res: Response) {
        return ResponseHandler.success(req.body, "created", HttpStatusCode.CREATED);
    }
}`;

const generatedHandler = `// infrastructure/routes/product.router.handler.ts (simplified)
import { OpticoreRoutingFactory, ICustomContext } from "opticore-router";
import { ProductController } from "../adapters/controllers/product.controller";

export const ProductHandlerRouter = () =>
    OpticoreRoutingFactory.routes(ProductController, [
        { path: "/product", method: "get", handler: async ({ req, res }: ICustomContext) => ProductController.findAll(req, res) },
        { path: "/product", method: "post", handler: async ({ req, res }: ICustomContext) => ProductController.create(req, res) },
    ]);`;

const generatedRouter = `// infrastructure/routes/product.router.ts
import { TFeatureRoutes } from "opticore-router";
import { ProductHandlerRouter } from "./product.router.handler";

export const ProductRouter: TFeatureRoutes = { routes: [ProductHandlerRouter()] };`;

const registerRouter = `// src/app/router/register.router.ts (updated automatically)
import { OpticoreRegisterRouter } from "opticore-router";
import { UserRouter } from "../../features/user/infrastructure/routes/user.router";
import { ProductRouter } from "../../features/product/infrastructure/routes/product.router";

export const registerRouter = () =>
    new OpticoreRegisterRouter().registered([UserRouter, ProductRouter]);`;

const embedCli = `import { Command } from "commander";
import { registerFeatureCommand } from "opticore-feature-component/cli";

const program = new Command("my-cli");
registerFeatureCommand(program);   // adds the "feature" command
program.parse(process.argv);`;

export const featureModuleDoc: ModuleDocI18n = {
    en: {
        title: "Feature modules",
        lede:
            "`opticore-feature-component` is the interactive generator that scaffolds a whole business feature in `src/features/<name>/` " +
            "— entities, use cases, ports, adapters and routes — and registers its router for you.",
        packages: ["opticore-feature-component"],
        sections: [
            {
                id: "why",
                title: "Why feature modules",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "An OptiCoreJS application is organised by business capability rather than by technical layer: `orders`, `users`, `invoices`... " +
                            "Each feature owns its own domain, application and infrastructure code, so it can evolve, be tested or be removed in isolation. " +
                            "The generator gives every feature the same shape, which keeps a growing codebase predictable. " +
                            "For a step-by-step walkthrough of a first module, see Features.",
                    },
                    { kind: "code", tabs: ["shell", "package.json"], codes: [runCmd, scriptJson] },
                    {
                        kind: "callout",
                        title: "Prerequisite:",
                        text:
                            "run the command at the root of an OptiCoreJS project. The generator stops if `src/features` does not exist or if the feature already exists.",
                    },
                ],
            },
            {
                id: "principles",
                title: "Choosing an architecture",
                blocks: [
                    { kind: "p", text: "The first prompt asks which architectural principle the feature follows:" },
                    {
                        kind: "list",
                        items: [
                            "**OptiCoreJs CLEAN Module** (recommended) — Clean Architecture with domain, application and infrastructure layers.",
                            "**MVC Architecture** — models, views, controllers and routes.",
                            "**Layered Architecture** — the classic N-tier layout: entities, DTOs, repositories, services, controllers.",
                            "**Build your own architecture** — create folders and files one by one (see below).",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Then you type the feature name. It must start with a lowercase letter and may contain letters, `_` and `-` (e.g. `product`, `orderLine`, `user-profile`).",
                    },
                    { kind: "p", text: "For a CLEAN module, you finally pick the component type:" },
                    {
                        kind: "list",
                        items: [
                            "**Full CLEAN Architecture component** (default) — the 13 files of the three layers at once.",
                            "**CLEAN Architecture component by step** — the same 13 targets, each one confirmed with Yes / No; folders are only created for confirmed files.",
                            "**Simple component** — a lightweight model / repository / service / controller / routes layout.",
                        ],
                    },
                ],
            },
            {
                id: "generated-trees",
                title: "Generated structures",
                blocks: [
                    { kind: "tree", tabs: ["Full CLEAN", "Simple", "MVC", "Layered"], trees: [treeFull, treeSimple, treeMvc, treeLayered] },
                ],
            },
            {
                id: "methods",
                title: "Controller methods & routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The generator asks « Do you want to add methods to the controller? » and then a comma-separated list, for example `create, findAll, findById, update, delete`. " +
                            "Each method gets a route deduced from its name (case-insensitive match):",
                    },
                    {
                        kind: "list",
                        items: [
                            "`findAll`, `getAll` → `GET /<feature>`",
                            "`findById`, `getById`, `getOne` → `GET /<feature>/:id`",
                            "`create`, `add` → `POST /<feature>`",
                            "`update`, `edit` → `PUT /<feature>/:id`",
                            "`delete`, `remove` → `DELETE /<feature>/:id`",
                            "any other name → `GET /<feature>/<methodname>`",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Controllers answer with `ResponseHandler` from `opticore-http-response`, and routes are declared with `OpticoreRoutingFactory.routes()` from `opticore-router`:",
                    },
                    {
                        kind: "code",
                        tabs: ["product.controller.ts", "product.router.handler.ts", "product.router.ts"],
                        codes: [generatedController, generatedHandler, generatedRouter],
                    },
                ],
            },
            {
                id: "registration",
                title: "Automatic router registration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Once the files are written, the generator adds the import and inserts the new router into `registered([ ... ])` in `src/app/router/register.router.ts`. " +
                            "If that file is missing, a warning is displayed and you register the router yourself.",
                    },
                    { kind: "code", tabs: ["register.router.ts"], codes: [registerRouter] },
                    {
                        kind: "callout",
                        title: "Safe interruption:",
                        text: "pressing Ctrl+C during generation removes the feature folder that was already created.",
                    },
                ],
            },
            {
                id: "build-your-own",
                title: "Build your own architecture",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "This mode lets you shape a feature that fits none of the presets. You type a root folder under `src/features/`, then a « File or Folder » loop creates sub-folders or files. " +
                            "Names must start with a letter and may contain letters, digits, `_` and `-`. The resulting tree is printed at the end.",
                    },
                    {
                        kind: "list",
                        items: [
                            "**controller** — asks for the method names.",
                            "**service** — a class with methods, or a single function.",
                            "**dto** and **entity** — fields typed as `name:type` pairs.",
                            "**repository** — asks for the actions.",
                            "**route** — creates `<name>.route.ts`.",
                        ],
                    },
                ],
            },
            {
                id: "embedding",
                title: "Embedding the generator in your own CLI",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The `opticore-feature-component/cli` entry point exposes `registerFeatureCommand(program)`, which adds the `feature` command to any Commander program — this is how `opticore feature` works.",
                    },
                    { kind: "code", tabs: ["my-cli.ts"], codes: [embedCli] },
                ],
            },
        ],
    },
    fr: {
        title: "Modules feature",
        lede:
            "`opticore-feature-component` est le générateur interactif qui crée une feature métier complète dans `src/features/<nom>/` " +
            "— entités, cas d'usage, ports, adapters et routes — et enregistre son routeur à votre place.",
        packages: ["opticore-feature-component"],
        sections: [
            {
                id: "why",
                title: "Pourquoi des modules feature",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Une application OptiCoreJS s'organise par capacité métier plutôt que par couche technique : `orders`, `users`, `invoices`... " +
                            "Chaque feature possède son propre code domaine, application et infrastructure : elle peut évoluer, être testée ou supprimée isolément. " +
                            "Le générateur donne la même forme à toutes les features, ce qui garde une base de code prévisible à mesure qu'elle grandit. " +
                            "Pour un premier module pas à pas, voir Fonctionnalités.",
                    },
                    { kind: "code", tabs: ["shell", "package.json"], codes: [runCmd, scriptJson] },
                    {
                        kind: "callout",
                        title: "Prérequis :",
                        text:
                            "lancez la commande à la racine d'un projet OptiCoreJS. Le générateur s'arrête si `src/features` n'existe pas ou si la feature existe déjà.",
                    },
                ],
            },
            {
                id: "principles",
                title: "Choisir une architecture",
                blocks: [
                    { kind: "p", text: "La première question porte sur le principe d'architecture de la feature :" },
                    {
                        kind: "list",
                        items: [
                            "**OptiCoreJs CLEAN Module** (recommandé) — Clean Architecture avec couches domaine, application et infrastructure.",
                            "**MVC Architecture** — modèles, vues, contrôleurs et routes.",
                            "**Layered Architecture** — l'organisation N-tiers classique : entités, DTO, repositories, services, contrôleurs.",
                            "**Build your own architecture** — vous créez dossiers et fichiers un par un (voir plus bas).",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Vous saisissez ensuite le nom de la feature. Il doit commencer par une lettre minuscule et peut contenir des lettres, `_` et `-` (ex. `product`, `orderLine`, `user-profile`).",
                    },
                    { kind: "p", text: "Pour un module CLEAN, vous choisissez enfin le type de composant :" },
                    {
                        kind: "list",
                        items: [
                            "**Full CLEAN Architecture component** (par défaut) — les 13 fichiers des trois couches d'un coup.",
                            "**CLEAN Architecture component by step** — les mêmes 13 cibles, chacune confirmée par Oui / Non ; les dossiers ne sont créés que pour les fichiers confirmés.",
                            "**Simple component** — une organisation légère modèle / repository / service / contrôleur / routes.",
                        ],
                    },
                ],
            },
            {
                id: "generated-trees",
                title: "Structures générées",
                blocks: [
                    { kind: "tree", tabs: ["Full CLEAN", "Simple", "MVC", "Layered"], trees: [treeFull, treeSimple, treeMvc, treeLayered] },
                ],
            },
            {
                id: "methods",
                title: "Méthodes du contrôleur & routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le générateur demande « Do you want to add methods to the controller? » puis une liste séparée par des virgules, par exemple `create, findAll, findById, update, delete`. " +
                            "Chaque méthode reçoit une route déduite de son nom (correspondance insensible à la casse) :",
                    },
                    {
                        kind: "list",
                        items: [
                            "`findAll`, `getAll` → `GET /<feature>`",
                            "`findById`, `getById`, `getOne` → `GET /<feature>/:id`",
                            "`create`, `add` → `POST /<feature>`",
                            "`update`, `edit` → `PUT /<feature>/:id`",
                            "`delete`, `remove` → `DELETE /<feature>/:id`",
                            "tout autre nom → `GET /<feature>/<nomdemethode>`",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Les contrôleurs répondent avec `ResponseHandler` d'`opticore-http-response`, et les routes sont déclarées avec `OpticoreRoutingFactory.routes()` d'`opticore-router` :",
                    },
                    {
                        kind: "code",
                        tabs: ["product.controller.ts", "product.router.handler.ts", "product.router.ts"],
                        codes: [generatedController, generatedHandler, generatedRouter],
                    },
                ],
            },
            {
                id: "registration",
                title: "Enregistrement automatique du routeur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Une fois les fichiers écrits, le générateur ajoute l'import et insère le nouveau routeur dans `registered([ ... ])` de `src/app/router/register.router.ts`. " +
                            "Si ce fichier est absent, un avertissement s'affiche et vous enregistrez le routeur vous-même.",
                    },
                    { kind: "code", tabs: ["register.router.ts"], codes: [registerRouter] },
                    {
                        kind: "callout",
                        title: "Interruption sans risque :",
                        text: "un Ctrl+C pendant la génération supprime le dossier de feature déjà créé.",
                    },
                ],
            },
            {
                id: "build-your-own",
                title: "Construire votre propre architecture",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Ce mode permet de façonner une feature qui ne correspond à aucun modèle prédéfini. Vous saisissez un dossier racine sous `src/features/`, puis une boucle « File or Folder » crée des sous-dossiers ou des fichiers. " +
                            "Les noms commencent par une lettre et peuvent contenir lettres, chiffres, `_` et `-`. L'arborescence obtenue est affichée à la fin.",
                    },
                    {
                        kind: "list",
                        items: [
                            "**controller** — demande les noms des méthodes.",
                            "**service** — une classe avec méthodes, ou une fonction unique.",
                            "**dto** et **entity** — des champs typés sous forme de paires `nom:type`.",
                            "**repository** — demande les actions.",
                            "**route** — crée `<nom>.route.ts`.",
                        ],
                    },
                ],
            },
            {
                id: "embedding",
                title: "Intégrer le générateur à votre propre CLI",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le point d'entrée `opticore-feature-component/cli` expose `registerFeatureCommand(program)`, qui ajoute la commande `feature` à n'importe quel programme Commander — c'est ainsi que fonctionne `opticore feature`.",
                    },
                    { kind: "code", tabs: ["my-cli.ts"], codes: [embedCli] },
                ],
            },
        ],
    },
};
