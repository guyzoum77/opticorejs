import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npx --package=opticore-installer opticore-new bookshelf-api`;

const envFile = `DATA_BASE_USER=bookshelf
DATA_BASE_PASSWORD=change-me
DATA_BASE_HOST=localhost
DATA_BASE_PORT=3306
DATA_BASE_NAME=bookshelf
ARGUMENTS_DATABASE_CONNECTION=connection_limit=5&socket_timeout=3`;

const migration = `CREATE TABLE authors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    country CHAR(2) NULL,
    born_year INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);`;

const migrationRun = `mysql -u bookshelf -p bookshelf < database/migrations/001_create_authors.sql`;

const mysqlModule = `import { envPath } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { OptiCoreMySQLDriver, OpticoreMySQLRepository } from "opticore-mysqldb";

const environment: IEnvVariables = getEnvironmentValue(envPath);

export const mysqlDriver: OptiCoreMySQLDriver = new OptiCoreMySQLDriver(environment, environment.defaultLocal);
export const mysqlRepository: OpticoreMySQLRepository = new OpticoreMySQLRepository(environment, environment.defaultLocal);`;

const repository = `import type { RowDataPacket } from "opticore-mysqldb";
import { mysqlDriver, mysqlRepository } from "../../../../../core/database/mysql";

export interface AuthorRow extends RowDataPacket {
    id: number;
    name: string;
    country: string | null;
    born_year: number | null;
    created_at: Date;
}

export interface AuthorInput {
    name?: string;
    country?: string;
    bornYear?: number;
}

export class AuthorsRepository {
    async list(page: number, pageSize: number): Promise<AuthorRow[]> {
        const rows: AuthorRow[] | undefined = await mysqlRepository.findAll<AuthorRow>("authors", {
            orderBy: { name: "asc" },
            take: pageSize,
            skip: (page - 1) * pageSize,
        });
        if (!rows) throw new Error("Could not read the authors.");
        return rows;
    }

    async search(country: string, bornAfter: number, name?: string): Promise<AuthorRow[]> {
        const rows: AuthorRow[] | undefined = await mysqlRepository.findAll<AuthorRow>("authors", {
            where: {
                country,
                born_year: { gte: bornAfter },
                ...(name ? { name: { contains: name } } : {}),
            },
            orderBy: { born_year: "asc" },
            take: 50,
        });
        if (!rows) throw new Error("Could not search the authors.");
        return rows;
    }

    findById(id: number): Promise<AuthorRow | null> {
        return mysqlRepository.findUnique<AuthorRow>("authors", { id });
    }

    async create(input: AuthorInput): Promise<AuthorRow> {
        const created: AuthorRow | undefined = await mysqlRepository.create<AuthorRow>("authors", this.toColumns(input));
        if (!created) throw new Error("Could not create the author.");
        return created;
    }

    async update(id: number, input: AuthorInput): Promise<AuthorRow | null> {
        const rows: AuthorRow[] | undefined = await mysqlRepository.update<AuthorRow>("authors", { id }, this.toColumns(input));
        return rows?.[0] ?? null;
    }

    async delete(id: number): Promise<boolean> {
        return (await mysqlRepository.delete("authors", { id })) > 0;
    }

    async countByCountry(): Promise<{ country: string | null; total: number }[]> {
        const { results } = await mysqlDriver.makeQuery<{ country: string | null; total: number }[]>(
            "SELECT country, COUNT(*) AS total FROM authors WHERE born_year >= ? GROUP BY country ORDER BY total DESC",
            [1900]
        );
        return results;
    }

    private toColumns(input: AuthorInput): Record<string, string | number> {
        const columns: Record<string, string | number> = {};
        if (input.name !== undefined) columns.name = input.name;
        if (input.country !== undefined) columns.country = input.country;
        if (input.bornYear !== undefined) columns.born_year = input.bornYear;
        return columns;
    }
}`;

const shutdown = `import { mysqlRepository } from "../../core/database/mysql";

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    routers: registerRouter(),
    database: connectMySQL,
    dependencies: dependenciesProvider,
    shutdown: [() => mysqlRepository.close()],
};`;

const checkScript = `import { AuthorsRepository } from "../src/features/authors/infrastructure/adapters/repositories/authors.repository";
import { mysqlRepository } from "../src/core/database/mysql";

async function main(): Promise<void> {
    const authors = new AuthorsRepository();

    const ursula = await authors.create({ name: "Ursula K. Le Guin", country: "US", bornYear: 1929 });
    await authors.create({ name: "Frank Herbert", country: "US", bornYear: 1920 });

    console.log(await authors.search("US", 1925));
    console.log(await authors.update(ursula.id, { country: "US", name: "Ursula Le Guin" }));
    console.log(await authors.countByCountry());
    console.log(await authors.delete(ursula.id));

    await mysqlRepository.close();
}

