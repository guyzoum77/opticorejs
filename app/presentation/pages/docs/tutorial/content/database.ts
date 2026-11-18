import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const migration = `CREATE TABLE books (
    id uuid PRIMARY KEY,
    title text NOT NULL,
    author text NOT NULL,
    isbn text UNIQUE,
    published_year integer,
    available boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);`;

const runMigration = `psql "$DATABASE_URL" -f database/migrations/001_create_books.sql`;

const postgresModule = `import { envPath } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { PostgresCore } from "opticore-postgres";

const environment: IEnvVariables = getEnvironmentValue(envPath);

export const postgres: PostgresCore = new PostgresCore(
    environment.dataBaseUser,
    environment.dataBasePassword,
    environment.dataBaseHost,
    Number.parseInt(environment.dataBasePort),
    environment.defaultLocal,
    environment.dataBaseName
);

export const sql = postgres.getConnection();`;

const databaseProvider = `import { PostgresCore } from "opticore-postgres";
import { postgres } from "../../core/database/postgres";

export const connectPostgres = (): PostgresCore => {
    postgres.connection();
    return postgres;
};`;

const repositoryInterface = `import { BooksEntity } from "../../../domain/entities/books.entity";

export interface IBooksRepository {
    findAll(): Promise<BooksEntity[]>;
    findById(id: string): Promise<BooksEntity | null>;
    create(entity: BooksEntity): Promise<BooksEntity>;
    update(entity: BooksEntity): Promise<BooksEntity | null>;
    delete(id: string): Promise<boolean>;
}`;

const repository = `import { QueryBuilder, Sql } from "opticore-postgres";
import { IBooksRepository } from "../../../application/ports/repositories/books.repository.interface";
import { BooksEntity } from "../../../domain/entities/books.entity";
import { sql as defaultSql } from "../../../../../core/database/postgres";

interface BookRow {
    id: string;
    title: string;
    author: string;
    isbn: string | null;
    published_year: number | null;
    available: boolean;
    created_at: Date;
    updated_at: Date;
}

export class BooksRepository implements IBooksRepository {
    constructor(private readonly sql: Sql = defaultSql) {}

    async findAll(): Promise<BooksEntity[]> {
        const rows: BookRow[] = await new QueryBuilder<BookRow>("books")
            .orderBy("created_at", "DESC")
            .limit(100)
            .execute(this.sql);
        return rows.map((row) => this.toDomain(row));
    }

    async findById(id: string): Promise<BooksEntity | null> {
        const row: BookRow | null = await new QueryBuilder<BookRow>("books").where("id", id).first(this.sql);
        return row ? this.toDomain(row) : null;
    }

    async create(entity: BooksEntity): Promise<BooksEntity> {
        const row: BookRow | null = await new QueryBuilder<BookRow>("books").insert(this.sql, this.toPersistence(entity));
        return this.toDomain(row!);
    }

    async update(entity: BooksEntity): Promise<BooksEntity | null> {
        const { id, created_at, ...changes } = this.toPersistence(entity);
        const rows: BookRow[] = await new QueryBuilder<BookRow>("books").where("id", id).update(this.sql, changes);
        return rows[0] ? this.toDomain(rows[0]) : null;
    }

    async delete(id: string): Promise<boolean> {
        const rows: BookRow[] = await new QueryBuilder<BookRow>("books").where("id", id).delete(this.sql);
        return rows.length > 0;
    }

    private toDomain(row: BookRow): BooksEntity {
        return new BooksEntity({
            id: row.id,
            title: row.title,
            author: row.author,
            isbn: row.isbn,
            publishedYear: row.published_year,
            available: row.available,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        });
    }

    private toPersistence(entity: BooksEntity): BookRow {
        return {
            id: entity.id,
            title: entity.title,
            author: entity.author,
            isbn: entity.isbn,
            published_year: entity.publishedYear,
            available: entity.available,
            created_at: entity.createdAt,
            updated_at: entity.updatedAt,
        };
    }
}`;

const tree = `bookshelf-api/
├── database/
│   └── migrations/
│       └── 001_create_books.sql
└── src/
    ├── bootstrap/
    │   └── providers/
    │       └── database.provider.ts
    ├── core/
    │   └── database/
    │       └── postgres.ts
    └── features/
        └── books/
            └── infrastructure/
                └── adapters/
                    └── repositories/
                        └── books.repository.ts`;

const checkpoint = `npm run start:dev

psql "$DATABASE_URL" -c "\\d books"`;

