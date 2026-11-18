import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const createProject = `npx --package=opticore-installer opticore-new my-api

# or install the installer globally
npm install -g opticore-installer
opticore-new my-api`;

const runProject = `cd my-api
npm run start:dev`;

const skeleton = `my-api/
├── server.ts
├── ecosystem.config.js
├── package.json
├── tsconfig.json
├── config/
│   ├── env/
│   │   └── .env
│   ├── cors/
│   │   └── corsOptions.yaml
│   └── logger/
│       └── logger.config.ts
├── public/
│   └── template/
│       └── index.html
├── src/
│   ├── bootstrap/
│   │   ├── server/
│   │   │   └── webApp.server.ts
│   │   ├── config/
│   │   │   └── app.config.ts
│   │   └── providers/
│   │       ├── webServerOptions.provider.ts
│   │       └── database.provider.ts
│   ├── app/
│   │   ├── bin/
│   │   │   └── console.bin.ts
│   │   └── router/
│   │       └── register.router.ts
│   ├── core/
│   │   ├── cache/
│   │   ├── messaging/
│   │   ├── models/
│   │   └── repository/
│   ├── features/
│   │   └── users-test/
│   ├── helpers/
│   │   ├── middleware/
│   │   ├── providers/
│   │   │   └── dependencies.provider.ts
│   │   └── services/
│   └── utils/
│       └── translations/
│           ├── message.translation.en.json
│           └── message.translation.fr.json
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/`;

const generatedEnv = `# config/env/.env (written by the installer)
DATA_BASE_NAME=my_api
DATA_BASE_USER=root
DATA_BASE_PASSWORD=********
DATA_BASE_HOST=localhost
DATA_BASE_PORT=3306
ARGUMENTS_DATABASE_CONNECTION=connection_limit=5&socket_timeout=3   # MySQL only
DATABASE_URL=mysql://root:********@localhost:3306/my_api

# define them yourself
APP_HOST=localhost
APP_PORT=5506`;

const cliCommands = `npm install -g opticore-cli

opticore --version            # or -v
opticore --list               # or -l : every command, alias and option

opticore feature              # scaffold a feature module

opticore validator make:validator        # aliases: generate, mv

opticore orm-orchestrator init           # pick the ORM
opticore orm-orchestrator make:model     # aliases: generate, g
opticore orm-orchestrator make:enum      # alias: enum
opticore orm-orchestrator list           # alias: ls`;

