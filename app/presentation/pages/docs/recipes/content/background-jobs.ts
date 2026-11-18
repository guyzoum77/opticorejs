import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install node-cron@3
npm install --save-dev @types/node-cron@3`;

const migration = `CREATE TABLE outbox (
    id uuid PRIMARY KEY,
    recipient text NOT NULL,
    subject text NOT NULL,
    body text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    sent_at timestamptz
);`;

const stats = `import { IIntervalDefinition } from "opticore-webapp";
import { sql } from "../../core/database/postgres";

export const bookStats: { total: number; refreshedAt: Date | null } = { total: 0, refreshedAt: null };

export const bookStatsInterval: IIntervalDefinition = {
    name: "book-stats",
    everyMs: 5 * 60_000,
    enabledBy: "BOOK_STATS_ENABLED",
    run: async () => {
        const [row] = await sql<{ total: number }[]>\`select count(*)::int as total from books\`;
        bookStats.total = row.total;
        bookStats.refreshedAt = new Date();
    },
};`;

const scheduler = `import cron, { ScheduledTask } from "node-cron";
import { IJobScheduler } from "opticore-webapp";

export interface ICronJob {
    name: string;
    expression: string;
    run: () => Promise<unknown>;
}

export class CronScheduler implements IJobScheduler<ICronJob> {
    private readonly tasks: ScheduledTask[] = [];

    constructor(private readonly timezone: string = "Europe/Paris") {}

    register(job: ICronJob): void {
        const task: ScheduledTask = cron.schedule(
            job.expression,
            () => {
                job.run().catch((error: unknown) => console.error(\`[cron:\${job.name}] failed:\`, error));
            },
            { scheduled: false, name: job.name, timezone: this.timezone }
        );
        this.tasks.push(task);
    }

    start(): void {
        this.tasks.forEach((task) => task.start());
    }

    stop(): void {
        this.tasks.forEach((task) => task.stop());
    }
}`;

const jobs = `import { LoggerCore } from "opticore-logger";
import { sql } from "../../core/database/postgres";
import { ICronJob } from "./cron.scheduler";

const logger: LoggerCore = new LoggerCore();

export const nightlyJobs: ICronJob[] = [
    {
        name: "availability-report",
        expression: "0 2 * * *",
        run: async () => {
            const [row] = await sql<{ total: number; available: number }[]>\`
                select count(*)::int as total, count(*) filter (where available)::int as available from books
            \`;
            logger.info({ title: "Nightly report", message: \`\${row.available} of \${row.total} books available\` });
        },
    },
    {
        name: "outbox-cleanup",
        expression: "30 2 * * *",
        run: async () => {
            await sql\`delete from outbox where sent_at < now() - interval '30 days'\`;
        },
    },
];`;

const mailer = `import { LoggerCore } from "opticore-logger";

const logger: LoggerCore = new LoggerCore();

export const mailer = {
    async send(to: string, subject: string, body: string): Promise<void> {
        logger.info({ title: "Mail", message: \`to \${to}: \${subject} (\${body.length} characters)\` });
    },
};`;

const worker = `import { setTimeout as sleep } from "node:timers/promises";
import { IWorkerDefinition } from "opticore-webapp";
import { sql } from "../../core/database/postgres";
import { mailer } from "../../helpers/services/mailer";

interface OutboxRow {
    id: string;
    recipient: string;
    subject: string;
    body: string;
}

let running: boolean = false;
let loop: Promise<void> | undefined;

const drain = async (): Promise<void> => {
    while (running) {
        const rows = await sql<OutboxRow[]>\`
            select id, recipient, subject, body from outbox where sent_at is null order by created_at limit 20
        \`;
        for (const row of rows) {
            await mailer.send(row.recipient, row.subject, row.body);
            await sql\`update outbox set sent_at = now() where id = \${row.id}\`;
        }
        if (rows.length === 0) {
            await sleep(2_000);
        }
    }
};

export const outboxWorker: IWorkerDefinition = {
    name: "outbox-mailer",
    enabledBy: "OUTBOX_WORKER_ENABLED",
    start: (): void => {
        running = true;
        loop = drain().catch((error: unknown) => console.error("[outbox-mailer] stopped:", error));
    },
};

export const stopOutboxWorker = async (): Promise<void> => {
    running = false;
    await loop;
};`;

const appConfig = `import { defineScheduledJobs, envPath, IWebServerConfig } from "opticore-webapp";
import { getEnvironmentValue } from "opticore-env-access";
import { registerRouter } from "../../app/router/register.router";
import { dependenciesProvider } from "../../helpers/providers/dependencies.provider";
import { webServerOptions } from "../providers/webServerOptions.provider";
import { connectPostgres } from "../providers/database.provider";
import { bookStatsInterval } from "../jobs/bookStats.interval";
import { CronScheduler } from "../jobs/cron.scheduler";
import { nightlyJobs } from "../jobs/nightly.jobs";
import { outboxWorker, stopOutboxWorker } from "../jobs/outbox.worker";

getEnvironmentValue(envPath);

const scheduler: CronScheduler = new CronScheduler();

export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
    intervals: [bookStatsInterval],
    scheduledJobs: [defineScheduledJobs(scheduler, nightlyJobs, { name: "nightly", enabledBy: "SCHEDULER_ENABLED" })],
    workers: [outboxWorker],
    shutdown: [() => scheduler.stop(), stopOutboxWorker],
};`;

const runner = `import { IntervalRunner } from "opticore-webapp";
import { bookStatsInterval } from "./bookStats.interval";

export const bookStatsRunner: IntervalRunner = new IntervalRunner("book-stats", bookStatsInterval.run);

export const startBookStats = async (): Promise<void> => {
    await bookStatsRunner.run();
    bookStatsRunner.start(bookStatsInterval.everyMs);
};

export const stopBookStats = (): Promise<void> => bookStatsRunner.stop();`;

const envFlags = `SCHEDULER_ENABLED=false
OUTBOX_WORKER_ENABLED=false
BOOK_STATS_ENABLED=true`;

const checkpoint = `psql "$DATABASE_URL" -c "insert into outbox (id, recipient, subject, body) values (gen_random_uuid(), 'ada@example.com', 'Welcome', 'Hello Ada')"

psql "$DATABASE_URL" -c "select recipient, sent_at from outbox"

kill -TERM <pid of the server>`;

export const backgroundJobsRecipe: ModuleDocI18n = {
    en: {
        title: "Run background jobs",
        lede:
            "Run periodic tasks, cron jobs and queue consumers next to your API with the startup configuration of `opticore-webapp`: " +
            "they start after the routes, can be switched off per instance and stop cleanly with the server.",
        packages: ["opticore-webapp", "opticore-postgres", "opticore-logger"],
        sections: [
            {
                id: "three-kinds",
                title: "Three kinds of background work",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**`intervals`** — a task every N milliseconds on this instance (`{ name, everyMs, enabledBy?, run }`). Never two runs at once; a failed run is logged; the WebServer stops them on shutdown.",
                            "**`scheduledJobs`** — jobs at given times (cron), run by **your** scheduler: `defineScheduledJobs(scheduler, jobs, { name, enabledBy })` registers the jobs, then starts the scheduler.",
                            "**`workers`** — a long-running loop (queue consumer, outbox, retries): `{ name, enabledBy?, start(context) }`.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "They run only in the process that serves requests — never in the hot reload supervisor — after the routes, the database and the dependencies. " +
                            "`enabledBy: \"VAR\"` switches one off when `process.env.VAR === \"false\"` (unset or any other value keeps it on).",
                    },
                ],
            },
            {
                id: "interval",
                title: "A periodic task",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Refresh a small in-memory statistic every five minutes, using the shared PostgreSQL connection of the tutorial (`src/core/database/postgres.ts`):",
                    },
                    { kind: "code", tabs: ["src/bootstrap/jobs/bookStats.interval.ts"], codes: [stats] },
                    {
                        kind: "p",
                        text:
                            "Outside the startup configuration, the same runner is exported as `IntervalRunner`: `start(everyMs)`, `run()` and `stop()` (which waits for the run in progress). " +
                            "Its timer never keeps the process alive.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/jobs/bookStats.runner.ts"], codes: [runner] },
                ],
            },
            {
                id: "cron",
                title: "Cron jobs with your scheduler",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The framework does not ship a cron engine: it accepts any scheduler that implements `IJobScheduler<TJob>` (`register(job)` and `start()`). " +
                            "Here an adapter for `node-cron` 3 — its tasks are created stopped (`scheduled: false`) and started by `start()`:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "code",
                        tabs: ["src/bootstrap/jobs/cron.scheduler.ts", "src/bootstrap/jobs/nightly.jobs.ts"],
                        codes: [scheduler, jobs],
                    },
                ],
            },
            {
                id: "worker",
                title: "A worker: the outbox mailer",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A worker is started once and runs until shutdown. This one sends the e-mails a use case wrote to an `outbox` table, so that a slow mail provider " +
                            "never slows an HTTP request down:",
                    },
                    { kind: "code", tabs: ["database/migrations/004_create_outbox.sql"], codes: [migration], lang: "sh" },
                    {
                        kind: "code",
                        tabs: ["src/helpers/services/mailer.ts", "src/bootstrap/jobs/outbox.worker.ts"],
                        codes: [mailer, worker],
                    },
                    { kind: "p", text: "Replace `mailer.send()` with your mail provider's client." },
                ],
            },
            {
                id: "wire",
                title: "Wire everything and stop cleanly",
                blocks: [
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [appConfig] },
                    {
                        kind: "list",
                        items: [
                            "On SIGINT / SIGTERM the WebServer stops the intervals itself and runs the `shutdown` tasks: here the cron tasks stop and the worker finishes its batch.",
                            "Each shutdown step has at most 10 seconds; a failing task never keeps the process from exiting.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Several instances.",
                        text:
                            "With pm2 in cluster mode or several containers, every instance runs its intervals, workers and schedulers. Keep `intervals` for work that is safe to run everywhere; " +
                            "for jobs that must run once, deploy the web instances with the flags below and keep a single instance without them.",
                    },
                    { kind: "code", tabs: ["web instances .env"], codes: [envFlags], lang: "sh" },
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
                            "within two seconds the worker logs a `Mail` line `to ada@example.com: Welcome` and `sent_at` is filled;",
                            "at 02:00 (Europe/Paris) the log shows a `Nightly report` line such as `12 of 15 books available`;",
                            "with `OUTBOX_WORKER_ENABLED=false` the row stays unsent;",
                            "`kill -TERM` stops the scheduler and the worker, then the process exits.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Going further: the startup configuration is described in `/docs/modules/webapp` and `/api/opticore-webapp`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Exécuter des tâches de fond",
        lede:
            "Faire tourner des tâches périodiques, des tâches cron et des consommateurs de file à côté de votre API avec la configuration de démarrage d'`opticore-webapp` : " +
            "elles démarrent après les routes, peuvent être désactivées par instance et s'arrêtent proprement avec le serveur.",
        packages: ["opticore-webapp", "opticore-postgres", "opticore-logger"],
        sections: [
            {
                id: "three-kinds",
                title: "Trois sortes de travail en arrière-plan",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**`intervals`** — une tâche toutes les N millisecondes sur cette instance (`{ name, everyMs, enabledBy?, run }`). Jamais deux exécutions à la fois ; un échec est journalisé ; le WebServer les arrête à l'arrêt.",
                            "**`scheduledJobs`** — des tâches à heures fixes (cron), exécutées par **votre** ordonnanceur : `defineScheduledJobs(scheduler, jobs, { name, enabledBy })` enregistre les tâches, puis démarre l'ordonnanceur.",
                            "**`workers`** — une boucle de longue durée (consommateur de file, outbox, relances) : `{ name, enabledBy?, start(context) }`.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Elles ne tournent que dans le processus qui sert les requêtes — jamais dans le superviseur du rechargement à chaud — après les routes, la base de données et les dépendances. " +
                            "`enabledBy: \"VAR\"` en désactive une quand `process.env.VAR === \"false\"` (absente ou toute autre valeur la laisse active).",
                    },
                ],
            },
            {
                id: "interval",
                title: "Une tâche périodique",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Rafraîchir une petite statistique en mémoire toutes les cinq minutes, avec la connexion PostgreSQL partagée du tutoriel (`src/core/database/postgres.ts`) :",
                    },
                    { kind: "code", tabs: ["src/bootstrap/jobs/bookStats.interval.ts"], codes: [stats] },
                    {
                        kind: "p",
                        text:
                            "En dehors de la configuration de démarrage, le même exécuteur est exporté sous le nom `IntervalRunner` : `start(everyMs)`, `run()` et `stop()` (qui attend l'exécution en cours). " +
                            "Son timer ne maintient jamais le processus en vie.",
                    },
                    { kind: "code", tabs: ["src/bootstrap/jobs/bookStats.runner.ts"], codes: [runner] },
                ],
            },
            {
                id: "cron",
                title: "Des tâches cron avec votre ordonnanceur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le framework ne fournit pas de moteur cron : il accepte tout ordonnanceur qui implémente `IJobScheduler<TJob>` (`register(job)` et `start()`). " +
                            "Voici un adaptateur pour `node-cron` 3 — ses tâches sont créées arrêtées (`scheduled: false`) et démarrées par `start()` :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "code",
                        tabs: ["src/bootstrap/jobs/cron.scheduler.ts", "src/bootstrap/jobs/nightly.jobs.ts"],
                        codes: [scheduler, jobs],
                    },
                ],
            },
            {
                id: "worker",
                title: "Un worker : l'envoi des e-mails de l'outbox",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un worker est démarré une fois et tourne jusqu'à l'arrêt. Celui-ci envoie les e-mails qu'un cas d'usage a écrits dans une table `outbox`, pour qu'un fournisseur d'e-mails lent " +
                            "ne ralentisse jamais une requête HTTP :",
                    },
                    { kind: "code", tabs: ["database/migrations/004_create_outbox.sql"], codes: [migration], lang: "sh" },
                    {
                        kind: "code",
                        tabs: ["src/helpers/services/mailer.ts", "src/bootstrap/jobs/outbox.worker.ts"],
                        codes: [mailer, worker],
                    },
                    { kind: "p", text: "Remplacez `mailer.send()` par le client de votre fournisseur d'e-mails." },
                ],
            },
            {
                id: "wire",
                title: "Tout brancher et arrêter proprement",
                blocks: [
                    { kind: "code", tabs: ["src/bootstrap/config/app.config.ts"], codes: [appConfig] },
                    {
                        kind: "list",
                        items: [
                            "Sur SIGINT / SIGTERM, le WebServer arrête lui-même les intervalles et exécute les tâches `shutdown` : ici les tâches cron s'arrêtent et le worker termine son lot.",
                            "Chaque étape d'arrêt dispose d'au plus 10 secondes ; une tâche qui échoue n'empêche jamais le processus de se terminer.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Plusieurs instances.",
                        text:
                            "Avec pm2 en mode cluster ou plusieurs conteneurs, chaque instance exécute ses intervalles, workers et ordonnanceurs. Gardez les `intervals` pour le travail qu'on peut lancer partout ; " +
                            "pour les tâches qui ne doivent tourner qu'une fois, déployez les instances web avec les variables ci-dessous et gardez une seule instance sans elles.",
                    },
                    { kind: "code", tabs: [".env des instances web"], codes: [envFlags], lang: "sh" },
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
                            "en moins de deux secondes, le worker journalise une ligne `Mail` `to ada@example.com: Welcome` et `sent_at` est rempli ;",
                            "à 02:00 (Europe/Paris), le log affiche une ligne `Nightly report` du type `12 of 15 books available` ;",
                            "avec `OUTBOX_WORKER_ENABLED=false`, la ligne reste non envoyée ;",
                            "`kill -TERM` arrête l'ordonnanceur et le worker, puis le processus se termine.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Pour aller plus loin : la configuration de démarrage est décrite dans `/docs/modules/webapp` et `/api/opticore-webapp`.",
                    },
                ],
            },
        ],
    },
};
