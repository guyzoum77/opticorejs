import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-env-access opticore-translator`;

const envFile = `# config/env/.env
NODE_ENV=development
APP_HOST=localhost
APP_PORT=5506
API_VERSION=v1
PROTOCOL_TRANSFER=http
DEFAULT_LOCAL_LANG=en

DATA_BASE_HOST=localhost
DATA_BASE_PORT=3306
DATA_BASE_USER=root
DATA_BASE_PASSWORD=secret
DATA_BASE_NAME=shop
ARGUMENTS_DATABASE_CONNECTION=connection_limit=5&socket_timeout=3

LOG_ENVIRONMENT_FILE_ENABLED=true
LOG_ENVIRONMENT_CONSOLE_ENABLED=true
LOG_ENVIRONMENT_REMOTE_ENDPOINT=

HMR_ENABLED=true
HMR_DEBOUNCE_MS=500`;

const basicUsage = `import path from "node:path";
import { getEnvironmentValue, type IEnvVariables } from "opticore-env-access";

// Always pass an ABSOLUTE path to the .env FILE (not its folder)
const envFile = path.resolve(process.cwd(), "config/env/.env");

const env: IEnvVariables = getEnvironmentValue(envFile, "en");

console.log(\`\${env.appHost}:\${env.appPort}\`);   // "localhost:5506"
console.log(env.dataBaseName);                    // "shop"
console.log(env.defaultLocal);                    // "en"`;

const typedEnv = `import { Env, getEnvironmentValue, type IEnvVariables } from "opticore-env-access";

const env = new Env<IEnvVariables>(getEnvironmentValue(envFile, "en"));

const port: string = env.get("appPort");     // keys are checked by the compiler
const dbName = env.get("dataBaseName");
// env.get("appPrt");                         // ✗ compile error`;

const customEnv = `import { Env } from "opticore-env-access";

interface PaymentConfig {
    stripeKey: string;
    webhookSecret: string;
    currency: "EUR" | "XOF" | "USD";
}

const payment = new Env<PaymentConfig>({
    stripeKey: process.env.STRIPE_KEY ?? "",
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? "",
    currency: "EUR",
});

const currency = payment.get("currency");   // typed as "EUR" | "XOF" | "USD"`;

const authEnvFile = `# Required
AUTH_JWT_ISSUER=https://api.example.com
AUTH_JWT_AUDIENCE=web
AUTH_REFRESH_TOKEN_PEPPER=change-me-with-at-least-32-random-bytes

# Optional (defaults shown)
JWT_ACCESS_EXPIRES_IN=15m          # max 1h
AUTH_REFRESH_TTL_SESSION=1d
AUTH_REFRESH_TTL_REMEMBER=30d      # must be >= session TTL
AUTH_COOKIE_SECURE=true            # forced to true in production
AUTH_TRUST_PROXY_HOPS=0            # 0..10
AUTH_ARGON2_TIME_COST=2
AUTH_ARGON2_MEMORY_KIB=19456
AUTH_CLEANUP_RETENTION_DAYS=7

# Social login
GOOGLE_CLIENT_IDS=web-client-id,android-client-id
FACEBOOK_CLIENT_ID=
FACEBOOK_CLIENT_SECRET=`;

const authParse = `import { parseAuthEnvironment, parseDurationSeconds, MAX_ACCESS_TTL_SECONDS } from "opticore-env-access";

// Throws "Invalid authentication environment — ..." listing EVERY invalid variable,
// without ever printing their values. The returned object is frozen.
const auth = parseAuthEnvironment(process.env);

auth.jwt.accessTtlSeconds;          // 900
auth.rateLimit.ip.max;              // per-IP limit
auth.social.google?.clientIds;      // ["web-client-id", "android-client-id"]

parseDurationSeconds("15m");        // 900
parseDurationSeconds("2h");         // 7200
parseDurationSeconds("soon");       // null
MAX_ACCESS_TTL_SECONDS;             // 3600`;

const translationFiles = `// src/i18n/message.translation.en.json
{
    "welcome": "Hello {name}, you have {count} messages",
    "order.notFound": "Order {id} was not found"
}

// src/i18n/message.translation.fr.json
{
    "welcome": "Bonjour {name}, vous avez {count} messages",
    "order.notFound": "La commande {id} est introuvable"
}`;

const translatorUsage = `import path from "node:path";
import { TranslationLoader } from "opticore-translator";

// Load every *.json file of the folder once, at startup
TranslationLoader.loadTranslations(path.join(process.cwd(), "src", "i18n"));

TranslationLoader.t("welcome", "fr", { name: "Awa", count: 3 });
// "Bonjour Awa, vous avez 3 messages"

TranslationLoader.t("order.notFound", "en", { id: 42 });
// "Order 42 was not found"

TranslationLoader.t("missingKey", "en");
// "missingKey"  (the key itself is returned)`;

const translatorController = `import { Request, Response } from "express";
import { TranslationLoader } from "opticore-translator";
import { ResponseHandler, HttpStatusCode } from "opticore-http-response";

export class OrderController {
    static async findById(req: Request, res: Response) {
        const lang = req.acceptsLanguages("fr", "en") || "en";
        const order = await orderUseCase.findById(req.params.id);

        if (!order) {
            const message = TranslationLoader.t("order.notFound", lang, { id: req.params.id });
            return res
                .status(HttpStatusCode.NOT_FOUND)
                .json(ResponseHandler.error(message, HttpStatusCode.NOT_FOUND));
        }
        return res.json(ResponseHandler.success(order));
    }
}`;

const packageAuthors = `import { translationLoaderConfig, translate } from "opticore-loader-translation";

// Loads <dirname(main of the package)>/utils/translations/*.json
translationLoaderConfig({
    packageName: "opticore-env-access",
    locationTranslationFile: ["utils", "translations"],
    localLang: "fr",
});

translate({ key: "envFileNotFoundTitle", localeLanguage: "fr", params: null });`;

export const environmentDoc: ModuleDocI18n = {
    en: {
        title: "Environment & i18n",
        lede:
            "`opticore-env-access` reads and validates your `.env` file into a typed object, and `opticore-translator` " +
            "gives every OptiCoreJS application a tiny, dependency-free translation layer (English and French out of the box).",
        packages: ["opticore-env-access", "opticore-translator", "opticore-loader-translation"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Every OptiCoreJS project keeps its configuration in `config/env/.env`. Most framework packages (web app, database drivers, " +
                            "logger, watcher...) read their settings from this file through `opticore-env-access`, so knowing its variables is knowing how to configure the framework.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                ],
            },
            {
                id: "reading-env",
                title: "Reading the environment",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`getEnvironmentValue(envFile, localLanguage)` loads the file with dotenv and maps each variable to a camelCase field of `IEnvVariables`.",
                    },
                    { kind: "code", tabs: ["env.ts", ".env"], codes: [basicUsage, envFile] },
                    {
                        kind: "callout",
                        title: "Absolute path required.",
                        text:
                            "Pass the absolute path of the `.env` **file** itself. A relative path is resolved from the package's own `dist` folder inside `node_modules`, " +
                            "not from your project. A missing file is logged but does not throw.",
                    },
                    {
                        kind: "list",
                        items: [
                            "Values are read from the parsed file, not from `process.env`.",
                            "A key absent from the file becomes the string `\"undefined\"`: define every variable you rely on, even with an empty value.",
                            "List variables accept both `a,b` and `[\"a\",\"b\"]`.",
                        ],
                    },
                ],
            },
            {
                id: "typed-env",
                title: "Typed access with Env<T>",
                blocks: [
                    {
                        kind: "p",
                        text: "`Env<T>` wraps any configuration object and exposes `get<K extends keyof T>(key)`: a typo in a key becomes a compile error, and the return type follows the field.",
                    },
                    { kind: "code", tabs: ["typed.ts", "payment.config.ts"], codes: [typedEnv, customEnv] },
                ],
            },
            {
                id: "variables",
                title: "Variables reference",
                blocks: [
                    { kind: "p", text: "The fields of `IEnvVariables` and the variables they come from:" },
                    { kind: "h3", text: "Application" },
                    {
                        kind: "list",
                        items: [
                            "`appHost` / `appPort` ← `APP_HOST` / `APP_PORT` — mandatory for the web server.",
                            "`apiVersion` ← `API_VERSION`.",
                            "`defaultLocal` ← `DEFAULT_LOCAL_LANG` — `en` or `fr`.",
                            "`nodeEnv` ← `NODE_ENV`.",
                            "`corsOptions` ← `CORS_OPTIONS`.",
                            "`PROTOCOL_TRANSFER` — `http` or `https`, used to build the URLs shown in the logs.",
                        ],
                    },
                    { kind: "h3", text: "Database" },
                    {
                        kind: "list",
                        items: [
                            "`dataBaseHost`, `dataBasePort`, `dataBaseUser`, `dataBasePassword`, `dataBaseName` ← `DATA_BASE_HOST`, `DATA_BASE_PORT`, `DATA_BASE_USER`, `DATA_BASE_PASSWORD`, `DATA_BASE_NAME`.",
                            "`argumentsDatabaseConnection` ← `ARGUMENTS_DATABASE_CONNECTION` — extra query string appended to the MySQL URL.",
                            "`urlConnection` ← `URL_CONNECTION`.",
                        ],
                    },
                    { kind: "h3", text: "Logs, hot reload & tooling" },
                    {
                        kind: "list",
                        items: [
                            "`LOG_ENVIRONMENT_FILE_ENABLED`, `LOG_ENVIRONMENT_FILE_ROTATE`, `LOG_ENVIRONMENT_FILE_MAX_SIZE`, `LOG_ENVIRONMENT_CONSOLE_ENABLED`, `LOG_ENVIRONMENT_REMOTE_ENDPOINT` and the `LOG_ENVIRONMENT_LOG_LEVEL_*` flags — logger transports and levels.",
                            "`HMR_ENABLED`, `HMR_DEBOUNCE_MS` (500), `HMR_MAX_RESTARTS` (5), `HMR_AUTO_RESTART`, `HMR_WATCH_PATTERNS`, `HMR_IGNORE_PATTERNS` — hot reload of the web app.",
                            "`profileWebToolbar` ← `PROFILE_WEB_TOOL_BAR` — web debug toolbar.",
                        ],
                    },
                    { kind: "h3", text: "Authentication" },
                    {
                        kind: "list",
                        items: [
                            "`JWT_ACCESS_EXPIRES_IN` (15m, max 1h), `AUTH_REFRESH_TTL_SESSION` (1d), `AUTH_REFRESH_TTL_REMEMBER` (30d).",
                            "`AUTH_COOKIE_SECURE`, `AUTH_TRUST_PROXY_HOPS` (0 to 10), `AUTH_RATE_LIMIT_*`.",
                            "`AUTH_ARGON2_TIME_COST` (2), `AUTH_ARGON2_MEMORY_KIB` (19456), `AUTH_CLEANUP_RETENTION_DAYS` (7).",
                            "`GOOGLE_CLIENT_IDS` (or `GOOGLE_CLIENT_ID`), `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `TRUST_FACEBOOK_EMAIL`, `FACEBOOK_GRAPH_API_VERSION` (v23.0).",
                        ],
                    },
                ],
            },
            {
                id: "auth-environment",
                title: "Validating the authentication settings",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Authentication settings must never be \"roughly right\". `parseAuthEnvironment(env)` validates them strictly and fails fast at startup — " +
                            "a perfect fit for the `guards` of the web app configuration.",
                    },
                    { kind: "code", tabs: ["auth.env.ts", ".env"], codes: [authParse, authEnvFile] },
                    {
                        kind: "list",
                        items: [
                            "Required: `AUTH_JWT_ISSUER`, `AUTH_JWT_AUDIENCE` (200 characters max) and `AUTH_REFRESH_TOKEN_PEPPER` (at least 32 bytes).",
                            "`AUTH_COOKIE_SECURE=false` is rejected in production, and defaults to `true` there.",
                            "The \"remember me\" TTL must be greater than or equal to the session TTL.",
                            "`parseDurationSeconds` accepts the `s`, `m`, `h` and `d` units and returns `null` for anything else.",
                        ],
                    },
                ],
            },
            {
                id: "i18n",
                title: "Translations (i18n)",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`TranslationLoader` keeps a single translation store for the whole process. Load your JSON files once at startup, then call `t(key, lang, params)` anywhere.",
                    },
                    { kind: "code", tabs: ["translations.json", "i18n.ts"], codes: [translationFiles, translatorUsage] },
                    {
                        kind: "callout",
                        title: "File naming.",
                        text:
                            "The locale is the file's base name and `t()` looks up `message.translation.<lang>`: name your files `message.translation.en.json`, " +
                            "`message.translation.fr.json`... Sub-folders and symbolic links are ignored, and a file that is not an object of strings is logged and skipped.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`{name}` placeholders are replaced by `params.name`; arrays are joined with `\", \"`.",
                            "A missing key returns the key itself, so a missing translation is visible but never crashes.",
                        ],
                    },
                    { kind: "h3", text: "Use case: localized error messages" },
                    { kind: "code", tabs: ["order.controller.ts"], codes: [translatorController] },
                    {
                        kind: "callout",
                        title: "For package authors.",
                        text:
                            "`opticore-loader-translation` lets an installed package ship its own translations: `translationLoaderConfig({ packageName, locationTranslationFile, localLang })` " +
                            "loads a folder relative to the package's `main` file, and `translate({ key, localeLanguage, params })` reads from it. Absolute segments, `..` and symlinks leaving the package are refused.",
                    },
                    { kind: "code", tabs: ["package-i18n.ts"], codes: [packageAuthors] },
                ],
            },
        ],
    },
    fr: {
        title: "Environnement & i18n",
        lede:
            "`opticore-env-access` lit et valide votre fichier `.env` dans un objet typé, et `opticore-translator` " +
            "fournit à chaque application OptiCoreJS une couche de traduction minimale et sans dépendance (anglais et français prêts à l'emploi).",
        packages: ["opticore-env-access", "opticore-translator", "opticore-loader-translation"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Tout projet OptiCoreJS garde sa configuration dans `config/env/.env`. La plupart des packages du framework (application web, drivers de base de données, " +
                            "logger, watcher...) y lisent leurs réglages via `opticore-env-access` : connaître ses variables, c'est savoir configurer le framework.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                ],
            },
            {
                id: "reading-env",
                title: "Lire l'environnement",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`getEnvironmentValue(envFile, localLanguage)` charge le fichier avec dotenv et associe chaque variable à un champ camelCase de `IEnvVariables`.",
                    },
                    { kind: "code", tabs: ["env.ts", ".env"], codes: [basicUsage, envFile] },
                    {
                        kind: "callout",
                        title: "Chemin absolu obligatoire.",
                        text:
                            "Passez le chemin absolu du **fichier** `.env` lui-même. Un chemin relatif est résolu depuis le dossier `dist` du package dans `node_modules`, " +
                            "et non depuis votre projet. Un fichier absent est journalisé mais ne lève pas d'erreur.",
                    },
                    {
                        kind: "list",
                        items: [
                            "Les valeurs sont lues dans le fichier analysé, pas dans `process.env`.",
                            "Une clé absente du fichier devient la chaîne `\"undefined\"` : définissez chaque variable dont vous dépendez, même avec une valeur vide.",
                            "Les variables de type liste acceptent `a,b` comme `[\"a\",\"b\"]`.",
                        ],
                    },
                ],
            },
            {
                id: "typed-env",
                title: "Accès typé avec Env<T>",
                blocks: [
                    {
                        kind: "p",
                        text: "`Env<T>` encapsule n'importe quel objet de configuration et expose `get<K extends keyof T>(key)` : une faute de frappe dans une clé devient une erreur de compilation, et le type de retour suit le champ.",
                    },
                    { kind: "code", tabs: ["typed.ts", "payment.config.ts"], codes: [typedEnv, customEnv] },
                ],
            },
            {
                id: "variables",
                title: "Référence des variables",
                blocks: [
                    { kind: "p", text: "Les champs de `IEnvVariables` et les variables dont ils proviennent :" },
                    { kind: "h3", text: "Application" },
                    {
                        kind: "list",
                        items: [
                            "`appHost` / `appPort` ← `APP_HOST` / `APP_PORT` — obligatoires pour le serveur web.",
                            "`apiVersion` ← `API_VERSION`.",
                            "`defaultLocal` ← `DEFAULT_LOCAL_LANG` — `en` ou `fr`.",
                            "`nodeEnv` ← `NODE_ENV`.",
                            "`corsOptions` ← `CORS_OPTIONS`.",
                            "`PROTOCOL_TRANSFER` — `http` ou `https`, sert à construire les URL affichées dans les logs.",
                        ],
                    },
                    { kind: "h3", text: "Base de données" },
                    {
                        kind: "list",
                        items: [
                            "`dataBaseHost`, `dataBasePort`, `dataBaseUser`, `dataBasePassword`, `dataBaseName` ← `DATA_BASE_HOST`, `DATA_BASE_PORT`, `DATA_BASE_USER`, `DATA_BASE_PASSWORD`, `DATA_BASE_NAME`.",
                            "`argumentsDatabaseConnection` ← `ARGUMENTS_DATABASE_CONNECTION` — query string ajoutée à l'URL MySQL.",
                            "`urlConnection` ← `URL_CONNECTION`.",
                        ],
                    },
                    { kind: "h3", text: "Logs, rechargement à chaud & outils" },
                    {
                        kind: "list",
                        items: [
                            "`LOG_ENVIRONMENT_FILE_ENABLED`, `LOG_ENVIRONMENT_FILE_ROTATE`, `LOG_ENVIRONMENT_FILE_MAX_SIZE`, `LOG_ENVIRONMENT_CONSOLE_ENABLED`, `LOG_ENVIRONMENT_REMOTE_ENDPOINT` et les drapeaux `LOG_ENVIRONMENT_LOG_LEVEL_*` — sorties et niveaux du logger.",
                            "`HMR_ENABLED`, `HMR_DEBOUNCE_MS` (500), `HMR_MAX_RESTARTS` (5), `HMR_AUTO_RESTART`, `HMR_WATCH_PATTERNS`, `HMR_IGNORE_PATTERNS` — rechargement à chaud de l'application web.",
                            "`profileWebToolbar` ← `PROFILE_WEB_TOOL_BAR` — barre de debug web.",
                        ],
                    },
                    { kind: "h3", text: "Authentification" },
                    {
                        kind: "list",
                        items: [
                            "`JWT_ACCESS_EXPIRES_IN` (15m, 1h max), `AUTH_REFRESH_TTL_SESSION` (1d), `AUTH_REFRESH_TTL_REMEMBER` (30d).",
                            "`AUTH_COOKIE_SECURE`, `AUTH_TRUST_PROXY_HOPS` (0 à 10), `AUTH_RATE_LIMIT_*`.",
                            "`AUTH_ARGON2_TIME_COST` (2), `AUTH_ARGON2_MEMORY_KIB` (19456), `AUTH_CLEANUP_RETENTION_DAYS` (7).",
                            "`GOOGLE_CLIENT_IDS` (ou `GOOGLE_CLIENT_ID`), `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `TRUST_FACEBOOK_EMAIL`, `FACEBOOK_GRAPH_API_VERSION` (v23.0).",
                        ],
                    },
                ],
            },
            {
                id: "auth-environment",
                title: "Valider les réglages d'authentification",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les réglages d'authentification ne doivent jamais être « à peu près justes ». `parseAuthEnvironment(env)` les valide strictement et échoue dès le démarrage — " +
                            "idéal dans les `guards` de la configuration de l'application web.",
                    },
                    { kind: "code", tabs: ["auth.env.ts", ".env"], codes: [authParse, authEnvFile] },
                    {
                        kind: "list",
                        items: [
                            "Obligatoires : `AUTH_JWT_ISSUER`, `AUTH_JWT_AUDIENCE` (200 caractères max) et `AUTH_REFRESH_TOKEN_PEPPER` (au moins 32 octets).",
                            "`AUTH_COOKIE_SECURE=false` est refusé en production, où la valeur par défaut est `true`.",
                            "La durée « se souvenir de moi » doit être supérieure ou égale à celle de la session.",
                            "`parseDurationSeconds` accepte les unités `s`, `m`, `h` et `d` et renvoie `null` pour tout le reste.",
                        ],
                    },
                ],
            },
            {
                id: "i18n",
                title: "Traductions (i18n)",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`TranslationLoader` conserve un magasin de traductions unique pour tout le processus. Chargez vos fichiers JSON une fois au démarrage, puis appelez `t(key, lang, params)` partout.",
                    },
                    { kind: "code", tabs: ["translations.json", "i18n.ts"], codes: [translationFiles, translatorUsage] },
                    {
                        kind: "callout",
                        title: "Nommage des fichiers.",
                        text:
                            "La locale est le nom de base du fichier et `t()` cherche dans `message.translation.<lang>` : nommez vos fichiers `message.translation.en.json`, " +
                            "`message.translation.fr.json`... Les sous-dossiers et liens symboliques sont ignorés, et un fichier qui n'est pas un objet de chaînes est journalisé puis ignoré.",
                    },
                    {
                        kind: "list",
                        items: [
                            "Les marqueurs `{name}` sont remplacés par `params.name` ; les tableaux sont joints par `\", \"`.",
                            "Une clé absente renvoie la clé elle-même : une traduction manquante se voit, mais ne fait jamais planter l'application.",
                        ],
                    },
                    { kind: "h3", text: "Cas d'usage : messages d'erreur localisés" },
                    { kind: "code", tabs: ["order.controller.ts"], codes: [translatorController] },
                    {
                        kind: "callout",
                        title: "Pour les auteurs de packages.",
                        text:
                            "`opticore-loader-translation` permet à un package installé d'embarquer ses propres traductions : `translationLoaderConfig({ packageName, locationTranslationFile, localLang })` " +
                            "charge un dossier relatif au fichier `main` du package, et `translate({ key, localeLanguage, params })` y lit les messages. Les segments absolus, `..` et les liens symboliques sortant du package sont refusés.",
                    },
                    { kind: "code", tabs: ["package-i18n.ts"], codes: [packageAuthors] },
                ],
            },
        ],
    },
};
