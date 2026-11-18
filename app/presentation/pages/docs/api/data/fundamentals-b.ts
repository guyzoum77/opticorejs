import type { ApiPackage } from "~/core/entities/ApiReference";

export const apiFundamentalsB: ApiPackage[] = [
    {
        name: "opticore-env-access",
        version: "1.0.31",
        slug: "opticore-env-access",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/environment",
        summary: {
            en: "Reads the project's `.env` file into a typed `IEnvVariables` object, and validates the authentication settings of an application.",
            fr: "Lit le fichier `.env` du projet dans un objet typé `IEnvVariables`, et valide les réglages d'authentification d'une application.",
        },
        install: "npm install opticore-env-access",
        entries: [
            {
                name: "Env",
                kind: "class",
                signature: `class Env<T> {
    constructor(config: T);
    get<K extends keyof T>(key: K): T[K];
}`,
                description: {
                    en: "Typed accessor over a configuration object (alias of `EnvironmentCore`). Wrap the result of `getEnvironmentValue()` to read one key with its exact type.",
                    fr: "Accès typé à un objet de configuration (alias de `EnvironmentCore`). Enveloppez le résultat de `getEnvironmentValue()` pour lire une clé avec son type exact.",
                },
            },
            {
                name: "getEnvironmentValue",
                kind: "function",
                signature: `function getEnvironmentValue(envDir: string, localLanguage?: string): IEnvVariables;`,
                description: {
                    en: "Loads the `.env` file and maps it to `IEnvVariables`. Pass an **absolute path to the file itself** (e.g. `envPath` from `opticore-webapp`): a relative path is resolved from the package's `dist` folder. A missing file is only logged; a missing key becomes the string `\"undefined\"`. `localLanguage` defaults to `\"en\"`.",
                    fr: "Charge le fichier `.env` et le convertit en `IEnvVariables`. Passez un **chemin absolu vers le fichier lui-même** (par exemple `envPath` d'`opticore-webapp`) : un chemin relatif est résolu depuis le dossier `dist` du package. Un fichier absent est seulement journalisé ; une clé absente devient la chaîne `\"undefined\"`. `localLanguage` vaut `\"en\"` par défaut.",
                },
            },
            {
                name: "envPathConfig",
                kind: "function",
                signature: `function envPathConfig(envDirPath: string, localLanguage?: string): DotenvConfigOutput;`,
                description: {
                    en: "Runs `dotenv.config()` on the given `.env` file and returns its result; logs a translated error when the file does not exist. Same path rule as `getEnvironmentValue()`: give the absolute path of the file.",
                    fr: "Exécute `dotenv.config()` sur le fichier `.env` donné et renvoie son résultat ; journalise une erreur traduite si le fichier n'existe pas. Même règle de chemin que `getEnvironmentValue()` : donnez le chemin absolu du fichier.",
                },
            },
            {
                name: "parseAuthEnvironment",
                kind: "function",
                signature: `function parseAuthEnvironment(env: Readonly<Record<string, string | undefined>>): IAuthEnvironment;`,
                description: {
                    en: "Strictly validates the authentication variables (usually `process.env`) and returns a frozen `IAuthEnvironment`. Requires `AUTH_JWT_ISSUER`, `AUTH_JWT_AUDIENCE` and a `AUTH_REFRESH_TOKEN_PEPPER` of at least 32 bytes; refuses `AUTH_COOKIE_SECURE=false` in production. Throws one error listing every invalid variable, never their values.",
                    fr: "Valide strictement les variables d'authentification (en général `process.env`) et renvoie un `IAuthEnvironment` gelé. Exige `AUTH_JWT_ISSUER`, `AUTH_JWT_AUDIENCE` et un `AUTH_REFRESH_TOKEN_PEPPER` d'au moins 32 octets ; refuse `AUTH_COOKIE_SECURE=false` en production. Lève une seule erreur qui liste toutes les variables invalides, sans jamais afficher leur valeur.",
                },
            },
            {
                name: "parseDurationSeconds",
                kind: "function",
                signature: `function parseDurationSeconds(text: string): number | null;`,
                description: {
                    en: "Converts a duration such as `\"15m\"`, `\"1h\"` or `\"30d\"` (units `s`, `m`, `h`, `d`) into seconds; returns `null` when the text cannot be read.",
                    fr: "Convertit une durée comme `\"15m\"`, `\"1h\"` ou `\"30d\"` (unités `s`, `m`, `h`, `d`) en secondes ; renvoie `null` si le texte est illisible.",
                },
            },
            {
                name: "loaderTranslationFile",
                kind: "function",
                signature: `function loaderTranslationFile(localLanguage: any | string): void;`,
                description: {
                    en: "Loads the package's own translations (`en` / `fr`) used by its log messages. Called internally; you rarely need it.",
                    fr: "Charge les traductions propres au package (`en` / `fr`) utilisées par ses messages de log. Appelée en interne ; rarement utile directement.",
                },
            },
            {
                name: "IEnvVariables",
                kind: "interface",
                signature: `interface IEnvVariables {
    appHost: string;
    appPort: string;
    prodEnv: string;
    devEnv: string;
    dataBaseHost: string;
    dataBasePort: string;
    dataBaseUser: string;
    dataBasePassword: string;
    dataBaseName: string;
    defaultLocal: string;
    apiVersion: string;
    usernameField: string;
    passwordField: string;
    argumentsDatabaseConnection: string;
    localFormatTime: string;
    logEnv: any;
    logFileMaxSize: number;
    logFileRotate: boolean;
    logFileEnabled: boolean;
    logRemoteEndPoint: string;
    logRemoteEnabled: boolean;
    logConsoleEnabled: boolean;
    logLevelError: string;
    logLevelInfo: string;
    logLevelSuccess: string;
    logLevelWarning: string;
    logLevelDebug: string;
    protocolTransfer: string;
    hmrEnabled: boolean;
    hmrWatchPatterns: string[];
    hmrIgnorePatterns: string[];
    hmrDebounceMs: number;
    hmrMaxRestarts: number;
    hmrAutoRestarts: boolean;
    hmrHotReloadExtensions: string[];
    hmrRootDir: string;
    rootDir: string;
    watchExtensions: string[];
    hotReloadExtensions: string[];
    ignore: string[];
    debounceMs: number;
    profileWebToolbar: boolean;
    profileCachePath: string;
    urlConnection: string;
    dataBaseDefaultAuth: string;
    dataBaseParamList: string;
    dataBaseOptions: string;
    corsOptions: string;
    nodeEnv: string;
    authJwtIssuer: string;
    authJwtAudience: string;
    jwtAccessExpiresInSeconds: number;
    authRefreshTokenPepper: string;
    authRefreshTtlSessionSeconds: number;
    authRefreshTtlRememberSeconds: number;
    authCookieSecure: boolean;
    authTrustProxyHops: number;
    authRateLimitIpMax: number;
    authRateLimitIpWindowSeconds: number;
    authRateLimitIdentifierMax: number;
    authRateLimitIdentifierWindowSeconds: number;
    authRateLimitRefreshIpMax: number;
    authRateLimitBlockBaseSeconds: number;
    authRateLimitBlockMaxSeconds: number;
    authArgon2TimeCost: number;
    authArgon2MemoryKib: number;
    authCleanupRetentionDays: number;
    googleClientIds: string[];
    facebookClientId: string;
    facebookClientSecret: string;
    trustFacebookEmail: boolean;
    facebookGraphApiVersion: string;
}`,
                description: {
                    en: "Every value the framework reads from `config/env/.env`: `APP_*`, `DATA_BASE_*`, `LOG_ENVIRONMENT_*`, `HMR_*`, `PROFILE_*`, `CORS_OPTIONS`, `NODE_ENV` and the `AUTH_*` / social login variables. `authRefreshTokenPepper` is a secret: never log this object as a whole.",
                    fr: "Toutes les valeurs que le framework lit dans `config/env/.env` : `APP_*`, `DATA_BASE_*`, `LOG_ENVIRONMENT_*`, `HMR_*`, `PROFILE_*`, `CORS_OPTIONS`, `NODE_ENV` et les variables `AUTH_*` / connexion sociale. `authRefreshTokenPepper` est un secret : ne journalisez jamais cet objet en entier.",
                },
            },
            {
                name: "IAuthEnvironment",
                kind: "interface",
                signature: `interface IAuthEnvironment {
    production: boolean;
    jwt: { issuer: string; audience: string; accessTtlSeconds: number };
    refresh: {
        pepper: string;
        sessionTtlSeconds: number;
        rememberTtlSeconds: number;
        cookieSecure: boolean;
    };
    trustProxyHops: number;
    rateLimit: {
        ip: IAuthRateLimitScope;
        identifier: IAuthRateLimitScope;
        refreshIp: IAuthRateLimitScope;
        blockBaseSeconds: number;
        blockMaxSeconds: number;
    };
    password: { argon2TimeCost: number; argon2MemoryKib: number };
    social: {
        google: { clientIds: readonly string[] } | null;
        facebook: { appId: string; appSecret: string; trustEmail: boolean; graphVersion: string } | null;
    };
    cleanup: { retentionDays: number };
}`,
                description: {
                    en: "The validated, typed and defaulted authentication settings returned by `parseAuthEnvironment()`. `social.google` / `social.facebook` are `null` when not configured.",
                    fr: "Les réglages d'authentification validés, typés et complétés par défaut, renvoyés par `parseAuthEnvironment()`. `social.google` / `social.facebook` valent `null` s'ils ne sont pas configurés.",
                },
            },
            {
                name: "IAuthRateLimitScope",
                kind: "interface",
                signature: `interface IAuthRateLimitScope {
    max: number;
    windowSeconds: number;
}`,
                description: {
                    en: "A sliding-window limit: at most `max` attempts per `windowSeconds`.",
                    fr: "Une limite à fenêtre glissante : au plus `max` tentatives par `windowSeconds`.",
                },
            },
            {
                name: "MAX_ACCESS_TTL_SECONDS",
                kind: "const",
                signature: `const MAX_ACCESS_TTL_SECONDS: number = 3600;`,
                description: {
                    en: "Upper bound of `JWT_ACCESS_EXPIRES_IN`: an access token never lives more than one hour.",
                    fr: "Plafond de `JWT_ACCESS_EXPIRES_IN` : un access token ne vit jamais plus d'une heure.",
                },
            },
        ],
    },
    {
        name: "opticore-translator",
        version: "1.0.20",
        slug: "opticore-translator",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/environment",
        summary: {
            en: "Loads JSON translation files and translates keys with `{placeholder}` interpolation, through one store shared by the whole process.",
            fr: "Charge des fichiers de traduction JSON et traduit des clés avec interpolation `{placeholder}`, via un magasin unique partagé par tout le processus.",
        },
        install: "npm install opticore-translator",
        entries: [
            {
                name: "TranslationLoader",
                kind: "class",
                signature: `class TranslationLoader {
    static loadTranslations(directory: string): void;
    static t(key: string, localeLanguage: string, params?: Record<any, any> | null): string;
}`,
                description: {
                    en: "`loadTranslations()` reads every `*.json` file of a folder (no sub-folders, no symbolic links); the locale is the file's base name, so name them `message.translation.<lang>.json` for `t()` to find them. `t()` returns the key itself when it is missing; `{name}` placeholders are replaced from `params` and arrays are joined with `\", \"`.",
                    fr: "`loadTranslations()` lit chaque fichier `*.json` d'un dossier (sans sous-dossiers ni liens symboliques) ; la locale est le nom de base du fichier, nommez-les donc `message.translation.<lang>.json` pour que `t()` les trouve. `t()` renvoie la clé elle-même si elle est absente ; les placeholders `{name}` sont remplacés depuis `params` et les tableaux sont joints par `\", \"`.",
                },
            },
        ],
    },
    {
        name: "opticore-loader-translation",
        version: "1.0.13",
        slug: "opticore-loader-translation",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/environment",
        summary: {
            en: "Lets an OptiCore package ship and load its own translation files from `node_modules`, on top of `opticore-translator`.",
            fr: "Permet à un package OptiCore d'embarquer et de charger ses propres fichiers de traduction depuis `node_modules`, au-dessus d'`opticore-translator`.",
        },
        install: "npm install opticore-loader-translation",
        entries: [
            {
                name: "translationLoaderConfig",
                kind: "function",
                signature: `function translationLoaderConfig(arg: {
    packageName: string;
    locationTranslationFile: string[];
    localLang: any;
}): void;`,
                description: {
                    en: "Resolves `packageName` and loads the folder `locationTranslationFile` relative to the folder of the package's main file (usually `dist/`). Absolute segments, `..` or a symbolic link leaving the package are refused (logged, never thrown). Meant for package authors.",
                    fr: "Résout `packageName` et charge le dossier `locationTranslationFile` relativement au dossier du fichier principal du package (en général `dist/`). Les segments absolus, `..` ou un lien symbolique qui sort du package sont refusés (journalisé, jamais levé). Destiné aux auteurs de packages.",
                },
            },
            {
                name: "translate",
                kind: "function",
                signature: `function translate(t: {
    key: string;
    localeLanguage: string;
    params?: Record<any, any> | null;
}): string;`,
                description: {
                    en: "Translates a key loaded by `translationLoaderConfig()`; same behaviour as `TranslationLoader.t()`.",
                    fr: "Traduit une clé chargée par `translationLoaderConfig()` ; même comportement que `TranslationLoader.t()`.",
                },
            },
        ],
    },
    {
        name: "opticore-logger",
        version: "1.0.37",
        slug: "opticore-logger",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/logging",
        summary: {
            en: "The application logger: leveled messages written to the console, a rotating file and an optional remote endpoint, with every value sanitised and secrets masked.",
            fr: "Le logger de l'application : messages par niveau écrits dans la console, un fichier avec rotation et un endpoint distant optionnel, chaque valeur étant assainie et les secrets masqués.",
        },
        install: "npm install opticore-logger",
        entries: [
            {
                name: "LoggerCore",
                kind: "class",
                signature: `class LoggerCore {
    constructor(config?: Partial<ILoggerConfig>);
    success(success: ILogSuccess): void;
    info(info: ILogInfo): void;
    warn(warn: ILogWarn): void;
    error(error: ILogErrorContent): void;
    deprecation(deprecation: ILogDeprecation): void;
    debug(message: string): void;
}`,
                description: {
                    en: "Defaults: every level, file `logs/app.log` (5 MB, rotated to `app-<timestamp>.log`), console on, remote off (`LOG_ENVIRONMENT_REMOTE_ENDPOINT`), environment `LOG_ENVIRONMENT ?? NODE_ENV ?? \"development\"`. `debug()` is ignored in production. A write failure goes to stderr and is never thrown.",
                    fr: "Par défaut : tous les niveaux, fichier `logs/app.log` (5 Mo, archivé en `app-<timestamp>.log`), console active, distant désactivé (`LOG_ENVIRONMENT_REMOTE_ENDPOINT`), environnement `LOG_ENVIRONMENT ?? NODE_ENV ?? \"development\"`. `debug()` est ignoré en production. Un échec d'écriture part sur stderr et n'est jamais levé.",
                },
            },
            {
                name: "sanitizeLogValue",
                kind: "function",
                signature: `function sanitizeLogValue(value: unknown, options?: ISanitizeLogOptions): string;`,
                description: {
                    en: "Turns any value into a single safe log line: line breaks written as `\\n`, control characters escaped and, unless `redactSecrets: false`, credentials masked.",
                    fr: "Transforme n'importe quelle valeur en une ligne de log sûre : sauts de ligne écrits `\\n`, caractères de contrôle échappés et, sauf `redactSecrets: false`, identifiants masqués.",
                },
            },
            {
                name: "redactSecrets",
                kind: "function",
                signature: `function redactSecrets(text: string): string;`,
                description: {
                    en: "Masks credentials in a text: user:password in URLs, `Bearer` / `Basic` tokens, JWTs, `password=`, `token=`...",
                    fr: "Masque les identifiants dans un texte : user:password dans les URL, jetons `Bearer` / `Basic`, JWT, `password=`, `token=`...",
                },
            },
            {
                name: "toLogString",
                kind: "function",
                signature: `function toLogString(value: unknown): string;`,
                description: {
                    en: "Converts any value (object, error, symbol, circular structure) to a string without throwing.",
                    fr: "Convertit n'importe quelle valeur (objet, erreur, symbole, structure circulaire) en chaîne sans jamais lever d'erreur.",
                },
            },
            {
                name: "ILoggerConfig",
                kind: "interface",
                signature: `interface ILoggerConfig {
    logLevels: string[];
    transports: {
        file?: { enabled: boolean; path: string; maxSizeMB?: number; rotate?: boolean };
        console?: { enabled: boolean };
        remote?: { enabled: boolean; endpoint: string };
    };
    format?: (
        timestamp: string,
        level: TLogLevels,
        title?: string,
        errorType?: any,
        stackTrace?: any,
        message?: string,
        httpCodeValue?: HttpStatusCode
    ) => IFormatLogger | string | undefined;
    environment: string;
}`,
                description: {
                    en: "Configuration of `LoggerCore`, merged transport by transport with the defaults. `logLevels` filters the levels written; `remote` posts `{ message }` with a 5 s timeout.",
                    fr: "Configuration de `LoggerCore`, fusionnée transport par transport avec les valeurs par défaut. `logLevels` filtre les niveaux écrits ; `remote` envoie `{ message }` avec un timeout de 5 s.",
                },
            },
            {
                name: "ILogInfo",
                kind: "interface",
                signature: `interface ILogInfo {
    title?: string;
    message?: string;
}`,
                description: { en: "Argument of `info()`.", fr: "Argument de `info()`." },
            },
            {
                name: "ILogSuccess",
                kind: "interface",
                signature: `interface ILogSuccess {
    title?: string;
    message?: string;
}`,
                description: { en: "Argument of `success()`.", fr: "Argument de `success()`." },
            },
            {
                name: "ILogWarn",
                kind: "interface",
                signature: `interface ILogWarn {
    title?: string;
    message: string;
}`,
                description: { en: "Argument of `warn()`.", fr: "Argument de `warn()`." },
            },
            {
                name: "ILogErrorContent",
                kind: "interface",
                signature: `interface ILogErrorContent {
    message: string;
    title?: string;
    errorType?: any;
    stackTrace?: any;
    httpCodeValue?: HttpStatusCode;
}`,
                description: {
                    en: "Argument of `error()`: pass the error's `name`, `stack` and the HTTP status it maps to.",
                    fr: "Argument de `error()` : passez le `name` et la `stack` de l'erreur, ainsi que le statut HTTP correspondant.",
                },
            },
            {
                name: "ILogDeprecation",
                kind: "interface",
                signature: `interface ILogDeprecation {
    title?: string;
    message: string;
}`,
                description: { en: "Argument of `deprecation()`.", fr: "Argument de `deprecation()`." },
            },
            {
                name: "IFormatLogger",
                kind: "interface",
                signature: `interface IFormatLogger {
    timestamp: string;
    level: TLogLevels;
    title?: string;
    errorType?: any;
    stackTrace?: any;
    message?: string;
    httpCodeValue?: HttpStatusCode;
}`,
                description: {
                    en: "A structured log entry, as a custom `format` function may return it.",
                    fr: "Une entrée de log structurée, telle qu'une fonction `format` personnalisée peut la renvoyer.",
                },
            },
            {
                name: "ISanitizeLogOptions",
                kind: "interface",
                signature: `interface ISanitizeLogOptions {
    keepNewlines?: boolean;
    redactSecrets?: boolean;
}`,
                description: {
                    en: "Options of `sanitizeLogValue()`: `keepNewlines` keeps real line feeds (a stack trace on the console), `redactSecrets` defaults to `true`.",
                    fr: "Options de `sanitizeLogValue()` : `keepNewlines` conserve les vrais sauts de ligne (une stack trace dans la console), `redactSecrets` vaut `true` par défaut.",
                },
            },
            {
                name: "logLevelsConstant",
                kind: "const",
                signature: `const logLevelsConstant: {
    readonly info: "INFO";
    readonly warn: "WARN";
    readonly error: "ERROR";
    readonly debug: "DEBUG";
    readonly success: "SUCCESS";
    readonly deprecation: "DEPRECATION";
};`,
                description: {
                    en: "The level names, to build `logLevels` without typos.",
                    fr: "Les noms de niveaux, pour construire `logLevels` sans faute de frappe.",
                },
            },
            {
                name: "CLevelColors",
                kind: "const",
                signature: `const CLevelColors: Record<string, string>;`,
                description: {
                    en: "The console label of each level, coloured with ANSI codes (`[WARN]` yellow, `[ERROR]` red, `[SUCCESS]` green, `[DEPRECATED]` yellow).",
                    fr: "L'étiquette console de chaque niveau, colorée en ANSI (`[WARN]` jaune, `[ERROR]` rouge, `[SUCCESS]` vert, `[DEPRECATED]` jaune).",
                },
            },
        ],
    },
    {
        name: "opticore-server-logger",
        version: "1.0.20",
        slug: "opticore-server-logger",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/logging",
        summary: {
            en: "Logs the lifecycle messages of the server and the framework (`SERVER`, `OPTICORE`) to a file, the console and an optional remote endpoint.",
            fr: "Journalise les messages de cycle de vie du serveur et du framework (`SERVER`, `OPTICORE`) dans un fichier, la console et un endpoint distant optionnel.",
        },
        install: "npm install opticore-server-logger",
        entries: [
            {
                name: "OpticoreLogger",
                kind: "class",
                signature: `class OpticoreLogger {
    constructor(config?: Partial<ILoggerConfig>);
    opticoreLog(opticoreLog: IFormatLogger): void;
    serverLog(server: IFormatLogger): void;
    watcherLog(watcher: IFormatLogger): void;
}

interface IFormatLogger {
    timestamp: string;
    level: TLogLevels;
    title?: string;
    typeName?: string;
    message?: string;
}`,
                description: {
                    en: "Writes lines `[LEVEL] timestamp | title | typeName - message`; `timestamp` and `level` of the argument are required by the type but ignored. Defaults: levels `SERVER` and `OPTICORE`, file `logs/app.log` (5 MB, rotated), console on, remote off. The config is merged shallowly; `watcherLog()` writes with the `SERVER` level.",
                    fr: "Écrit des lignes `[LEVEL] timestamp | title | typeName - message` ; `timestamp` et `level` de l'argument sont requis par le type mais ignorés. Par défaut : niveaux `SERVER` et `OPTICORE`, fichier `logs/app.log` (5 Mo, rotation), console active, distant désactivé. La config est fusionnée superficiellement ; `watcherLog()` écrit avec le niveau `SERVER`.",
                },
            },
            {
                name: "TLogLevels",
                kind: "type",
                signature: `type TLogLevels = "SERVER" | "OPTICORE" | "WATCHER";`,
                description: {
                    en: "The levels of the server logger.",
                    fr: "Les niveaux du logger serveur.",
                },
            },
        ],
    },
    {
        name: "opticore-watcher",
        version: "1.0.36",
        slug: "opticore-watcher",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/webapp",
        summary: {
            en: "File watching for your own tooling (`WatcherService`) and a hot reload watcher attached to an `http.Server`. The web app's built-in hot reload does not need it; its README is outdated, rely on this reference.",
            fr: "Surveillance de fichiers pour vos propres outils (`WatcherService`) et un watcher de rechargement à chaud attaché à un `http.Server`. Le rechargement à chaud intégré de l'application web n'en a pas besoin ; son README est obsolète, fiez-vous à cette référence.",
        },
        install: "npm install opticore-watcher",
        entries: [
            {
                name: "WatcherService",
                kind: "class",
                signature: `class WatcherService extends EventEmitter implements IWatcherService {
    constructor(config: IWatcherConfig);
    start(): void;
    stop(): void;
    addDirectory(dirPath: string): void;
    removeDirectory(dirPath: string): void;
    getStatus(): { watching: string[]; totalWatched: number; isRunning: boolean };
}`,
                description: {
                    en: "Watches folders recursively (no symbolic links, at most 64 levels deep) and emits `\"started\"`, `\"stopped\"`, `\"fileChanged\"` (with an `IFileChangeEvent`) and `\"error\"`. Every `IWatcherConfig` field is required.",
                    fr: "Surveille des dossiers récursivement (sans liens symboliques, 64 niveaux au plus) et émet `\"started\"`, `\"stopped\"`, `\"fileChanged\"` (avec un `IFileChangeEvent`) et `\"error\"`. Tous les champs d'`IWatcherConfig` sont obligatoires.",
                },
            },
            {
                name: "HotReloadWatcher",
                kind: "class",
                signature: `class HotReloadWatcher {
    constructor(config?: HotReloadConfig);
    attach(server: http.Server): Promise<void>;
}`,
                description: {
                    en: "Attached to a server: a changed project `.env` is reloaded in place; any other watched file closes the server gracefully and exits with code 0 (forced after 3 s), so run it under a restarting supervisor.",
                    fr: "Attaché à un serveur : un `.env` du projet modifié est rechargé sur place ; tout autre fichier surveillé ferme proprement le serveur et quitte avec le code 0 (forcé au bout de 3 s), à lancer donc sous un superviseur qui redémarre.",
                },
            },
            {
                name: "triggerFilePath",
                kind: "function",
                signature: `function triggerFilePath(rootDir: string): string | null;`,
                description: {
                    en: "Path of the restart trigger file, in a per-user temporary folder (0700); `null` when it cannot be created safely.",
                    fr: "Chemin du fichier déclencheur de redémarrage, dans un dossier temporaire propre à l'utilisateur (0700) ; `null` s'il ne peut pas être créé de façon sûre.",
                },
            },
            {
                name: "IWatcherConfig",
                kind: "interface",
                signature: `interface IWatcherConfig {
    extensions: string[];
    directories: string[];
    excludePatterns: string[];
    pollInterval: number;
    debounceDelay: number;
    recursive: boolean;
}`,
                description: {
                    en: "`extensions` with the dot (`\".ts\"`); `excludePatterns` are substrings or `*` globs.",
                    fr: "`extensions` avec le point (`\".ts\"`) ; `excludePatterns` sont des sous-chaînes ou des globs `*`.",
                },
            },
            {
                name: "IWatcherService",
                kind: "interface",
                signature: `interface IWatcherService {
    start(): void;
    stop(): void;
    addDirectory(path: string): void;
    removeDirectory(path: string): void;
    getStatus(): { watching: string[]; totalWatched: number; isRunning: boolean };
}`,
                description: {
                    en: "The contract implemented by `WatcherService`.",
                    fr: "Le contrat implémenté par `WatcherService`.",
                },
            },
            {
                name: "IFileChangeEvent",
                kind: "interface",
                signature: `interface IFileChangeEvent {
    filePath: string;
    eventType: "change" | "add" | "unlink" | "addDir" | "unlinkDir";
    extension: string;
    timestamp: Date;
}`,
                description: {
                    en: "Payload of the `\"fileChanged\"` event.",
                    fr: "Contenu de l'événement `\"fileChanged\"`.",
                },
            },
            {
                name: "HotReloadConfig",
                kind: "interface",
                signature: `interface HotReloadConfig {
    rootDir?: string;
    watchDirs?: string[];
    watchExtensions?: string[];
    ignore?: string[];
    envFile?: string;
    hotReloadExtensions?: string[];
    debounceMs?: number;
    restartOnCrash?: boolean;
    maxCrashRestarts?: number;
}`,
                description: {
                    en: "Also accepted by the `hotReload` option of the web app. Defaults: `rootDir` = cwd, extensions `.ts .js .mjs .cjs .json`, `envFile` `.env`, `debounceMs` 300; `node_modules`, `dist`, `.git`, `coverage`, `logs`... are always ignored. `restartOnCrash` / `maxCrashRestarts` are used by the web app supervisor only.",
                    fr: "Accepté aussi par l'option `hotReload` de l'application web. Par défaut : `rootDir` = cwd, extensions `.ts .js .mjs .cjs .json`, `envFile` `.env`, `debounceMs` 300 ; `node_modules`, `dist`, `.git`, `coverage`, `logs`... sont toujours ignorés. `restartOnCrash` / `maxCrashRestarts` ne servent qu'au superviseur de l'application web.",
                },
            },
            {
                name: "TFileWatcherEvent",
                kind: "type",
                signature: `type TFileWatcherEvent = "change" | "rename";`,
                description: {
                    en: "Raw event types of the file system watcher.",
                    fr: "Types d'événements bruts du watcher du système de fichiers.",
                },
            },
            {
                name: "TFileWatcherEvents",
                kind: "type",
                signature: `type TFileWatcherEvents = "started" | "stopped" | "fileChanged" | "codeChanged" | "configChanged" | "envChanged" | "error";`,
                description: {
                    en: "Event names of `WatcherService`; only `started`, `stopped`, `fileChanged` and `error` are emitted.",
                    fr: "Noms d'événements de `WatcherService` ; seuls `started`, `stopped`, `fileChanged` et `error` sont émis.",
                },
            },
        ],
    },
    {
        name: "opticore-request-call-event",
        version: "1.0.22",
        slug: "opticore-request-call-event",
        groupKey: "sb_mod_fundamentals",
        guide: "/docs/modules/webapp",
        summary: {
            en: "Logs every finished HTTP request (method, route, status) with sensitive data masked. Plugged in by the web app; its masking helpers are reusable.",
            fr: "Journalise chaque requête HTTP terminée (méthode, route, statut) en masquant les données sensibles. Branché par l'application web ; ses fonctions de masquage sont réutilisables.",
        },
        install: "npm install opticore-request-call-event",
        entries: [
            {
                name: "requestCallsEvent",
                kind: "function",
                signature: `function requestCallsEvent(
    req: Request,
    res: Response,
    host: string,
    port: number,
    loadingTime: any,
    environmentPath: any,
    localLanguage: string
): void;`,
                description: {
                    en: "Logs the request when the response finishes: 2xx/3xx as info, 401 and 404 with a dedicated message, other 4xx as client errors, 5xx as server errors. The content is only logged with `LOG_REQUEST_CONTENT=true` outside production; an HTML body is replaced by its SHA-256. Never stops the process.",
                    fr: "Journalise la requête à la fin de la réponse : 2xx/3xx en info, 401 et 404 avec un message dédié, les autres 4xx en erreurs client, les 5xx en erreurs serveur. Le contenu n'est journalisé qu'avec `LOG_REQUEST_CONTENT=true` hors production ; un corps HTML est remplacé par son empreinte SHA-256. N'arrête jamais le processus.",
                },
            },
            {
                name: "maskSensitiveData",
                kind: "function",
                signature: `function maskSensitiveData(value: unknown, options?: { query?: boolean }, depth?: number): unknown;`,
                description: {
                    en: "Replaces the values of sensitive keys (password, secret, token, authorization, cookie, api-key, jwt, session, otp... and, with `query: true`, code, state, pin) by `\"[REDACTED]\"`; beyond 8 levels a value becomes `\"[TRUNCATED]\"`.",
                    fr: "Remplace les valeurs des clés sensibles (password, secret, token, authorization, cookie, api-key, jwt, session, otp... et, avec `query: true`, code, state, pin) par `\"[REDACTED]\"` ; au-delà de 8 niveaux, une valeur devient `\"[TRUNCATED]\"`.",
                },
            },
            {
                name: "maskSensitiveBody",
                kind: "function",
                signature: `function maskSensitiveBody(body: unknown): unknown;`,
                description: {
                    en: "`maskSensitiveData()` for a response body: a JSON string is parsed, masked and serialised again; any other string is returned unchanged.",
                    fr: "`maskSensitiveData()` pour un corps de réponse : une chaîne JSON est analysée, masquée puis re-sérialisée ; toute autre chaîne est renvoyée telle quelle.",
                },
            },
            {
                name: "maskSensitiveUrl",
                kind: "function",
                signature: `function maskSensitiveUrl(url: string): string;`,
                description: {
                    en: "Masks the sensitive query parameters of a URL: `/cb?code=abc&page=2` → `/cb?code=[REDACTED]&page=2`.",
                    fr: "Masque les paramètres de query sensibles d'une URL : `/cb?code=abc&page=2` → `/cb?code=[REDACTED]&page=2`.",
                },
            },
            {
                name: "urlWithoutQuery",
                kind: "function",
                signature: `function urlWithoutQuery(url: string): string;`,
                description: {
                    en: "Drops the query string: returns `/x?(query not logged)`.",
                    fr: "Retire la query string : renvoie `/x?(query not logged)`.",
                },
            },
            {
                name: "notLogged",
                kind: "function",
                signature: `function notLogged(content: unknown): string;`,
                description: {
                    en: "Placeholder for content that is not logged: `\"(N characters, not logged)\"`.",
                    fr: "Texte de remplacement d'un contenu non journalisé : `\"(N characters, not logged)\"`.",
                },
            },
            {
                name: "showsRequestContent",
                kind: "function",
                signature: `function showsRequestContent(env?: NodeJS.ProcessEnv): boolean;`,
                description: {
                    en: "`true` when `LOG_REQUEST_CONTENT === \"true\"` and `NODE_ENV` is not `production`.",
                    fr: "`true` quand `LOG_REQUEST_CONTENT === \"true\"` et que `NODE_ENV` ne vaut pas `production`.",
                },
            },
            {
                name: "LoggerConfigRequestCallEvent",
                kind: "function",
                signature: `function LoggerConfigRequestCallEvent(envDir: any): {
    logLevels: string[];
    transports: {
        file: { enabled: boolean; maxSizeMB: number; rotate: boolean };
        console: { enabled: boolean };
        remote: { enabled: boolean; endpoint: string };
    };
    environment: string;
};`,
                description: {
                    en: "Builds a logger configuration from the `LOG_ENVIRONMENT_*` variables of the given `.env` file.",
                    fr: "Construit une configuration de logger à partir des variables `LOG_ENVIRONMENT_*` du fichier `.env` donné.",
                },
            },
        ],
    },
];
