import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npx --package=opticore-installer opticore-new bookshelf-api
npm install mongodb`;

const envFile = `DATA_BASE_USER=bookshelf
DATA_BASE_PASSWORD=change-me
DATA_BASE_HOST=localhost
DATA_BASE_PORT=27017
DATA_BASE_NAME=bookshelf
DATA_BASE_DEFAULT_AUTH=admin
DATA_BASE_PARAM_LIST=`;

const atlasEnv = `MONGO_SERVER=true
DATA_BASE_SERVER_URI=mongodb+srv://bookshelf:change-me@cluster0.example.mongodb.net/?retryWrites=true&w=majority
DATA_BASE_NAME=bookshelf`;

const mongoModule = `import { Db, MongoClient } from "mongodb";
import { envPath } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";

const environment: IEnvVariables = getEnvironmentValue(envPath);

const localUri: string =
    "mongodb://" +
    encodeURIComponent(environment.dataBaseUser) +
    ":" +
    encodeURIComponent(environment.dataBasePassword) +
    "@" +
    environment.dataBaseHost +
    ":" +
    environment.dataBasePort +
    "/?authSource=" +
    (environment.dataBaseDefaultAuth || "admin");

const atlasUri: string | undefined =
    process.env.MONGO_SERVER === "true" ? process.env.DATA_BASE_SERVER_URI : undefined;

export const mongoClient: MongoClient = new MongoClient(atlasUri || localUri);
export const mongoDb: Db = mongoClient.db(environment.dataBaseName);`;

const databaseProvider = `import { IWebServerContext } from "opticore-webapp";
import { MongoClientOptions, MongoCore } from "opticore-mongodb";

export const connectMongo = ({ environment }: IWebServerContext): MongoCore => {
    const mongo: MongoCore = new MongoCore(
        environment.dataBaseUser,
        environment.dataBasePassword,
        environment.dataBaseHost,
        Number(environment.dataBasePort),
        environment.defaultLocal,
        environment.dataBaseDefaultAuth,
        environment.dataBaseParamList,
        ({} as MongoClientOptions)
    );
    mongo.connection();

    return mongo;
};`;

const repository = `import { Collection } from "mongodb";
import { QueryBuilder } from "opticore-mongodb";
import { IBooksRepository } from "../../../application/ports/repositories/books.repository.interface";
import { BooksEntity } from "../../../domain/entities/books.entity";
import { mongoDb } from "../../../../../core/database/mongo";

type BookDocument = {
    _id: string;
    title: string;
    author: string;
    isbn: string | null;
    publishedYear: number | null;
    available: boolean;
    createdAt: Date;
    updatedAt: Date;
};

export class BooksMongoRepository implements IBooksRepository {
    private readonly collection: Collection<BookDocument> = mongoDb.collection<BookDocument>("books");

    async findAll(): Promise<BooksEntity[]> {
        const documents: BookDocument[] = await new QueryBuilder<BookDocument>("books")
            .sort({ createdAt: -1 })
            .limit(100)
            .execute(mongoDb);
        return documents.map((document) => this.toDomain(document));
    }

    async findById(id: string): Promise<BooksEntity | null> {
        const document: BookDocument | null = await new QueryBuilder<BookDocument>("books")
            .where("_id", id)
            .findOne(mongoDb);
        return document ? this.toDomain(document) : null;
    }

    async searchByTitle(term: string): Promise<BooksEntity[]> {
        const documents: BookDocument[] = await new QueryBuilder<BookDocument>("books")
            .regex("title", QueryBuilder.escapeRegex(term))
            .limit(20)
            .execute(mongoDb);
        return documents.map((document) => this.toDomain(document));
    }

    async create(entity: BooksEntity): Promise<BooksEntity> {
        await this.collection.insertOne(this.toDocument(entity));
        return entity;
    }

    async update(entity: BooksEntity): Promise<BooksEntity | null> {
        const { _id, ...changes } = this.toDocument(entity);
        const result = await this.collection.replaceOne({ _id }, changes);
        return result.matchedCount > 0 ? entity : null;
    }

    async delete(id: string): Promise<boolean> {
        const result = await this.collection.deleteOne({ _id: id });
        return result.deletedCount > 0;
    }

    private toDomain(document: BookDocument): BooksEntity {
        return new BooksEntity({
            id: document._id,
            title: document.title,
            author: document.author,
            isbn: document.isbn,
            publishedYear: document.publishedYear,
            available: document.available,
            createdAt: document.createdAt,
            updatedAt: document.updatedAt,
        });
    }