export const cliDoc: ModuleDocI18n = {
    en: {
        title: "Installer & CLI",
        lede:
            "Two command-line tools get you from zero to a running API: `opticore-new` (package `opticore-installer`) creates a project, " +
            "and `opticore` (package `opticore-cli`) is the single entry point for every code generator of the ecosystem.",
        packages: ["opticore-installer", "opticore-cli"],
        sections: [
            {
                id: "create-project",
                title: "Creating a project",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [createProject], lang: "sh" },
                    { kind: "p", text: "The installer is interactive. It asks, in order:" },
                    {
                        kind: "list",
                        items: [
                            "**Project name** — letters, digits, `_` and `-`, starting with a letter or a digit. Asked again if missing or invalid.",
                            "**Starter** — `Standard projet`: an OptiCoreJS app tailored to build RESTful APIs.",
                            "**Database** — MySQL (default), MongoDB or PostgreSQL.",
                            "**Credentials** — `Create database credentials` (user, password, port, host, database name) or `No database credentials`.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "the host field only accepts letters: type `localhost` rather than `127.0.0.1`. If the target folder already exists, " +
                            "the installer stops without deleting anything.",
                    },
                ],
            },
            {
                id: "what-it-does",
                title: "What the installer does",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Clones the RESTful template matching your database (`git clone --depth 1`) and removes its `.git` folder.",
                            "Sets every `opticore-*` dependency to the latest version, then runs `npm install`.",
                            "Installs `opticore-cli` globally so the `opticore` command is available.",
                            "Writes `.npmrc` with `loglevel=silent`.",
                            "With credentials: rewrites `config/env/.env` (`DATA_BASE_*`, `DATABASE_URL`, and `ARGUMENTS_DATABASE_CONNECTION` for MySQL) and creates the database (or an initial collection for MongoDB).",
                        ],
                    },
                    { kind: "code", tabs: [".env"], codes: [generatedEnv], lang: "sh" },
                ],
            },
            {
                id: "skeleton",
                title: "Project skeleton",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The generated project follows the feature-first layout: every business capability lives in `src/features/`, " +
                            "and all feature routers are registered in `src/app/router/register.router.ts`.",
                    },
                    { kind: "tree", tabs: ["my-api"], trees: [skeleton] },
                    {
                        kind: "list",
                        items: [
                            "`server.ts` → `src/bootstrap/` — the startup chain: `bootstrapWebServer(appConfig)` with its providers (see Features › Running the app).",
                            "`config/` — `.env`, the CORS policy (YAML) and the logger configuration built from the `LOG_*` variables.",
                            "`src/features/` — your features; `users-test` is a sample to delete when you start.",
                            "`src/core/` — shared infrastructure (cache, messaging, models generated by ORM Orchestrator, repositories).",
                            "`src/helpers/providers/dependencies.provider.ts` — the DI singletons; `src/utils/translations/` — the project's `en` / `fr` messages.",
                            "`src/app/bin/console.bin.ts` — `npm run opticore` runs the OptiCore CLI from the project.",
                            "`ecosystem.config.js` — pm2 deployment (`npm run deploy:prod`); `tests/` — `npm test` with tsx.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Define `APP_HOST` and `APP_PORT` in `config/env/.env`, then start the development server:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [runProject], lang: "sh" },
                ],
            },
            {
                id: "opticore-cli",
                title: "The opticore command",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore` gathers the generators of three packages behind one binary. Run it without arguments to display the help.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cliCommands], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`opticore feature` — scaffolds a feature module (see Feature modules).",
                            "`opticore validator make:validator` — creates a validation schema for an existing feature (see Validation).",
                            "`opticore orm-orchestrator ...` — generates models and enums for Prisma, TypeORM, Drizzle, MikroORM or Sequelize (see ORM Orchestrator).",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Tip:",
                        text: "to list every command use `opticore --list` — there is no `opticore list` sub-command.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Installeur & CLI",
        lede:
            "Deux outils en ligne de commande vous mènent de zéro à une API qui tourne : `opticore-new` (package `opticore-installer`) crée un projet, " +
            "et `opticore` (package `opticore-cli`) est le point d'entrée unique de tous les générateurs de code de l'écosystème.",
        packages: ["opticore-installer", "opticore-cli"],
        sections: [
            {
                id: "create-project",
                title: "Créer un projet",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [createProject], lang: "sh" },
                    { kind: "p", text: "L'installeur est interactif. Il demande, dans l'ordre :" },
                    {
                        kind: "list",
                        items: [
                            "**Nom du projet** — lettres, chiffres, `_` et `-`, en commençant par une lettre ou un chiffre. Redemandé s'il est absent ou invalide.",
                            "**Starter** — `Standard projet` : une application OptiCoreJS taillée pour construire des API RESTful.",
                            "**Base de données** — MySQL (par défaut), MongoDB ou PostgreSQL.",
                            "**Identifiants** — `Create database credentials` (utilisateur, mot de passe, port, hôte, nom de la base) ou `No database credentials`.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "le champ hôte n'accepte que des lettres : saisissez `localhost` plutôt que `127.0.0.1`. Si le dossier cible existe déjà, " +
                            "l'installeur s'arrête sans rien supprimer.",
                    },
                ],
            },
            {
                id: "what-it-does",
                title: "Ce que fait l'installeur",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Clone le template RESTful correspondant à votre base (`git clone --depth 1`) et supprime son dossier `.git`.",
                            "Met toutes les dépendances `opticore-*` à la dernière version, puis lance `npm install`.",
                            "Installe `opticore-cli` globalement pour rendre la commande `opticore` disponible.",
                            "Écrit un `.npmrc` avec `loglevel=silent`.",
                            "Avec des identifiants : réécrit `config/env/.env` (`DATA_BASE_*`, `DATABASE_URL`, et `ARGUMENTS_DATABASE_CONNECTION` pour MySQL) et crée la base de données (ou une collection initiale pour MongoDB).",
                        ],
                    },
                    { kind: "code", tabs: [".env"], codes: [generatedEnv], lang: "sh" },
                ],
            },
            {
                id: "skeleton",
                title: "Squelette du projet",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le projet généré suit une organisation par features : chaque capacité métier vit dans `src/features/`, " +
                            "et tous les routeurs de features sont enregistrés dans `src/app/router/register.router.ts`.",
                    },
                    { kind: "tree", tabs: ["my-api"], trees: [skeleton] },
                    {
                        kind: "list",
                        items: [
                            "`server.ts` → `src/bootstrap/` — la chaîne de démarrage : `bootstrapWebServer(appConfig)` et ses providers (voir Fonctionnalités › Lancer l'application).",
                            "`config/` — le `.env`, la politique CORS (YAML) et la configuration du logger construite à partir des variables `LOG_*`.",
                            "`src/features/` — vos features ; `users-test` est un exemple à supprimer quand vous commencez.",
                            "`src/core/` — l'infrastructure partagée (cache, messaging, modèles générés par ORM Orchestrator, repositories).",
                            "`src/helpers/providers/dependencies.provider.ts` — les singletons de l'injection de dépendances ; `src/utils/translations/` — les messages `en` / `fr` du projet.",
                            "`src/app/bin/console.bin.ts` — `npm run opticore` lance la CLI OptiCore depuis le projet.",
                            "`ecosystem.config.js` — déploiement avec pm2 (`npm run deploy:prod`) ; `tests/` — `npm test` avec tsx.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Définissez `APP_HOST` et `APP_PORT` dans `config/env/.env`, puis lancez le serveur de développement :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [runProject], lang: "sh" },
                ],
            },
            {
                id: "opticore-cli",
                title: "La commande opticore",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore` regroupe les générateurs de trois packages derrière un seul binaire. Lancez-la sans argument pour afficher l'aide.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cliCommands], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`opticore feature` — génère un module feature (voir Modules feature).",
                            "`opticore validator make:validator` — crée un schéma de validation pour une feature existante (voir Validation).",
                            "`opticore orm-orchestrator ...` — génère modèles et enums pour Prisma, TypeORM, Drizzle, MikroORM ou Sequelize (voir ORM Orchestrator).",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Astuce :",
                        text: "pour lister toutes les commandes, utilisez `opticore --list` — il n'existe pas de sous-commande `opticore list`.",
                    },
                ],
            },
        ],
    },
};