export const databaseStep: ModuleDocI18n = {
    en: {
        title: "Persist with PostgreSQL",
        lede:
            "The domain is ready but the generated `BooksRepository` still keeps books in a `Map` that disappears on every restart. " +
            "In this step we create the `books` table, share one PostgreSQL connection pool across the application and rewrite the repository with `opticore-postgres`.",
        packages: ["opticore-postgres", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "plan",
                title: "What changes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Only the infrastructure layer moves: the entity, the DTOs and the repository **port** (`IBooksRepository`) stay as they are. " +
                            "That is the point of the Clean Architecture layout generated in step 3 — swapping the storage never touches the domain.",
                    },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [tree] },
                ],
            },
            {
                id: "migration",
                title: "Create the books table",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Keep the schema in versioned SQL files. Columns are in `snake_case`, the usual PostgreSQL convention; the repository maps them to the `camelCase` properties of the entity. " +
                            "The `id` is a `uuid` because the use case generates it with `crypto.randomUUID()`, and `isbn` is `UNIQUE` (step 7 turns a duplicate into a clean 409).",
                    },
                    { kind: "code", tabs: ["001_create_books.sql"], codes: [migration], lang: "sh" },
                    {
                        kind: "p",
                        text: "The installer wrote `DATABASE_URL` in `config/env/.env` and created the `bookshelf` database, so the migration runs with a single command:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [runMigration], lang: "sh" },
                ],
            },
            {
                id: "connection",
                title: "One connection for the whole app",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The template's `database` provider opens a `PostgresCore` once the server listens, but `bootstrapWebServer()` ignores what the provider returns: " +
                            "a repository cannot receive it from there. Create a small module that builds the connection once and exports both the `PostgresCore` instance and its `sql` pool.",
                    },
                    { kind: "code", tabs: ["src/core/database/postgres.ts"], codes: [postgresModule] },
                    {
                        kind: "list",
                        items: [
                            "`getEnvironmentValue(envPath)` reads the `DATA_BASE_*` values the installer wrote in `config/env/.env`.",
                            "`getConnection()` creates the postgres.js pool lazily, once: importing the module never opens a socket by itself.",
                            "Every repository imports the same `sql`, so the whole application shares one pool.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Then point the template's provider at this module. `connection()` runs `select 1` and logs the result once the server listens; a failure is logged and the server keeps running.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/providers/database.provider.ts"], codes: [databaseProvider] },
                    {
                        kind: "p",
                        text: "`app.config.ts` already references `connectPostgres` in its `database` key: nothing else changes in the bootstrap.",
                    },
                ],
            },
            {
                id: "repository",
                title: "Rewrite the repository",
                blocks: [
                    {
                        kind: "p",
                        text: "The port generated in step 3 is the contract the PostgreSQL implementation must honour:",
                    },
                    { kind: "code", tabs: ["books.repository.interface.ts"], codes: [repositoryInterface] },
                    {
                        kind: "p",
                        text:
                            "Replace the in-memory `Map` of `books.repository.ts` with the `QueryBuilder` of `opticore-postgres`. Every value is bound as a query parameter and every column name is validated, so user input never reaches the SQL text.",
                    },
                    { kind: "code", tabs: ["books.repository.ts"], codes: [repository] },
                    {
                        kind: "list",
                        items: [
                            "`new QueryBuilder<BookRow>(\"books\")` — a fresh builder per query; `BookRow` types the rows exactly as they are stored.",
                            "`execute()` / `first()` read, `insert()` / `update()` / `delete()` write and return the affected rows (`RETURNING *`).",
                            "`toDomain()` and `toPersistence()` are the only places that know the column names: the rest of the feature only sees `BooksEntity`.",
                            "The constructor takes the `sql` pool as a default parameter: tests (step 9) or a transaction can pass another one.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know.",
                        text:
                            "`execute()` applies a default `LIMIT 10` when you set no limit: always call `.limit()` on lists, as `findAll()` does. " +
                            "`update()` and `delete()` refuse to run without a `where()`, which protects you from wiping the whole table by mistake.",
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
                            "Start the server: the logs show the PostgreSQL connection succeeding on the `bookshelf` database. Then check that the table exists:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`\\d books` lists the eight columns. The HTTP routes are not usable yet: the generated use case and controller still expect the generated empty entity. " +
                            "The next step rewrites them and exposes the full CRUD API.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Persister avec PostgreSQL",
        lede:
            "Le domaine est prêt, mais le `BooksRepository` généré garde encore les livres dans une `Map` qui disparaît à chaque redémarrage. " +
            "Dans cette étape, on crée la table `books`, on partage un seul pool de connexions PostgreSQL dans toute l'application et on réécrit le repository avec `opticore-postgres`.",
        packages: ["opticore-postgres", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "plan",
                title: "Ce qui change",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Seule la couche infrastructure bouge : l'entité, les DTO et le **port** du repository (`IBooksRepository`) restent tels quels. " +
                            "C'est tout l'intérêt de l'organisation Clean Architecture générée à l'étape 3 : changer de stockage ne touche jamais au domaine.",
                    },
                    { kind: "tree", tabs: ["bookshelf-api"], trees: [tree] },
                ],
            },
            {
                id: "migration",
                title: "Créer la table books",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Gardez le schéma dans des fichiers SQL versionnés. Les colonnes sont en `snake_case`, la convention habituelle de PostgreSQL ; le repository les fait correspondre aux propriétés `camelCase` de l'entité. " +
                            "L'`id` est un `uuid` parce que le cas d'usage le génère avec `crypto.randomUUID()`, et `isbn` est `UNIQUE` (l'étape 7 transforme un doublon en une réponse 409 propre).",
                    },
                    { kind: "code", tabs: ["001_create_books.sql"], codes: [migration], lang: "sh" },
                    {
                        kind: "p",
                        text: "L'installeur a écrit `DATABASE_URL` dans `config/env/.env` et créé la base `bookshelf` : la migration se lance en une seule commande :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [runMigration], lang: "sh" },
                ],
            },
            {
                id: "connection",
                title: "Une connexion pour toute l'application",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le provider `database` du template ouvre un `PostgresCore` une fois le serveur en écoute, mais `bootstrapWebServer()` ignore ce que le provider renvoie : " +
                            "un repository ne peut donc pas le récupérer par là. Créez un petit module qui construit la connexion une seule fois et exporte à la fois l'instance `PostgresCore` et son pool `sql`.",
                    },
                    { kind: "code", tabs: ["src/core/database/postgres.ts"], codes: [postgresModule] },
                    {
                        kind: "list",
                        items: [
                            "`getEnvironmentValue(envPath)` lit les valeurs `DATA_BASE_*` que l'installeur a écrites dans `config/env/.env`.",
                            "`getConnection()` crée le pool postgres.js de façon paresseuse, une seule fois : importer le module n'ouvre jamais de socket à lui seul.",
                            "Tous les repositories importent le même `sql` : toute l'application partage un seul pool.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Branchez ensuite le provider du template sur ce module. `connection()` exécute `select 1` et journalise le résultat une fois le serveur en écoute ; un échec est journalisé et le serveur continue de tourner.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/providers/database.provider.ts"], codes: [databaseProvider] },
                    {
                        kind: "p",
                        text: "`app.config.ts` référence déjà `connectPostgres` dans sa clé `database` : rien d'autre ne change dans le bootstrap.",
                    },
                ],
            },
            {
                id: "repository",
                title: "Réécrire le repository",
                blocks: [
                    {
                        kind: "p",
                        text: "Le port généré à l'étape 3 est le contrat que l'implémentation PostgreSQL doit respecter :",
                    },
                    { kind: "code", tabs: ["books.repository.interface.ts"], codes: [repositoryInterface] },
                    {
                        kind: "p",
                        text:
                            "Remplacez la `Map` en mémoire de `books.repository.ts` par le `QueryBuilder` d'`opticore-postgres`. Chaque valeur est passée en paramètre de requête et chaque nom de colonne est validé : une saisie utilisateur n'atteint jamais le texte SQL.",
                    },
                    { kind: "code", tabs: ["books.repository.ts"], codes: [repository] },
                    {
                        kind: "list",
                        items: [
                            "`new QueryBuilder<BookRow>(\"books\")` — un nouveau builder par requête ; `BookRow` type les lignes exactement comme elles sont stockées.",
                            "`execute()` / `first()` lisent, `insert()` / `update()` / `delete()` écrivent et renvoient les lignes concernées (`RETURNING *`).",
                            "`toDomain()` et `toPersistence()` sont les seuls endroits qui connaissent les noms de colonnes : le reste de la feature ne voit que `BooksEntity`.",
                            "Le constructeur reçoit le pool `sql` en paramètre par défaut : les tests (étape 9) ou une transaction peuvent en passer un autre.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir.",
                        text:
                            "`execute()` applique une limite par défaut de `LIMIT 10` si vous n'en fixez pas : appelez toujours `.limit()` sur les listes, comme `findAll()`. " +
                            "`update()` et `delete()` refusent de s'exécuter sans `where()`, ce qui évite de vider toute la table par erreur.",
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
                            "Démarrez le serveur : les logs montrent que la connexion PostgreSQL à la base `bookshelf` réussit. Vérifiez ensuite que la table existe :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`\\d books` affiche les huit colonnes. Les routes HTTP ne sont pas encore utilisables : le cas d'usage et le contrôleur générés attendent toujours l'entité vide d'origine. " +
                            "L'étape suivante les réécrit et expose l'API CRUD complète.",
                    },
                ],
            },
        ],
    },
};
