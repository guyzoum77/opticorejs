import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const createCommand = `npx --package=opticore-installer opticore-new bookshelf-api`;

const projectTree = `bookshelf-api/
├── server.ts
├── ecosystem.config.js
├── package.json
├── config/
│   ├── env/
│   │   └── .env
│   └── cors/
│       └── corsOptions.yaml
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
│   │   └── router/
│   │       └── register.router.ts
│   ├── helpers/
│   │   └── providers/
│   │       └── dependencies.provider.ts
│   └── features/
│       └── users-test/
└── tests/`;

const envFile = `APP_HOST=localhost
APP_PORT=4200

DATA_BASE_USER=postgres
DATA_BASE_PASSWORD=********
DATA_BASE_NAME=bookshelf
DATA_BASE_HOST=localhost
DATA_BASE_PORT=5432
DATABASE_URL=postgres://postgres:********@localhost:5432/bookshelf

DEFAULT_LOCAL_LANG=en
CORS_OPTIONS="config/cors/corsOptions.yaml"
HMR_ENABLED=true
PROFILE_WEB_TOOL_BAR=true`;

const startCommand = `cd bookshelf-api
npm run start:dev`;

const checkCommand = `curl http://localhost:4200/users`;

const checkOutput = `{"status":"success","message":"success","statusCode":200,"data":{"count":0,"data":[]},"apiVersion":null}`;

