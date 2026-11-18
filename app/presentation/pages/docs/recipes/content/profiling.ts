import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const envFile = `PROFILE_WEB_TOOL_BAR=true
PROFILE_CACHE_PATH=src/core/cache/profiler`;

const appConfigTs = `import { envPath, IWebServerConfig } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { LoggerCore } from "opticore-logger";
import { FileStorage, instrumentDatabase, instrumentLogger } from "opticore-profiler";
import { ProfiledSql } from "../../core/database/profiled-sql";

const environment: IEnvVariables = getEnvironmentValue(envPath);

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    instrumentation: [
        (): void => {
            instrumentDatabase(ProfiledSql, {
                type: "postgres",
                method: "unsafe",
                extract: (text: string, values?: unknown[]) => ({ sql: text, bindings: values }),
            });
        },
        (): void => { instrumentLogger(LoggerCore); },
    ],
    profiler: {
        enabled: environment.profileWebToolbar,
        storage: new FileStorage(environment.profileCachePath),
        allowedIps: ["127.0.0.1", "::1"],
        excludePaths: ["/favicon.ico", "/.well-known/*", "/health"],
        retentionMs: 6 * 60 * 60 * 1000,
    },
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
};`;

const profiledSqlTs = `import { Sql } from "opticore-postgres";

export class ProfiledSql {
    constructor(private readonly sql: Sql) {}

    unsafe(text: string, values: unknown[] = []): Promise<unknown> {
        return this.sql.unsafe(text, values as never[]);
    }
}`;

const postgresTs = `import { envPath } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { PostgresCore, Sql } from "opticore-postgres";
import { ProfiledSql } from "./profiled-sql";

const environment: IEnvVariables = getEnvironmentValue(envPath);

export const postgres: PostgresCore = new PostgresCore(
    environment.dataBaseUser,
    environment.dataBasePassword,
    environment.dataBaseHost,
    Number.parseInt(environment.dataBasePort),
    environment.defaultLocal,
    environment.dataBaseName
);

export const sql = new ProfiledSql(postgres.getConnection()) as unknown as Sql;`;

const mysqlTs = `import { LoggerCore } from "opticore-logger";
import { OptiCoreMySQLDriver } from "opticore-mysqldb";
import { instrumentLogger, instrumentMySQL } from "opticore-profiler";

export const instrumentation = [
    (): void => { instrumentMySQL(OptiCoreMySQLDriver); },
    (): void => { instrumentLogger(LoggerCore); },
];`;

const mongoTs = `import { Collection } from "mongodb";
import { instrumentMongoDB } from "opticore-profiler";

export const instrumentation = [
    (): void => {
        instrumentMongoDB(Collection, {
            methods: ["findOne", "insertOne", "updateOne", "deleteOne", "countDocuments"],
        });
    },
];`;

const checkpoint = `curl -i http://localhost:4200/books`;

const checkpointOutput = `HTTP/1.1 200 OK
X-Debug-Token: 4f3a9c
X-Debug-Token-Link: /_profiler/4f3a9c
Content-Type: application/json; charset=utf-8`;

