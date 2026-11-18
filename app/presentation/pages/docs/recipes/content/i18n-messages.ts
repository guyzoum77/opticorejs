import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const enJson = `{
  "booksNotFound": "Book {id} not found",
  "booksCreated": "Book created",
  "booksDeleted": "Book deleted",
  "booksTitleRequired": "The title is required",
  "booksAuthorRequired": "The author is required",
  "booksYearRange": "The publication year must be between {min} and {max}"
}`;

const frJson = `{
  "booksNotFound": "Livre {id} introuvable",
  "booksCreated": "Livre créé",
  "booksDeleted": "Livre supprimé",
  "booksTitleRequired": "Le titre est obligatoire",
  "booksAuthorRequired": "L'auteur est obligatoire",
  "booksYearRange": "L'année de publication doit être comprise entre {min} et {max}"
}`;

const languageTs = `import { Request } from "opticore-express";
import { TranslationLoader } from "opticore-translator";

export const SUPPORTED_LANGUAGES = ["en", "fr"] as const;

export type TLang = (typeof SUPPORTED_LANGUAGES)[number];

export const requestLanguage = (req: Request, fallback: TLang = "en"): TLang => {
    const accepted: string | false = req.acceptsLanguages(...SUPPORTED_LANGUAGES);
    return accepted ? (accepted as TLang) : fallback;
};

export const translate = (req: Request, key: string, params: Record<string, unknown> = {}): string =>
    TranslationLoader.t(key, requestLanguage(req), params);`;

const controllerTs = `import { Request, Response } from "opticore-express";
import { ResponseHandler, HttpStatusCode } from "opticore-http-response";
import { translate } from "../../../../../core/i18n/language";

export class BooksController {
    static async create(req: Request, res: Response): Promise<TBooksResponse> {
        const book = await BooksController.buildUseCase().create(req.body);
        return BooksController.reply(res, ResponseHandler.success(book, translate(req, "booksCreated"), HttpStatusCode.CREATED));
    }

    static async findById(req: Request, res: Response): Promise<TBooksResponse> {
        const { id } = req.params;
        try {
            const book = await BooksController.buildUseCase().findById(id as string);
            return BooksController.reply(res, ResponseHandler.success(book, "success", HttpStatusCode.OK));
        } catch (error) {
            if (error instanceof BooksNotFoundException) {
                return BooksController.reply(
                    res,
                    ResponseHandler.error(translate(req, "booksNotFound", { id }), HttpStatusCode.NOT_FOUND)
                );
            }
            throw error;
        }
    }
}`;

const validatorTs = `import { NextFunction, Request, Response } from "opticore-express";
import { TranslationLoader } from "opticore-translator";
import { validate, ValidationSchema } from "opticore-validator";
import { requestLanguage, TLang } from "../../../../core/i18n/language";

const createBooksSchemaFor = (lang: TLang): ValidationSchema => ({
    title: [{ rule: "required", message: TranslationLoader.t("booksTitleRequired", lang) }],
    author: [{ rule: "required", message: TranslationLoader.t("booksAuthorRequired", lang) }],
    publishedYear: [
        {
            rule: "int",
            args: [{ min: 1450, max: 2100 }],
            message: TranslationLoader.t("booksYearRange", lang, { min: 1450, max: 2100 }),
        },
    ],
});

export const validateCreateBooks = (req: Request, res: Response, next: NextFunction): void => {
    validate(createBooksSchemaFor(requestLanguage(req)))(req, res, next);
};`;

const routeTs = `{
    path: "/books",
    method: "post",
    middlewares: [requireJwt, validateCreateBooks],
    handler: async (ctx: ICustomContext) => await BooksController.create(ctx.req, ctx.res)
}`;

const checkpoint = `curl -i http://localhost:4200/books/00000000-0000-0000-0000-000000000000 -H "Accept-Language: fr"

curl -i -X POST http://localhost:4200/books \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -H "Accept-Language: fr" \\
  -d '{"author":"Frank Herbert","publishedYear":3000}'`;

const checkpointOutput = `HTTP/1.1 404 Not Found
{"status":"error","message":"Livre 00000000-0000-0000-0000-000000000000 introuvable","statusCode":404,"errors":null,"apiVersion":null}

HTTP/1.1 400 Bad Request
{"status":"error","message":"Validation failed","statusCode":400,"errors":{"title":["Le titre est obligatoire"],"publishedYear":["L'année de publication doit être comprise entre 1450 et 2100"]},"apiVersion":null}`;