export const createProjectStep: ModuleDocI18n = {
    en: {
        title: "Create the project",
        lede:
            "The OptiCore installer creates a ready-to-run project from the RESTful template of the database you choose, writes its " +
            "configuration and creates the database. In this step you create `bookshelf-api` on PostgreSQL and start it.",
        packages: ["opticore-installer", "opticore-cli", "opticore-webapp"],
        sections: [
            {
                id: "run-installer",
                title: "Run the installer",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [createCommand], lang: "sh" },
                    { kind: "p", text: "The installer asks a few questions. Answer them like this:" },
                    {
                        kind: "list",
                        items: [
                            "**Which starter project would you like to use?** — `Standard projet` (an OptiCoreJS app tailored to create RESTful APIs).",
                            "**Enter the name of project** — only asked when the name passed on the command line is missing or invalid; it must match `^[a-zA-Z0-9][a-zA-Z0-9_-]*$`.",
                            "**Database** — `Postgres`.",
                            "**Credentials** — choose `Create database credentials`, then enter the user, the password, the port (`5432`), the host and the database name `bookshelf`.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Host name.",
                        text:
                            "The host field only accepts letters: type `localhost`, not `127.0.0.1`. The installer stops without touching anything if the `bookshelf-api` folder already exists.",
                    },
                ],
            },
            {
                id: "what-it-did",
                title: "What the installer did",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Cloned the PostgreSQL RESTful template into `bookshelf-api/`.",
                            "Set every `opticore-*` dependency to its latest version and ran `npm install`.",
                            "Installed the `opticore` CLI globally (`opticore-cli`).",
                            "Wrote the database settings (`DATA_BASE_*` and `DATABASE_URL`) in `config/env/.env`.",
                            "Created the `bookshelf` database on your PostgreSQL server.",
                        ],
                    },
                    { kind: "p", text: "Here are the files you will work with in this tutorial:" },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [projectTree] },
                    {
                        kind: "p",
                        text:
                            "`server.ts` loads `src/bootstrap/server/webApp.server.ts`, which starts the web server with `bootstrapWebServer(appConfig)`. " +
                            "`appConfig` (`src/bootstrap/config/app.config.ts`) only references providers: the server options, the database, the routers " +
                            "registered in `src/app/router/register.router.ts` and the dependencies. The template also ships a sample feature, `users-test`, " +
                            "that you will delete before going to production.",
                    },
                ],
            },
            {
                id: "configuration",
                title: "The configuration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Open `config/env/.env`. The installer filled the database settings; the host and the port of the API come from " +
                            "`APP_HOST` and `APP_PORT`. Here are the values used in this tutorial:",
                    },
                    { kind: "code", tabs: [".env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`APP_HOST` / `APP_PORT` — mandatory: the server refuses to start when one of them is empty.",
                            "`HMR_ENABLED=true` — the application restarts by itself every time you save a file.",
                            "`PROFILE_WEB_TOOL_BAR=true` — the web debug toolbar, served on the home page `/` in development.",
                        ],
                    },
                ],
            },
            {
                id: "start",
                title: "Start the application",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [startCommand], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`npm run start:dev` runs `server.ts` with `tsx`: no build step, TypeScript is executed directly. The console shows the " +
                            "routes, then a line confirming the PostgreSQL connection. Open `http://localhost:4200/` to see the home page and the profiler.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "p", text: "The sample feature of the template answers on `/users`:" },
                    { kind: "code", tabs: ["shell", "output"], codes: [checkCommand, checkOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "You get the OptiCore envelope with an empty list. In the next step, you generate the `books` feature with the feature generator.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Créer le projet",
        lede:
            "L'installeur OptiCore crée un projet prêt à démarrer à partir du template RESTful de la base de données choisie, écrit sa " +
            "configuration et crée la base. Dans cette étape, vous créez `bookshelf-api` sur PostgreSQL et vous le lancez.",
        packages: ["opticore-installer", "opticore-cli", "opticore-webapp"],
        sections: [
            {
                id: "run-installer",
                title: "Lancer l'installeur",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [createCommand], lang: "sh" },
                    { kind: "p", text: "L'installeur pose quelques questions. Répondez ainsi :" },
                    {
                        kind: "list",
                        items: [
                            "**Which starter project would you like to use?** — `Standard projet` (une application OptiCoreJS pensée pour les API RESTful).",
                            "**Enter the name of project** — demandé seulement si le nom passé en ligne de commande est absent ou invalide ; il doit respecter `^[a-zA-Z0-9][a-zA-Z0-9_-]*$`.",
                            "**Base de données** — `Postgres`.",
                            "**Identifiants** — choisissez `Create database credentials`, puis saisissez l'utilisateur, le mot de passe, le port (`5432`), l'hôte et le nom de base `bookshelf`.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Nom d'hôte.",
                        text:
                            "Le champ de l'hôte n'accepte que des lettres : tapez `localhost`, pas `127.0.0.1`. L'installeur s'arrête sans rien toucher si le dossier `bookshelf-api` existe déjà.",
                    },
                ],
            },
            {
                id: "what-it-did",
                title: "Ce qu'a fait l'installeur",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Cloné le template RESTful PostgreSQL dans `bookshelf-api/`.",
                            "Passé toutes les dépendances `opticore-*` à leur dernière version et lancé `npm install`.",
                            "Installé la CLI `opticore` en global (`opticore-cli`).",
                            "Écrit les réglages de la base (`DATA_BASE_*` et `DATABASE_URL`) dans `config/env/.env`.",
                            "Créé la base `bookshelf` sur votre serveur PostgreSQL.",
                        ],
                    },
                    { kind: "p", text: "Voici les fichiers que vous utiliserez dans ce tutoriel :" },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [projectTree] },
                    {
                        kind: "p",
                        text:
                            "`server.ts` charge `src/bootstrap/server/webApp.server.ts`, qui démarre le serveur web avec `bootstrapWebServer(appConfig)`. " +
                            "`appConfig` (`src/bootstrap/config/app.config.ts`) ne fait que référencer des providers : les options du serveur, la base de données, " +
                            "les routeurs enregistrés dans `src/app/router/register.router.ts` et les dépendances. Le template fournit aussi une feature d'exemple, " +
                            "`users-test`, que vous supprimerez avant la mise en production.",
                    },
                ],
            },
            {
                id: "configuration",
                title: "La configuration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Ouvrez `config/env/.env`. L'installeur a rempli les réglages de la base ; l'hôte et le port de l'API viennent de " +
                            "`APP_HOST` et `APP_PORT`. Voici les valeurs utilisées dans ce tutoriel :",
                    },
                    { kind: "code", tabs: [".env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`APP_HOST` / `APP_PORT` — obligatoires : le serveur refuse de démarrer si l'une des deux est vide.",
                            "`HMR_ENABLED=true` — l'application redémarre toute seule à chaque fichier sauvegardé.",
                            "`PROFILE_WEB_TOOL_BAR=true` — la barre de debug web, servie sur la page d'accueil `/` en développement.",
                        ],
                    },
                ],
            },
            {
                id: "start",
                title: "Lancer l'application",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [startCommand], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`npm run start:dev` exécute `server.ts` avec `tsx` : pas d'étape de build, le TypeScript est exécuté directement. La console affiche " +
                            "les routes, puis une ligne qui confirme la connexion à PostgreSQL. Ouvrez `http://localhost:4200/` pour voir la page d'accueil et le profiler.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "p", text: "La feature d'exemple du template répond sur `/users` :" },
                    { kind: "code", tabs: ["shell", "sortie"], codes: [checkCommand, checkOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Vous obtenez l'enveloppe OptiCore avec une liste vide. À l'étape suivante, vous générez la feature `books` avec le générateur de features.",
                    },
                ],
            },
        ],
    },
};
