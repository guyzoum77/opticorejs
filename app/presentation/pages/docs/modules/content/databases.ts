import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `# pick the driver of your database
npm install opticore-postgres
npm install opticore-mysqldb opticore-env-access
npm install opticore-mongodb mongodb`;

/* ---------------------------------- Postgres --------------------------------- */

const pgConnect = `import { PostgresCore } from "opticore-postgres";

export const pg = new PostgresCore(
    process.env.DATA_BASE_USER!,
    process.env.DATA_BASE_PASSWORD!,
    process.env.DATA_BASE_HOST!,
    Number(process.env.DATA_BASE_PORT),
    "en",                                  // language of the logs
    process.env.DATA_BASE_NAME!,
    { max: 10, ssl: "require" }            // any postgres.js option
);

pg.connection();                           // runs "select 1" and logs success or the error
export const sql = pg.getConnection();     // shared pool, created once

const users = await sql\`select * from users where id = \${1}\`;`;

const pgQueryBuilder = `import { QueryBuilder } from "opticore-postgres";
import { sql } from "./database";

type User = { id: number; email: string; status: string; age: number; createdAt: Date };

// Paginated list, with a whitelist of filterable columns
const page = await new QueryBuilder<User>("users", { validateFields: ["status", "age", "createdAt"] })
    .where("status", "active")
    .where("age", ">=", 18)
    .orderBy("createdAt", "DESC")
    .limit(20)
    .offset(40)
    .execute(sql);

const total = await new QueryBuilder<User>("users").where("status", "active").count(sql);
const exists = await new QueryBuilder<User>("users").where("email", "a@b.c").exists(sql);
const first = await new QueryBuilder<User>("users").like("email", "%@acme.com", true).first(sql);

// Writes return the affected rows (RETURNING *)
const created = await new QueryBuilder<User>("users").insert(sql, { email: "a@b.c", status: "active" });
await new QueryBuilder<User>("users").insertMany(sql, [{ email: "x@y.z" }, { email: "y@y.z" }]);
await new QueryBuilder<User>("users").where("id", created!.id).update(sql, { status: "banned" });
await new QueryBuilder<User>("users").whereIn("id", [3, 4]).delete(sql);`;

const pgTransaction = `import { QueryBuilder } from "opticore-postgres";
import { pg } from "./database";

// Commit when the callback resolves, rollback when it throws
const transfer = await pg.transaction(async (tx) => {
    await new QueryBuilder("accounts").where("id", fromId).update(tx, { balance: fromBalance - amount });
    await new QueryBuilder("accounts").where("id", toId).update(tx, { balance: toBalance + amount });
    return new QueryBuilder("transfers").insert(tx, { fromId, toId, amount });
});

// on shutdown
pg.closeConnection();`;

/* ----------------------------------- MySQL ---------------------------------- */

const mysqlDriver = `import path from "node:path";
import { getEnvironmentValue } from "opticore-env-access";
import { OptiCoreMySQLDriver } from "opticore-mysqldb";

// DATA_BASE_* and ARGUMENTS_DATABASE_CONNECTION are read from the .env file
const env = getEnvironmentValue(path.join(process.cwd(), "config", "env", ".env"));

const db = new OptiCoreMySQLDriver(env, "en");
db.connect((err) => {
    if (err) process.exit(1);              // test connection, then released
});

const { results } = await db.makeQuery<any[]>("SELECT * FROM users WHERE id = ?", [1]);
const { results: orders } = await db.query<any[]>({
    sql: "SELECT * FROM orders WHERE user_id = ? AND status = ?",
    values: [1, "paid"],
});

await db.close();                          // releases the pool`;

