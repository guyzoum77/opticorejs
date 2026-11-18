import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install socket.io
npm install --save-dev socket.io-client`;

const realtimeTs = `import { Server as HttpServer } from "node:http";
import { Server as SocketServer } from "socket.io";

let io: SocketServer | null = null;

export const attachRealtime = (server: HttpServer): void => {
    io = new SocketServer(server, {
        path: "/realtime",
        cors: { origin: ["http://localhost:5173"] },
    });

    io.on("connection", (socket) => {
        socket.emit("welcome", { connectedAt: new Date().toISOString() });
    });
};

export const publish = (event: string, payload: unknown): void => {
    io?.emit(event, payload);
};

export const closeRealtime = (): Promise<void> =>
    new Promise<void>((resolve) => {
        if (!io) {
            resolve();
            return;
        }
        io.close(() => resolve());
        io = null;
    });`;

const portTs = `import { BooksResponseDto } from "../../dtos/books.dto";

export interface IBooksEvents {
    bookCreated(book: BooksResponseDto): void;
    bookDeleted(id: string): void;
}`;

const adapterTs = `import { IBooksEvents } from "../../../application/ports/services/books.events.interface";
import { BooksResponseDto } from "../../../application/dtos/books.dto";
import { publish } from "../../../../../core/realtime/realtime";

export class SocketBooksEvents implements IBooksEvents {
    bookCreated(book: BooksResponseDto): void {
        publish("books:created", book);
    }

    bookDeleted(id: string): void {
        publish("books:deleted", { id });
    }
}`;

const useCaseTs = `export class BooksUseCase {
    constructor(
        private readonly repository: IBooksRepository,
        private readonly events: IBooksEvents,
    ) {}

    async create(dto: CreateBooksDto): Promise<BooksResponseDto> {
        const entity = new BooksEntity({ id: crypto.randomUUID(), ...dto });
        const saved = await this.repository.create(entity);
        const book = BooksDtoMapper.toResponse(saved);
        this.events.bookCreated(book);
        return book;
    }

    async delete(id: string): Promise<void> {
        if (!(await this.repository.delete(id))) {
            throw new BooksNotFoundException(id);
        }
        this.events.bookDeleted(id);
    }
}`;

const controllerTs = `private static buildUseCase(): BooksUseCase {
    return new BooksUseCase(new BooksRepository(), new SocketBooksEvents());
}`;

const appConfigTs = `import { IWebServerConfig } from "opticore-webapp";
import { attachRealtime, closeRealtime } from "../../core/realtime/realtime";

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
    serverAttachments: [
        {
            name: "realtime",
            enabledBy: "REALTIME_ENABLED",
            attach: (server) => attachRealtime(server),
        },
    ],
    shutdown: [closeRealtime],
};`;

const clientTs = `import { io } from "socket.io-client";

const socket = io("http://localhost:4200", { path: "/realtime" });

socket.on("welcome", (message) => console.log("welcome", message));
socket.on("books:created", (book) => console.log("created", book.id, book.title));
socket.on("books:deleted", ({ id }) => console.log("deleted", id));`;

const checkpoint = `npx tsx scripts/realtime-client.ts

curl -X POST http://localhost:4200/books \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Dune","author":"Frank Herbert"}'`;

const checkpointOutput = `welcome { connectedAt: '2026-11-18T09:12:03.512Z' }
created 6f1c2e0a-3b7d-4c55-9a51-0d2f7c1e8b44 Dune`;

const tree = `src/
├── core/
│   └── realtime/
│       └── realtime.ts
└── features/
    └── books/
        ├── application/
        │   └── ports/
        │       └── services/
        │           └── books.events.interface.ts
        └── infrastructure/
            └── adapters/
                └── services/
                    └── socket-books.events.ts`;

