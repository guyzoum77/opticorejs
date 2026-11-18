import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const init = `npm install --save-dev opticore-orm-orchestrator
npx orm-orchestrator init`;

const initAnswers = `◆  Select your ORM: Prisma
◆  Database provider: PostgreSQL
◆  Install missing packages? Yes
◆  Set the connection URL now? Yes
◆  DATABASE_URL: postgresql://bookshelf:change-me@localhost:5432/bookshelf`;

const initTree = `bookshelf-api/
├── ormOrchestrator.json
├── prisma.config.ts
├── prisma/
│   └── schema.prisma
└── config/
    └── env/
        └── .env`;

const makeModel = `npx orm-orchestrator make:model`;

const schema = `generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

model Book {
  id            String   @id @default(uuid())
  title         String
  author        String
  isbn          String?  @unique
  publishedYear Int?
  available     Boolean  @default(true)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@map("books")
}`;

const prismaConfig = `import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

config({ path: "config/env/.env" });

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: { path: "prisma/migrations" },
    datasource: { url: env("DATABASE_URL") },
});`;

const migrate = `npm install dotenv @prisma/adapter-pg
npx prisma migrate dev --name create_books
npx prisma generate`;

const prismaClient = `import { PrismaPg } from "@prisma/adapter-pg";
import { envPath } from "opticore-webapp";
import { getEnvironmentValue } from "opticore-env-access";
import { PrismaClient } from "../../generated/prisma/client";

getEnvironmentValue(envPath);

export const prisma: PrismaClient = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});`;

const repository = `import { IBooksRepository } from "../../../application/ports/repositories/books.repository.interface";
import { BooksEntity } from "../../../domain/entities/books.entity";
import { prisma } from "../../../../../core/database/prisma";

type BookRecord = NonNullable<Awaited<ReturnType<typeof prisma.book.findUnique>>>;

export class BooksPrismaRepository implements IBooksRepository {
    async findAll(): Promise<BooksEntity[]> {
        const records: BookRecord[] = await prisma.book.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
        return records.map((record) => this.toDomain(record));
    }

    async findById(id: string): Promise<BooksEntity | null> {
        const record: BookRecord | null = await prisma.book.findUnique({ where: { id } });
        return record ? this.toDomain(record) : null;
    }

    async create(entity: BooksEntity): Promise<BooksEntity> {
        const record: BookRecord = await prisma.book.create({
            data: {
                id: entity.id,
                title: entity.title,
                author: entity.author,
                isbn: entity.isbn,
                publishedYear: entity.publishedYear,
                available: entity.available,
                createdAt: entity.createdAt,
            },
        });
        return this.toDomain(record);
    }

    async update(entity: BooksEntity): Promise<BooksEntity | null> {
        const result = await prisma.book.updateMany({
            where: { id: entity.id },
            data: {
                title: entity.title,
                author: entity.author,
                isbn: entity.isbn,
                publishedYear: entity.publishedYear,
                available: entity.available,
            },
        });
        return result.count > 0 ? this.findById(entity.id) : null;
    }

    async delete(id: string): Promise<boolean> {
        const result = await prisma.book.deleteMany({ where: { id } });
        return result.count > 0;
    }

    private toDomain(record: BookRecord): BooksEntity {
        return new BooksEntity({
            id: record.id,
            title: record.title,
            author: record.author,
            isbn: record.isbn,
            publishedYear: record.publishedYear,
            available: record.available,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
        });
    }
}`;

const wiring = `import { BooksUseCase } from "../../../application/use-cases/books.usecase";
import { BooksPrismaRepository } from "../repositories/books.prisma.repository";

export class BooksController {
    private static buildUseCase(): BooksUseCase {
        return new BooksUseCase(new BooksPrismaRepository());
    }
}`;

const shutdown = `import { prisma } from "../../core/database/prisma";

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
    shutdown: [() => prisma.$disconnect()],
};`;

const checkpoint = `npx orm-orchestrator list
npx prisma migrate status
curl -s http://localhost:4200/books
npx prisma studio`;

