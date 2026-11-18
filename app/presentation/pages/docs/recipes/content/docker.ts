import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const dockerfile = `FROM node:26.12.1-alpine

ENV NODE_ENV=production \\
    OPTICORE_HMR_CHILD=1

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci && npm cache clean --force

COPY --chown=node:node . .

USER node

EXPOSE 4200

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \\
  CMD wget -qO- http://127.0.0.1:4200/health || exit 1

CMD ["node", "--import", "tsx", "server.ts"]`;

const dockerignore = `node_modules
.git
logs
src/core/cache
config/env/.env
config/env/.env.docker
tests`;

const healthTs = `import { Request, Response } from "opticore-express";
import { IWebServerConfig } from "opticore-webapp";

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    preMiddlewares: [
        {
            path: "/health",
            handler: (req: Request, res: Response): void => {
                res.json({ status: "ok" });
            },
        },
    ],
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
};`;

const envDocker = `APP_HOST=0.0.0.0
APP_PORT=4200
PROTOCOL_TRANSFER=http
DEFAULT_LOCAL_LANG=en
LOCAL_FORMAT_TIME=en-US
CORS_OPTIONS="config/cors/corsOptions.yaml"

DATA_BASE_USER=bookshelf
DATA_BASE_PASSWORD=change-me
DATA_BASE_NAME=bookshelf
DATA_BASE_HOST=postgres
DATA_BASE_PORT=5432
DATABASE_URL=postgres://bookshelf:change-me@postgres:5432/bookshelf

JWT_ACCESS_SECRET=replace-with-a-random-secret-of-at-least-32-characters
JWT_ACCESS_EXPIRES_IN=15m

HMR_ENABLED=false
PROFILE_WEB_TOOL_BAR=false
PROFILE_CACHE_PATH=src/core/cache/profiler

LOG_ENVIRONMENT_FILE_ENABLED=true
LOG_ENVIRONMENT_CONSOLE_ENABLED=true`;

const compose = `services:
  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: bookshelf
      POSTGRES_PASSWORD: change-me
      POSTGRES_DB: bookshelf
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./database/migrations:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U bookshelf -d bookshelf"]
      interval: 5s
      timeout: 3s
      retries: 10

  api:
    build: .
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "4200:4200"
    volumes:
      - ./config/env/.env.docker:/app/config/env/.env:ro
      - api-logs:/app/logs
    restart: unless-stopped

volumes:
  pgdata:
  api-logs:`;

const commands = `docker compose up --build -d
docker compose ps
curl http://localhost:4200/health
curl http://localhost:4200/books
docker compose logs -f api`;

const checkpointOutput = `NAME                  SERVICE    STATUS
bookshelf-api-1       api        Up 40 seconds (healthy)
bookshelf-postgres-1  postgres   Up 46 seconds (healthy)

{"status":"ok"}`;