export const profilingRecipe: ModuleDocI18n = {
    en: {
        title: "Profile requests and SQL queries",
        lede:
            "See what each request does — time, memory, logs, exceptions and the SQL it runs — in the web debug toolbar, " +
            "including the queries of `opticore-postgres`, which no preset covers.",
        packages: ["opticore-profiler", "opticore-webapp", "opticore-postgres", "opticore-mysqldb", "opticore-logger"],
        sections: [
            {
                id: "enable",
                title: "Turn the profiler on",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A project created by the installer is already wired: the `profiler` key of `app.config.ts` is enabled by `PROFILE_WEB_TOOL_BAR` and stores the profiles in files. " +
                            "Open `http://localhost:4200/` for the home page with the toolbar, and `http://localhost:4200/_profiler` for the list of the recorded requests.",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`allowedIps` — who may open the profiler pages (`127.0.0.1` and `::1` by default); anybody else gets a 404. Behind a proxy, set Express's `trust proxy`.",
                            "`excludePaths` — never profiled (health checks, browser noise); `\"/x/*\"` matches a prefix.",
                            "`retentionMs` — profiles older than this are purged after each write (24 hours by default).",
                            "`routePrefix` — where the pages live (`/_profiler` by default).",
                        ],
                    },
                ],
            },
            {
                id: "postgres",
                title: "Record the SQL of opticore-postgres",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`instrumentDatabase(Class, { type, method, extract })` wraps a method of a class so every call is timed and recorded against the current request. " +
                            "postgres.js is not a class with a query method, but the `QueryBuilder` of `opticore-postgres` only ever calls `sql.unsafe(text, values)` on the connection it receives. " +
                            "So we hand it a tiny `ProfiledSql` class that has an `unsafe()` method, delegates to postgres.js, and that the profiler can wrap.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/core/database/profiled-sql.ts", "src/core/database/postgres.ts", "src/bootstrap/config/app.config.ts"],
                        codes: [profiledSqlTs, postgresTs, appConfigTs],
                    },
                    {
                        kind: "list",
                        items: [
                            "`extract` receives the wrapped method's arguments and returns `{ sql, bindings }`: here the SQL text and its parameters.",
                            "The cast `as unknown as Sql` is needed because `ProfiledSql` only implements the one method the `QueryBuilder` uses: pass this `sql` to `QueryBuilder` only. For a raw tagged-template query, call it on `postgres.getConnection()` directly; it is not recorded.",
                            "Queries run inside `postgres.transaction(tx => ...)` use the transaction handle directly and are not recorded.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "About the template's instrumentPostgres(QueryBuilder).",
                        text:
                            "`instrumentPostgres` wraps a `pg`-style `query(text, values)` method (a `pg` `Pool` or `Client`). The `QueryBuilder` of `opticore-postgres` has no `query` method, " +
                            "so that line records nothing: replace it with the `instrumentDatabase(ProfiledSql, ...)` call above.",
                    },
                ],
            },
            {
                id: "other-drivers",
                title: "MySQL, MongoDB and other drivers",
                blocks: [
                    {
                        kind: "code",
                        tabs: ["MySQL", "MongoDB"],
                        codes: [mysqlTs, mongoTs],
                    },
                    {
                        kind: "list",
                        items: [
                            "`instrumentMySQL(OptiCoreMySQLDriver)` wraps `makeQuery()`, used by `OptiCoreMySQLDriver` and by `OpticoreMySQLRepository`.",
                            "`instrumentMongoDB(Collection, { methods })` wraps methods of the official driver's `Collection`.",
                            "`instrumentLogger(LoggerCore)` sends every `LoggerCore` log to the Logs panel.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "MongoDB: list the methods.",
                        text:
                            "The profiler turns each wrapped method into an `async` one. `find()` and `aggregate()` return a cursor synchronously: once wrapped, `collection.find().toArray()` would break. " +
                            "Pass `methods` with the methods that already return a promise, as above.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell", "response headers"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Every profiled response carries `X-Debug-Token` and `X-Debug-Token-Link`: open the link to see the Request, Performance, Logs, Database and Exception panels of that call. " +
                            "The Database panel lists the `SELECT ... FROM \"books\"` query with its parameters and duration.",
                    },
                    {
                        kind: "callout",
                        title: "Never in production.",
                        text:
                            "With `NODE_ENV=production` the profiler stays disabled whatever `enabled` says (unless `allowInProduction: true`): it records headers, bodies and queries. " +
                            "Set `PROFILE_WEB_TOOL_BAR=false` in the production `.env` anyway. Going further: `/docs/modules/profiler`, `/api/opticore-profiler`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Profiler les requêtes et le SQL",
        lede:
            "Voir ce que fait chaque requête — temps, mémoire, logs, exceptions et SQL exécuté — dans la barre de debug web, " +
            "y compris les requêtes d'`opticore-postgres`, qu'aucun preset ne couvre.",
        packages: ["opticore-profiler", "opticore-webapp", "opticore-postgres", "opticore-mysqldb", "opticore-logger"],
        sections: [
            {
                id: "enable",
                title: "Activer le profiler",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un projet créé par l'installeur est déjà câblé : la clé `profiler` de `app.config.ts` est activée par `PROFILE_WEB_TOOL_BAR` et stocke les profils dans des fichiers. " +
                            "Ouvrez `http://localhost:4200/` pour la page d'accueil avec la barre, et `http://localhost:4200/_profiler` pour la liste des requêtes enregistrées.",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`allowedIps` — qui peut ouvrir les pages du profiler (`127.0.0.1` et `::1` par défaut) ; les autres reçoivent une 404. Derrière un proxy, réglez `trust proxy` dans Express.",
                            "`excludePaths` — jamais profilés (health checks, bruit du navigateur) ; `\"/x/*\"` correspond à un préfixe.",
                            "`retentionMs` — les profils plus anciens sont purgés après chaque écriture (24 heures par défaut).",
                            "`routePrefix` — où vivent les pages (`/_profiler` par défaut).",
                        ],
                    },
                ],
            },
            {
                id: "postgres",
                title: "Enregistrer le SQL d'opticore-postgres",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`instrumentDatabase(Classe, { type, method, extract })` enveloppe une méthode d'une classe : chaque appel est chronométré et rattaché à la requête en cours. " +
                            "postgres.js n'est pas une classe avec une méthode de requête, mais le `QueryBuilder` d'`opticore-postgres` n'appelle jamais que `sql.unsafe(text, values)` sur la connexion qu'il reçoit. " +
                            "On lui passe donc une petite classe `ProfiledSql` qui possède une méthode `unsafe()`, délègue à postgres.js, et que le profiler peut envelopper.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/core/database/profiled-sql.ts", "src/core/database/postgres.ts", "src/bootstrap/config/app.config.ts"],
                        codes: [profiledSqlTs, postgresTs, appConfigTs],
                    },
                    {
                        kind: "list",
                        items: [
                            "`extract` reçoit les arguments de la méthode enveloppée et renvoie `{ sql, bindings }` : ici le texte SQL et ses paramètres.",
                            "Le cast `as unknown as Sql` est nécessaire car `ProfiledSql` n'implémente que la seule méthode utilisée par le `QueryBuilder` : ne passez ce `sql` qu'au `QueryBuilder`. Pour une requête SQL brute en template tagué, appelez-la directement sur `postgres.getConnection()` ; elle n'est pas enregistrée.",
                            "Les requêtes exécutées dans `postgres.transaction(tx => ...)` utilisent directement la transaction et ne sont pas enregistrées.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "À propos de instrumentPostgres(QueryBuilder) dans le template.",
                        text:
                            "`instrumentPostgres` enveloppe une méthode `query(text, values)` de style `pg` (un `Pool` ou un `Client` de `pg`). Le `QueryBuilder` d'`opticore-postgres` n'a pas de méthode `query` : " +
                            "cette ligne n'enregistre rien, remplacez-la par l'appel `instrumentDatabase(ProfiledSql, ...)` ci-dessus.",
                    },
                ],
            },
            {
                id: "other-drivers",
                title: "MySQL, MongoDB et autres drivers",
                blocks: [
                    {
                        kind: "code",
                        tabs: ["MySQL", "MongoDB"],
                        codes: [mysqlTs, mongoTs],
                    },
                    {
                        kind: "list",
                        items: [
                            "`instrumentMySQL(OptiCoreMySQLDriver)` enveloppe `makeQuery()`, utilisée par `OptiCoreMySQLDriver` et par `OpticoreMySQLRepository`.",
                            "`instrumentMongoDB(Collection, { methods })` enveloppe des méthodes de la `Collection` du driver officiel.",
                            "`instrumentLogger(LoggerCore)` envoie chaque log de `LoggerCore` dans le panneau Logs.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "MongoDB : listez les méthodes.",
                        text:
                            "Le profiler transforme chaque méthode enveloppée en méthode `async`. `find()` et `aggregate()` renvoient un curseur de façon synchrone : une fois enveloppés, `collection.find().toArray()` casserait. " +
                            "Passez `methods` avec les méthodes qui renvoient déjà une promesse, comme ci-dessus.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell", "en-têtes de réponse"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Chaque réponse profilée porte `X-Debug-Token` et `X-Debug-Token-Link` : ouvrez le lien pour voir les panneaux Request, Performance, Logs, Database et Exception de cet appel. " +
                            "Le panneau Database liste la requête `SELECT ... FROM \"books\"` avec ses paramètres et sa durée.",
                    },
                    {
                        kind: "callout",
                        title: "Jamais en production.",
                        text:
                            "Avec `NODE_ENV=production`, le profiler reste désactivé quoi que dise `enabled` (sauf `allowInProduction: true`) : il enregistre en-têtes, corps et requêtes. " +
                            "Mettez quand même `PROFILE_WEB_TOOL_BAR=false` dans le `.env` de production. Pour aller plus loin : `/docs/modules/profiler`, `/api/opticore-profiler`.",
                    },
                ],
            },
        ],
    },
};
