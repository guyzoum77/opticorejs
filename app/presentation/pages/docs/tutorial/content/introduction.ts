import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const finalTree = `bookshelf-api/
├── server.ts
├── config/
│   └── env/
│       └── .env
├── database/
│   └── migrations/
│       ├── 001_create_books.sql
│       └── 002_create_users.sql
├── src/
│   ├── bootstrap/
│   ├── core/
│   │   └── database/
│   │       └── postgres.ts
│   ├── helpers/
│   │   └── middleware/
│   │       └── auth.guard.ts
│   └── features/
│       ├── books/
│       │   ├── domain/
│       │   ├── application/
│       │   └── infrastructure/
│       └── auth/
└── tests/
    ├── unit/
    │   └── books/
    └── integration/
        └── http/`;

const checkTools = `node --version
psql --version`;

const checkToolsOutput = `v26.12.1
psql (PostgreSQL) 17.2`;

export const introductionStep: ModuleDocI18n = {
    en: {
        title: "Introduction",
        lede:
            "In this tutorial you build **Bookshelf API**, a REST API that manages a library of books, from an empty folder to a " +
            "production deployment. Every step uses the real OptiCoreJS tooling: the installer, the feature generator, the validator, " +
            "the PostgreSQL driver, JWT authentication and the test runner.",
        packages: [
            "opticore-installer",
            "opticore-cli",
            "opticore-feature-component",
            "opticore-webapp",
            "opticore-postgres",
            "opticore-validator",
            "opticore-jwt",
            "opticore-hashing-password",
        ],
        sections: [
            {
                id: "what-we-build",
                title: "What we build",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Bookshelf API stores books in PostgreSQL. Anyone can browse the catalogue; only an authenticated user can add, " +
                            "change or remove a book. Here are the routes the application exposes at the end of the tutorial:",
                    },
                    {
                        kind: "list",
                        items: [
                            "`GET /books` — the list of books, newest first.",
                            "`GET /books/:id` — one book, or `404` when it does not exist.",
                            "`POST /books` — creates a book (JWT required, body validated).",
                            "`PUT /books/:id` — updates a book (JWT required, body validated).",
                            "`DELETE /books/:id` — removes a book (JWT required).",
                            "`POST /auth/register` — creates a user account.",
                            "`POST /auth/login` — returns a JWT access token.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Every answer uses the OptiCore response envelope `{ status, message, statusCode, data }` and a real HTTP status code " +
                            "(`200`, `201`, `204`, `400`, `401`, `404`, `409`).",
                    },
                ],
            },
            {
                id: "architecture",
                title: "How the code is organised",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Each business capability is a **feature** in `src/features/`. The `books` feature follows Clean Architecture, " +
                            "exactly as the generator lays it out:",
                    },
                    {
                        kind: "list",
                        items: [
                            "**domain** — the `BooksEntity` and its business rules, plus the domain exceptions. No framework, no database.",
                            "**application** — the `BooksUseCase`, the DTOs, the validation schemas and the ports (the `IBooksRepository` interface).",
                            "**infrastructure** — the adapters: the PostgreSQL repository, the HTTP controller and the routes.",
                        ],
                    },
                    { kind: "p", text: "This is the project you will have at the end:" },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [finalTree] },
                ],
            },
            {
                id: "prerequisites",
                title: "Prerequisites",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Node.js 26.12.1 or later** — every OptiCoreJS package requires it.",
                            "**npm** — it comes with Node.js.",
                            "**PostgreSQL** running locally, with a user allowed to create a database (the installer creates `bookshelf` for you).",
                            "The `psql` client, to run the SQL migrations.",
                            "A basic knowledge of TypeScript and of HTTP APIs.",
                        ],
                    },
                ],
            },
            {
                id: "steps",
                title: "The steps",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Create the project** — the installer generates the project and the database.",
                            "**Generate the books feature** — the feature generator scaffolds the Clean Architecture layers.",
                            "**Model the domain** — the entity, the DTOs and the validation schemas.",
                            "**Persist with PostgreSQL** — the table and a repository built on the query builder.",
                            "**Expose the HTTP API** — the use case, the controller, the routes and the request validation.",
                            "**Handle errors** — domain exceptions turned into the right HTTP status.",
                            "**Secure the API** — accounts, password hashing and a JWT guard.",
                            "**Test the application** — unit tests and HTTP tests with the Node.js test runner.",
                            "**Go to production** — configuration, logs and pm2.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Tip.",
                        text:
                            "Each step builds on the previous one and ends with a **Checkpoint** to verify your work before moving on. " +
                            "The code samples only show what a step adds or changes.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "p", text: "Check that Node.js and the PostgreSQL client are available:" },
                    { kind: "code", tabs: ["shell", "output"], codes: [checkTools, checkToolsOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Node.js must print `v26.12.1` or a later version. In the next step, you create the `bookshelf-api` project with the OptiCore installer.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Introduction",
        lede:
            "Dans ce tutoriel, vous construisez **Bookshelf API**, une API REST qui gère une bibliothèque de livres, d'un dossier vide jusqu'au " +
            "déploiement en production. Chaque étape utilise les vrais outils d'OptiCoreJS : l'installeur, le générateur de features, le validateur, " +
            "le driver PostgreSQL, l'authentification JWT et le lanceur de tests.",
        packages: [
            "opticore-installer",
            "opticore-cli",
            "opticore-feature-component",
            "opticore-webapp",
            "opticore-postgres",
            "opticore-validator",
            "opticore-jwt",
            "opticore-hashing-password",
        ],
        sections: [
            {
                id: "what-we-build",
                title: "Ce que nous construisons",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Bookshelf API stocke les livres dans PostgreSQL. Tout le monde peut consulter le catalogue ; seul un utilisateur authentifié " +
                            "peut ajouter, modifier ou supprimer un livre. Voici les routes exposées par l'application à la fin du tutoriel :",
                    },
                    {
                        kind: "list",
                        items: [
                            "`GET /books` — la liste des livres, du plus récent au plus ancien.",
                            "`GET /books/:id` — un livre, ou `404` s'il n'existe pas.",
                            "`POST /books` — crée un livre (JWT obligatoire, corps validé).",
                            "`PUT /books/:id` — modifie un livre (JWT obligatoire, corps validé).",
                            "`DELETE /books/:id` — supprime un livre (JWT obligatoire).",
                            "`POST /auth/register` — crée un compte utilisateur.",
                            "`POST /auth/login` — renvoie un jeton d'accès JWT.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Chaque réponse utilise l'enveloppe OptiCore `{ status, message, statusCode, data }` et un vrai code de statut HTTP " +
                            "(`200`, `201`, `204`, `400`, `401`, `404`, `409`).",
                    },
                ],
            },
            {
                id: "architecture",
                title: "L'organisation du code",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chaque capacité métier est une **feature** dans `src/features/`. La feature `books` suit la Clean Architecture, " +
                            "exactement comme le générateur l'organise :",
                    },
                    {
                        kind: "list",
                        items: [
                            "**domain** — la `BooksEntity` et ses règles métier, ainsi que les exceptions du domaine. Ni framework, ni base de données.",
                            "**application** — le `BooksUseCase`, les DTO, les schémas de validation et les ports (l'interface `IBooksRepository`).",
                            "**infrastructure** — les adaptateurs : le repository PostgreSQL, le contrôleur HTTP et les routes.",
                        ],
                    },
                    { kind: "p", text: "Voici le projet que vous aurez à la fin :" },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [finalTree] },
                ],
            },
            {
                id: "prerequisites",
                title: "Prérequis",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Node.js 26.12.1 ou plus récent** — tous les packages OptiCoreJS l'exigent.",
                            "**npm** — il est fourni avec Node.js.",
                            "**PostgreSQL** en local, avec un utilisateur autorisé à créer une base (l'installeur crée `bookshelf` pour vous).",
                            "Le client `psql`, pour exécuter les migrations SQL.",
                            "Des bases en TypeScript et en API HTTP.",
                        ],
                    },
                ],
            },
            {
                id: "steps",
                title: "Les étapes",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Créer le projet** — l'installeur génère le projet et la base de données.",
                            "**Générer la feature books** — le générateur de features crée les couches de la Clean Architecture.",
                            "**Modéliser le domaine** — l'entité, les DTO et les schémas de validation.",
                            "**Persister avec PostgreSQL** — la table et un repository construit sur le query builder.",
                            "**Exposer l'API HTTP** — le use case, le contrôleur, les routes et la validation des requêtes.",
                            "**Gérer les erreurs** — les exceptions du domaine traduites en bon code HTTP.",
                            "**Sécuriser l'API** — comptes, hachage des mots de passe et garde JWT.",
                            "**Tester l'application** — tests unitaires et tests HTTP avec le lanceur de tests de Node.js.",
                            "**Passer en production** — configuration, logs et pm2.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Astuce.",
                        text:
                            "Chaque étape s'appuie sur la précédente et se termine par un **Point de contrôle** pour vérifier votre travail avant de continuer. " +
                            "Les exemples de code ne montrent que ce qu'une étape ajoute ou modifie.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "p", text: "Vérifiez que Node.js et le client PostgreSQL sont disponibles :" },
                    { kind: "code", tabs: ["shell", "sortie"], codes: [checkTools, checkToolsOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Node.js doit afficher `v26.12.1` ou une version plus récente. À l'étape suivante, vous créez le projet `bookshelf-api` avec l'installeur OptiCore.",
                    },
                ],
            },
        ],
    },
};