export const prismaRecipe: ModuleDocI18n = {
    en: {
        title: "Use Prisma with ORM Orchestrator",
        lede:
            "Let ORM Orchestrator install Prisma and write the `Book` model, run the migration, then plug a Prisma repository into the feature " +
            "without letting Prisma types leak into the domain.",
        packages: ["opticore-orm-orchestrator", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "overview",
                title: "What we build",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "ORM Orchestrator generates native files for the ORM you choose; it adds no layer at runtime. Here it installs Prisma, scaffolds it and writes " +
                            "the `Book` model in `prisma/schema.prisma`. Prisma then creates the table and the typed client, and a repository adapter maps Prisma records " +
                            "to the `BooksEntity` of the domain.",
                    },
                ],
            },
            {
                id: "init",
                title: "Initialise Prisma",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [init], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Answer the prompts. The connection URL is pre-filled from the `DATA_BASE_*` variables and written as `DATABASE_URL` in `config/env/.env`:",
                    },
                    { kind: "code", tabs: ["prompts"], codes: [initAnswers], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "The command installs `@prisma/client` and `prisma` in the 7.x line it pins (`^7.8.0`), runs `prisma init --datasource-provider postgresql` " +
                            "and removes the root `.env` that Prisma creates, so your secrets stay in `config/env/.env`:",
                    },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [initTree] },
                ],
            },
            {
                id: "model",
                title: "Write the model and migrate",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Run the model wizard and answer: name `Book`, primary key **String uuid()**, timestamps **yes**, fields `title` (string), `author` (string), " +
                            "`isbn` (string, unique, nullable), `publishedYear` (number, nullable), `available` (boolean, default `true`), table alias `books`.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [makeModel], lang: "sh" },
                    {
                        kind: "p",
                        text: "The model block lands in `prisma/schema.prisma`, after the generator and datasource written by `prisma init`:",
                    },
                    { kind: "code", tabs: ["prisma/schema.prisma"], codes: [schema], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "The Prisma CLI reads its URL through `prisma.config.ts`. Point it to `config/env/.env`, where ORM Orchestrator wrote `DATABASE_URL`:",
                    },
                    { kind: "code", tabs: ["prisma.config.ts"], codes: [prismaConfig] },
                    { kind: "code", tabs: ["shell"], codes: [migrate], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Prisma version.",
                        text:
                            "This recipe follows Prisma 7, the line ORM Orchestrator installs: the `prisma-client` generator writes the client in `src/generated/prisma`, " +
                            "and the client connects through a driver adapter (`@prisma/adapter-pg`). If you use another Prisma version, adapt these two points to its documentation.",
                    },
                ],
            },
            {
                id: "repository",
                title: "The Prisma repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Create one client for the application. `getEnvironmentValue()` loads `config/env/.env` into `process.env` before the client reads `DATABASE_URL`:",
                    },
                    { kind: "code", tabs: ["src/core/database/prisma.ts"], codes: [prismaClient] },
                    {
                        kind: "p",
                        text:
                            "The adapter implements the `IBooksRepository` port. `BookRecord` is inferred from the client, so the code does not depend on how your Prisma version exports model types:",
                    },
                    { kind: "code", tabs: ["books.prisma.repository.ts"], codes: [repository] },
                    {
                        kind: "list",
                        items: [
                            "Prisma records never leave the adapter: the use case keeps receiving `BooksEntity` objects.",
                            "`updateMany()` and `deleteMany()` report a missing book with `count: 0` instead of throwing, which matches the `null` / `false` contract of the port.",
                            "`updatedAt` is maintained by Prisma (`@updatedAt`).",
                        ],
                    },
                    { kind: "p", text: "Wire the adapter in the controller and disconnect on shutdown:" },
                    { kind: "code", tabs: ["books.controller.ts", "app.config.ts"], codes: [wiring, shutdown] },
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
                            "`orm-orchestrator list` shows `Book` in `prisma/schema.prisma`;",
                            "`prisma migrate status` reports the database schema as up to date;",
                            "`GET /books` answers `200` with the books stored by Prisma, visible in Prisma Studio.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Going further: `/docs/modules/orm-orchestrator` (relations, `make:enum`, other ORMs) and `/api/opticore-orm-orchestrator`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Utiliser Prisma avec ORM Orchestrator",
        lede:
            "Laissez ORM Orchestrator installer Prisma et écrire le modèle `Book`, lancez la migration, puis branchez un repository Prisma dans la feature " +
            "sans laisser les types Prisma déborder dans le domaine.",
        packages: ["opticore-orm-orchestrator", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "overview",
                title: "Ce que l'on construit",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "ORM Orchestrator génère les fichiers natifs de l'ORM choisi ; il n'ajoute aucune couche à l'exécution. Ici, il installe Prisma, l'initialise et écrit " +
                            "le modèle `Book` dans `prisma/schema.prisma`. Prisma crée ensuite la table et le client typé, et un adapter de repository convertit les enregistrements Prisma " +
                            "en `BooksEntity` du domaine.",
                    },
                ],
            },
            {
                id: "init",
                title: "Initialiser Prisma",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [init], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Répondez aux questions. L'URL de connexion est préremplie à partir des variables `DATA_BASE_*` et écrite sous le nom `DATABASE_URL` dans `config/env/.env` :",
                    },
                    { kind: "code", tabs: ["questions"], codes: [initAnswers], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "La commande installe `@prisma/client` et `prisma` dans la ligne 7.x qu'elle épingle (`^7.8.0`), lance `prisma init --datasource-provider postgresql` " +
                            "et supprime le `.env` créé par Prisma à la racine, pour que vos secrets restent dans `config/env/.env` :",
                    },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [initTree] },
                ],
            },
            {
                id: "model",
                title: "Écrire le modèle et migrer",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Lancez l'assistant de modèle et répondez : nom `Book`, clé primaire **String uuid()**, timestamps **oui**, champs `title` (string), `author` (string), " +
                            "`isbn` (string, unique, nullable), `publishedYear` (number, nullable), `available` (boolean, défaut `true`), alias de table `books`.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [makeModel], lang: "sh" },
                    {
                        kind: "p",
                        text: "Le bloc du modèle arrive dans `prisma/schema.prisma`, après le générateur et la datasource écrits par `prisma init` :",
                    },
                    { kind: "code", tabs: ["prisma/schema.prisma"], codes: [schema], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "La CLI Prisma lit son URL via `prisma.config.ts`. Faites-la pointer vers `config/env/.env`, où ORM Orchestrator a écrit `DATABASE_URL` :",
                    },
                    { kind: "code", tabs: ["prisma.config.ts"], codes: [prismaConfig] },
                    { kind: "code", tabs: ["shell"], codes: [migrate], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Version de Prisma.",
                        text:
                            "Cette recette suit Prisma 7, la ligne installée par ORM Orchestrator : le générateur `prisma-client` écrit le client dans `src/generated/prisma`, " +
                            "et le client se connecte via un driver adapter (`@prisma/adapter-pg`). Avec une autre version de Prisma, adaptez ces deux points à sa documentation.",
                    },
                ],
            },
            {
                id: "repository",
                title: "Le repository Prisma",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Créez un seul client pour l'application. `getEnvironmentValue()` charge `config/env/.env` dans `process.env` avant que le client ne lise `DATABASE_URL` :",
                    },
                    { kind: "code", tabs: ["src/core/database/prisma.ts"], codes: [prismaClient] },
                    {
                        kind: "p",
                        text:
                            "L'adapter implémente le port `IBooksRepository`. `BookRecord` est déduit du client : le code ne dépend pas de la façon dont votre version de Prisma exporte les types de modèle.",
                    },
                    { kind: "code", tabs: ["books.prisma.repository.ts"], codes: [repository] },
                    {
                        kind: "list",
                        items: [
                            "Les enregistrements Prisma ne sortent jamais de l'adapter : le cas d'usage continue de recevoir des `BooksEntity`.",
                            "`updateMany()` et `deleteMany()` signalent un livre absent par `count: 0` au lieu de lever une erreur, ce qui respecte le contrat `null` / `false` du port.",
                            "`updatedAt` est tenu à jour par Prisma (`@updatedAt`).",
                        ],
                    },
                    { kind: "p", text: "Branchez l'adapter dans le contrôleur et déconnectez le client à l'arrêt :" },
                    { kind: "code", tabs: ["books.controller.ts", "app.config.ts"], codes: [wiring, shutdown] },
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
                            "`orm-orchestrator list` affiche `Book` dans `prisma/schema.prisma` ;",
                            "`prisma migrate status` indique que le schéma de la base est à jour ;",
                            "`GET /books` répond `200` avec les livres enregistrés par Prisma, visibles dans Prisma Studio.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Pour aller plus loin : `/docs/modules/orm-orchestrator` (relations, `make:enum`, autres ORM) et `/api/opticore-orm-orchestrator`.",
                    },
                ],
            },
        ],
    },
};
