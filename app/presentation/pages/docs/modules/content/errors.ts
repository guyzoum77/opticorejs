import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-http-response opticore-catch-exception-error`;

const envelopes = `import { ResponseHandler, HttpStatusCode } from "opticore-http-response";

ResponseHandler.success({ id: 42 }, "User created", HttpStatusCode.CREATED, "v1");
// { status: "success", message: "User created", statusCode: 201, data: { id: 42 }, apiVersion: "v1" }

ResponseHandler.error("Email already used", HttpStatusCode.CONFLICT, { email: "taken" });
// { status: "error", message: "Email already used", statusCode: 409, errors: { email: "taken" }, apiVersion: null }`;

const controller = `import { Request, Response } from "opticore-express";
import { HttpStatusCode, ResponseHandler } from "opticore-http-response";

export class InvoiceController {
    static async findById(req: Request, res: Response) {
        try {
            const invoice = await invoiceUseCase.findById(req.params.id);
            if (!invoice) {
                return res
                    .status(HttpStatusCode.NOT_FOUND)
                    .json(ResponseHandler.error(\`Invoice \${req.params.id} not found\`, HttpStatusCode.NOT_FOUND));
            }
            return res.status(HttpStatusCode.OK).json(ResponseHandler.success(invoice));
        } catch (error) {
            const message = error instanceof Error ? error.message : "Internal server error";
            return res
                .status(HttpStatusCode.INTERNAL_SERVER_ERROR)
                .json(ResponseHandler.error(message, HttpStatusCode.INTERNAL_SERVER_ERROR));
        }
    }
}`;

const httpException = `import { express, type Request, type Response, type NextFunction } from "opticore-express";
import { errorHandler, HttpExceptionService, HttpStatusCode, ResponseHandler } from "opticore-http-response";

const app = express();

app.post("/users", (req: Request, res: Response) => {
    if (!req.body?.email) {
        throw new HttpExceptionService("Validation failed", HttpStatusCode.UNPROCESSABLE_ENTITY, {
            email: "required",
        });
    }
    res.status(HttpStatusCode.CREATED).json(ResponseHandler.success({ id: 1 }, "User created", HttpStatusCode.CREATED));
});

// errorHandler takes ONE object: wrap it in a regular Express error middleware
app.use((err: unknown, req: Request, res: Response, next: NextFunction) =>
    errorHandler({ err, req, res, next })
);
// → 422 { status: "error", message: "Validation failed", statusCode: 422, errors: { email: "required" }, apiVersion: null }`;

const domainCodes = `import { ResponseHandler, statusForErrorCode } from "opticore-http-response";

// a domain error carrying a business code
export class AuthError extends Error {
    constructor(public readonly code: string) {
        super(code);
    }
}

// in the controller
try {
    await loginUseCase.execute(req.body);
} catch (e) {
    if (e instanceof AuthError) {
        const status = statusForErrorCode(e.code);   // "ACCOUNT_BANNED" → 403, unknown → 400
        return res.status(status).json(ResponseHandler.error(e.message, status));
    }
    throw e;
}`;

const processEvents = `import { CEvent, ServerListenEventError } from "opticore-catch-exception-error";

const events = new ServerListenEventError("en");   // "en" | "fr"

process.on(CEvent.uncaughtException, (e) => events.uncaughtException(e));      // logs, doesn't exit
process.on(CEvent.unhandledRejection, (r, p) => events.unhandledRejection(r, p));
process.on(CEvent.warning, (w) => events.warning(w));
process.on(CEvent.sigterm, (s) => events.sigtermSignalReceived(s));             // logs, then exit(0)`;

const expressHandler = `import EventEmitter from "node:events";
import { express, type Request, type Response, type NextFunction } from "opticore-express";
import { ServerListenEventError } from "opticore-catch-exception-error";

const app = express();
const events = new ServerListenEventError("fr");
const emitter = new EventEmitter();
emitter.on("error", (err: Error) => events.listenerError(err));

// ... routes ...

app.use((err: Error, req: Request, res: Response, next: NextFunction) =>
    events.expressErrorHandlingMiddleware(emitter, err, req, res, next)
);`;

const stackTrace = `import { CErrorName, StackTraceError, SystemErrors } from "opticore-catch-exception-error";
import { HttpStatusCode } from "opticore-http-response";

// an operational error with its HTTP code
throw new StackTraceError("Config missing", "ConfigError", HttpStatusCode.INTERNAL_SERVER_ERROR, true);

// log a system error with a translated message
server.on("error", (e: NodeJS.ErrnoException) => {
    if (e.code === CErrorName.eaddrinuse) new SystemErrors("fr").eAddrInUse(e);
});`;

