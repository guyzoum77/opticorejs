import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-process-manager`;

const cli = `npx app-manager
# Dashboard access token: 3f9c...e21a
# Dashboard listening on http://127.0.0.1:3000`;

const programmatic = `import { AppManager, DashboardServer, ResourceMonitor } from "opticore-process-manager";

const manager = new AppManager();
const monitor = new ResourceMonitor(manager);
const dashboard = new DashboardServer(manager, monitor, 3000, {
    scriptRoot: process.cwd(),   // scripts must live inside this folder
    maxInstances: 4,
});

manager.on("log", (l) => console.log(\`[\${l.app}] \${l.level} \${l.message}\`));
manager.on("app:started", (app) => console.log("started", app.name));

monitor.startMonitoring(5000);
dashboard.start(() => console.log("token:", dashboard.getToken()));

// two instances: api-0 and api-1
await manager.startApp("api", "./dist/server.js", {
    instances: 2,
    env: { NODE_ENV: "production" },
});

process.on("SIGTERM", async () => {
    await manager.stopApp("api");
    monitor.stopMonitoring();
    dashboard.stop();
});`;

const lifecycle = `await manager.restartApp("api");
await manager.stopApp("api");                 // resolves true when stopped

manager.hasApp("api");                        // boolean
manager.getAllApps();                         // every managed application
manager.getLogs("api", 50);                   // last 50 log lines (stdout → INFO, stderr → ERROR)
manager.getStats();                           // global stats

monitor.getMetricsHistory("api", 30);         // CPU / memory points (60 kept at most)
monitor.getSystemInfo();                      // host information`;

const rest = `TOKEN=3f9c...e21a

# list the applications
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3000/api/apps

# start a new application (2 instances)
curl -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \\
     -d '{"name":"worker","script":"dist/worker.js","instances":2}' \\
     http://127.0.0.1:3000/api/apps

# lifecycle
curl -X POST -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3000/api/apps/worker/restart
curl -X POST -H "Authorization: Bearer $TOKEN" http://127.0.0.1:3000/api/apps/worker/stop

# logs, metrics and host information
curl -H "x-opticore-token: $TOKEN" "http://127.0.0.1:3000/api/apps/worker/logs?lines=100"
curl -H "x-opticore-token: $TOKEN" "http://127.0.0.1:3000/api/apps/worker/metrics?points=30"
curl -H "x-opticore-token: $TOKEN" http://127.0.0.1:3000/api/system`;

const socket = `import { io } from "socket.io-client";

const socket = io("http://127.0.0.1:3000", { auth: { token: process.env.PM_TOKEN } });

socket.on("apps:update", (apps) => renderApps(apps));
socket.on("log:new", (line) => appendLog(line));
socket.on("metrics:update", (metrics) => updateCharts(metrics));
socket.on("system:info", (info) => renderHost(info));`;

