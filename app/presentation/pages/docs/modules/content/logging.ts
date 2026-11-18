import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-logger opticore-server-logger`;

const basic = `import { LoggerCore } from "opticore-logger";

const logger = new LoggerCore();   // all levels, console + logs/app.log

logger.success({ title: "Database", message: "connected" });
logger.info({ title: "Server", message: "listening on 5506" });
logger.warn({ title: "Cache", message: "disk folder missing, using memory" });
logger.deprecation({ title: "GET /v1/users", message: "use /v2/users" });
logger.debug("payload received");   // ignored when environment === "production"`;

const productionConfig = `import { LoggerCore, logLevelsConstant } from "opticore-logger";

export const logger = new LoggerCore({
    // Only these levels are emitted
    logLevels: [logLevelsConstant.error, logLevelsConstant.warn, logLevelsConstant.info],
    transports: {
        file: { enabled: true, path: "./var/log/api.log", maxSizeMB: 10, rotate: true },
        console: { enabled: false },
        remote: { enabled: true, endpoint: "https://logs.example.com/ingest" },
    },
    environment: "production",
});`;

const errorLogging = `import { LoggerCore } from "opticore-logger";
import { HttpStatusCode } from "opticore-http-response";

const logger = new LoggerCore();

export async function chargeOrder(orderId: string) {
    try {
        await paymentGateway.charge(orderId);
    } catch (e: any) {
        logger.error({
            title: "Payment failed",
            message: e.message,
            errorType: e.name,
            stackTrace: e.stack,
            httpCodeValue: HttpStatusCode.INTERNAL_SERVER_ERROR,
        });
        throw e;
    }
}`;

const webServer = `import { express } from "opticore-express";
import { LoggerCore } from "opticore-logger";
import { envPath, IWebServerConfig } from "opticore-webapp";

export const appConfig: IWebServerConfig = {
    server: () => ({
        app: express(),
        environmentPath: envPath,
        localLanguage: "en",
        // the web server, the request logs and the error handler use this logger
        loggerConfig: new LoggerCore({
            transports: { file: { enabled: true, path: "logs/app.log", maxSizeMB: 20, rotate: true } },
        }),
    }),
    routers: [],
};`;

const sanitize = `import { sanitizeLogValue, redactSecrets, toLogString } from "opticore-logger";

redactSecrets("GET https://admin:pa55@db.local?token=abc Authorization: Bearer eyJhbGciOi...");
// URL credentials, the token and the bearer value are replaced by ***

sanitizeLogValue(untrustedInput, { keepNewlines: false, redactSecrets: true });
// newlines and control characters escaped, secrets masked

toLogString({ userId: 42, roles: ["admin"] });   // safe string for a log line`;

const serverLogger = `import { OpticoreLogger } from "opticore-server-logger";

const serverLogger = new OpticoreLogger({
    logLevels: ["SERVER", "OPTICORE"],
    transports: {
        file: { enabled: true, path: "logs/server.log", maxSizeMB: 10, rotate: true },
        console: { enabled: true },
        remote: { enabled: false, endpoint: "" },
    },
});

serverLogger.serverLog({
    timestamp: "",
    level: "SERVER",
    title: "HTTP",
    typeName: "listen",
    message: "Server running on port 5506",
});
// [SERVER] 2026-11-18 10:42:01 | HTTP | listen - Server running on port 5506

serverLogger.opticoreLog({ timestamp: "", level: "OPTICORE", title: "Kernel", typeName: "boot", message: "Modules loaded" });`;