export const i18nMessagesRecipe: ModuleDocI18n = {
    en: {
        title: "Translate API messages",
        lede:
            "Answer in the client's language: messages stored in the project's translation files, the language picked from " +
            "`Accept-Language`, and translated response and validation messages.",
        packages: ["opticore-translator", "opticore-http-response", "opticore-validator", "opticore-express"],
        sections: [
            {
                id: "overview",
                title: "How translations are loaded",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A project created by the installer already has `src/utils/translations/message.translation.en.json` and `message.translation.fr.json`. " +
                            "At startup, the `webServerOptions` provider calls `LocalLanguageLoader`, which loads every JSON file of that folder into `TranslationLoader`, " +
                            "the process-wide store of `opticore-translator`. `TranslationLoader.t(key, lang, params)` then looks the key up in `message.translation.<lang>`.",
                    },
                    {
                        kind: "list",
                        items: [
                            "a key missing in a language is returned as is (`booksNotFound`), never `undefined`;",
                            "`{name}` placeholders are replaced by `params.name`; arrays are joined with `, `;",
                            "add your keys next to the framework's own: the files are merged, key by key.",
                        ],
                    },
                ],
            },
            {
                id: "messages",
                title: "Add the messages",
                blocks: [
                    {
                        kind: "code",
                        tabs: ["message.translation.en.json", "message.translation.fr.json"],
                        codes: [enJson, frJson],
                    },
                    {
                        kind: "p",
                        text: "Only add the new keys to the existing files: keep the ones the framework uses for its own logs.",
                    },
                ],
            },
            {
                id: "language",
                title: "Pick the language of the request",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`req.acceptsLanguages()` (Express) returns the best supported language of the `Accept-Language` header, or `false`. " +
                            "`translate(req, key, params)` combines it with `TranslationLoader.t()`.",
                    },
                    { kind: "code", tabs: ["src/core/i18n/language.ts"], codes: [languageTs] },
                ],
            },
            {
                id: "responses",
                title: "Translated responses and validation",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "In the controller, the message of `ResponseHandler.success()` / `.error()` comes from `translate()`. " +
                            "For validation, the schema is built **per request** in the right language: building it once at import time would run before `LocalLanguageLoader`, " +
                            "when no message is loaded yet, and every message would be its key.",
                    },
                    {
                        kind: "code",
                        tabs: ["books.controller.ts", "books.validator.ts", "books.router.handler.ts"],
                        codes: [controllerTs, validatorTs, routeTs],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "the top-level `message` of a validation error is always `\"Validation failed\"` (it comes from `opticore-validator`); only the per-field messages of the `errors` object are translated.",
                    },
                    {
                        kind: "callout",
                        title: "Every rule needs its message.",
                        text:
                            "When a field has a `required` rule, all its rules run even if it is absent: a missing `title` with `[required, string, maxLength]` reports three errors, " +
                            "two of them with the default English text (`Field title failed validation rule string`...). Give a translated `message` to every rule, or keep `required` alone as here.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "code", tabs: ["shell", "response"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Without the header, or with a language you do not support, the API answers in English. " +
                            "Going further: `/docs/modules/environment` (translation loading) and `/api/opticore-translator`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Traduire les messages de l'API",
        lede:
            "Répondre dans la langue du client : des messages rangés dans les fichiers de traduction du projet, la langue choisie à partir de " +
            "`Accept-Language`, et des messages de réponse et de validation traduits.",
        packages: ["opticore-translator", "opticore-http-response", "opticore-validator", "opticore-express"],
        sections: [
            {
                id: "overview",
                title: "Comment les traductions sont chargées",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un projet créé par l'installeur possède déjà `src/utils/translations/message.translation.en.json` et `message.translation.fr.json`. " +
                            "Au démarrage, le provider `webServerOptions` appelle `LocalLanguageLoader`, qui charge chaque fichier JSON de ce dossier dans `TranslationLoader`, " +
                            "le magasin global d'`opticore-translator`. `TranslationLoader.t(key, lang, params)` cherche ensuite la clé dans `message.translation.<lang>`.",
                    },
                    {
                        kind: "list",
                        items: [
                            "une clé absente dans une langue est renvoyée telle quelle (`booksNotFound`), jamais `undefined` ;",
                            "les marqueurs `{name}` sont remplacés par `params.name` ; les tableaux sont joints par `, ` ;",
                            "ajoutez vos clés à côté de celles du framework : les fichiers sont fusionnés clé par clé.",
                        ],
                    },
                ],
            },
            {
                id: "messages",
                title: "Ajouter les messages",
                blocks: [
                    {
                        kind: "code",
                        tabs: ["message.translation.en.json", "message.translation.fr.json"],
                        codes: [enJson, frJson],
                    },
                    {
                        kind: "p",
                        text: "Ajoutez seulement les nouvelles clés aux fichiers existants : gardez celles que le framework utilise pour ses propres logs.",
                    },
                ],
            },
            {
                id: "language",
                title: "Choisir la langue de la requête",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`req.acceptsLanguages()` (Express) renvoie la meilleure langue supportée de l'en-tête `Accept-Language`, ou `false`. " +
                            "`translate(req, key, params)` la combine avec `TranslationLoader.t()`.",
                    },
                    { kind: "code", tabs: ["src/core/i18n/language.ts"], codes: [languageTs] },
                ],
            },
            {
                id: "responses",
                title: "Réponses et validation traduites",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Dans le contrôleur, le message de `ResponseHandler.success()` / `.error()` vient de `translate()`. " +
                            "Pour la validation, le schéma est construit **à chaque requête** dans la bonne langue : le construire une seule fois à l'import passerait avant `LocalLanguageLoader`, " +
                            "quand aucun message n'est encore chargé, et chaque message vaudrait sa clé.",
                    },
                    {
                        kind: "code",
                        tabs: ["books.controller.ts", "books.validator.ts", "books.router.handler.ts"],
                        codes: [controllerTs, validatorTs, routeTs],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "le `message` principal d'une erreur de validation vaut toujours `\"Validation failed\"` (il vient d'`opticore-validator`) ; seuls les messages par champ de l'objet `errors` sont traduits.",
                    },
                    {
                        kind: "callout",
                        title: "Chaque règle a besoin de son message.",
                        text:
                            "Quand un champ a une règle `required`, toutes ses règles s'exécutent même s'il est absent : un `title` manquant avec `[required, string, maxLength]` remonte trois erreurs, " +
                            "dont deux avec le texte anglais par défaut (`Field title failed validation rule string`...). Donnez un `message` traduit à chaque règle, ou gardez `required` seul comme ici.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "code", tabs: ["shell", "réponse"], codes: [checkpoint, checkpointOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Sans l'en-tête, ou avec une langue non supportée, l'API répond en anglais. " +
                            "Pour aller plus loin : `/docs/modules/environment` (chargement des traductions) et `/api/opticore-translator`.",
                    },
                ],
            },
        ],
    },
};