export const processManagerDoc: ModuleDocI18n = {
    en: {
        title: "Process manager",
        lede:
            "`opticore-process-manager` starts, stops and monitors Node.js applications from code, from a REST API or in real time through Socket.IO. " +
            "It forks each script into one or more instances, captures their logs and samples CPU and memory.",
        packages: ["opticore-process-manager"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "callout",
                        title: "Experimental.",
                        text:
                            "This package is young. The dashboard page served on `GET /` is not shipped yet (it is empty): use the REST API and the Socket.IO events. " +
                            "The `autoRestart` and `maxMemory` options are accepted but **not applied yet** — crashed processes are not restarted automatically. Do not use it as a production supervisor for now.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`AppManager` — starts scripts with `fork()`, one or several instances, and emits lifecycle events.",
                            "`ResourceMonitor` — samples CPU / memory of every process and keeps a short history.",
                            "`DashboardServer` — REST API + Socket.IO, protected by a token, listening on `127.0.0.1` by default.",
                            "`app-manager` — a CLI that wires the three together.",
                        ],
                    },
                ],
            },
            {
                id: "cli",
                title: "Quick start with the CLI",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`app-manager` starts an empty manager, the monitoring (every 5 seconds), the dashboard server on `127.0.0.1:3000` and prints a status table in the terminal every 10 seconds. " +
                            "SIGINT and SIGTERM stop everything cleanly.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cli], lang: "sh" },
                    { kind: "p", text: "Copy the printed token: every API call needs it." },
                ],
            },
            {
                id: "programmatic",
                title: "Programmatic usage",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Use case: a small deployment script that runs your API in two instances and a background worker, and streams their logs into your own logger.",
                    },
                    { kind: "code", tabs: ["supervisor.ts", "lifecycle.ts"], codes: [programmatic, lifecycle] },
                    {
                        kind: "list",
                        items: [
                            "`startApp(name, script, options?)` — options: `instances`, `env`, `watch` (restarts when the script file changes), `autoRestart`, `maxMemory`. With several instances, processes are named `name-0`, `name-1`...",
                            "Events: `app:started`, `app:stopped`, `app:restarted`, `process:started`, `process:stopped`, `log`, `metrics:update`, `system:metrics`.",
                            "`ResourceMonitor.startMonitoring(interval = 5000)` / `stopMonitoring()`.",
                            "`DEFAULT_CONFIG` exposes the defaults: port 3000, metrics every 5000 ms, 1000 log lines, 60 metric points, 1 instance.",
                        ],
                    },
                ],
            },
            {
                id: "rest-api",
                title: "REST API",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Every route requires `Authorization: Bearer <token>` or the `x-opticore-token` header. The token is 256 random bits generated at startup " +
                            "(`dashboard.getToken()`), or the value you pass in the `token` option.",
                    },
                    { kind: "code", tabs: ["curl"], codes: [rest], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`GET /api/apps`, `GET /api/apps/:name/logs?lines=`, `GET /api/apps/:name/metrics?points=`, `GET /api/system`.",
                            "`POST /api/apps` with `{ name, script, instances?, maxMemory?, autoRestart?, watch?, env? }` — returns 409 if the name is taken.",
                            "`POST /api/apps/:name/start`, `/stop`, `/restart`.",
                        ],
                    },
                ],
            },
            {
                id: "realtime",
                title: "Real-time events (Socket.IO)",
                blocks: [
                    {
                        kind: "p",
                        text: "Build your own dashboard by subscribing to the Socket.IO events. Authentication goes through `handshake.auth.token`:",
                    },
                    { kind: "code", tabs: ["dashboard.client.ts"], codes: [socket] },
                ],
            },
            {
                id: "security",
                title: "Security",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Listens on `127.0.0.1` by default (`host` option); `allowedHosts` lists the extra Host / Origin values accepted (protection against DNS rebinding).",
                            "`POST /api/apps` only accepts a script file located inside `scriptRoot`, an application name matching `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`, a body under 16 KB and at most `maxInstances` (16) instances.",
                            "Dangerous environment variables such as `NODE_OPTIONS` or `LD_PRELOAD` are rejected.",
                            "`token: false` disables authentication — only do this on an isolated machine.",
                        ],
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Gestionnaire de processus",
        lede:
            "`opticore-process-manager` démarre, arrête et surveille des applications Node.js depuis le code, via une API REST ou en temps réel avec Socket.IO. " +
            "Il lance chaque script en une ou plusieurs instances, capture leurs logs et mesure le CPU et la mémoire.",
        packages: ["opticore-process-manager"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "callout",
                        title: "Expérimental.",
                        text:
                            "Ce package est jeune. La page de tableau de bord servie sur `GET /` n'est pas encore livrée (elle est vide) : utilisez l'API REST et les événements Socket.IO. " +
                            "Les options `autoRestart` et `maxMemory` sont acceptées mais **pas encore appliquées** — un processus qui plante n'est pas relancé automatiquement. Ne l'utilisez pas encore comme superviseur de production.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`AppManager` — lance des scripts avec `fork()`, en une ou plusieurs instances, et émet des événements de cycle de vie.",
                            "`ResourceMonitor` — mesure le CPU / la mémoire de chaque processus et garde un court historique.",
                            "`DashboardServer` — API REST + Socket.IO, protégée par un token, en écoute sur `127.0.0.1` par défaut.",
                            "`app-manager` — une CLI qui assemble les trois.",
                        ],
                    },
                ],
            },
            {
                id: "cli",
                title: "Démarrage rapide avec la CLI",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`app-manager` démarre un gestionnaire vide, la surveillance (toutes les 5 secondes), le serveur de tableau de bord sur `127.0.0.1:3000` et affiche un tableau d'état dans le terminal toutes les 10 secondes. " +
                            "SIGINT et SIGTERM arrêtent tout proprement.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cli], lang: "sh" },
                    { kind: "p", text: "Copiez le token affiché : chaque appel à l'API en a besoin." },
                ],
            },
            {
                id: "programmatic",
                title: "Utilisation programmatique",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Cas d'usage : un petit script de déploiement qui lance votre API en deux instances et un worker de fond, et renvoie leurs logs vers votre propre logger.",
                    },
                    { kind: "code", tabs: ["supervisor.ts", "lifecycle.ts"], codes: [programmatic, lifecycle] },
                    {
                        kind: "list",
                        items: [
                            "`startApp(name, script, options?)` — options : `instances`, `env`, `watch` (relance quand le fichier du script change), `autoRestart`, `maxMemory`. Avec plusieurs instances, les processus s'appellent `name-0`, `name-1`...",
                            "Événements : `app:started`, `app:stopped`, `app:restarted`, `process:started`, `process:stopped`, `log`, `metrics:update`, `system:metrics`.",
                            "`ResourceMonitor.startMonitoring(interval = 5000)` / `stopMonitoring()`.",
                            "`DEFAULT_CONFIG` expose les valeurs par défaut : port 3000, métriques toutes les 5000 ms, 1000 lignes de logs, 60 points de métriques, 1 instance.",
                        ],
                    },
                ],
            },
            {
                id: "rest-api",
                title: "API REST",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chaque route exige `Authorization: Bearer <token>` ou l'en-tête `x-opticore-token`. Le token fait 256 bits aléatoires générés au démarrage " +
                            "(`dashboard.getToken()`), ou vaut ce que vous passez dans l'option `token`.",
                    },
                    { kind: "code", tabs: ["curl"], codes: [rest], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "`GET /api/apps`, `GET /api/apps/:name/logs?lines=`, `GET /api/apps/:name/metrics?points=`, `GET /api/system`.",
                            "`POST /api/apps` avec `{ name, script, instances?, maxMemory?, autoRestart?, watch?, env? }` — renvoie 409 si le nom est déjà pris.",
                            "`POST /api/apps/:name/start`, `/stop`, `/restart`.",
                        ],
                    },
                ],
            },
            {
                id: "realtime",
                title: "Événements temps réel (Socket.IO)",
                blocks: [
                    {
                        kind: "p",
                        text: "Construisez votre propre tableau de bord en vous abonnant aux événements Socket.IO. L'authentification passe par `handshake.auth.token` :",
                    },
                    { kind: "code", tabs: ["dashboard.client.ts"], codes: [socket] },
                ],
            },
            {
                id: "security",
                title: "Sécurité",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "Écoute sur `127.0.0.1` par défaut (option `host`) ; `allowedHosts` liste les valeurs Host / Origin supplémentaires acceptées (protection contre le DNS rebinding).",
                            "`POST /api/apps` n'accepte qu'un fichier de script situé dans `scriptRoot`, un nom d'application conforme à `^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$`, un corps de moins de 16 Ko et au plus `maxInstances` (16) instances.",
                            "Les variables d'environnement dangereuses comme `NODE_OPTIONS` ou `LD_PRELOAD` sont refusées.",
                            "`token: false` désactive l'authentification — à réserver à une machine isolée.",
                        ],
                    },
                ],
            },
        ],
    },
};