export const websocketsRecipe: ModuleDocI18n = {
    en: {
        title: "Add WebSockets",
        lede:
            "Push events to the browser in real time: a Socket.IO server attached to the HTTP server of the web app, " +
            "fed by the use cases through a port so the domain never knows about sockets.",
        packages: ["opticore-webapp", "opticore-express"],
        sections: [
            {
                id: "overview",
                title: "What we build",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "When a book is created or deleted in the Bookshelf API, every connected client receives `books:created` / `books:deleted`. " +
                            "A WebSocket server needs the `http.Server` itself, not the Express app: `opticore-webapp` gives it through the `serverAttachments` key of `app.config.ts`, " +
                            "called once the server listens, only in the process that serves requests (never in the hot reload supervisor).",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    { kind: "tree", tabs: ["new files"], trees: [tree] },
                ],
            },
            {
                id: "socket-server",
                title: "The Socket.IO server",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "One module owns the server: `attachRealtime()` creates it on the HTTP server, `publish()` broadcasts an event, `closeRealtime()` stops it. " +
                            "The `path` keeps the socket endpoint away from your REST routes; Socket.IO has its own `cors` option, independent from the CORS policy of Express.",
                    },
                    { kind: "code", tabs: ["src/core/realtime/realtime.ts"], codes: [realtimeTs] },
                ],
            },
            {
                id: "port",
                title: "Publish from the use case, through a port",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The use case depends on an `IBooksEvents` port; the infrastructure provides `SocketBooksEvents`. " +
                            "Tests can pass a fake that records the calls, and moving from Socket.IO to a message broker only changes the adapter.",
                    },
                    {
                        kind: "code",
                        tabs: ["books.events.interface.ts", "socket-books.events.ts", "books.usecase.ts", "books.controller.ts"],
                        codes: [portTs, adapterTs, useCaseTs, controllerTs],
                    },
                ],
            },
            {
                id: "attach",
                title: "Attach it to the web server",
                blocks: [
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [appConfigTs] },
                    {
                        kind: "list",
                        items: [
                            "`serverAttachments` — `{ name, enabledBy?, attach(server, context) }`: `attach` receives the `http.Server` and the context (environment, Express app...).",
                            "`enabledBy: \"REALTIME_ENABLED\"` — the attachment is skipped when this variable is `\"false\"`; unset or any other value keeps it on.",
                            "`shutdown: [closeRealtime]` — on SIGINT / SIGTERM the sockets are closed before the process exits.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Several instances?",
                        text:
                            "With pm2 in cluster mode (`instances: 2`), each worker has its own Socket.IO server: an event published by one worker only reaches its own clients. " +
                            "Add a Socket.IO adapter (Redis for example) and sticky sessions, or set `REALTIME_ENABLED=false` on all but one dedicated instance.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    {
                        kind: "p",
                        text: "Save the client below as `scripts/realtime-client.ts`, start it, then create a book in another terminal:",
                    },
                    { kind: "code", tabs: ["scripts/realtime-client.ts"], codes: [clientTs] },
                    { kind: "code", tabs: ["shell", "client output"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Going further: the raw `ws` library works the same way (`new WebSocketServer({ server })` inside `attach`). " +
                            "See `/docs/modules/webapp` for every startup key and `/api/opticore-webapp` for `IServerAttachmentDefinition`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Ajouter des WebSockets",
        lede:
            "Envoyer des événements au navigateur en temps réel : un serveur Socket.IO attaché au serveur HTTP de l'application web, " +
            "alimenté par les cas d'usage à travers un port, pour que le domaine ne connaisse jamais les sockets.",
        packages: ["opticore-webapp", "opticore-express"],
        sections: [
            {
                id: "overview",
                title: "Ce que l'on construit",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Quand un livre est créé ou supprimé dans l'API Bookshelf, chaque client connecté reçoit `books:created` / `books:deleted`. " +
                            "Un serveur WebSocket a besoin du `http.Server` lui-même, pas de l'application Express : `opticore-webapp` le fournit via la clé `serverAttachments` de `app.config.ts`, " +
                            "appelée une fois le serveur en écoute, uniquement dans le processus qui sert les requêtes (jamais dans le superviseur du rechargement à chaud).",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    { kind: "tree", tabs: ["nouveaux fichiers"], trees: [tree] },
                ],
            },
            {
                id: "socket-server",
                title: "Le serveur Socket.IO",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un seul module possède le serveur : `attachRealtime()` le crée sur le serveur HTTP, `publish()` diffuse un événement, `closeRealtime()` l'arrête. " +
                            "Le `path` sépare l'endpoint des sockets de vos routes REST ; Socket.IO a sa propre option `cors`, indépendante de la politique CORS d'Express.",
                    },
                    { kind: "code", tabs: ["src/core/realtime/realtime.ts"], codes: [realtimeTs] },
                ],
            },
            {
                id: "port",
                title: "Publier depuis le cas d'usage, à travers un port",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le cas d'usage dépend d'un port `IBooksEvents` ; l'infrastructure fournit `SocketBooksEvents`. " +
                            "Les tests peuvent passer un faux qui enregistre les appels, et passer de Socket.IO à un broker de messages ne change que l'adapter.",
                    },
                    {
                        kind: "code",
                        tabs: ["books.events.interface.ts", "socket-books.events.ts", "books.usecase.ts", "books.controller.ts"],
                        codes: [portTs, adapterTs, useCaseTs, controllerTs],
                    },
                ],
            },
            {
                id: "attach",
                title: "L'attacher au serveur web",
                blocks: [
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [appConfigTs] },
                    {
                        kind: "list",
                        items: [
                            "`serverAttachments` — `{ name, enabledBy?, attach(server, context) }` : `attach` reçoit le `http.Server` et le contexte (environnement, application Express...).",
                            "`enabledBy: \"REALTIME_ENABLED\"` — l'attachement est ignoré quand cette variable vaut `\"false\"` ; absente ou avec une autre valeur, il reste actif.",
                            "`shutdown: [closeRealtime]` — sur SIGINT / SIGTERM, les sockets sont fermées avant la sortie du processus.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Plusieurs instances ?",
                        text:
                            "Avec pm2 en mode cluster (`instances: 2`), chaque worker a son propre serveur Socket.IO : un événement publié par un worker n'atteint que ses propres clients. " +
                            "Ajoutez un adapter Socket.IO (Redis par exemple) et des sessions persistantes (sticky), ou mettez `REALTIME_ENABLED=false` partout sauf sur une instance dédiée.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    {
                        kind: "p",
                        text: "Enregistrez le client ci-dessous dans `scripts/realtime-client.ts`, lancez-le, puis créez un livre dans un autre terminal :",
                    },
                    { kind: "code", tabs: ["scripts/realtime-client.ts"], codes: [clientTs] },
                    { kind: "code", tabs: ["shell", "sortie du client"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Pour aller plus loin : la bibliothèque `ws` s'utilise de la même façon (`new WebSocketServer({ server })` dans `attach`). " +
                            "Voir `/docs/modules/webapp` pour toutes les clés de démarrage et `/api/opticore-webapp` pour `IServerAttachmentDefinition`.",
                    },
                ],
            },
        ],
    },
};