export const dockerRecipe: ModuleDocI18n = {
    en: {
        title: "Run in Docker",
        lede:
            "Ship the API as a container: a small Node 26 image that runs `server.ts` with tsx as the `node` user, " +
            "its configuration mounted as a file, and a Compose stack with PostgreSQL and health checks.",
        packages: ["opticore-webapp", "opticore-env-access", "opticore-postgres"],
        sections: [
            {
                id: "image",
                title: "The image",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Like `ecosystem.config.js`, the container runs the TypeScript entry point directly with `node --import tsx server.ts`: there is no build step. " +
                            "The image uses the Node version of the project's `.nvmrc` (26.12.1) and drops root privileges with the `node` user that the official image provides.",
                    },
                    { kind: "code", tabs: ["Dockerfile", ".dockerignore"], codes: [dockerfile, dockerignore], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`OPTICORE_HMR_CHILD=1` — the template's `webServerOptions` provider always passes `hotReload` options, which would start the hot reload supervisor inside the container; this variable tells the web app it is already the supervised process (pm2 sets it too).",
                            "`npm ci` keeps the dev dependencies: `tsx` is a devDependency of the template. To use `npm ci --omit=dev`, move `tsx` to `dependencies` first.",
                            "`COPY --chown=node:node` lets the app write `logs/` and the profiler cache as the `node` user.",
                            "`.dockerignore` keeps the local `.env` files, logs and caches out of the image: no secret is baked in.",
                        ],
                    },
                ],
            },
            {
                id: "health",
                title: "A health route",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The `HEALTHCHECK` calls `/health`. A pre-middleware with a `path` is mounted with `app.use(\"/health\", handler)` before the routes, so it answers without touching the database.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [healthTs] },
                ],
            },
            {
                id: "configuration",
                title: "Configuration: mount the .env file",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`getEnvironmentValue()` reads the **content of `config/env/.env`**, not `process.env`: variables passed with `docker run -e` or the `environment:` block of Compose do not reach " +
                            "`APP_PORT`, `DATA_BASE_*`... Write a dedicated file and mount it at `/app/config/env/.env`. Only the variables the framework reads from the process itself " +
                            "(`NODE_ENV`, `OPTICORE_HMR_CHILD`) belong in the image or in `environment:`.",
                    },
                    { kind: "code", tabs: ["config/env/.env.docker"], codes: [envDocker], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`APP_HOST=0.0.0.0` — inside a container, listening on `localhost` would not be reachable from the host.",
                            "`DATA_BASE_HOST=postgres` — the name of the Compose service.",
                            "`HMR_ENABLED=false` and `PROFILE_WEB_TOOL_BAR=false` — no file watching, no debug toolbar.",
                        ],
                    },
                ],
            },
            {
                id: "compose",
                title: "Compose with PostgreSQL",
                blocks: [
                    { kind: "code", tabs: ["docker-compose.yml"], codes: [compose], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "The `.sql` files of `database/migrations` (the tutorial's `001_create_books.sql`, `002_create_users.sql`) run once, when the database volume is created.",
                            "`depends_on ... service_healthy` starts the API only when PostgreSQL accepts connections.",
                            "The `api-logs` volume keeps `logs/app.log` across restarts.",
                        ],
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell", "output"], codes: [commands, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Both services become `healthy`, `/health` answers `{\"status\":\"ok\"}` and `/books` answers from PostgreSQL. " +
                            "In production, keep the secrets out of the repository (Docker secrets or your platform's secret store, mounted as the `.env` file). Going further: `/docs/modules/webapp` (production with pm2) and `/docs/modules/environment`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Lancer dans Docker",
        lede:
            "Livrer l'API en conteneur : une petite image Node 26 qui exécute `server.ts` avec tsx sous l'utilisateur `node`, " +
            "sa configuration montée comme un fichier, et une stack Compose avec PostgreSQL et des health checks.",
        packages: ["opticore-webapp", "opticore-env-access", "opticore-postgres"],
        sections: [
            {
                id: "image",
                title: "L'image",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Comme `ecosystem.config.js`, le conteneur exécute directement le point d'entrée TypeScript avec `node --import tsx server.ts` : il n'y a pas d'étape de build. " +
                            "L'image utilise la version de Node du `.nvmrc` du projet (26.12.1) et abandonne les droits root grâce à l'utilisateur `node` fourni par l'image officielle.",
                    },
                    { kind: "code", tabs: ["Dockerfile", ".dockerignore"], codes: [dockerfile, dockerignore], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`OPTICORE_HMR_CHILD=1` — le provider `webServerOptions` du template passe toujours des options `hotReload`, ce qui démarrerait le superviseur de rechargement à chaud dans le conteneur ; cette variable indique à l'application web qu'elle est déjà le processus supervisé (pm2 la définit aussi).",
                            "`npm ci` garde les dépendances de développement : `tsx` est une devDependency du template. Pour utiliser `npm ci --omit=dev`, déplacez d'abord `tsx` dans `dependencies`.",
                            "`COPY --chown=node:node` permet à l'application d'écrire `logs/` et le cache du profiler sous l'utilisateur `node`.",
                            "`.dockerignore` garde les fichiers `.env` locaux, les logs et les caches hors de l'image : aucun secret n'y est figé.",
                        ],
                    },
                ],
            },
            {
                id: "health",
                title: "Une route de santé",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le `HEALTHCHECK` appelle `/health`. Un pre-middleware avec un `path` est monté par `app.use(\"/health\", handler)` avant les routes : il répond sans toucher à la base.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [healthTs] },
                ],
            },
            {
                id: "configuration",
                title: "Configuration : monter le fichier .env",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`getEnvironmentValue()` lit le **contenu de `config/env/.env`**, pas `process.env` : les variables passées avec `docker run -e` ou le bloc `environment:` de Compose n'atteignent pas " +
                            "`APP_PORT`, `DATA_BASE_*`... Écrivez un fichier dédié et montez-le sur `/app/config/env/.env`. Seules les variables que le framework lit dans le processus lui-même " +
                            "(`NODE_ENV`, `OPTICORE_HMR_CHILD`) ont leur place dans l'image ou dans `environment:`.",
                    },
                    { kind: "code", tabs: ["config/env/.env.docker"], codes: [envDocker], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`APP_HOST=0.0.0.0` — dans un conteneur, écouter sur `localhost` ne serait pas joignable depuis l'hôte.",
                            "`DATA_BASE_HOST=postgres` — le nom du service Compose.",
                            "`HMR_ENABLED=false` et `PROFILE_WEB_TOOL_BAR=false` — pas de surveillance de fichiers, pas de barre de debug.",
                        ],
                    },
                ],
            },
            {
                id: "compose",
                title: "Compose avec PostgreSQL",
                blocks: [
                    { kind: "code", tabs: ["docker-compose.yml"], codes: [compose], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "Les fichiers `.sql` de `database/migrations` (les `001_create_books.sql` et `002_create_users.sql` du tutoriel) s'exécutent une fois, à la création du volume de la base.",
                            "`depends_on ... service_healthy` ne démarre l'API que lorsque PostgreSQL accepte les connexions.",
                            "Le volume `api-logs` conserve `logs/app.log` entre deux redémarrages.",
                        ],
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell", "sortie"], codes: [commands, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Les deux services passent `healthy`, `/health` répond `{\"status\":\"ok\"}` et `/books` répond depuis PostgreSQL. " +
                            "En production, gardez les secrets hors du dépôt (secrets Docker ou coffre de votre plateforme, montés comme fichier `.env`). Pour aller plus loin : `/docs/modules/webapp` (production avec pm2) et `/docs/modules/environment`.",
                    },
                ],
            },
        ],
    },
};