const mysqlRepository = `import { OpticoreMySQLRepository, type RowDataPacket } from "opticore-mysqldb";

interface User extends RowDataPacket {
    id: number;
    email: string;
    role: string;
}

const repo = new OpticoreMySQLRepository(env, "en");

const admins = await repo.findAll<User>("users", {
    where: { role: "admin", age: { gte: 18 }, email: { contains: "@acme" } },
    orderBy: { createdAt: "desc" },
    take: 20,
    skip: 0,
});

const one = await repo.findUnique<User>("users", { email: "a@b.c" });
const created = await repo.create<User>("users", { email: "a@b.c", role: "user" });
await repo.update<User>("users", { id: created!.id }, { role: "admin" });
const deleted = await repo.delete("users", { id: { in: [3, 4] } });   // affectedRows`;

/* ---------------------------------- MongoDB --------------------------------- */

const mongoHealth = `import { MongoCore } from "opticore-mongodb";

// Connects, pings DATA_BASE_NAME, logs the result, then closes the client
new MongoCore(
    process.env.DATA_BASE_USER!,
    process.env.DATA_BASE_PASSWORD!,
    "localhost",
    27017,
    "en",
    "admin",                       // authentication database
    { authSource: "admin" }        // query parameters
).connection();

// Atlas: MONGO_SERVER=true + DATA_BASE_SERVER_URI=mongodb+srv://... in the environment
// → that URI is used as is.`;

const mongoQuery = `import { MongoClient } from "mongodb";
import { QueryBuilder } from "opticore-mongodb";

const client = await MongoClient.connect(process.env.DATA_BASE_SERVER_URI!);
const db = client.db("shop");

const users = await new QueryBuilder("users")
    .where("status", "active")
    .where("age", "gte", 18)
    .regex("email", QueryBuilder.escapeRegex(searchInput))   // user input → escaped
    .sort({ createdAt: -1 })
    .select({ password: 0 })
    .limit(20)
    .execute(db);

const count = await new QueryBuilder("users").where("status", "active").count(db);
const one = await new QueryBuilder("users").where("email", "a@b.c").findOne(db);`;

const mongoAggregate = `import { QueryBuilder } from "opticore-mongodb";

// The pipeline is wrapped with $match (filters) ... $sort, $skip, $limit, $project
const totals = await new QueryBuilder("orders")
    .where("status", "paid")
    .aggregate([{ $group: { _id: "$customerId", total: { $sum: "$amount" } } }])
    .sort({ total: -1 })
    .limit(10)
    .executeAggregation(db);`;

/* ------------------------------ Clean architecture --------------------------- */

const repoPort = `// src/features/order/application/ports/repositories/order.repository.interface.ts
import { OrderEntity } from "../../../domain/entities/order.entity";

export interface IOrderRepository {
    findById(id: number): Promise<OrderEntity | null>;
    findByCustomer(customerId: number, page: number): Promise<OrderEntity[]>;
    save(order: OrderEntity): Promise<OrderEntity>;
}`;

const repoAdapter = `// src/features/order/infrastructure/adapters/repositories/order.repository.ts
import { QueryBuilder } from "opticore-postgres";
import { sql } from "../../../../../core/database";
import { IOrderRepository } from "../../../application/ports/repositories/order.repository.interface";
import { OrderEntity } from "../../../domain/entities/order.entity";

type OrderRow = { id: number; customerId: number; amount: number; status: string };

export class OrderRepository implements IOrderRepository {
    private table = () => new QueryBuilder<OrderRow>("orders", { validateFields: ["customerId", "status"] });

    async findById(id: number) {
        const row = await this.table().where("id", id).first(sql);
        return row ? OrderEntity.fromRow(row) : null;
    }

    async findByCustomer(customerId: number, page: number) {
        const rows = await this.table()
            .where("customerId", customerId)
            .orderBy("id", "DESC")
            .limit(20)
            .offset((page - 1) * 20)
            .execute(sql);
        return rows.map(OrderEntity.fromRow);
    }

    async save(order: OrderEntity) {
        const row = await this.table().insert(sql, order.toRow());
        return OrderEntity.fromRow(row!);
    }
}`;