export const loggingDoc: ModuleDocI18n = {
    en: {
        title: "Logging",
        lede:
            "`opticore-logger` is the application logger used by the whole ecosystem: levelled messages, file/console/remote transports, " +
            "file rotation and automatic secret redaction. `opticore-server-logger` is its sibling dedicated to the server and framework lifecycle.",
        packages: ["opticore-logger", "opticore-server-logger"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Almost every OptiCore package logs through `LoggerCore`, and the web app takes one in its `loggerConfig` option. " +
                            "Configure it once and your routes, database drivers and error handler all write to the same place.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                ],
            },
            {
                id: "basic-usage",
                title: "Basic usage",
                blocks: [
                    { kind: "code", tabs: ["logger.ts"], codes: [basic] },
                    {
                        kind: "list",
                        items: [
                            "`success({ title?, message? })`, `info({ title?, message? })` — normal flow.",
                            "`warn({ title?, message })` and `deprecation({ title?, message })` — things that will need attention.",
                            "`error({ message, title?, errorType?, stackTrace?, httpCodeValue? })` — failures, with the stack and the HTTP status.",
                            "`debug(message)` — skipped when the environment is `production`.",
                        ],
                    },
                ],
            },
            {
                id: "configuration",
                title: "Configuration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`new LoggerCore(config?)` takes a `Partial<ILoggerConfig>`, merged transport by transport with the defaults: all levels, console on, " +
                            "file on (`logs/app.log`, 5 MB, rotation), remote off.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`logLevels` — filter of emitted levels (`INFO`, `WARN`, `ERROR`, `DEBUG`, `SUCCESS`, `DEPRECATION`, exposed by `logLevelsConstant`).",
                            "`transports.file` — `{ enabled, path, maxSizeMB?, rotate? }`; when the file reaches `maxSizeMB` it is archived as `app-<timestamp>.log`.",
                            "`transports.console` — `{ enabled }`, coloured output.",
                            "`transports.remote` — `{ enabled, endpoint }`; each entry is POSTed as `{ message }` (5 s timeout, no redirects, errors swallowed). Defaults to `LOG_ENVIRONMENT_REMOTE_ENDPOINT`.",
                            "`environment` — defaults to `LOG_ENVIRONMENT`, then `NODE_ENV`, then `development`.",
                            "`format(timestamp, level, title, errorType, stackTrace, message, httpCode)` — custom console format.",
                        ],
                    },
                    { kind: "h3", text: "Use case: production configuration" },
                    { kind: "code", tabs: ["logger.ts"], codes: [productionConfig] },
                ],
            },
            {
                id: "use-cases",
                title: "Use cases",
                blocks: [
                    { kind: "h3", text: "Logging an error with its stack and HTTP status" },
                    { kind: "code", tabs: ["payment.service.ts"], codes: [errorLogging] },
                    { kind: "h3", text: "Giving the logger to the web server" },
                    { kind: "code", tabs: ["app.config.ts"], codes: [webServer] },
                ],
            },
            {
                id: "security",
                title: "Sanitisation & secrets",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Every value is sanitised before being written: newlines become a literal `\\n`, control characters are escaped, and secrets are replaced by `***` — " +
                            "credentials in URLs, `Bearer` / `Basic` headers, JWTs, `password=`, `token:`... This blocks log injection and keeps tokens out of your log files.",
                    },
                    { kind: "code", tabs: ["sanitize.ts"], codes: [sanitize] },
                    {
                        kind: "list",
                        items: [
                            "File lines have the form `<timestamp> | <LEVEL> | <message>`, without ANSI colours.",
                            "Log files are created with mode `0640` (folder `0750`) and opened with `O_NOFOLLOW` to resist symlink attacks.",
                            "A write failure goes to stderr and is never thrown: logging can't crash your application.",
                        ],
                    },
                ],
            },
            {
                id: "server-logger",
                title: "Server lifecycle logs",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-server-logger` exposes `OpticoreLogger`, used by the web app, the watcher and the error handlers to log `SERVER` and `OPTICORE` events " +
                            "(startup, shutdown, reloads). It has the same transports and the same secret masking, with its own line format.",
                    },
                    { kind: "code", tabs: ["server-logger.ts"], codes: [serverLogger] },
                    {
                        kind: "callout",
                        title: "Good to know.",
                        text:
                            "The `timestamp` and `level` fields are required by the type but computed by the logger. Dates follow the `LOCAL_FORMAT_TIME` locale. " +
                            "`watcherLog()` writes with the `SERVER` level.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Journalisation",
        lede:
            "`opticore-logger` est le logger applicatif utilisé par tout l'écosystème : messages par niveau, sorties fichier/console/distante, " +
            "rotation des fichiers et masquage automatique des secrets. `opticore-server-logger` est son pendant dédié au cycle de vie du serveur et du framework.",
        packages: ["opticore-logger", "opticore-server-logger"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Presque tous les packages OptiCore journalisent via `LoggerCore`, et l'application web en reçoit un dans son option `loggerConfig`. " +
                            "Configurez-le une fois : vos routes, vos drivers de base de données et le gestionnaire d'erreurs écrivent alors au même endroit.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                ],
            },
            {
                id: "basic-usage",
                title: "Utilisation de base",
                blocks: [
                    { kind: "code", tabs: ["logger.ts"], codes: [basic] },
                    {
                        kind: "list",
                        items: [
                            "`success({ title?, message? })`, `info({ title?, message? })` — déroulement normal.",
                            "`warn({ title?, message })` et `deprecation({ title?, message })` — points qui demanderont de l'attention.",
                            "`error({ message, title?, errorType?, stackTrace?, httpCodeValue? })` — échecs, avec la pile d'appels et le code HTTP.",
                            "`debug(message)` — ignoré quand l'environnement vaut `production`.",
                        ],
                    },
                ],
            },
            {
                id: "configuration",
                title: "Configuration",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`new LoggerCore(config?)` accepte un `Partial<ILoggerConfig>`, fusionné sortie par sortie avec les valeurs par défaut : tous les niveaux, console active, " +
                            "fichier actif (`logs/app.log`, 5 Mo, rotation), sortie distante désactivée.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`logLevels` — filtre des niveaux émis (`INFO`, `WARN`, `ERROR`, `DEBUG`, `SUCCESS`, `DEPRECATION`, exposés par `logLevelsConstant`).",
                            "`transports.file` — `{ enabled, path, maxSizeMB?, rotate? }` ; quand le fichier atteint `maxSizeMB`, il est archivé en `app-<timestamp>.log`.",
                            "`transports.console` — `{ enabled }`, sortie en couleur.",
                            "`transports.remote` — `{ enabled, endpoint }` ; chaque entrée est envoyée en POST sous la forme `{ message }` (timeout de 5 s, sans redirection, erreurs ignorées). Par défaut `LOG_ENVIRONMENT_REMOTE_ENDPOINT`.",
                            "`environment` — par défaut `LOG_ENVIRONMENT`, puis `NODE_ENV`, puis `development`.",
                            "`format(timestamp, level, title, errorType, stackTrace, message, httpCode)` — format console personnalisé.",
                        ],
                    },
                    { kind: "h3", text: "Cas d'usage : configuration de production" },
                    { kind: "code", tabs: ["logger.ts"], codes: [productionConfig] },
                ],
            },
            {
                id: "use-cases",
                title: "Cas d'usage",
                blocks: [
                    { kind: "h3", text: "Journaliser une erreur avec sa pile et son code HTTP" },
                    { kind: "code", tabs: ["payment.service.ts"], codes: [errorLogging] },
                    { kind: "h3", text: "Fournir le logger au serveur web" },
                    { kind: "code", tabs: ["app.config.ts"], codes: [webServer] },
                ],
            },
            {
                id: "security",
                title: "Assainissement & secrets",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chaque valeur est assainie avant écriture : les retours à la ligne deviennent un `\\n` littéral, les caractères de contrôle sont échappés et les secrets sont remplacés par `***` — " +
                            "identifiants dans les URL, en-têtes `Bearer` / `Basic`, JWT, `password=`, `token:`... Cela bloque l'injection de logs et garde les jetons hors de vos fichiers.",
                    },
                    { kind: "code", tabs: ["sanitize.ts"], codes: [sanitize] },
                    {
                        kind: "list",
                        items: [
                            "Les lignes du fichier ont la forme `<timestamp> | <LEVEL> | <message>`, sans couleurs ANSI.",
                            "Les fichiers de log sont créés en mode `0640` (dossier `0750`) et ouverts avec `O_NOFOLLOW` pour résister aux attaques par lien symbolique.",
                            "Un échec d'écriture part sur stderr et n'est jamais levé : la journalisation ne peut pas faire planter votre application.",
                        ],
                    },
                ],
            },
            {
                id: "server-logger",
                title: "Logs du cycle de vie du serveur",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-server-logger` expose `OpticoreLogger`, utilisé par l'application web, le watcher et les gestionnaires d'erreurs pour journaliser les événements `SERVER` et `OPTICORE` " +
                            "(démarrage, arrêt, rechargements). Il offre les mêmes sorties et le même masquage des secrets, avec son propre format de ligne.",
                    },
                    { kind: "code", tabs: ["server-logger.ts"], codes: [serverLogger] },
                    {
                        kind: "callout",
                        title: "Bon à savoir.",
                        text:
                            "Les champs `timestamp` et `level` sont exigés par le type mais calculés par le logger. Les dates suivent la locale `LOCAL_FORMAT_TIME`. " +
                            "`watcherLog()` écrit avec le niveau `SERVER`.",
                    },
                ],
            },
        ],
    },
};