export const errorsDoc: ModuleDocI18n = {
    en: {
        title: "Responses & errors",
        lede:
            "Every OptiCoreJS API speaks the same JSON contract. `opticore-http-response` builds the success and error envelopes and the business exceptions; " +
            "`opticore-catch-exception-error` turns errors and process events into translated logs without ever leaking details to the client.",
        packages: ["opticore-http-response", "opticore-catch-exception-error"],
        sections: [
            {
                id: "envelopes",
                title: "Response envelopes",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`ResponseHandler.success(data, message = \"Success\", statusCode = 200, apiVersion = null)` and " +
                            "`ResponseHandler.error(message, statusCode = 400, errors = null, apiVersion = null)` return plain objects with a stable shape:",
                    },
                    { kind: "code", tabs: ["envelopes.ts"], codes: [envelopes] },
                    {
                        kind: "callout",
                        title: "Important:",
                        text:
                            "`ResponseHandler` only **builds** the object; it doesn't set the HTTP status. Always pair it with `res.status(...)`.",
                    },
                    {
                        kind: "p",
                        text:
                            "`HttpStatusCode` is a complete enum of HTTP codes, from `CONTINUE` (100) to `NETWORK_AUTHENTICATION_REQUIRED` (511): `OK`, `CREATED`, `NO_CONTENT`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE_ENTITY`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`...",
                    },
                ],
            },
            {
                id: "controllers",
                title: "Use case: a controller",
                blocks: [
                    {
                        kind: "p",
                        text: "The pattern used by the generated controllers: call the use case, map the result to an envelope, and catch unexpected errors.",
                    },
                    { kind: "code", tabs: ["invoice.controller.ts"], codes: [controller] },
                ],
            },
            {
                id: "http-exception",
                title: "Throwing HTTP exceptions",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`new HttpExceptionService(message, statusCode, errors?)` is an `Error` that carries an HTTP status. Throw it anywhere and let `errorHandler` format the response.",
                    },
                    { kind: "code", tabs: ["users.ts"], codes: [httpException] },
                    {
                        kind: "list",
                        items: [
                            "An `HttpExceptionService` with an integer status between 400 and 599 keeps its message, status and `errors`.",
                            "Any other error, or an invalid status, becomes a **500 \"Internal Server Error\"**: the detail is never sent to the client.",
                            "If the headers are already sent, `next(err)` is called.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Note:",
                        text:
                            "`errorHandler` takes a single object `{ err, req, res, next }`, so it can't be passed directly to `app.use()`: wrap it as shown above.",
                    },
                ],
            },
            {
                id: "error-codes",
                title: "Use case: mapping business error codes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`statusForErrorCode(code, fallback = BAD_REQUEST)` converts a business code into an HTTP status, using the `ErrorCodeStatusConstant` table:",
                    },
                    {
                        kind: "list",
                        items: [
                            "**401** — `INVALID_CREDENTIALS`, `INVALID_REFRESH_TOKEN`, `REFRESH_TOKEN_REUSED`, `SOCIAL_AUTH_FAILED`, `UNAUTHORIZED`.",
                            "**403** — `ACCOUNT_BANNED`, `ACCOUNT_INACTIVE`, `FORBIDDEN`.",
                            "**409** — `SOCIAL_EMAIL_CONFLICT`.",
                            "Any other code → the fallback (400).",
                        ],
                    },
                    { kind: "code", tabs: ["login.controller.ts"], codes: [domainCodes] },
                ],
            },
            {
                id: "express-handler",
                title: "The global error handler",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-webapp` mounts a global error handler after your routes. You get it for free; the code below shows how it works if you use Express on its own.",
                    },
                    { kind: "code", tabs: ["app.ts"], codes: [expressHandler] },
                    {
                        kind: "list",
                        items: [
                            "A 4xx error carried by `err.status` or `err.statusCode` (malformed JSON, body too large...) keeps its code, with the standard HTTP text.",
                            "Any other error becomes a 500 with a fixed text (\"Internal Server Error\" / \"Erreur interne du serveur\"). The detail is only logged.",
                            "If the headers are already sent, the error goes to `next(err)`.",
                        ],
                    },
                ],
            },
            {
                id: "process-events",
                title: "Process events",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`ServerListenEventError` logs Node process events in English or French. The web application already subscribes to them; use it directly in scripts, workers or CLIs.",
                    },
                    { kind: "code", tabs: ["process.ts"], codes: [processEvents] },
                    {
                        kind: "list",
                        items: [
                            "Process — `uncaughtException`, `unhandledRejection`, `warning`, `processBeforeExit`, `exited`, `message`...",
                            "Workers — `workerCreated`, `workerError`, `workerExited`, `workerMessage`.",
                            "Signals — `sigtermSignalReceived`, `sighupSignalReceived`, `sigquitSignalReceived`, `sigusr2SignalReceived`, `sigbreakSignalReceived`, `resourceLimitSignalReceived` (SIGXCPU / SIGXFSZ, exit code `128 + n`).",
                            "Server — `serverClosing`, `dropNewConnection`, `hostUndefined`, `portUndefined`, `hostPortUndefined`.",
                            "`CEvent` and `CEventNameError` hold the event names, `CErrorName` the error names (`EADDRINUSE`...), `CCodeError` the Node `ERR_*` codes.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "`uncaughtException` is logged without exiting the process, while signals log and then call `process.exit(0)`. The listeners never throw, even with `null`, a Symbol or a circular object.",
                    },
                ],
            },
            {
                id: "error-classes",
                title: "Error classes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`StackTraceError(message, name, httpCode, isOperational)` describes an error with its HTTP code and whether it is operational (expected) or a bug. " +
                            "Family classes log a translated message for each kind of error, all built with `new X(lang)`:",
                    },
                    {
                        kind: "list",
                        items: [
                            "`JavaScriptErrors` — `evalError`, `rangeError`, `referenceError`, `syntaxError`, `typeError`, `uRIError`.",
                            "`AssertionErrors` — `assertionError` and the JavaScript errors.",
                            "`SystemErrors` — `eAcces`, `eAddrInUse`, `eConnRefused`, `eConnReset`, `eExist`, `eNoEnt`, `ePerm`, `ePipe`, `eTimedOut`...",
                            "`OpenSSLErrors` — `errOsSLEvpUnsupported`, `errOsSLBadDecrypt`, `errOsSLWrongFinalBlockLength`.",
                            "`InternalErrors` — `errInvalidArgType`, `errHttpHeadersSent`, `errStreamDestroyed`, `errTlsCertAltNameInvalid`...",
                        ],
                    },
                    { kind: "code", tabs: ["errors.ts"], codes: [stackTrace] },
                ],
            },
        ],
    },
    fr: {
        title: "Réponses & erreurs",
        lede:
            "Toutes les API OptiCoreJS parlent le même contrat JSON. `opticore-http-response` construit les enveloppes de succès et d'erreur ainsi que les exceptions métier ; " +
            "`opticore-catch-exception-error` transforme les erreurs et les événements du processus en logs traduits, sans jamais divulguer de détail au client.",
        packages: ["opticore-http-response", "opticore-catch-exception-error"],
        sections: [
            {
                id: "envelopes",
                title: "Enveloppes de réponse",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "`ResponseHandler.success(data, message = \"Success\", statusCode = 200, apiVersion = null)` et " +
                            "`ResponseHandler.error(message, statusCode = 400, errors = null, apiVersion = null)` renvoient des objets simples à la forme stable :",
                    },
                    { kind: "code", tabs: ["envelopes.ts"], codes: [envelopes] },
                    {
                        kind: "callout",
                        title: "Important :",
                        text:
                            "`ResponseHandler` ne fait que **construire** l'objet ; il ne fixe pas le code HTTP. Associez-le toujours à `res.status(...)`.",
                    },
                    {
                        kind: "p",
                        text:
                            "`HttpStatusCode` est une enum complète des codes HTTP, de `CONTINUE` (100) à `NETWORK_AUTHENTICATION_REQUIRED` (511) : `OK`, `CREATED`, `NO_CONTENT`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE_ENTITY`, `TOO_MANY_REQUESTS`, `INTERNAL_SERVER_ERROR`...",
                    },
                ],
            },
            {
                id: "controllers",
                title: "Cas d'usage : un contrôleur",
                blocks: [
                    {
                        kind: "p",
                        text: "Le modèle utilisé par les contrôleurs générés : appeler le cas d'usage, transformer le résultat en enveloppe et intercepter les erreurs inattendues.",
                    },
                    { kind: "code", tabs: ["invoice.controller.ts"], codes: [controller] },
                ],
            },
            {
                id: "http-exception",
                title: "Lever des exceptions HTTP",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`new HttpExceptionService(message, statusCode, errors?)` est une `Error` qui porte un code HTTP. Levez-la n'importe où et laissez `errorHandler` formater la réponse.",
                    },
                    { kind: "code", tabs: ["users.ts"], codes: [httpException] },
                    {
                        kind: "list",
                        items: [
                            "Une `HttpExceptionService` avec un code entier entre 400 et 599 conserve son message, son code et ses `errors`.",
                            "Toute autre erreur, ou un code invalide, devient un **500 « Internal Server Error »** : le détail n'est jamais envoyé au client.",
                            "Si les en-têtes sont déjà envoyés, `next(err)` est appelé.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "`errorHandler` prend un objet unique `{ err, req, res, next }` : on ne peut donc pas le passer directement à `app.use()`. Enveloppez-le comme ci-dessus.",
                    },
                ],
            },
            {
                id: "error-codes",
                title: "Cas d'usage : traduire les codes d'erreur métier",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`statusForErrorCode(code, fallback = BAD_REQUEST)` convertit un code métier en code HTTP à l'aide de la table `ErrorCodeStatusConstant` :",
                    },
                    {
                        kind: "list",
                        items: [
                            "**401** — `INVALID_CREDENTIALS`, `INVALID_REFRESH_TOKEN`, `REFRESH_TOKEN_REUSED`, `SOCIAL_AUTH_FAILED`, `UNAUTHORIZED`.",
                            "**403** — `ACCOUNT_BANNED`, `ACCOUNT_INACTIVE`, `FORBIDDEN`.",
                            "**409** — `SOCIAL_EMAIL_CONFLICT`.",
                            "Tout autre code → la valeur de repli (400).",
                        ],
                    },
                    { kind: "code", tabs: ["login.controller.ts"], codes: [domainCodes] },
                ],
            },
            {
                id: "express-handler",
                title: "Le gestionnaire d'erreurs global",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-webapp` monte un gestionnaire d'erreurs global après vos routes : vous n'avez rien à faire. Le code ci-dessous montre son fonctionnement si vous utilisez Express seul.",
                    },
                    { kind: "code", tabs: ["app.ts"], codes: [expressHandler] },
                    {
                        kind: "list",
                        items: [
                            "Une erreur 4xx portée par `err.status` ou `err.statusCode` (JSON mal formé, corps trop volumineux...) garde son code, avec le texte HTTP standard.",
                            "Toute autre erreur devient un 500 avec un texte fixe (« Internal Server Error » / « Erreur interne du serveur »). Le détail est seulement journalisé.",
                            "Si les en-têtes sont déjà envoyés, l'erreur part dans `next(err)`.",
                        ],
                    },
                ],
            },
            {
                id: "process-events",
                title: "Événements du processus",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`ServerListenEventError` journalise les événements du processus Node en anglais ou en français. L'application web s'y abonne déjà ; utilisez-le directement dans vos scripts, workers ou CLI.",
                    },
                    { kind: "code", tabs: ["process.ts"], codes: [processEvents] },
                    {
                        kind: "list",
                        items: [
                            "Processus — `uncaughtException`, `unhandledRejection`, `warning`, `processBeforeExit`, `exited`, `message`...",
                            "Workers — `workerCreated`, `workerError`, `workerExited`, `workerMessage`.",
                            "Signaux — `sigtermSignalReceived`, `sighupSignalReceived`, `sigquitSignalReceived`, `sigusr2SignalReceived`, `sigbreakSignalReceived`, `resourceLimitSignalReceived` (SIGXCPU / SIGXFSZ, code de sortie `128 + n`).",
                            "Serveur — `serverClosing`, `dropNewConnection`, `hostUndefined`, `portUndefined`, `hostPortUndefined`.",
                            "`CEvent` et `CEventNameError` contiennent les noms d'événements, `CErrorName` les noms d'erreurs (`EADDRINUSE`...), `CCodeError` les codes `ERR_*` de Node.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "`uncaughtException` est journalisé sans arrêter le processus, alors que les signaux journalisent puis appellent `process.exit(0)`. Les listeners ne lèvent jamais d'erreur, même avec `null`, un Symbol ou un objet circulaire.",
                    },
                ],
            },
            {
                id: "error-classes",
                title: "Classes d'erreurs",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`StackTraceError(message, name, httpCode, isOperational)` décrit une erreur avec son code HTTP et indique si elle est opérationnelle (attendue) ou s'il s'agit d'un bug. " +
                            "Des classes par famille journalisent un message traduit pour chaque type d'erreur, toutes construites avec `new X(lang)` :",
                    },
                    {
                        kind: "list",
                        items: [
                            "`JavaScriptErrors` — `evalError`, `rangeError`, `referenceError`, `syntaxError`, `typeError`, `uRIError`.",
                            "`AssertionErrors` — `assertionError` et les erreurs JavaScript.",
                            "`SystemErrors` — `eAcces`, `eAddrInUse`, `eConnRefused`, `eConnReset`, `eExist`, `eNoEnt`, `ePerm`, `ePipe`, `eTimedOut`...",
                            "`OpenSSLErrors` — `errOsSLEvpUnsupported`, `errOsSLBadDecrypt`, `errOsSLWrongFinalBlockLength`.",
                            "`InternalErrors` — `errInvalidArgType`, `errHttpHeadersSent`, `errStreamDestroyed`, `errTlsCertAltNameInvalid`...",
                        ],
                    },
                    { kind: "code", tabs: ["errors.ts"], codes: [stackTrace] },
                ],
            },
        ],
    },
};
