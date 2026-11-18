import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const envProd = `APP_HOST=0.0.0.0
APP_PORT=4200

DATA_BASE_USER=bookshelf
DATA_BASE_PASSWORD=<production password>
DATA_BASE_NAME=bookshelf
DATA_BASE_HOST=db.internal
DATA_BASE_PORT=5432

JWT_ACCESS_SECRET=<a new 64-character random secret>
JWT_ACCESS_EXPIRES_IN=15m

HMR_ENABLED=false
PROFILE_WEB_TOOL_BAR=false

LOG_ENVIRONMENT=production
LOG_ENVIRONMENT_FILE_ENABLED=true
LOG_ENVIRONMENT_FILE_ROTATE=true
LOG_ENVIRONMENT_FILE_MAX_SIZE=10
LOG_ENVIRONMENT_CONSOLE_ENABLED=false`;

const envProdFr = `APP_HOST=0.0.0.0
APP_PORT=4200

DATA_BASE_USER=bookshelf
DATA_BASE_PASSWORD=<mot de passe de production>
DATA_BASE_NAME=bookshelf
DATA_BASE_HOST=db.internal
DATA_BASE_PORT=5432

JWT_ACCESS_SECRET=<un nouveau secret aléatoire de 64 caractères>
JWT_ACCESS_EXPIRES_IN=15m

HMR_ENABLED=false
PROFILE_WEB_TOOL_BAR=false

LOG_ENVIRONMENT=production
LOG_ENVIRONMENT_FILE_ENABLED=true
LOG_ENVIRONMENT_FILE_ROTATE=true
LOG_ENVIRONMENT_FILE_MAX_SIZE=10
LOG_ENVIRONMENT_CONSOLE_ENABLED=false`;

const cleanup = `rm -r src/features/users-test
rm -r tests/unit/users-test
rm tests/integration/http/users.http.test.ts`;

const registerRouter = `import { OpticoreRegisterRouter, TFeatureRoutes } from "opticore-router";
import { BooksRouter } from "../../features/books/infrastructure/routes/books.router";
import { AuthRouter } from "../../features/auth/routes/auth.router";

export const registerRouter: (extraRoutes?: TFeatureRoutes[]) => TFeatureRoutes[] = (extraRoutes = []): TFeatureRoutes[] => {
    return new OpticoreRegisterRouter().registered([
        ...extraRoutes,
        BooksRouter,
        AuthRouter,
    ]);
};`;

const verify = `npm run lint
npm test`;

const migrations = `psql "$DATABASE_URL" -f database/migrations/001_create_books.sql
psql "$DATABASE_URL" -f database/migrations/002_create_users.sql`;

const ecosystem = `const app = {
    script: "server.ts",
    interpreter: "node",
    node_args: "--import tsx",
    exec_mode: "cluster",
    instance_var: "INSTANCE_ID",
    autorestart: true,
    watch: false,
    ignore_watch: ["node_modules", "logs", "src/core/cache"],
    max_memory_restart: "1G",
    merge_logs: true,
    output: "./logs/access.log",
    error: "./logs/error.log",
};

const env = { OPTICORE_HMR_CHILD: "1" };

module.exports = {
    apps: [
        { ...app, name: "prod", instances: 2, env: { ...env, NODE_ENV: "production" } },
        { ...app, name: "dev", instances: 1, env: { ...env, NODE_ENV: "development" } },
    ],
};`;

const deploy = `npm install --global pm2
npm ci
npm run deploy:prod`;

const operate = `pm2 status
pm2 logs prod
pm2 reload prod
pm2 save
pm2 startup`;

const checkpoint = `pm2 status
curl -i http://<your-server>:4200/books`;

const checkpointFr = `pm2 status
curl -i http://<votre-serveur>:4200/books`;