const repoDi = `// src/helpers/providers/dependencies.provider.ts
import { TDependency } from "opticore-dependency-inject";
import { OrderRepository } from "../../features/order/infrastructure/adapters/repositories/order.repository";

export const dependenciesProvider: TDependency[] = [
    { key: "OrderRepository", factory: () => new OrderRepository() },
];
// The use case only knows IOrderRepository: swap Postgres for MySQL by changing this line.`;

export const databasesDoc: ModuleDocI18n = {
    en: {
        title: "Database drivers",
        lede:
            "OptiCoreJS ships three thin, safe drivers — PostgreSQL, MySQL and MongoDB — with translated connection logs and query builders that " +
            "parameterise every value. They live in the infrastructure layer, behind your repository ports.",
        packages: ["opticore-postgres", "opticore-mysqldb", "opticore-mongodb"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The three drivers do not share the same API: each one follows the habits of its database. PostgreSQL offers a query builder with " +
                            "transactions, MySQL a Prisma-like repository, MongoDB a read-only query builder on top of the official client.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Driver or ORM?",
                        text:
                            "Use a driver when you want plain SQL/queries, full control and no schema layer. If you prefer models, relations and migrations, " +
                            "generate them with the ORM Orchestrator (Prisma, TypeORM, Drizzle, MikroORM, Sequelize) — both approaches fit behind the same repository ports.",
                    },
                ],
            },
            {
                id: "postgres",
                title: "PostgreSQL",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-postgres` is built on postgres.js. `PostgresCore` holds a single lazy pool; values are passed to the constructor (it does not read the environment itself).",
                    },
                    { kind: "code", tabs: ["database.ts"], codes: [pgConnect] },
                    {
                        kind: "list",
                        items: [
                            "`connection()` — checks the connection and logs it (known errors such as wrong password, unknown database or refused connection are translated, credentials masked).",
                            "`getConnection()` — returns the pool (a postgres.js `sql` tag).",
                            "`transaction(cb)` — runs `cb(tx)` inside `BEGIN`; commit on success, rollback on error.",
                            "`closeConnection()` — closes the pool.",
                        ],
                    },
                    { kind: "h3", id: "postgres-query-builder", text: "Query builder" },
                    { kind: "code", tabs: ["users.query.ts"], codes: [pgQueryBuilder] },
                    {
                        kind: "list",
                        items: [
                            "Filters: `where(col, value)`, `where(col, op, value)` with `= != <> > >= < <= like ilike \"not like\"`, `orWhere`, `whereIn`, `whereNotIn`, `whereBetween`, `whereNull`, `whereNotNull`, `like(col, pattern, caseInsensitive)`, `whereRaw(fragment, params)` with `?` placeholders.",
                            "Shape: `select(cols)`, `orderBy(col, \"ASC\" | \"DESC\")`, `limit(n)`, `offset(n)`.",
                            "Execution: `execute`, `first`, `count`, `exists`, `insert`, `insertMany`, `update`, `delete` — each one takes the pool or a transaction.",
                            "Config: `defaultLimit` (10), `maxLimit` (1000), `validateFields` (whitelist of columns).",
                        ],
                    },
                    { kind: "h3", id: "postgres-transactions", text: "Transactions" },
                    { kind: "code", tabs: ["transfer.ts"], codes: [pgTransaction] },
                    {
                        kind: "callout",
                        title: "Safety rules.",
                        text:
                            "`update` and `delete` throw without a `where`. `whereIn([])` becomes `FALSE` and `whereNotIn([])` `TRUE`. Identifiers must match `^[a-zA-Z_][a-zA-Z0-9_]*$` and are quoted. " +
                            "A default limit of 10 always applies to `execute`. There is no `join`: use the `sql` tag for complex queries.",
                    },
                ],
            },
            {
                id: "mysql",
                title: "MySQL",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-mysqldb` is built on mysql2 with one pool per connection URL. It is configured from the `IEnvVariables` object of `opticore-env-access` (`DATA_BASE_*` and `ARGUMENTS_DATABASE_CONNECTION`).",
                    },
                    { kind: "code", tabs: ["mysql.ts"], codes: [mysqlDriver] },
                    {
                        kind: "callout",
                        title: "Define ARGUMENTS_DATABASE_CONNECTION.",
                        text:
                            "It is appended to the connection URL. Give it a real value such as `connection_limit=5&socket_timeout=3` (the installer writes this one): a missing key would be read as the string `\"undefined\"`.",
                    },
                    { kind: "h3", id: "mysql-repository", text: "Repository API" },
                    {
                        kind: "p",
                        text: "`OpticoreMySQLRepository` offers a CRUD API in the style of Prisma, without writing SQL:",
                    },
                    { kind: "code", tabs: ["users.repository.ts"], codes: [mysqlRepository] },
                    {
                        kind: "list",
                        items: [
                            "`findAll(table, { where?, take?, skip?, orderBy? })`, `findOne(table, options)`, `findUnique(table, where)`.",
                            "`create(table, data)` — inserts then reads the row back by `id` (auto-increment `id` column expected).",
                            "`update(table, where, data)` returns the updated rows; `delete(table, where)` returns `affectedRows`.",
                            "`where` accepts a scalar (equality), `null` (IS NULL) or `{ equals, contains, gt, gte, lt, lte, in, notIn }`; conditions are combined with AND.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know.",
                        text:
                            "`update` and `delete` throw on an empty `where`; `take` and `skip` must be integers ≥ 0; `findAll` logs errors and returns `undefined`. " +
                            "There are no transactions, no OR and no joins: use `makeQuery` for those cases.",
                    },
                ],
            },
            {
                id: "mongodb",
                title: "MongoDB",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-mongodb` has two pieces: `MongoCore`, a logged **connection health check** (it does not expose a client), and a read-only `QueryBuilder` " +
                            "that you execute against a `Db` from the official `mongodb` client.",
                    },
                    { kind: "code", tabs: ["health.ts"], codes: [mongoHealth] },
                    { kind: "h3", id: "mongodb-query-builder", text: "Query builder" },
                    { kind: "code", tabs: ["users.query.ts", "aggregate.ts"], codes: [mongoQuery, mongoAggregate] },
                    {
                        kind: "list",
                        items: [
                            "Filters: `where(field, value)` or `where(field, op, value)` with `eq ne gt gte lt lte in nin exists type regex`, `and`, `or`, `in`, `notIn`, `regex`, `greaterThan`..., `exists`, `addCustomFilter`.",
                            "Options: `limit`, `skip`, `sort`, `select`.",
                            "Execution: `execute`, `count`, `documentExists`, `findOne`, `executeAggregation`.",
                            "Writes (insert, update, delete) are done with the official client.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "NoSQL injection protection.",
                        text:
                            "Field names starting with `$` or equal to `__proto__` are refused, an object value containing `$` keys is neutralised into `$eq`, and regex options are limited to `imsxu`. " +
                            "Always pass user input to `regex` through `QueryBuilder.escapeRegex`. Note that a second `where` on the same field overwrites the first.",
                    },
                ],
            },
            {
                id: "clean-architecture",
                title: "Use case: a repository adapter",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "In a feature generated by the CLI, the use case depends on a port; the driver only appears in the adapter. Here is an order repository backed by PostgreSQL:",
                    },
                    {
                        kind: "code",
                        tabs: ["order.repository.interface.ts", "order.repository.ts", "dependencies.provider.ts"],
                        codes: [repoPort, repoAdapter, repoDi],
                    },
                    {
                        kind: "p",
                        text:
                            "Open the connection in the `database(ctx)` hook of the web app configuration and close it in `shutdown`: the pool then follows the life of the server.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Drivers de base de données",
        lede:
            "OptiCoreJS fournit trois drivers légers et sûrs — PostgreSQL, MySQL et MongoDB — avec des logs de connexion traduits et des query builders qui " +
            "paramètrent chaque valeur. Ils vivent dans la couche infrastructure, derrière vos ports de repository.",
        packages: ["opticore-postgres", "opticore-mysqldb", "opticore-mongodb"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les trois drivers n'ont pas la même API : chacun suit les usages de sa base. PostgreSQL propose un query builder avec " +
                            "transactions, MySQL un repository à la Prisma, MongoDB un query builder en lecture seule au-dessus du client officiel.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Driver ou ORM ?",
                        text:
                            "Choisissez un driver si vous voulez du SQL / des requêtes simples, un contrôle total et aucune couche de schéma. Si vous préférez des modèles, des relations et des migrations, " +
                            "générez-les avec l'ORM Orchestrator (Prisma, TypeORM, Drizzle, MikroORM, Sequelize) — les deux approches se placent derrière les mêmes ports de repository.",
                    },
                ],
            },
            {
                id: "postgres",
                title: "PostgreSQL",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-postgres` repose sur postgres.js. `PostgresCore` gère un pool unique créé à la demande ; les valeurs sont passées au constructeur (il ne lit pas l'environnement lui-même).",
                    },
                    { kind: "code", tabs: ["database.ts"], codes: [pgConnect] },
                    {
                        kind: "list",
                        items: [
                            "`connection()` — vérifie la connexion et la journalise (les erreurs connues comme un mauvais mot de passe, une base inconnue ou une connexion refusée sont traduites, les identifiants masqués).",
                            "`getConnection()` — renvoie le pool (un tag `sql` de postgres.js).",
                            "`transaction(cb)` — exécute `cb(tx)` dans un `BEGIN` ; commit en cas de succès, rollback en cas d'erreur.",
                            "`closeConnection()` — ferme le pool.",
                        ],
                    },
                    { kind: "h3", id: "postgres-query-builder", text: "Query builder" },
                    { kind: "code", tabs: ["users.query.ts"], codes: [pgQueryBuilder] },
                    {
                        kind: "list",
                        items: [
                            "Filtres : `where(col, value)`, `where(col, op, value)` avec `= != <> > >= < <= like ilike \"not like\"`, `orWhere`, `whereIn`, `whereNotIn`, `whereBetween`, `whereNull`, `whereNotNull`, `like(col, pattern, caseInsensitive)`, `whereRaw(fragment, params)` avec des marqueurs `?`.",
                            "Forme : `select(cols)`, `orderBy(col, \"ASC\" | \"DESC\")`, `limit(n)`, `offset(n)`.",
                            "Exécution : `execute`, `first`, `count`, `exists`, `insert`, `insertMany`, `update`, `delete` — chacune prend le pool ou une transaction.",
                            "Config : `defaultLimit` (10), `maxLimit` (1000), `validateFields` (liste blanche de colonnes).",
                        ],
                    },
                    { kind: "h3", id: "postgres-transactions", text: "Transactions" },
                    { kind: "code", tabs: ["transfer.ts"], codes: [pgTransaction] },
                    {
                        kind: "callout",
                        title: "Règles de sécurité.",
                        text:
                            "`update` et `delete` lèvent une erreur sans `where`. `whereIn([])` devient `FALSE` et `whereNotIn([])` `TRUE`. Les identifiants doivent respecter `^[a-zA-Z_][a-zA-Z0-9_]*$` et sont mis entre guillemets. " +
                            "Une limite par défaut de 10 s'applique toujours à `execute`. Il n'y a pas de `join` : utilisez le tag `sql` pour les requêtes complexes.",
                    },
                ],
            },
            {
                id: "mysql",
                title: "MySQL",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-mysqldb` repose sur mysql2, avec un pool par URL de connexion. Il se configure à partir de l'objet `IEnvVariables` d'`opticore-env-access` (`DATA_BASE_*` et `ARGUMENTS_DATABASE_CONNECTION`).",
                    },
                    { kind: "code", tabs: ["mysql.ts"], codes: [mysqlDriver] },
                    {
                        kind: "callout",
                        title: "Définissez ARGUMENTS_DATABASE_CONNECTION.",
                        text:
                            "Elle est ajoutée à l'URL de connexion. Donnez-lui une vraie valeur comme `connection_limit=5&socket_timeout=3` (celle qu'écrit l'installeur) : une clé absente serait lue comme la chaîne `\"undefined\"`.",
                    },
                    { kind: "h3", id: "mysql-repository", text: "API repository" },
                    {
                        kind: "p",
                        text: "`OpticoreMySQLRepository` offre une API CRUD dans le style de Prisma, sans écrire de SQL :",
                    },
                    { kind: "code", tabs: ["users.repository.ts"], codes: [mysqlRepository] },
                    {
                        kind: "list",
                        items: [
                            "`findAll(table, { where?, take?, skip?, orderBy? })`, `findOne(table, options)`, `findUnique(table, where)`.",
                            "`create(table, data)` — insère puis relit la ligne par son `id` (colonne `id` auto-incrémentée attendue).",
                            "`update(table, where, data)` renvoie les lignes mises à jour ; `delete(table, where)` renvoie `affectedRows`.",
                            "`where` accepte un scalaire (égalité), `null` (IS NULL) ou `{ equals, contains, gt, gte, lt, lte, in, notIn }` ; les conditions sont combinées par AND.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir.",
                        text:
                            "`update` et `delete` lèvent une erreur si `where` est vide ; `take` et `skip` doivent être des entiers ≥ 0 ; `findAll` journalise les erreurs et renvoie `undefined`. " +
                            "Pas de transactions, pas de OR ni de jointures : utilisez `makeQuery` dans ces cas.",
                    },
                ],
            },
            {
                id: "mongodb",
                title: "MongoDB",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-mongodb` comporte deux briques : `MongoCore`, une **vérification de connexion** journalisée (il n'expose pas de client), et un `QueryBuilder` en lecture seule " +
                            "que vous exécutez sur un `Db` du client officiel `mongodb`.",
                    },
                    { kind: "code", tabs: ["health.ts"], codes: [mongoHealth] },
                    { kind: "h3", id: "mongodb-query-builder", text: "Query builder" },
                    { kind: "code", tabs: ["users.query.ts", "aggregate.ts"], codes: [mongoQuery, mongoAggregate] },
                    {
                        kind: "list",
                        items: [
                            "Filtres : `where(field, value)` ou `where(field, op, value)` avec `eq ne gt gte lt lte in nin exists type regex`, `and`, `or`, `in`, `notIn`, `regex`, `greaterThan`..., `exists`, `addCustomFilter`.",
                            "Options : `limit`, `skip`, `sort`, `select`.",
                            "Exécution : `execute`, `count`, `documentExists`, `findOne`, `executeAggregation`.",
                            "Les écritures (insert, update, delete) se font avec le client officiel.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Protection contre l'injection NoSQL.",
                        text:
                            "Les noms de champ commençant par `$` ou valant `__proto__` sont refusés, une valeur objet contenant des clés `$` est neutralisée en `$eq`, et les options de regex sont limitées à `imsxu`. " +
                            "Passez toujours une saisie utilisateur destinée à `regex` par `QueryBuilder.escapeRegex`. Attention : un second `where` sur le même champ écrase le premier.",
                    },
                ],
            },
            {
                id: "clean-architecture",
                title: "Cas d'usage : un adapter de repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Dans une feature générée par la CLI, le cas d'usage dépend d'un port ; le driver n'apparaît que dans l'adapter. Voici un repository de commandes adossé à PostgreSQL :",
                    },
                    {
                        kind: "code",
                        tabs: ["order.repository.interface.ts", "order.repository.ts", "dependencies.provider.ts"],
                        codes: [repoPort, repoAdapter, repoDi],
                    },
                    {
                        kind: "p",
                        text:
                            "Ouvrez la connexion dans le hook `database(ctx)` de la configuration de l'application web et fermez-la dans `shutdown` : le pool suit alors la vie du serveur.",
                    },
                ],
            },
        ],
    },
};
