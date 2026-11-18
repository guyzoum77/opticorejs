import type { ApiPackage } from "~/core/entities/ApiReference";

export const apiDataDevtools: ApiPackage[] = [
    {
        name: "opticore-postgres",
        version: "1.0.7",
        slug: "opticore-postgres",
        groupKey: "sb_mod_data",
        guide: "/docs/modules/databases",
        summary: {
            en: "PostgreSQL driver built on postgres.js: one reusable pool, transactions and a parameterized `QueryBuilder`.",
            fr: "Driver PostgreSQL construit sur postgres.js : un pool réutilisable, des transactions et un `QueryBuilder` paramétré.",
        },
        install: "npm install opticore-postgres",
        entries: [
            {
                name: "PostgresCore",
                kind: "class",
                signature: `class PostgresCore {
    constructor(
        username: string,
        password: string,
        dbHost: string,
        dbPort: number,
        localLang: string,
        databaseOption: string,
        options?: postgres.Options<any>
    );
    connection(): void;
    getConnection(): postgres.Sql;
    transaction<T>(callback: (sql: postgres.TransactionSql) => T | Promise<T>): Promise<T>;
    closeConnection(): void;
}`,
                description: {
                    en: "Opens the pool on `postgres://user:pass@host:port/db` (credentials URL-encoded). `connection()` runs `select 1` and logs success or a translated error, `getConnection()` returns the pool (created once), `transaction()` commits or rolls back. It reads no environment variable: pass the values to the constructor.",
                    fr: "Ouvre le pool sur `postgres://user:pass@host:port/db` (identifiants encodés). `connection()` exécute `select 1` et journalise le succès ou une erreur traduite, `getConnection()` renvoie le pool (créé une seule fois), `transaction()` valide ou annule. Aucune variable d'environnement n'est lue : passez les valeurs au constructeur.",
                },
            },
            {
                name: "QueryBuilder",
                kind: "class",
                signature: `class QueryBuilder<T extends Record<string, any> = Record<string, any>> {
    constructor(tableName: string, config?: QueryBuilderConfigInterface);
    where(field: string, operatorOrValue: ComparisonOperatorType | FieldValuesType, value?: FieldValuesType): this;
    orWhere(field: string, operatorOrValue: ComparisonOperatorType | FieldValuesType, value?: FieldValuesType): this;
    whereIn(field: string, values: FieldValuesType[]): this;
    whereNotIn(field: string, values: FieldValuesType[]): this;
    whereBetween(field: string, range: [FieldValuesType, FieldValuesType]): this;
    whereNull(field: string): this;
    whereNotNull(field: string): this;
    like(field: string, pattern: string, caseInsensitive?: boolean): this;
    whereRaw(fragment: string, params?: any[], connector?: "AND" | "OR"): this;
    select(columns: string[]): this;
    orderBy(field: string, direction?: OrderDirectionType): this;
    limit(n: number): this;
    offset(n: number): this;
    resetWhere(): this;
    reset(): this;
    clone(): QueryBuilder<T>;
    debug(): this;
    execute(sql: postgres.ISql<{}>): Promise<T[]>;
    first(sql: postgres.ISql<{}>): Promise<T | null>;
    count(sql: postgres.ISql<{}>): Promise<number>;
    exists(sql: postgres.ISql<{}>): Promise<boolean>;
    insert(sql: postgres.ISql<{}>, data: Partial<T>): Promise<T | null>;
    insertMany(sql: postgres.ISql<{}>, rows: Partial<T>[]): Promise<T[]>;
    update(sql: postgres.ISql<{}>, data: Partial<T>): Promise<T[]>;
    delete(sql: postgres.ISql<{}>): Promise<T[]>;
}`,
                description: {
                    en: "Fluent builder whose values are always bound as parameters and whose identifiers must match `^[a-zA-Z_][a-zA-Z0-9_]*$`. Run it on the pool or a transaction `sql`; writes return `RETURNING *`. `update()` and `delete()` throw without a WHERE, `whereIn([])` matches nothing, a default limit of 10 applies to `execute()`. There is no `join`.",
                    fr: "Builder fluide dont les valeurs sont toujours liées en paramètres et dont les identifiants doivent respecter `^[a-zA-Z_][a-zA-Z0-9_]*$`. Exécutez-le sur le pool ou sur le `sql` d'une transaction ; les écritures renvoient `RETURNING *`. `update()` et `delete()` lèvent une erreur sans WHERE, `whereIn([])` ne correspond à rien, une limite par défaut de 10 s'applique à `execute()`. Il n'y a pas de `join`.",
                },
            },
            {
                name: "SServicesInjection",
                kind: "function",
                signature: `const SServicesInjection: (localLang: string) => IServicesInjection;`,
                description: {
                    en: "Builds the logger services the driver uses internally (`{ log, server }`). Rarely needed in application code.",
                    fr: "Construit les services de log utilisés en interne par le driver (`{ log, server }`). Rarement utile dans le code applicatif.",
                },
            },
            {
                name: "QueryBuilderConfigInterface",
                kind: "interface",
                signature: `interface QueryBuilderConfigInterface {
    defaultLimit?: number;
    maxLimit?: number;
    validateFields?: string[];
}`,
                description: {
                    en: "`defaultLimit` (10) and `maxLimit` (1000) bound `limit()`; `validateFields` is a whitelist of the columns a query may use.",
                    fr: "`defaultLimit` (10) et `maxLimit` (1000) encadrent `limit()` ; `validateFields` est la liste blanche des colonnes autorisées dans une requête.",
                },
            },
            {
                name: "ComparisonOperatorType",
                kind: "type",
                signature: `type ComparisonOperatorType = "=" | "!=" | "<>" | ">" | ">=" | "<" | "<=" | "like" | "ilike" | "not like";`,
                description: {
                    en: "Operators accepted by `where()` and `orWhere()`.",
                    fr: "Opérateurs acceptés par `where()` et `orWhere()`.",
                },
            },
            {
                name: "FieldValuesType",
                kind: "type",
                signature: `type FieldValuesType = string | number | boolean | Date | null;`,
                description: {
                    en: "Values that can be bound in a condition.",
                    fr: "Valeurs pouvant être liées dans une condition.",
                },
            },
            {
                name: "OrderDirectionType",
                kind: "type",
                signature: `type OrderDirectionType = "ASC" | "DESC";`,
                description: {
                    en: "Direction of `orderBy()` (default `ASC`).",
                    fr: "Sens de `orderBy()` (`ASC` par défaut).",
                },
            },
            {
                name: "Sql / TransactionSql / PostgresOptions",
                kind: "type",
                signature: `type Sql = postgres.Sql;
type TransactionSql = postgres.TransactionSql;
type PostgresOptions = postgres.Options<any>;`,
                description: {
                    en: "Re-exported postgres.js types, so you never import `postgres` yourself to type the pool, a transaction or the client options.",
                    fr: "Types postgres.js réexportés, pour ne jamais importer `postgres` vous-même afin de typer le pool, une transaction ou les options du client.",
                },
            },
        ],
    },
    {
        name: "opticore-mysqldb",
        version: "1.0.47",
        slug: "opticore-mysqldb",
        groupKey: "sb_mod_data",
        guide: "/docs/modules/databases",
        summary: {
            en: "MySQL driver on mysql2: a shared pool, raw parameterized queries and a Prisma-like CRUD repository.",
            fr: "Driver MySQL sur mysql2 : un pool partagé, des requêtes brutes paramétrées et un repository CRUD façon Prisma.",
        },
        install: "npm install opticore-mysqldb",
        entries: [
            {
                name: "OptiCoreMySQLDriver",
                kind: "class",
                signature: `class OptiCoreMySQLDriver {
    constructor(getEnvVariable: IEnvVariables, localLanguage: string);
    connect(callback?: (err: Error | null) => void): void;
    makeQuery<T = any>(
        sql: string | QueryOptions,
        values?: any[],
        callback?: (err: QueryError | null, results: T, fields: FieldPacket[]) => void
    ): Promise<{ results: T; fields?: FieldPacket[] }>;
    query<T = any>(params: { sql: string; values?: T[]; options?: Partial<QueryOptions> }): Promise<{ results: T; fields?: FieldPacket[] }>;
    close(): Promise<void>;
}`,
                description: {
                    en: "Takes the environment object of `opticore-env-access` (`DATA_BASE_*` and `ARGUMENTS_DATABASE_CONNECTION`). `connect()` is a test connection that ends the process when the database cannot be reached, so the templates build the driver without calling it. There are no transactions.",
                    fr: "Prend l'objet d'environnement d'`opticore-env-access` (`DATA_BASE_*` et `ARGUMENTS_DATABASE_CONNECTION`). `connect()` est une connexion de test qui arrête le processus si la base est injoignable : les templates construisent donc le driver sans l'appeler. Il n'y a pas de transactions.",
                },
            },
            {
                name: "OpticoreMySQLRepository",
                kind: "class",
                signature: `class OpticoreMySQLRepository {
    constructor(getEnvVariable: IEnvVariables, localLang: string);
    findAll<T extends RowDataPacket>(table: string, options?: ISelectOptions): Promise<T[] | undefined>;
    findOne<T extends RowDataPacket>(table: string, options?: ISelectOptions): Promise<T | null>;
    findUnique<T extends RowDataPacket>(table: string, where: IWhereClause): Promise<T | null>;
    create<T extends RowDataPacket>(table: string, data: Record<string, any>): Promise<T | undefined>;
    update<T extends RowDataPacket>(table: string, where: IWhereClause, data: Record<string, any>): Promise<T[] | undefined>;
    delete(table: string, where: IWhereClause): Promise<number>;
    close(): Promise<void>;
}`,
                description: {
                    en: "CRUD without SQL: conditions are combined with AND, `create()` reads the row back by its auto-increment `id`, `update()` and `delete()` refuse an empty `where`. `findAll()` logs an error and resolves `undefined` instead of throwing.",
                    fr: "CRUD sans SQL : les conditions sont combinées par AND, `create()` relit la ligne par son `id` auto-incrémenté, `update()` et `delete()` refusent un `where` vide. `findAll()` journalise l'erreur et renvoie `undefined` au lieu de lever une exception.",
                },
            },
            {
                name: "IWhereClause",
                kind: "interface",
                signature: `interface IWhereClause {
    [key: string]: any | {
        equals?: any;
        contains?: string;
        gt?: number | Date;
        gte?: number | Date;
        lt?: number | Date;
        lte?: number | Date;
        in?: any[];
        notIn?: any[];
    };
}`,
                description: {
                    en: "A scalar means equality, `null` means `IS NULL`, an object combines operators on one column.",
                    fr: "Une valeur scalaire signifie l'égalité, `null` signifie `IS NULL`, un objet combine des opérateurs sur une colonne.",
                },
            },
            {
                name: "ISelectOptions",
                kind: "interface",
                signature: `interface ISelectOptions {
    where?: IWhereClause;
    take?: number;
    skip?: number;
    orderBy?: { [key: string]: "asc" | "desc" };
    include?: { [key: string]: boolean | ISelectOptions };
}`,
                description: {
                    en: "`take` and `skip` must be integers ≥ 0. `include` is declared but not applied: there is no join.",
                    fr: "`take` et `skip` doivent être des entiers ≥ 0. `include` est déclaré mais pas appliqué : il n'y a pas de jointure.",
                },
            },
            {
                name: "RowDataPacket",
                kind: "type",
                signature: `type RowDataPacket = import("mysql2").RowDataPacket;`,
                description: {
                    en: "Re-exported from mysql2: extend it to type the rows returned by the repository.",
                    fr: "Réexporté depuis mysql2 : étendez-le pour typer les lignes renvoyées par le repository.",
                },
            },
        ],
    },
    {
        name: "opticore-mongodb",
        version: "1.1.10",
        slug: "opticore-mongodb",
        groupKey: "sb_mod_data",
        guide: "/docs/modules/databases",
        summary: {
            en: "MongoDB connection check and a read-only `QueryBuilder` (find and aggregation) protected against NoSQL injection.",
            fr: "Vérification de connexion MongoDB et `QueryBuilder` en lecture seule (find et agrégation) protégé contre l'injection NoSQL.",
        },
        install: "npm install opticore-mongodb",
        entries: [
            {
                name: "MongoCore",
                kind: "class",
                signature: `class MongoCore {
    constructor(
        username: string,
        password: string,
        dbHost: string,
        dbPort: number,
        localLang: string,
        defaultAuthDB?: string | null,
        paramList?: string | Record<string, string> | null,
        options?: MongoClientOptions
    );
    connection(): void;
}`,
                description: {
                    en: "A health check: `connection()` connects, pings `DATA_BASE_NAME`, logs the result and closes the client — no client or `Db` is exposed. With `MONGO_SERVER=true` and `DATA_BASE_SERVER_URI` set, that URI (Atlas) is used as is.",
                    fr: "Un contrôle de santé : `connection()` se connecte, envoie un ping sur `DATA_BASE_NAME`, journalise le résultat puis ferme le client — aucun client ni `Db` n'est exposé. Avec `MONGO_SERVER=true` et `DATA_BASE_SERVER_URI`, cette URI (Atlas) est utilisée telle quelle.",
                },
            },
            {
                name: "QueryBuilder",
                kind: "class",
                signature: `class QueryBuilder<T extends Document = Document> {
    constructor(collectionName: string, config?: QueryBuilderConfigInterface);
    static escapeRegex(value: string): string;
    where(field: string, operator: SimpleOperatorType | FieldValuesType, value?: FieldValuesType): this;
    and(filters: Filter<T>): this;
    or(conditions: Filter<T>[]): this;
    in(field: string, values: FieldValuesType[]): this;
    notIn(field: string, values: FieldValuesType[]): this;
    regex(field: string, pattern: string | RegExp, options?: string): this;
    greaterThan(field: string, value: number | Date): this;
    greaterThanOrEqual(field: string, value: number | Date): this;
    lessThan(field: string, value: number | Date): this;
    lessThanOrEqual(field: string, value: number | Date): this;
    notEqual(field: string, value: FieldValuesType): this;
    exists(field: string, value?: boolean): this;
    limit(n: number): this;
    skip(n: number): this;
    sort(sortObj: Record<string, 1 | -1>): this;
    select(fields: Record<string, 1 | 0>): this;
    addCustomFilter(customFilter: Filter<T>): this;
    aggregate(pipeline?: Document[]): this;
    addAggregationStage(stage: Document): this;
    resetFilters(): this;
    resetOptions(): this;
    reset(): this;
    getFilters(): Filter<T>;
    getOptions(): QueryOptions;
    clone(): QueryBuilder<T>;
    toJSON(): { collectionName: string; filters: Filter<T>; options: QueryOptions; pipeline: Document[] | null };
    debug(): this;
    execute(db: Db): Promise<T[]>;
    count(db: Db): Promise<number>;
    documentExists(db: Db): Promise<boolean>;
    findOne(db: Db): Promise<T | null>;
    executeAggregation(db: Db): Promise<T[]>;
}`,
                description: {
                    en: "Runs on a `Db` from your own `MongoClient`. Field names starting with `$` or equal to `__proto__` are refused and an object value with `$` keys is neutralised as `$eq`. A second `where()` on the same field replaces the first one. There is no insert, update or delete.",
                    fr: "S'exécute sur un `Db` issu de votre propre `MongoClient`. Les noms de champ commençant par `$` ou valant `__proto__` sont refusés, et une valeur objet contenant des clés `$` est neutralisée en `$eq`. Un second `where()` sur le même champ remplace le premier. Il n'y a ni insert, ni update, ni delete.",
                },
            },
            {
                name: "QueryOptions",
                kind: "interface",
                signature: `interface QueryOptions {
    limit: number;
    skip: number;
    sort: Sort;
    projection: Document;
}`,
                description: {
                    en: "Options built by `limit()`, `skip()`, `sort()` and `select()`.",
                    fr: "Options construites par `limit()`, `skip()`, `sort()` et `select()`.",
                },
            },
            {
                name: "QueryBuilderConfigInterface",
                kind: "interface",
                signature: `interface QueryBuilderConfigInterface {
    defaultLimit?: number;
    maxLimit?: number;
    validateFields?: string[];
}`,
                description: {
                    en: "Same as the Postgres builder: limits (10 / 1000) and a whitelist of fields.",
                    fr: "Comme le builder Postgres : limites (10 / 1000) et liste blanche de champs.",
                },
            },
            {
                name: "OperatorFilter",
                kind: "interface",
                signature: `interface OperatorFilter {
    [operator: string]: FieldValuesType;
}`,
                description: {
                    en: "An operator object such as `{ $gte: 18 }`.",
                    fr: "Un objet d'opérateurs comme `{ $gte: 18 }`.",
                },
            },
            {
                name: "SimpleOperatorType",
                kind: "type",
                signature: `type SimpleOperatorType = "eq" | "ne" | "gt" | "gte" | "lt" | "lte" | "in" | "nin" | "exists" | "type" | "regex" | "options";`,
                description: {
                    en: "Operators accepted by `where(field, op, value)`, without the `$`.",
                    fr: "Opérateurs acceptés par `where(field, op, value)`, sans le `$`.",
                },
            },
            {
                name: "MongoOperatorType",
                kind: "type",
                signature: `type MongoOperatorType = "$eq" | "$ne" | "$gt" | "$gte" | "$lt" | "$lte" | "$in" | "$nin" | "$exists" | "$type" | "$regex" | "$options" | "$or" | "$and" | "$nor" | "$not";`,
                description: {
                    en: "MongoDB operators the builder produces.",
                    fr: "Opérateurs MongoDB produits par le builder.",
                },
            },
            {
                name: "MongoFilterType",
                kind: "type",
                signature: `type MongoFilterType<T = Document> = Filter<T> & {
    $or?: Filter<T>[];
    $and?: Filter<T>[];
    $nor?: Filter<T>[];
};`,
                description: {
                    en: "A MongoDB filter with the logical operators.",
                    fr: "Un filtre MongoDB avec les opérateurs logiques.",
                },
            },
            {
                name: "FieldValuesType",
                kind: "type",
                signature: `type FieldValuesType = string | number | boolean | Date | RegExp | null | any[] | Record<string, any>;`,
                description: {
                    en: "Values accepted in a condition.",
                    fr: "Valeurs acceptées dans une condition.",
                },
            },
            {
                name: "MongoClientOptions",
                kind: "type",
                signature: `type MongoClientOptions = import("mongodb").MongoClientOptions;`,
                description: {
                    en: "Re-exported from the `mongodb` driver for the last argument of `MongoCore`.",
                    fr: "Réexporté depuis le driver `mongodb` pour le dernier argument de `MongoCore`.",
                },
            },
        ],
    },
    {
        name: "opticore-orm-orchestrator",
        version: "1.1.8",
        slug: "opticore-orm-orchestrator",
        groupKey: "sb_mod_data",
        guide: "/docs/modules/orm-orchestrator",
        summary: {
            en: "Interactive CLI and API that generate models in the native format of Prisma, TypeORM, Drizzle, MikroORM or Sequelize — no runtime layer.",
            fr: "CLI interactive et API qui génèrent des modèles au format natif de Prisma, TypeORM, Drizzle, MikroORM ou Sequelize — sans couche d'exécution.",
        },
        install: "npm install --save-dev opticore-orm-orchestrator",
        entries: [
            {
                name: "BaseAdapter",
                kind: "class",
                signature: `abstract class BaseAdapter {
    constructor(config: OrmOrchestratorConfig, projectRoot: string);
    abstract writeModel(model: ModelDefinition): Promise<string[]>;
    abstract preview(model: ModelDefinition): string;
    abstract listModels(): Promise<{ name: string; file: string }[]>;
    abstract addField(modelName: string, field: FieldDefinition): Promise<string[]>;
    abstract addRelation(modelName: string, relation: RelationDefinition): Promise<string[]>;
    abstract get displayName(): string;
    abstract get strategy(): string;
}`,
                description: {
                    en: "What every ORM adapter can do: write a model and return the written paths, preview the generated code, list the models, add a field or a relation to an existing model.",
                    fr: "Ce que sait faire chaque adaptateur d'ORM : écrire un modèle et renvoyer les chemins écrits, prévisualiser le code généré, lister les modèles, ajouter un champ ou une relation à un modèle existant.",
                },
            },
            {
                name: "PrismaAdapter / TypeOrmAdapter / DrizzleAdapter / MikroOrmAdapter / SequelizeAdapter",
                kind: "class",
                signature: `class PrismaAdapter extends BaseAdapter {}
class TypeOrmAdapter extends BaseAdapter {}
class DrizzleAdapter extends BaseAdapter {}
class MikroOrmAdapter extends BaseAdapter {}
class SequelizeAdapter extends BaseAdapter {}`,
                description: {
                    en: "Prisma writes `prisma/schema.prisma`; TypeORM and MikroORM `<entitiesDir>/<kebab>.entity.ts`; Drizzle one schema file (no ManyToMany); Sequelize `<modelsDir>/<kebab>.model.ts` plus a barrel and join-table models.",
                    fr: "Prisma écrit `prisma/schema.prisma` ; TypeORM et MikroORM `<entitiesDir>/<kebab>.entity.ts` ; Drizzle un seul fichier de schéma (pas de ManyToMany) ; Sequelize `<modelsDir>/<kebab>.model.ts`, plus un barrel et les modèles de tables de jointure.",
                },
            },
            {
                name: "createAdapter",
                kind: "function",
                signature: `function createAdapter(config: OrmOrchestratorConfig, projectRoot: string): BaseAdapter;`,
                description: {
                    en: "Returns the adapter of `config.orm`; throws `ORM not supported` for any other value.",
                    fr: "Renvoie l'adaptateur de `config.orm` ; lève `ORM not supported` pour toute autre valeur.",
                },
            },
            {
                name: "registerOrmCommand",
                kind: "function",
                signature: `import { registerOrmCommand, attachOrmCommands, forceOpticoreColors, handleOrmCliError } from "opticore-orm-orchestrator/cli";

function registerOrmCommand(program: Command): Command;
function attachOrmCommands(cmd: Command): void;
function forceOpticoreColors(): void;
function handleOrmCliError(err: unknown): void;`,
                description: {
                    en: "From the `opticore-orm-orchestrator/cli` entry: mounts an `orm-orchestrator` sub-command (with `init`, `make:model`, `make:enum`, `list`) on your own commander program — this is how `opticore-cli` exposes it.",
                    fr: "Depuis l'entrée `opticore-orm-orchestrator/cli` : monte une sous-commande `orm-orchestrator` (avec `init`, `make:model`, `make:enum`, `list`) sur votre propre programme commander — c'est ainsi qu'`opticore-cli` l'expose.",
                },
            },
            {
                name: "ModelDefinition",
                kind: "interface",
                signature: `interface ModelDefinition {
    name: string;
    fields: FieldDefinition[];
    relations?: RelationDefinition[];
    tableName?: string;
}`,
                description: {
                    en: "A model to generate; `tableName` sets the table alias.",
                    fr: "Un modèle à générer ; `tableName` définit l'alias de table.",
                },
            },
            {
                name: "FieldDefinition",
                kind: "interface",
                signature: `interface FieldDefinition {
    name: string;
    type: ScalarType;
    default?: string | number | boolean;
    primary?: boolean;
    unique?: boolean;
    nullable?: boolean;
    onUpdate?: boolean;
    columnName?: string;
    length?: number;
    enumName?: string;
    enumValues?: string[];
    precision?: number;
    scale?: number;
}`,
                description: {
                    en: "A column; `precision` / `scale` apply to `decimal`, `enumName` / `enumValues` to `enum`.",
                    fr: "Une colonne ; `precision` / `scale` s'appliquent à `decimal`, `enumName` / `enumValues` à `enum`.",
                },
            },
            {
                name: "RelationDefinition",
                kind: "interface",
                signature: `interface RelationDefinition {
    type: RelationType;
    target: string;
    field: string;
    foreignKey?: string;
    references?: string;
    nullable?: boolean;
    joinTable?: string;
    inverseField?: string;
}`,
                description: {
                    en: "A relation to `target`; `inverseField` also writes the other side.",
                    fr: "Une relation vers `target` ; `inverseField` écrit aussi le côté inverse.",
                },
            },
            {
                name: "OrmOrchestratorConfig",
                kind: "interface",
                signature: `interface OrmOrchestratorConfig {
    orm: OrmType;
    prismaProvider?: "postgresql" | "mysql" | "sqlite" | "sqlserver" | "mongodb";
    databaseUrl?: string;
    entitiesDir?: string;
    modelsDir?: string;
    drizzleSchema?: string;
}`,
                description: {
                    en: "The content of `ormOrchestrator.json`, written by `init`. The default folder is `src/core/models` (`src/core/models/schema.ts` for Drizzle).",
                    fr: "Le contenu d'`ormOrchestrator.json`, écrit par `init`. Le dossier par défaut est `src/core/models` (`src/core/models/schema.ts` pour Drizzle).",
                },
            },
            {
                name: "OrmPackageSpec / CheckResult / IORMInfo",
                kind: "interface",
                signature: `interface OrmPackageSpec {
    required: string[];
    devRequired: string[];
    optional?: string[];
    initCommand?: string;
}

interface CheckResult {
    installed: string[];
    missing: string[];
    missingDev: string[];
    outdated: { pkg: string; installedVersion: string; requiredRange: string }[];
}

interface IORMInfo {
    prisma: { label: string; strategy: string; needsProvider: boolean };
    typeorm: { label: string; strategy: string; needsProvider: boolean };
    drizzle: { label: string; strategy: string; needsProvider: boolean };
    mikroorm: { label: string; strategy: string; needsProvider: boolean };
    sequelize: { label: string; strategy: string; needsProvider: boolean };
}`,
                description: {
                    en: "Types of the package check done by `init` (which npm packages each ORM needs, what is missing or outdated).",
                    fr: "Types de la vérification de paquets faite par `init` (paquets npm nécessaires à chaque ORM, ce qui manque ou est obsolète).",
                },
            },
            {
                name: "OrmType / ScalarType / RelationType",
                kind: "type",
                signature: `type OrmType = "prisma" | "typeorm" | "drizzle" | "mikroorm" | "sequelize";
type ScalarType = "string" | "number" | "boolean" | "Date" | "bigint" | "object" | "Buffer" | "float" | "decimal" | "enum";
type RelationType = "OneToOne" | "OneToMany" | "ManyToOne" | "ManyToMany";`,
                description: {
                    en: "Supported ORMs, field types and relation kinds.",
                    fr: "ORM, types de champ et types de relation pris en charge.",
                },
            },
            {
                name: "init",
                kind: "cli",
                signature: `npx orm-orchestrator init`,
                description: {
                    en: "Picks the ORM (and the provider for Prisma, Drizzle and MikroORM), installs the missing packages, optionally writes `DATABASE_URL` in `config/env/.env` and creates `ormOrchestrator.json`.",
                    fr: "Choisit l'ORM (et le fournisseur pour Prisma, Drizzle et MikroORM), installe les paquets manquants, écrit si besoin `DATABASE_URL` dans `config/env/.env` et crée `ormOrchestrator.json`.",
                },
            },
            {
                name: "make:model",
                kind: "cli",
                signature: `npx orm-orchestrator make:model
npx orm-orchestrator generate
npx orm-orchestrator g`,
                description: {
                    en: "Interactive model wizard: primary key, timestamps, fields (`?` shows the types), relations, alias, preview then write. On an existing model, it adds properties without overwriting the file.",
                    fr: "Assistant interactif de modèle : clé primaire, timestamps, champs (`?` affiche les types), relations, alias, aperçu puis écriture. Sur un modèle existant, il ajoute des propriétés sans écraser le fichier.",
                },
            },
            {
                name: "make:enum",
                kind: "cli",
                signature: `npx orm-orchestrator make:enum
npx orm-orchestrator enum`,
                description: {
                    en: "Creates an enum and attaches it to an existing model (field name, nullable, default value).",
                    fr: "Crée un enum et l'attache à un modèle existant (nom du champ, nullable, valeur par défaut).",
                },
            },
            {
                name: "list",
                kind: "cli",
                signature: `npx orm-orchestrator list
npx orm-orchestrator ls`,
                description: {
                    en: "Lists the models of the project for the configured ORM.",
                    fr: "Liste les modèles du projet pour l'ORM configuré.",
                },
            },
        ],
    },
    {
        name: "opticore-cache",
        version: "1.0.9",
        slug: "opticore-cache",
        groupKey: "sb_mod_data",
        guide: "/docs/modules/cache",
        summary: {
            en: "Memory, disk or hybrid cache with three uses: an HTTP client with cache, an Express middleware for GET responses and a key/value service.",
            fr: "Cache mémoire, disque ou hybride avec trois usages : un client HTTP avec cache, un middleware Express pour les réponses GET et un service clé/valeur.",
        },
        install: "npm install opticore-cache",
        entries: [
            {
                name: "HttpCacheFactory",
                kind: "class",
                signature: `class HttpCacheFactory {
    static create(
        appName?: string,
        config?: {
            namespace?: string;
            localLang?: string;
            storageType?: "memory" | "disk" | "hybrid";
            diskDir?: string;
            maxSize?: number;
            defaultTTL?: number;
            clientType?: "fetch" | "node-http" | "axios" | "curl";
            clientOptions?: any;
        }
    ): IHttpCacheService;
    static createFromExistingCache(cacheService: any, namespace?: string): IHttpCacheService;
    static destroy(appName?: string, clientType?: "fetch" | "node-http" | "axios" | "curl"): void;
}`,
                description: {
                    en: "One instance per `appName:clientType`. Defaults: `storageType` `disk`, `maxSize` 10000, `defaultTTL` 300000 ms, `clientType` `fetch`. The client is always enabled, whatever `CACHE_ENABLED` says; `axios` must be installed by you.",
                    fr: "Une instance par `appName:clientType`. Par défaut : `storageType` `disk`, `maxSize` 10000, `defaultTTL` 300000 ms, `clientType` `fetch`. Le client est toujours actif, quelle que soit la valeur de `CACHE_ENABLED` ; `axios` doit être installé par vos soins.",
                },
            },
            {
                name: "CacheService",
                kind: "class",
                signature: `class CacheService {
    constructor(cacheRepository: ICacheRepository | null, localLang: string, configLogger?: Partial<ILoggerConfig>);
    getOrSet<T>(key: string, fetcher: () => Promise<T>, ttl?: number): Promise<T>;
    set<T>(key: string, value: T, ttl?: number): Promise<void>;
    get<T>(key: string): Promise<T | null>;
    delete(key: string): Promise<void>;
    has(key: string): Promise<boolean>;
    getKeys(): Promise<string[]>;
    invalidate(pattern: string): Promise<number>;
    clear(): Promise<void>;
    getStatistics(): Promise<CacheStatistics>;
    healthCheck(): Promise<{ healthy: boolean; message: string }>;
    isEnabled(): boolean;
    createCache(customConfig?: Partial<any>): CacheService;
}`,
                description: {
                    en: "Key/value cache. With a `null` repository (cache disabled) every method does nothing and `getOrSet()` simply calls the fetcher.",
                    fr: "Cache clé/valeur. Avec un repository `null` (cache désactivé), chaque méthode ne fait rien et `getOrSet()` appelle simplement le fetcher.",
                },
            },
            {
                name: "SCacheMiddleware",
                kind: "class",
                signature: `class SCacheMiddleware {
    static cacheService(customConfig?: Partial<any>): CacheService;
    static cacheMiddleware(customConfig?: Partial<any>): (req: Request, res: Response, next: NextFunction) => Promise<void | Response>;
    static createStatsMiddleware(options?: ICacheAdminOptions): (req: Request, res: Response, next: NextFunction) => Promise<Response | undefined>;
    static createClearMiddleware(options?: ICacheAdminOptions): (req: Request, res: Response, next: NextFunction) => Promise<Response | undefined>;
}`,
                description: {
                    en: "Ready-made factories. The response middleware caches 2xx GET answers sent with `res.json` and always checks `CACHE_ENABLED`. The admin routes `GET /api/cache/stats` and `DELETE /api/cache/clear?pattern=` answer 403 in production unless `authorize` allows the request; they create their own repository.",
                    fr: "Fabriques prêtes à l'emploi. Le middleware de réponse met en cache les réponses GET 2xx envoyées avec `res.json` et vérifie toujours `CACHE_ENABLED`. Les routes d'administration `GET /api/cache/stats` et `DELETE /api/cache/clear?pattern=` répondent 403 en production sauf si `authorize` autorise la requête ; elles créent leur propre repository.",
                },
            },
            {
                name: "CacheMiddleware",
                kind: "class",
                signature: `class CacheMiddleware {
    constructor();
    createMiddleware(
        cacheRepository: ICacheRepository | null,
        options?: {
            timeToLive?: number;
            keyGenerator?: (req: Request) => string;
            shouldSkip?: (req: Request) => boolean;
            responseTransformer?: (body: any) => any;
            enabled?: boolean;
        }
    ): RequestHandler;
    createStatsMiddleware(cacheRepository: ICacheRepository | null, options?: ICacheAdminOptions): RequestHandler;
    createClearMiddleware(cacheRepository: ICacheRepository | null, options?: ICacheAdminOptions): RequestHandler;
}`,
                description: {
                    en: "The lower-level middleware: use it when you need `keyGenerator`, `shouldSkip` or `responseTransformer`, which `SCacheMiddleware.cacheMiddleware()` does not forward. Answers carry `X-Cache-Status`, `X-Cache-Key`, `X-Cache-TTL` and `X-Cache-Expires`.",
                    fr: "Le middleware de bas niveau : utilisez-le pour `keyGenerator`, `shouldSkip` ou `responseTransformer`, que `SCacheMiddleware.cacheMiddleware()` ne transmet pas. Les réponses portent `X-Cache-Status`, `X-Cache-Key`, `X-Cache-TTL` et `X-Cache-Expires`.",
                },
            },
            {
                name: "CacheFactoryRepository",
                kind: "class",
                signature: `class CacheFactoryRepository {
    static createCache(customConfig?: Partial<any>): ICacheRepository | null;
    static createSimpleCache(enabled: boolean, maxSize?: number): ICacheRepository | null;
}`,
                description: {
                    en: "Builds a memory, disk or hybrid repository (hybrid by default: 20 % in memory, 80 % on disk), or `null` when the cache is disabled.",
                    fr: "Construit un repository mémoire, disque ou hybride (hybride par défaut : 20 % en mémoire, 80 % sur disque), ou `null` quand le cache est désactivé.",
                },
            },
            {
                name: "RouteValidator",
                kind: "class",
                signature: `class RouteValidator {
    constructor(skipRoutes?: string[], enableWildcards?: boolean);
    shouldSkipRoute(request: Request): boolean;
    getCompiledPatterns(): IRoutePattern[];
}`,
                description: {
                    en: "Decides whether a request is excluded from the cache, from patterns like `/api/auth/*` or `POST:/api/cart` (the `CACHE_SKIP_ROUTES` format).",
                    fr: "Décide si une requête est exclue du cache, à partir de motifs comme `/api/auth/*` ou `POST:/api/cart` (le format de `CACHE_SKIP_ROUTES`).",
                },
            },
            {
                name: "EnvironmentLoader",
                kind: "class",
                signature: `class EnvironmentLoader {
    static getInstance(): EnvironmentLoader;
    getConfig(): any;
    updateConfig(updates: Partial<any>): void;
}`,
                description: {
                    en: "Singleton holding the `CACHE_*` configuration, read from the `.env` of the current folder when the package is imported.",
                    fr: "Singleton qui détient la configuration `CACHE_*`, lue dans le `.env` du dossier courant à l'import du paquet.",
                },
            },
            {
                name: "IHttpCacheService",
                kind: "interface",
                signature: `interface IHttpCacheService {
    getWithCache<T>(
        url: string,
        options?: RequestInit,
        cacheOptions?: { timeToLive?: number; enabled?: boolean; bypassCache?: boolean; customKey?: string; namespace?: string }
    ): Promise<T & { _metadata: any }>;
    postWithCache<T>(
        url: string,
        data: any,
        options?: RequestInit,
        cacheResponse?: boolean,
        cacheOptions?: { timeToLive?: number; enabled?: boolean; bypassCache?: boolean; customKey?: string; namespace?: string }
    ): Promise<T>;
    invalidateCache(urlOrPattern: string): Promise<number>;
    clearHttpCache(): Promise<void>;
    getStats(): Promise<{
        totalRequests: number;
        cacheHits: number;
        cacheMisses: number;
        cacheSize: number;
        hitRate: number;
        cachedUrls: string[];
        timestamp: string;
        enabled: boolean;
    }>;
    isEnabled(): boolean;
}`,
                description: {
                    en: "The HTTP client with cache. `_metadata` tells whether the data came from the cache or the API; `invalidateCache()` accepts `*` wildcards; a POST answer is only cached when `cacheResponse` is `true`.",
                    fr: "Le client HTTP avec cache. `_metadata` indique si les données viennent du cache ou de l'API ; `invalidateCache()` accepte les jokers `*` ; une réponse POST n'est mise en cache que si `cacheResponse` vaut `true`.",
                },
            },
            {
                name: "ICacheRepository",
                kind: "interface",
                signature: `interface ICacheRepository {
    set<T>(key: string, value: T, ttl?: number): Promise<void>;
    get<T>(key: string): Promise<T | null>;
    delete(key: string): Promise<void>;
    has(key: string): Promise<boolean>;
    clear(): Promise<void>;
    keys(): Promise<string[]>;
    getStatistics(): Promise<CacheStatistics>;
    invalidate(pattern: string): Promise<number>;
}`,
                description: {
                    en: "The storage contract; implement it to plug another store.",
                    fr: "Le contrat de stockage ; implémentez-le pour brancher un autre stockage.",
                },
            },
            {
                name: "CacheEntry",
                kind: "interface",
                signature: `interface CacheEntry<T = any> {
    key: string;
    value: T;
    timeToLive: number;
    createdAt: number;
    expiresAt: number;
    accessCount: number;
    lastAccessedAt: number;
}`,
                description: {
                    en: "A stored entry with its expiry and access statistics.",
                    fr: "Une entrée stockée avec son expiration et ses statistiques d'accès.",
                },
            },
            {
                name: "ICacheAdminOptions",
                kind: "interface",
                signature: `interface ICacheAdminOptions {
    authorize?: (req: Request) => boolean | Promise<boolean>;
}`,
                description: {
                    en: "Protects the stats and clear routes; without it they are only open outside production.",
                    fr: "Protège les routes de statistiques et de purge ; sans lui, elles ne sont ouvertes qu'hors production.",
                },
            },
        ],
    },
    {
        name: "opticore-profiler",
        version: "1.0.12",
        slug: "opticore-profiler",
        groupKey: "sb_mod_devtools",
        guide: "/docs/modules/profiler",
        summary: {
            en: "Symfony-like web debug toolbar and profiler for Express: per-request collectors, stored profiles and detail pages, disabled by default and limited to local IPs.",
            fr: "Barre de debug web et profileur à la Symfony pour Express : collecteurs par requête, profils stockés et pages de détail, désactivés par défaut et limités aux IP locales.",
        },
        install: "npm install opticore-profiler",
        entries: [
            {
                name: "MemoryStorage",
                kind: "class",
                signature: `class MemoryStorage implements ProfilerStorage {
    constructor(limit?: number);
    write(profile: Profile): void;
    read(token: string): Profile | undefined;
    find(limit?: number): Profile[];
    purge(olderThanMs?: number): void;
    clear(): void;
    count(): number;
}`,
                description: {
                    en: "Keeps the last `limit` profiles (100) in memory; throws when `limit` is below 1.",
                    fr: "Garde en mémoire les `limit` derniers profils (100) ; lève une erreur si `limit` est inférieur à 1.",
                },
            },
            {
                name: "FileStorage",
                kind: "class",
                signature: `class FileStorage implements ProfilerStorage {
    constructor(dir?: string, maxIndexSize?: number);
    write(profile: Profile): void;
    read(token: string): Profile | undefined;
    find(limit?: number): Profile[];
    purge(olderThanMs?: number): void;
    clear(): void;
}`,
                description: {
                    en: "Stores profiles as files (mode 0600) in `dir` (`.opticore-profiler-cache`), with an index of `maxIndexSize` entries (100). `find()` only returns the index: its `collectors` are empty.",
                    fr: "Stocke les profils en fichiers (mode 0600) dans `dir` (`.opticore-profiler-cache`), avec un index de `maxIndexSize` entrées (100). `find()` ne renvoie que l'index : ses `collectors` sont vides.",
                },
            },
            {
                name: "CollectorRegistry",
                kind: "class",
                signature: `class CollectorRegistry {
    register(factory: CollectorFactory): void;
    unregister(name: string): void;
    has(name: string): boolean;
    names(): string[];
    createAll(): Map<string, DataCollector>;
}`,
                description: {
                    en: "The collectors of a profiler, reachable as `profiler.registry`: register your own panel there.",
                    fr: "Les collecteurs d'un profileur, accessibles via `profiler.registry` : enregistrez-y votre propre panneau.",
                },
            },
            {
                name: "RequestCollector / TimeCollector / MemoryCollector / DatabaseCollector / LoggerCollector / ExceptionCollector",
                kind: "class",
                signature: `class RequestCollector implements DataCollector {
    constructor(masker?: Masker);
}
class TimeCollector implements DataCollector {}
class MemoryCollector implements DataCollector {}
class DatabaseCollector implements DataCollector<ISqlQuery[]> {}
class LoggerCollector implements DataCollector<ILogEntry[]> {}
class ExceptionCollector implements DataCollector {}`,
                description: {
                    en: "The built-in panels: request (headers, cookies, body, curl command), timeline, memory, database queries, logs and exception. Passing `collectors` in the options replaces them.",
                    fr: "Les panneaux intégrés : requête (en-têtes, cookies, corps, commande curl), timeline, mémoire, requêtes de base de données, logs et exception. Passer `collectors` dans les options les remplace.",
                },
            },
            {
                name: "Masker",
                kind: "class",
                signature: `class Masker {
    constructor(sensitiveKeys?: readonly string[]);
    isSensitive(key: string): boolean;
    maskDeep(value: unknown, depth?: number): unknown;
    maskUrl(url: string | undefined): string;
}`,
                description: {
                    en: "Masks the sensitive keys (`DEFAULT_SENSITIVE_KEYS` by default) of headers, bodies and URLs before they are stored.",
                    fr: "Masque les clés sensibles (`DEFAULT_SENSITIVE_KEYS` par défaut) des en-têtes, corps et URL avant leur stockage.",
                },
            },
            {
                name: "opticoreProfiler",
                kind: "function",
                signature: `function opticoreProfiler(options: Partial<ProfilerOptions> & { storage: ProfilerStorage }): OpticoreProfiler;`,
                description: {
                    en: "Creates the profiling middleware. Disabled unless `enabled: true`, and kept disabled when `NODE_ENV` is production unless `allowInProduction: true`. Every profiled answer gets `X-Debug-Token` and `X-Debug-Token-Link`; HTML pages get the toolbar before `</body>`. With `opticore-webapp`, pass the same options to the `profiler` key instead.",
                    fr: "Crée le middleware de profilage. Désactivé sauf avec `enabled: true`, et maintenu désactivé quand `NODE_ENV` vaut production sauf avec `allowInProduction: true`. Chaque réponse profilée reçoit `X-Debug-Token` et `X-Debug-Token-Link` ; les pages HTML reçoivent la barre avant `</body>`. Avec `opticore-webapp`, passez plutôt ces options à la clé `profiler`.",
                },
            },
            {
                name: "registerProfilerViews",
                kind: "function",
                signature: `function registerProfilerViews(app: Application, profiler: OpticoreProfiler): void;`,
                description: {
                    en: "Mounts the landing page on `/` and the assets; does nothing when the profiler is disabled.",
                    fr: "Monte la page d'accueil sur `/` et les ressources statiques ; ne fait rien quand le profileur est désactivé.",
                },
            },
            {
                name: "createProfilerRouter",
                kind: "function",
                signature: `function createProfilerRouter(profiler: OpticoreProfiler): TFeatureRoutes;`,
                description: {
                    en: "The profiler pages as `opticore-router` routes: `<prefix>`, `<prefix>/:token`, `<prefix>/wdt/:token`, `<prefix>/latest` and `<prefix>/stream` (SSE). Empty when disabled.",
                    fr: "Les pages du profileur sous forme de routes `opticore-router` : `<prefix>`, `<prefix>/:token`, `<prefix>/wdt/:token`, `<prefix>/latest` et `<prefix>/stream` (SSE). Vide quand il est désactivé.",
                },
            },
            {
                name: "profilerErrorHandler",
                kind: "function",
                signature: `function profilerErrorHandler(): (err: Error, req: Request, res: Response, next: NextFunction) => void;`,
                description: {
                    en: "Records the error in the exception panel, then passes it on: mount it after the routes, before your own error handler.",
                    fr: "Enregistre l'erreur dans le panneau des exceptions puis la transmet : montez-le après les routes, avant votre propre gestionnaire d'erreurs.",
                },
            },
            {
                name: "instrumentDatabase",
                kind: "function",
                signature: `function instrumentDatabase<TArgs extends unknown[] = unknown[]>(
    DriverClass: InstrumentableClassInterface,
    options: DatabaseInstrumentationOptionsInterface<TArgs>
): void;`,
                description: {
                    en: "Wraps `options.method` of a driver class once so that each call is timed and shown in the database panel, with the SQL returned by `extract`. Use it for any driver without a preset.",
                    fr: "Enveloppe une fois `options.method` d'une classe de driver pour chronométrer chaque appel et l'afficher dans le panneau base de données, avec le SQL renvoyé par `extract`. À utiliser pour tout driver sans preset.",
                },
            },
            {
                name: "instrumentMySQL / instrumentMariaDB",
                kind: "function",
                signature: `function instrumentMySQL(DriverClass: InstrumentableClassInterface, options?: DriverInstrumentationOptionsInterface): void;
function instrumentMariaDB(DriverClass: InstrumentableClassInterface, options?: DriverInstrumentationOptionsInterface): void;`,
                description: {
                    en: "`instrumentMySQL(OptiCoreMySQLDriver)` wraps `makeQuery`; `instrumentMariaDB` wraps `query`. `options.method` picks another method.",
                    fr: "`instrumentMySQL(OptiCoreMySQLDriver)` enveloppe `makeQuery` ; `instrumentMariaDB` enveloppe `query`. `options.method` permet de choisir une autre méthode.",
                },
            },
            {
                name: "instrumentPostgres",
                kind: "function",
                signature: `function instrumentPostgres(DriverClass: InstrumentableClassInterface, options?: DriverInstrumentationOptionsInterface): void;`,
                description: {
                    en: "Wraps a `query(text, values)` method in the style of `pg` (e.g. `Pool`). It does **not** profile `opticore-postgres`: its `QueryBuilder` has no `query` method (it runs `sql.unsafe`), so use `instrumentDatabase` with your own method for it.",
                    fr: "Enveloppe une méthode `query(text, values)` dans le style de `pg` (par exemple `Pool`). Elle ne profile **pas** `opticore-postgres` : son `QueryBuilder` n'a pas de méthode `query` (il exécute `sql.unsafe`) ; utilisez `instrumentDatabase` avec votre propre méthode.",
                },
            },
            {
                name: "instrumentOracleDB",
                kind: "function",
                signature: `function instrumentOracleDB(DriverClass: InstrumentableClassInterface, options?: DriverInstrumentationOptionsInterface): void;`,
                description: {
                    en: "Wraps `execute(sql, binds)` of an `oracledb` connection class.",
                    fr: "Enveloppe `execute(sql, binds)` d'une classe de connexion `oracledb`.",
                },
            },
            {
                name: "instrumentMongoDB",
                kind: "function",
                signature: `function instrumentMongoDB(CollectionClass: InstrumentableClassInterface, options?: MongoInstrumentationOptionsInterface): void;`,
                description: {
                    en: "Wraps the CRUD and aggregation methods (`find`, `findOne`, `insertOne`, `updateMany`, `aggregate`, `countDocuments`...) of the `Collection` class of the `mongodb` driver; `options.methods` overrides the list.",
                    fr: "Enveloppe les méthodes CRUD et d'agrégation (`find`, `findOne`, `insertOne`, `updateMany`, `aggregate`, `countDocuments`...) de la classe `Collection` du driver `mongodb` ; `options.methods` remplace la liste.",
                },
            },
            {
                name: "sqlQueryExtractor / postgresQueryExtractor / oracleQueryExtractor / mongoCommandExtractor",
                kind: "function",
                signature: `function sqlQueryExtractor(sql: SqlArgType, values?: unknown[]): QueryDescriptorInterface;
function postgresQueryExtractor(query: PostgresQueryArgType, values?: unknown[]): QueryDescriptorInterface;
function oracleQueryExtractor(sql: string, binds?: unknown[] | Record<string, unknown>): QueryDescriptorInterface;
function mongoCommandExtractor(methodName: string): (...args: unknown[]) => QueryDescriptorInterface;`,
                description: {
                    en: "The `extract` functions of the presets, reusable with `instrumentDatabase`.",
                    fr: "Les fonctions `extract` des presets, réutilisables avec `instrumentDatabase`.",
                },
            },
            {
                name: "instrumentLogger / instrumentServerLogger",
                kind: "function",
                signature: `function instrumentLogger(LoggerClass: typeof LoggerCore): void;
function instrumentServerLogger(OpticoreLoggerClass: typeof OpticoreLogger): void;`,
                description: {
                    en: "Copy the messages of `opticore-logger` (`info`, `warn`, `error`, `debug`, `success`) and `opticore-server-logger` into the logs panel. Calling them twice is harmless.",
                    fr: "Copient les messages d'`opticore-logger` (`info`, `warn`, `error`, `debug`, `success`) et d'`opticore-server-logger` dans le panneau des logs. Les appeler deux fois est sans effet.",
                },
            },
            {
                name: "guardProfilerHandler / isAllowedClient / normalizeIp",
                kind: "function",
                signature: `function guardProfilerHandler(options: { enabled: boolean; allowedIps: readonly string[] }, handler: RequestHandler): RequestHandler;
function isAllowedClient(req: Request, allowedIps: readonly string[]): boolean;
function normalizeIp(ip: string | undefined): string;`,
                description: {
                    en: "The access guard of every profiler page: a client outside `allowedIps` falls through to the application's 404. Behind a proxy, set Express `trust proxy`.",
                    fr: "La garde d'accès de chaque page du profileur : un client hors `allowedIps` tombe sur la 404 de l'application. Derrière un proxy, configurez `trust proxy` dans Express.",
                },
            },
            {
                name: "getActiveCollector",
                kind: "function",
                signature: `function getActiveCollector<T extends DataCollector>(name: string): T | undefined;`,
                description: {
                    en: "The collector of the request being profiled (AsyncLocalStorage), to feed a panel from your own code.",
                    fr: "Le collecteur de la requête en cours de profilage (AsyncLocalStorage), pour alimenter un panneau depuis votre code.",
                },
            },
            {
                name: "generateToken / generateUniqueToken / isValidToken",
                kind: "function",
                signature: `function generateToken(length?: number): string;
function generateUniqueToken(exists: (token: string) => boolean, length?: number): string;
function isValidToken(token: unknown): token is string;`,
                description: {
                    en: "Profile tokens: 6 to 8 lowercase letters and digits.",
                    fr: "Jetons de profil : 6 à 8 lettres minuscules et chiffres.",
                },
            },
            {
                name: "escapeHtml / buildToolbarSnippet",
                kind: "function",
                signature: `function escapeHtml(value: unknown): string;
function buildToolbarSnippet(token: string, routePrefix: string, lang: "en" | "fr"): string;`,
                description: {
                    en: "Helpers of the pages: HTML escaping and the toolbar snippet injected in HTML answers.",
                    fr: "Utilitaires des pages : échappement HTML et extrait de la barre injecté dans les réponses HTML.",
                },
            },
            {
                name: "ProfilerOptions",
                kind: "interface",
                signature: `interface ProfilerOptions {
    enabled: boolean;
    routePrefix: string;
    storage: ProfilerStorage;
    collectors?: CollectorFactory[];
    retentionMs?: number;
    security?: Partial<SecurityConfig>;
    maxRequests?: number;
    excludePaths?: string[];
    allowedIps?: string[];
    allowInProduction?: boolean;
}`,
                description: {
                    en: "Defaults: `enabled` false, `routePrefix` `/_profiler`, `retentionMs` 24 h, `maxRequests` 10, `excludePaths` `/favicon.ico` and `/.well-known/*`, `allowedIps` `127.0.0.1` and `::1`, `allowInProduction` false.",
                    fr: "Valeurs par défaut : `enabled` false, `routePrefix` `/_profiler`, `retentionMs` 24 h, `maxRequests` 10, `excludePaths` `/favicon.ico` et `/.well-known/*`, `allowedIps` `127.0.0.1` et `::1`, `allowInProduction` false.",
                },
            },
            {
                name: "OpticoreProfiler",
                kind: "interface",
                signature: `interface OpticoreProfiler extends RequestHandler {
    registry: CollectorRegistry;
    options: Readonly<Required<Pick<ProfilerOptions, "enabled" | "routePrefix" | "storage" | "retentionMs" | "maxRequests" | "excludePaths" | "allowedIps">> & { security: SecurityConfig }>;
    clear(): Promise<void> | void;
    events: EventEmitter;
}`,
                description: {
                    en: "The middleware returned by `opticoreProfiler()`; `events` emits `profile` after each stored profile.",
                    fr: "Le middleware renvoyé par `opticoreProfiler()` ; `events` émet `profile` après chaque profil stocké.",
                },
            },
            {
                name: "DataCollector / CollectorContext",
                kind: "interface",
                signature: `interface DataCollector<T = unknown> {
    getName(): string;
    collect(ctx: CollectorContext, error?: Error | null): void | Promise<void>;
    getData(): T;
    reset(): void;
}

interface CollectorContext {
    token: string;
    req: Request;
    res: Response;
    startTime: number;
    startHrTime: bigint;
    heapUsedBefore: number;
    responseBody?: { buffer: Buffer; contentType: string };
}`,
                description: {
                    en: "Implement `DataCollector` to add a panel; `collect()` runs when the response finishes.",
                    fr: "Implémentez `DataCollector` pour ajouter un panneau ; `collect()` s'exécute à la fin de la réponse.",
                },
            },
            {
                name: "Profile / ProfilerStorage / SecurityConfig",
                kind: "interface",
                signature: `interface Profile {
    token: string;
    ip: string;
    method: string;
    url: string;
    statusCode: number;
    time: number;
    duration: number;
    contentType?: string;
    collectors: Record<string, unknown>;
}

interface ProfilerStorage {
    write(profile: Profile): Promise<void> | void;
    read(token: string): Promise<Profile | undefined> | Profile | undefined;
    find(limit?: number): Promise<Profile[]> | Profile[];
    purge(olderThanMs?: number): Promise<void> | void;
    clear(): Promise<void> | void;
}

interface SecurityConfig {
    sensitiveKeys: string[];
    maxUrlLength: number;
}`,
                description: {
                    en: "A stored profile, the storage contract (implement it for Redis or a database) and the masking settings (`maxUrlLength` 100).",
                    fr: "Un profil stocké, le contrat de stockage (implémentez-le pour Redis ou une base) et les réglages de masquage (`maxUrlLength` 100).",
                },
            },
            {
                name: "InstrumentableClassInterface / DatabaseInstrumentationOptionsInterface / DriverInstrumentationOptionsInterface / MongoInstrumentationOptionsInterface / QueryDescriptorInterface / PostgresQueryConfigInterface",
                kind: "interface",
                signature: `interface InstrumentableClassInterface {
    prototype: object;
}

interface DatabaseInstrumentationOptionsInterface<TArgs extends unknown[] = unknown[]> {
    type: string;
    method: string;
    extract: (...args: TArgs) => QueryDescriptorInterface;
    excludeFromStack?: string[];
}

interface DriverInstrumentationOptionsInterface {
    method?: string;
}

interface MongoInstrumentationOptionsInterface {
    methods?: string[];
}

interface QueryDescriptorInterface {
    sql: string;
    bindings?: unknown[];
}

interface PostgresQueryConfigInterface {
    text: string;
    values?: unknown[];
    [key: string]: unknown;
}`,
                description: {
                    en: "Types of the instrumentation functions.",
                    fr: "Types des fonctions d'instrumentation.",
                },
            },
            {
                name: "CollectorFactory / SqlArgType / PostgresQueryArgType",
                kind: "type",
                signature: `type CollectorFactory = () => DataCollector;
type SqlArgType = string | { sql: string; [key: string]: unknown };
type PostgresQueryArgType = string | PostgresQueryConfigInterface;`,
                description: {
                    en: "A collector factory (one collector per request) and the arguments the SQL extractors accept.",
                    fr: "Une fabrique de collecteur (un collecteur par requête) et les arguments acceptés par les extracteurs SQL.",
                },
            },
            {
                name: "DEFAULT_SENSITIVE_KEYS / DEFAULT_EXCLUDE_PATHS",
                kind: "const",
                signature: `const DEFAULT_SENSITIVE_KEYS: readonly string[];
const DEFAULT_EXCLUDE_PATHS: readonly string[];`,
                description: {
                    en: "The masked keys (authorization, cookie, password, token, jwt, csrf, cvv...) and the paths never profiled (`/favicon.ico`, `/.well-known/*`).",
                    fr: "Les clés masquées (authorization, cookie, password, token, jwt, csrf, cvv...) et les chemins jamais profilés (`/favicon.ico`, `/.well-known/*`).",
                },
            },
        ],
    },
    {
        name: "opticore-process-manager",
        version: "1.0.3",
        slug: "opticore-process-manager",
        groupKey: "sb_mod_devtools",
        guide: "/docs/modules/process-manager",
        summary: {
            en: "Experimental process manager: forks Node scripts, monitors them and exposes a token-protected REST and Socket.IO API.",
            fr: "Gestionnaire de processus expérimental : lance des scripts Node, les surveille et expose une API REST et Socket.IO protégée par un token.",
        },
        install: "npm install opticore-process-manager",
        entries: [
            {
                name: "AppManager",
                kind: "class",
                signature: `class AppManager extends EventEmitter {
    constructor();
    startApp(name: string, script: string, options?: Partial<AppOptionsInterface>): Promise<ApplicationInterface>;
    stopApp(name: string): Promise<boolean>;
    restartApp(name: string): Promise<ApplicationInterface>;
    getStats(): Record<string, AppStatsInterface>;
    getLogs(appName: string, lines?: number): LogsEntryInterface[];
    getApp(name: string): ApplicationInterface | undefined;
    getAllApps(): ApplicationInterface[];
    hasApp(name: string): boolean;
    cleanup(): void;
    on<K extends keyof AppEventMapInterface>(event: K, listener: (data: AppEventMapInterface[K]) => void): this;
    emit<K extends keyof AppEventMapInterface>(event: K, data: AppEventMapInterface[K]): boolean;
}`,
                description: {
                    en: "Forks `script` `instances` times (named `name-0`, `name-1`...), captures stdout as INFO and stderr as ERROR logs. Events: `app:started`, `app:stopped`, `app:restarted`, `process:started`, `process:stopped`, `log`, `metrics:update`, `system:metrics`. Not applied yet: `autoRestart` and `maxMemory`.",
                    fr: "Lance `script` `instances` fois (nommés `name-0`, `name-1`...), capture stdout en logs INFO et stderr en logs ERROR. Événements : `app:started`, `app:stopped`, `app:restarted`, `process:started`, `process:stopped`, `log`, `metrics:update`, `system:metrics`. Pas encore appliqués : `autoRestart` et `maxMemory`.",
                },
            },
            {
                name: "ResourceMonitor",
                kind: "class",
                signature: `class ResourceMonitor {
    constructor(appManager: AppManager);
    startMonitoring(interval?: number): void;
    stopMonitoring(): void;
    getMetricsHistory(appName: string, points?: number): MetricsInterface[];
    getSystemInfo(): SystemInfoInterface;
    getMetricsHistoryMap(): Map<string, MetricsInterface[]>;
    cleanupProcessCache(pid: number): void;
}`,
                description: {
                    en: "Samples CPU and memory every `interval` ms (5000) and keeps at most 60 points per application.",
                    fr: "Mesure le CPU et la mémoire toutes les `interval` ms (5000) et garde au plus 60 points par application.",
                },
            },
            {
                name: "DashboardServer",
                kind: "class",
                signature: `class DashboardServer {
    constructor(appManager: AppManager, resourceMonitor: ResourceMonitor, port?: number, options?: DashboardServerOptionsInterface);
    start(onListening?: () => void): void;
    stop(onClosed?: () => void): void;
    getToken(): string | false;
    getHttpServer(): HttpServer;
}`,
                description: {
                    en: "REST API (`/api/apps`, `/api/apps/:name/logs`, `/api/apps/:name/metrics`, `/api/system`, start / stop / restart) and Socket.IO events, all requiring `Authorization: Bearer <token>` or `x-opticore-token`. Listens on `127.0.0.1:3000` by default. The web UI page is not shipped yet.",
                    fr: "API REST (`/api/apps`, `/api/apps/:name/logs`, `/api/apps/:name/metrics`, `/api/system`, start / stop / restart) et événements Socket.IO, tous exigeant `Authorization: Bearer <token>` ou `x-opticore-token`. Écoute sur `127.0.0.1:3000` par défaut. La page web n'est pas encore livrée.",
                },
            },
            {
                name: "ProcessUtils",
                kind: "class",
                signature: `class ProcessUtils {
    static isValidPid(pid: unknown): pid is number;
    static getProcessUsage(pid: number): Promise<ProcessUsageInterface>;
    static isProcessRunning(pid: number): boolean;
    static cleanupProcessCache(pid: number): void;
}`,
                description: {
                    en: "CPU and memory usage of a process, on Unix and Windows.",
                    fr: "Utilisation CPU et mémoire d'un processus, sous Unix et Windows.",
                },
            },
            {
                name: "FileUtils",
                kind: "class",
                signature: `class FileUtils {
    static watchFile(path: string, callback: (event: string, filename: string) => void): FSWatcher;
    static unwatchFile(path: string): void;
    static unwatchAll(): void;
    static getWatchedFiles(): string[];
}`,
                description: {
                    en: "File watching used by the `watch` option, which restarts an application when its script changes.",
                    fr: "Surveillance de fichiers utilisée par l'option `watch`, qui relance une application quand son script change.",
                },
            },
            {
                name: "AppOptionsInterface",
                kind: "interface",
                signature: `interface AppOptionsInterface {
    name: string;
    script: string;
    instances: number;
    maxMemory: number;
    autoRestart: boolean;
    watch: boolean;
    env: NodeJS.ProcessEnv;
    [key: string]: any;
}`,
                description: {
                    en: "Options of `startApp()` (defaults from `DEFAULT_CONFIG`).",
                    fr: "Options de `startApp()` (valeurs par défaut issues de `DEFAULT_CONFIG`).",
                },
            },
            {
                name: "ApplicationInterface",
                kind: "interface",
                signature: `interface ApplicationInterface {
    name: string;
    options: AppOptionsInterface;
    processes: ProcessInfoInterface[];
    status: AppStatusConstant;
    startTime: Date;
    restarts: number;
}`,
                description: {
                    en: "A managed application and its processes.",
                    fr: "Une application gérée et ses processus.",
                },
            },
            {
                name: "DashboardServerOptionsInterface",
                kind: "interface",
                signature: `interface DashboardServerOptionsInterface {
    host?: string;
    token?: string | false;
    scriptRoot?: string;
    maxInstances?: number;
    allowedHosts?: string[];
    publicDir?: string;
}`,
                description: {
                    en: "`host` `127.0.0.1`; `token` 256 random bits printed at start (`false` disables it); `scriptRoot` the folder scripts must live in (`cwd`); `maxInstances` 16; `allowedHosts` extra Host / Origin values (DNS rebinding protection).",
                    fr: "`host` `127.0.0.1` ; `token` 256 bits aléatoires affichés au démarrage (`false` le désactive) ; `scriptRoot` le dossier où doivent se trouver les scripts (`cwd`) ; `maxInstances` 16 ; `allowedHosts` les valeurs Host / Origin supplémentaires (protection contre le DNS rebinding).",
                },
            },
            {
                name: "DEFAULT_CONFIG",
                kind: "const",
                signature: `const DEFAULT_CONFIG: {
    readonly PORT: 3000;
    readonly METRICS_INTERVAL: 5000;
    readonly MAX_LOG_SIZE: 1000;
    readonly MAX_METRICS_HISTORY: 60;
    readonly DEFAULT_INSTANCES: 1;
    readonly DEFAULT_MAX_MEMORY: 512;
    readonly AUTO_RESTART: true;
    readonly WATCH: false;
    readonly CPU_SAMPLING_INTERVAL: 1000;
    readonly MEMORY_CHECK_INTERVAL: 2000;
};`,
                description: {
                    en: "The defaults of the manager, the monitor and the dashboard.",
                    fr: "Les valeurs par défaut du gestionnaire, du moniteur et du tableau de bord.",
                },
            },
            {
                name: "app-manager",
                kind: "cli",
                signature: `npx app-manager`,
                description: {
                    en: "Starts an empty manager, the monitoring (every 5 s) and the dashboard on `127.0.0.1:3000`, prints the access token and a status table every 10 s; SIGINT / SIGTERM stop everything.",
                    fr: "Démarre un gestionnaire vide, la surveillance (toutes les 5 s) et le tableau de bord sur `127.0.0.1:3000`, affiche le token d'accès et un tableau d'état toutes les 10 s ; SIGINT / SIGTERM arrêtent tout.",
                },
            },
        ],
    },
];