main();`;

const checkRun = `npx tsx scripts/check-authors.ts`;

export const mysqlRecipe: ModuleDocI18n = {
    en: {
        title: "Use the MySQL repository",
        lede:
            "Read and write MySQL tables with the Prisma-like `OpticoreMySQLRepository` (filters, sorting, pagination) and drop down to " +
            "parameterised SQL with the driver when a query needs it.",
        packages: ["opticore-mysqldb", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "overview",
                title: "What we build",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "An `authors` repository on MySQL: paginated list, search with operators, CRUD, and one aggregate query written in SQL. " +
                            "`opticore-mysqldb` gives two tools that share the same connection pool:",
                    },
                    {
                        kind: "list",
                        items: [
                            "`OpticoreMySQLRepository` — `findAll`, `findOne`, `findUnique`, `create`, `update`, `delete` with a `where` object (`equals`, `contains`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`), `orderBy`, `take` and `skip`. Every value is bound as a parameter.",
                            "`OptiCoreMySQLDriver` — `makeQuery(sql, values)` for any parameterised SQL statement, resolving `{ results, fields }`.",
                        ],
                    },
                ],
            },
            {
                id: "setup",
                title: "Setup",
                blocks: [
                    {
                        kind: "p",
                        text: "Create the project with the installer and pick **MySQL** (the default):",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Both classes read the `DATA_BASE_*` variables and `ARGUMENTS_DATABASE_CONNECTION`, appended to the connection URL. " +
                            "The installer writes them in `config/env/.env`:",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Keep ARGUMENTS_DATABASE_CONNECTION defined.",
                        text:
                            "`getEnvironmentValue()` turns a missing key into the string `\"undefined\"`, which would be appended to the connection URL. " +
                            "Keep the line written by the installer, or set your own pool options.",
                    },
                    { kind: "p", text: "Create the table:" },
                    { kind: "code", tabs: ["database/migrations/001_create_authors.sql"], codes: [migration] },
                    { kind: "code", tabs: ["shell"], codes: [migrationRun], lang: "sh" },
                ],
            },
            {
                id: "repository",
                title: "The repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Create one driver and one repository for the whole application in `src/core/database/mysql.ts`. Pools are shared per " +
                            "connection URL, so they reuse the same connections:",
                    },
                    { kind: "code", tabs: ["src/core/database/mysql.ts"], codes: [mysqlModule] },
                    {
                        kind: "p",
                        text: "Then the adapter of the `authors` feature:",
                    },
                    {
                        kind: "code",
                        tabs: ["src/features/authors/infrastructure/adapters/repositories/authors.repository.ts"],
                        codes: [repository],
                    },
                    {
                        kind: "list",
                        items: [
                            "Row types extend `RowDataPacket` (re-exported by `opticore-mysqldb`).",
                            "Conditions on several columns are combined with `AND`; there is no `OR` and no join — use `makeQuery()` for those.",
                            "`findAll()` and `create()` log a database error and resolve `undefined` instead of throwing: the adapter turns `undefined` into an exception so a failure is never mistaken for an empty result.",
                            "`update()` and `delete()` refuse an empty `where`, and `take` / `skip` must be non-negative integers.",
                            "Only scalar values can be bound: `toColumns()` leaves out the fields that are not provided.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "create() expects an AUTO_INCREMENT id.",
                        text:
                            "After the `INSERT`, `create()` reads the row back with `WHERE id = insertId`. For a table keyed by a UUID (like the Bookshelf `books` table), " +
                            "insert with `mysqlDriver.makeQuery(\"INSERT INTO ...\", values)` and read the row with `findUnique()`. There are no transactions in `opticore-mysqldb`.",
                    },
                    {
                        kind: "p",
                        text: "End the pool on shutdown. One call is enough, since the driver and the repository share it:",
                    },
                    { kind: "code", tabs: ["app.config.ts"], codes: [shutdown] },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    {
                        kind: "p",
                        text: "Run a small script against your database:",
                    },
                    { kind: "code", tabs: ["scripts/check-authors.ts", "shell"], codes: [checkScript, checkRun] },
                    {
                        kind: "list",
                        items: [
                            "`search(\"US\", 1925)` returns Ursula K. Le Guin only;",
                            "`update()` returns the updated row with its new name;",
                            "`countByCountry()` returns `[{ country: \"US\", total: 2 }]`, then `delete()` prints `true`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Going further: `/docs/modules/databases` (MySQL section) and `/api/opticore-mysqldb`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Utiliser le repository MySQL",
        lede:
            "Lisez et écrivez des tables MySQL avec `OpticoreMySQLRepository`, dans le style de Prisma (filtres, tri, pagination), et passez au " +
            "SQL paramétré avec le driver quand une requête l'exige.",
        packages: ["opticore-mysqldb", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "overview",
                title: "Ce que l'on construit",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un repository `authors` sur MySQL : liste paginée, recherche avec opérateurs, CRUD et une requête d'agrégat écrite en SQL. " +
                            "`opticore-mysqldb` fournit deux outils qui partagent le même pool de connexions :",
                    },
                    {
                        kind: "list",
                        items: [
                            "`OpticoreMySQLRepository` — `findAll`, `findOne`, `findUnique`, `create`, `update`, `delete` avec un objet `where` (`equals`, `contains`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`), `orderBy`, `take` et `skip`. Chaque valeur est passée en paramètre.",
                            "`OptiCoreMySQLDriver` — `makeQuery(sql, values)` pour n'importe quelle requête SQL paramétrée, qui résout `{ results, fields }`.",
                        ],
                    },
                ],
            },
            {
                id: "setup",
                title: "Mise en place",
                blocks: [
                    {
                        kind: "p",
                        text: "Créez le projet avec l'installeur en choisissant **MySQL** (le choix par défaut) :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Les deux classes lisent les variables `DATA_BASE_*` et `ARGUMENTS_DATABASE_CONNECTION`, ajoutée à l'URL de connexion. " +
                            "L'installeur les écrit dans `config/env/.env` :",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Gardez ARGUMENTS_DATABASE_CONNECTION défini.",
                        text:
                            "`getEnvironmentValue()` transforme une clé absente en chaîne `\"undefined\"`, qui serait ajoutée à l'URL de connexion. " +
                            "Conservez la ligne écrite par l'installeur, ou mettez vos propres options de pool.",
                    },
                    { kind: "p", text: "Créez la table :" },
                    { kind: "code", tabs: ["database/migrations/001_create_authors.sql"], codes: [migration] },
                    { kind: "code", tabs: ["shell"], codes: [migrationRun], lang: "sh" },
                ],
            },
            {
                id: "repository",
                title: "Le repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Créez un driver et un repository pour toute l'application dans `src/core/database/mysql.ts`. Les pools sont partagés par " +
                            "URL de connexion : ils réutilisent les mêmes connexions.",
                    },
                    { kind: "code", tabs: ["src/core/database/mysql.ts"], codes: [mysqlModule] },
                    {
                        kind: "p",
                        text: "Puis l'adapter de la feature `authors` :",
                    },
                    {
                        kind: "code",
                        tabs: ["src/features/authors/infrastructure/adapters/repositories/authors.repository.ts"],
                        codes: [repository],
                    },
                    {
                        kind: "list",
                        items: [
                            "Les types de ligne étendent `RowDataPacket` (réexporté par `opticore-mysqldb`).",
                            "Les conditions sur plusieurs colonnes sont combinées par `AND` ; il n'y a ni `OR` ni jointure : utilisez `makeQuery()` pour cela.",
                            "`findAll()` et `create()` journalisent une erreur de base et résolvent `undefined` au lieu de lever une exception : l'adapter transforme `undefined` en exception pour qu'un échec ne soit jamais confondu avec un résultat vide.",
                            "`update()` et `delete()` refusent un `where` vide, et `take` / `skip` doivent être des entiers positifs ou nuls.",
                            "Seules des valeurs scalaires peuvent être passées : `toColumns()` omet les champs non fournis.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "create() attend un id AUTO_INCREMENT.",
                        text:
                            "Après l'`INSERT`, `create()` relit la ligne avec `WHERE id = insertId`. Pour une table dont la clé est un UUID (comme la table `books` de Bookshelf), " +
                            "insérez avec `mysqlDriver.makeQuery(\"INSERT INTO ...\", values)` et relisez la ligne avec `findUnique()`. `opticore-mysqldb` ne gère pas les transactions.",
                    },
                    {
                        kind: "p",
                        text: "Fermez le pool à l'arrêt. Un seul appel suffit, puisque le driver et le repository le partagent :",
                    },
                    { kind: "code", tabs: ["app.config.ts"], codes: [shutdown] },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    {
                        kind: "p",
                        text: "Lancez un petit script contre votre base :",
                    },
                    { kind: "code", tabs: ["scripts/check-authors.ts", "shell"], codes: [checkScript, checkRun] },
                    {
                        kind: "list",
                        items: [
                            "`search(\"US\", 1925)` ne renvoie qu'Ursula K. Le Guin ;",
                            "`update()` renvoie la ligne modifiée avec son nouveau nom ;",
                            "`countByCountry()` renvoie `[{ country: \"US\", total: 2 }]`, puis `delete()` affiche `true`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Pour aller plus loin : `/docs/modules/databases` (section MySQL) et `/api/opticore-mysqldb`.",
                    },
                ],
            },
        ],
    },
};