    private toDocument(entity: BooksEntity): BookDocument {
        return {
            _id: entity.id,
            title: entity.title,
            author: entity.author,
            isbn: entity.isbn,
            publishedYear: entity.publishedYear,
            available: entity.available,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    }
}`;

const wiring = `import { BooksUseCase } from "../../../application/use-cases/books.usecase";
import { BooksMongoRepository } from "../repositories/books.mongo.repository";

export class BooksController {
    private static buildUseCase(): BooksUseCase {
        return new BooksUseCase(new BooksMongoRepository());
    }
}`;

const shutdown = `import { mongoClient } from "../../core/database/mongo";

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    routers: registerRouter(),
    database: connectMongo,
    dependencies: dependenciesProvider,
    shutdown: [() => mongoClient.close()],
};`;

const checkpoint = `curl -s -X POST http://localhost:4200/books \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Dune","author":"Frank Herbert","publishedYear":1965}'

curl -s http://localhost:4200/books

mongosh "mongodb://localhost:27017/bookshelf" --eval 'db.books.find().pretty()'`;

export const mongodbRecipe: ModuleDocI18n = {
    en: {
        title: "Use MongoDB in a feature",
        lede:
            "Back a feature with MongoDB: the official driver writes the documents, the `opticore-mongodb` query builder reads them safely, " +
            "and the domain and use cases do not change.",
        packages: ["opticore-mongodb", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "overview",
                title: "What we build",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "We replace the PostgreSQL repository of the Bookshelf `books` feature with a MongoDB one. The use case only knows the " +
                            "`IBooksRepository` port, so swapping the adapter is the whole change.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`MongoCore` (opticore-mongodb) checks the connection when the server starts and logs the result. It opens a client, pings and closes it: it does not give you a client to work with.",
                            "The query builder of `opticore-mongodb` is **read-only** (`execute`, `findOne`, `count`, aggregations) and protects against NoSQL injection.",
                            "Writes (`insertOne`, `replaceOne`, `deleteOne`) go through the official `mongodb` driver, shared by the whole application.",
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
                        text: "Create the project with the installer and pick **Mongo DB**, then add the official driver:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "The installer writes the connection settings in `config/env/.env`. `DATA_BASE_DEFAULT_AUTH` is the authentication database and " +
                            "`DATA_BASE_PARAM_LIST` an optional query string added to the URI:",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envFile], lang: "sh" },
                ],
            },
            {
                id: "connection",
                title: "One client for the application",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Create `src/core/database/mongo.ts`. It builds the URI from the environment and exports one `MongoClient` and its `Db`. " +
                            "The driver connects on the first operation, so importing the module costs nothing:",
                    },
                    { kind: "code", tabs: ["src/core/database/mongo.ts"], codes: [mongoModule] },
                    {
                        kind: "p",
                        text:
                            "Keep the `database` provider of the MongoDB template: it runs the `MongoCore` health check once the server listens, " +
                            "and a failure is logged without stopping the server.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/providers/database.provider.ts"], codes: [databaseProvider] },
                ],
            },
            {
                id: "repository",
                title: "The repository adapter",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Create `src/features/books/infrastructure/adapters/repositories/books.mongo.repository.ts`. The book id becomes the document `_id`, " +
                            "so the UUID generated by the use case is kept as is:",
                    },
                    { kind: "code", tabs: ["books.mongo.repository.ts"], codes: [repository] },
                    {
                        kind: "list",
                        items: [
                            "`BookDocument` is a `type`, not an `interface`: the query builder and the driver expect a `Document` (an object with an index signature), which TypeScript only grants to type aliases.",
                            "`execute()` applies a default limit of 10 documents: always call `.limit()` on lists.",
                            "`where()` neutralises an object value such as `{ \"$ne\": null }` coming from a request (it is compared literally), and field names starting with `$` are refused.",
                            "Never pass raw user input to `regex()`: escape it with `QueryBuilder.escapeRegex()` as in `searchByTitle()`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Point the controller to the new adapter, and close the client on shutdown in `app.config.ts`:",
                    },
                    { kind: "code", tabs: ["books.controller.ts", "app.config.ts"], codes: [wiring, shutdown] },
                ],
            },
            {
                id: "atlas",
                title: "MongoDB Atlas",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "For a cluster URI (`mongodb+srv://...`), set `MONGO_SERVER=true` and `DATA_BASE_SERVER_URI`. `MongoCore` then uses this URI as is " +
                            "for its health check, and the module above does the same for the application client:",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [atlasEnv], lang: "sh" },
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
                            "the server log shows the MongoDB connection success at startup;",
                            "`POST /books` answers `201` and the document appears in `db.books` with the UUID as `_id`;",
                            "`GET /books` lists it, newest first.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Going further: `/docs/modules/databases` (MongoDB section) and `/api/opticore-mongodb`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Utiliser MongoDB dans une feature",
        lede:
            "Adossez une feature à MongoDB : le driver officiel écrit les documents, le query builder d'`opticore-mongodb` les lit en toute sécurité, " +
            "et ni le domaine ni les cas d'usage ne changent.",
        packages: ["opticore-mongodb", "opticore-env-access", "opticore-webapp"],
        sections: [
            {
                id: "overview",
                title: "Ce que l'on construit",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "On remplace le repository PostgreSQL de la feature `books` de Bookshelf par un repository MongoDB. Le cas d'usage ne connaît que le port " +
                            "`IBooksRepository` : changer d'adapter suffit.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`MongoCore` (opticore-mongodb) vérifie la connexion au démarrage du serveur et journalise le résultat. Il ouvre un client, fait un ping et le ferme : il ne vous fournit pas de client pour travailler.",
                            "Le query builder d'`opticore-mongodb` est **en lecture seule** (`execute`, `findOne`, `count`, agrégations) et protège contre l'injection NoSQL.",
                            "Les écritures (`insertOne`, `replaceOne`, `deleteOne`) passent par le driver officiel `mongodb`, partagé par toute l'application.",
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
                        text: "Créez le projet avec l'installeur en choisissant **Mongo DB**, puis ajoutez le driver officiel :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "L'installeur écrit les paramètres de connexion dans `config/env/.env`. `DATA_BASE_DEFAULT_AUTH` est la base d'authentification et " +
                            "`DATA_BASE_PARAM_LIST` une query string optionnelle ajoutée à l'URI :",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envFile], lang: "sh" },
                ],
            },
            {
                id: "connection",
                title: "Un seul client pour l'application",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Créez `src/core/database/mongo.ts`. Il construit l'URI à partir de l'environnement et exporte un `MongoClient` et sa `Db`. " +
                            "Le driver se connecte à la première opération : importer le module ne coûte rien.",
                    },
                    { kind: "code", tabs: ["src/core/database/mongo.ts"], codes: [mongoModule] },
                    {
                        kind: "p",
                        text:
                            "Gardez le provider `database` du template MongoDB : il lance la vérification `MongoCore` une fois le serveur en écoute, " +
                            "et un échec est journalisé sans arrêter le serveur.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/providers/database.provider.ts"], codes: [databaseProvider] },
                ],
            },
            {
                id: "repository",
                title: "L'adapter de repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Créez `src/features/books/infrastructure/adapters/repositories/books.mongo.repository.ts`. L'id du livre devient le `_id` du document : " +
                            "l'UUID généré par le cas d'usage est conservé tel quel.",
                    },
                    { kind: "code", tabs: ["books.mongo.repository.ts"], codes: [repository] },
                    {
                        kind: "list",
                        items: [
                            "`BookDocument` est un `type` et non une `interface` : le query builder et le driver attendent un `Document` (un objet avec une signature d'index), ce que TypeScript n'accorde qu'aux alias de type.",
                            "`execute()` applique une limite par défaut de 10 documents : appelez toujours `.limit()` pour une liste.",
                            "`where()` neutralise une valeur objet comme `{ \"$ne\": null }` venue d'une requête (elle est comparée littéralement), et les noms de champ commençant par `$` sont refusés.",
                            "Ne passez jamais une saisie utilisateur brute à `regex()` : échappez-la avec `QueryBuilder.escapeRegex()` comme dans `searchByTitle()`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Faites pointer le contrôleur vers le nouvel adapter, et fermez le client à l'arrêt dans `app.config.ts` :",
                    },
                    { kind: "code", tabs: ["books.controller.ts", "app.config.ts"], codes: [wiring, shutdown] },
                ],
            },
            {
                id: "atlas",
                title: "MongoDB Atlas",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Pour une URI de cluster (`mongodb+srv://...`), définissez `MONGO_SERVER=true` et `DATA_BASE_SERVER_URI`. `MongoCore` utilise alors cette URI telle quelle " +
                            "pour sa vérification, et le module ci-dessus fait de même pour le client de l'application :",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [atlasEnv], lang: "sh" },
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
                            "le log du serveur indique la connexion MongoDB réussie au démarrage ;",
                            "`POST /books` répond `201` et le document apparaît dans `db.books` avec l'UUID comme `_id` ;",
                            "`GET /books` le liste, du plus récent au plus ancien.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Pour aller plus loin : `/docs/modules/databases` (section MongoDB) et `/api/opticore-mongodb`.",
                    },
                ],
            },
        ],
    },
};