export const productionStep: ModuleDocI18n = {
    en: {
        title: "Go to production",
        lede:
            "The Bookshelf API is complete and tested. This last step turns the development project into a production service: production " +
            "configuration, removal of the sample code, a final check, the migrations on the server and a deployment supervised by pm2.",
        packages: ["opticore-webapp", "opticore-logger", "opticore-profiler"],
        sections: [
            {
                id: "configuration",
                title: "Production configuration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "On the server, `config/env/.env` holds the production values. Start from the development file and change at least these keys:",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envProd], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`APP_HOST=0.0.0.0` listens on every interface of the machine or container; `APP_HOST` and `APP_PORT` must not be empty, or the server stops at startup.",
                            "`HMR_ENABLED=false` — no file watching in production; pm2 supervises the process instead.",
                            "`PROFILE_WEB_TOOL_BAR=false` — the web debug toolbar is a development tool. It also refuses to start when `NODE_ENV` is `production`.",
                            "`LOG_ENVIRONMENT_*` — logs go to rotating files instead of the console. `LOG_REQUEST_CONTENT` is ignored in production: request bodies are never logged.",
                            "`JWT_ACCESS_SECRET` — a new secret, different from the development one. Changing it invalidates every token already issued.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Keep secrets out of Git.",
                        text:
                            "The production `.env` is created on the server (or injected by your deployment tool), never committed. `NODE_ENV` is not set in the file: pm2 sets it.",
                    },
                ],
            },
            {
                id: "cleanup",
                title: "Remove the sample feature",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The template's `users-test` feature was only a demonstration. Delete it with its tests, then remove `UsersTestRouter` from the router registration:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cleanup], lang: "sh" },
                    { kind: "code", tabs: ["src/app/router/register.router.ts"], codes: [registerRouter] },
                    {
                        kind: "p",
                        text: "Then check the code style and run the whole test suite one last time:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [verify], lang: "sh" },
                ],
            },
            {
                id: "database",
                title: "Apply the migrations",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The production database starts empty. Run both migrations, in order, against it (`DATABASE_URL` pointing to the production server):",
                    },
                    { kind: "code", tabs: ["shell"], codes: [migrations], lang: "sh" },
                ],
            },
            {
                id: "pm2",
                title: "Deploy with pm2",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The project ships an `ecosystem.config.js`. Its `prod` application runs `server.ts` with the tsx loader — no build step — in **cluster mode** " +
                            "with two instances, restarts a crashed worker, restarts a worker above 1 GB of memory, and writes its logs to `logs/`:",
                    },
                    { kind: "code", tabs: ["ecosystem.config.js"], codes: [ecosystem] },
                    {
                        kind: "callout",
                        title: "Why OPTICORE_HMR_CHILD=1?",
                        text:
                            "It tells opticore-webapp that it already runs as a supervised child, so its own hot reload supervisor never starts under pm2, even if hot reload options are set.",
                    },
                    { kind: "p", text: "Install pm2 on the server, install the dependencies exactly as locked, and start the `prod` application:" },
                    { kind: "code", tabs: ["shell"], codes: [deploy], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Day-to-day operations use pm2 directly: `pm2 reload prod` restarts the workers one by one without downtime after a new release, " +
                            "`pm2 save` and `pm2 startup` bring the application back after a reboot:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [operate], lang: "sh" },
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
                            "`pm2 status` lists two `prod` instances, both `online`;",
                            "`GET /books` answers `200` with the books of the production database;",
                            "`logs/` receives the application and request logs, and the home page no longer shows the debug toolbar.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Congratulations — the Bookshelf API is in production. To go further, the guides cover what we only touched here: caching responses " +
                            "with `opticore-cache`, putting several services behind the API Gateway, social login with OAuth, and the full API reference of every package.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Passer en production",
        lede:
            "L'API Bookshelf est complète et testée. Cette dernière étape transforme le projet de développement en service de production : configuration " +
            "de production, suppression du code d'exemple, vérification finale, migrations sur le serveur et déploiement supervisé par pm2.",
        packages: ["opticore-webapp", "opticore-logger", "opticore-profiler"],
        sections: [
            {
                id: "configuration",
                title: "Configuration de production",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Sur le serveur, `config/env/.env` contient les valeurs de production. Partez du fichier de développement et changez au moins ces clés :",
                    },
                    { kind: "code", tabs: ["config/env/.env"], codes: [envProdFr], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`APP_HOST=0.0.0.0` écoute sur toutes les interfaces de la machine ou du conteneur ; `APP_HOST` et `APP_PORT` ne doivent pas être vides, sinon le serveur s'arrête au démarrage.",
                            "`HMR_ENABLED=false` — pas de surveillance de fichiers en production ; c'est pm2 qui supervise le processus.",
                            "`PROFILE_WEB_TOOL_BAR=false` — la barre de debug web est un outil de développement. Elle refuse d'ailleurs de démarrer quand `NODE_ENV` vaut `production`.",
                            "`LOG_ENVIRONMENT_*` — les logs partent dans des fichiers avec rotation au lieu de la console. `LOG_REQUEST_CONTENT` est ignoré en production : le contenu des requêtes n'est jamais journalisé.",
                            "`JWT_ACCESS_SECRET` — un nouveau secret, différent de celui de développement. Le changer invalide tous les jetons déjà émis.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Gardez les secrets hors de Git.",
                        text:
                            "Le `.env` de production est créé sur le serveur (ou injecté par votre outil de déploiement), jamais commité. `NODE_ENV` n'est pas dans le fichier : c'est pm2 qui le définit.",
                    },
                ],
            },
            {
                id: "cleanup",
                title: "Supprimer la feature d'exemple",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La feature `users-test` du template n'était qu'une démonstration. Supprimez-la avec ses tests, puis retirez `UsersTestRouter` de l'enregistrement des routeurs :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cleanup], lang: "sh" },
                    { kind: "code", tabs: ["src/app/router/register.router.ts"], codes: [registerRouter] },
                    {
                        kind: "p",
                        text: "Vérifiez ensuite le style du code et lancez une dernière fois toute la suite de tests :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [verify], lang: "sh" },
                ],
            },
            {
                id: "database",
                title: "Appliquer les migrations",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La base de production démarre vide. Exécutez les deux migrations, dans l'ordre (`DATABASE_URL` pointant vers le serveur de production) :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [migrations], lang: "sh" },
                ],
            },
            {
                id: "pm2",
                title: "Déployer avec pm2",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le projet fournit un `ecosystem.config.js`. Son application `prod` exécute `server.ts` avec le loader tsx — sans étape de build — en **mode cluster** " +
                            "avec deux instances, relance un worker qui plante, redémarre un worker qui dépasse 1 Go de mémoire, et écrit ses logs dans `logs/` :",
                    },
                    { kind: "code", tabs: ["ecosystem.config.js"], codes: [ecosystem] },
                    {
                        kind: "callout",
                        title: "Pourquoi OPTICORE_HMR_CHILD=1 ?",
                        text:
                            "Cette variable indique à opticore-webapp qu'il tourne déjà comme enfant supervisé : son propre superviseur de rechargement à chaud ne démarre donc jamais sous pm2, même si des options de hot reload sont définies.",
                    },
                    { kind: "p", text: "Installez pm2 sur le serveur, installez les dépendances exactement comme verrouillées, puis démarrez l'application `prod` :" },
                    { kind: "code", tabs: ["shell"], codes: [deploy], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Au quotidien, on utilise pm2 directement : `pm2 reload prod` redémarre les workers un par un, sans interruption, après une nouvelle version ; " +
                            "`pm2 save` et `pm2 startup` relancent l'application après un redémarrage de la machine :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [operate], lang: "sh" },
                ],
            },
            {
                id: "checkpoint",
                title: "Point d'étape",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [checkpointFr], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`pm2 status` liste deux instances `prod`, toutes deux `online` ;",
                            "`GET /books` répond `200` avec les livres de la base de production ;",
                            "`logs/` reçoit les logs de l'application et des requêtes, et la page d'accueil n'affiche plus la barre de debug.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Félicitations — l'API Bookshelf est en production. Pour aller plus loin, les guides détaillent ce que l'on n'a fait qu'effleurer ici : mettre des " +
                            "réponses en cache avec `opticore-cache`, placer plusieurs services derrière l'API Gateway, la connexion sociale OAuth, et la référence d'API complète de chaque package.",
                    },
                ],
            },
        ],
    },
};
