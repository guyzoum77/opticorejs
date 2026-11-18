import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-validator`;

const schema = `// src/features/users/application/validators/register.validator.ts
import type { ValidationSchema } from "opticore-validator";

export const registerSchema: ValidationSchema = {
    email: [
        { rule: "required", message: "Email is required" },
        { rule: "email", message: "Invalid email address" },
    ],
    password: [
        { rule: "required" },
        { rule: "minLength", args: [12] },
        { rule: "containsUppercase", message: "One uppercase letter at least" },
        { rule: "containsDigit" },
    ],
    // optional: ignored by validate() when the field is absent
    age: [{ rule: "int", args: [{ min: 18, max: 120 }] }],
};`;

const middleware = `import { validate } from "opticore-validator";
import { registerSchema } from "../../application/validators/register.validator";

OpticoreRoutingFactory.routes({ basePath: "/api/v1/users" }, [
    {
        path: "/",
        method: "post",
        middlewares: [
            validate(
                registerSchema,
                { role: ["user", "admin"] },                  // enum whitelist
                {
                    apiVersion: "v1",
                    onValidationFailed: ({ method, url, errors }) =>
                        logger.warn({ title: "Validation", message: \`\${method} \${url} \${JSON.stringify(errors)}\` }),
                }
            ),
        ],
        handler: async ({ req, res }) => await UsersController.create(req, res),
    },
]);`;

const errorResponse = `// POST /api/v1/users  { "email": "nope", "role": "root" }
// HTTP 400
{
    "status": "error",
    "message": "Validation failed",
    "statusCode": 400,
    "errors": {
        "email": ["Invalid email address"],
        "password": ["Field password failed validation rule required  with arguments ."],
        "role": ["Field role must be one of: user, admin."]
    },
    "apiVersion": "v1"
}`;

const programmatic = `import { Validator } from "opticore-validator";

export class PublishArticleUseCase {
    async execute(input: unknown) {
        const errors = new Validator({
            status: [{ rule: "enum", args: [["draft", "published"]] }],
            slug: [{ rule: "required" }, { rule: "matches", args: ["^[a-z0-9-]+$"] }],
            coverUrl: [{ rule: "url" }],
        }).validate(input, { skipAbsentOptional: true });

        // {} when the data is valid
        if (Object.keys(errors).length > 0) {
            throw new HttpExceptionService("Invalid article", HttpStatusCode.UNPROCESSABLE_ENTITY, errors);
        }
        // ...
    }
}`;

const cli = `opticore validator make:validator
# or, standalone:
npx opticore-validator make:validator    # aliases: generate, mv`;

const cliTree = `src/features/
└── users/
    └── application/
        └── validators/
            └── register.validator.ts   # export const registerSchema: ValidationSchema`;

const gateway = `import { APIGateway, ValidationMiddleware } from "opticore-api-gateway";
import { registerSchema } from "./validators/register.validator";

const gateway = new APIGateway({
    port: 4200,
    services: [{ name: "user-service", url: "http://localhost:4201" }],
    routes: [
        {
            path: "/api/v1/users",
            method: "post",
            serviceName: "user-service",
            target: "http://localhost:4201",
            // rejected with 400 before reaching the service
            middlewares: [new ValidationMiddleware(registerSchema, "body")],
        },
    ],
});`;

const rulesEn = [
    "**Presence & type** — `required`, `notBlank`, `empty`, `string`, `boolean`, `object`, `array`, `json`.",
    "**Length & size** — `minLength(min)`, `maxLength(max)`, `length({ min, max })`, `size(n)`, `byteLength(min, max?)`.",
    "**Numbers** — `digit`, `integer`, `int({ min, max, lt, gt })`, `float`, `decimal`, `divisibleBy`.",
    "**Strings & format** — `alpha`, `alphanumeric`, `ascii`, `contains(seed)`, `equals(x)`, `matches(pattern, modifiers?)`, `fullWidth`, `halfWidth`, `hexadecimal`, `base32`, `base58`, `base64`, `dataURI`.",
    "**Passwords** — `password`, `containsUppercase`, `containsLowercase`, `containsDigit`, `containsSpecialChar`.",
    "**Web & network** — `email`, `url`, `fqdn`, `ip`, `ipv4`, `ipv6`, `jwt`, `hash(algo)`, `hexColor`, `hsl`.",
    "**Dates** — `date(options?)`, `dateTime`, `after({ date, format })`, `before(options)`, `iso8601`.",
    "**Lists** — `enum(allowedValues[])`.",
    "**Finance** — `creditCard`, `currency`, `iso4217`, `bic`, `abaRouting`, `btcAddress`, `in` (ISIN code).",
    "**Codes & identifiers** — `ean`, `imei`, `issn`, `identityCard(locale)`, `freightContainerID`, `iso6346`, `iso6391`, `iso31661Alpha2`, `iso31661Alpha3`, `latLong`, `bn`, `rc`.",
];

const rulesFr = [
    "**Présence & type** — `required`, `notBlank`, `empty`, `string`, `boolean`, `object`, `array`, `json`.",
    "**Longueur & taille** — `minLength(min)`, `maxLength(max)`, `length({ min, max })`, `size(n)`, `byteLength(min, max?)`.",
    "**Nombres** — `digit`, `integer`, `int({ min, max, lt, gt })`, `float`, `decimal`, `divisibleBy`.",
    "**Chaînes & formats** — `alpha`, `alphanumeric`, `ascii`, `contains(seed)`, `equals(x)`, `matches(pattern, modifiers?)`, `fullWidth`, `halfWidth`, `hexadecimal`, `base32`, `base58`, `base64`, `dataURI`.",
    "**Mots de passe** — `password`, `containsUppercase`, `containsLowercase`, `containsDigit`, `containsSpecialChar`.",
    "**Web & réseau** — `email`, `url`, `fqdn`, `ip`, `ipv4`, `ipv6`, `jwt`, `hash(algo)`, `hexColor`, `hsl`.",
    "**Dates** — `date(options?)`, `dateTime`, `after({ date, format })`, `before(options)`, `iso8601`.",
    "**Listes** — `enum(allowedValues[])`.",
    "**Finance** — `creditCard`, `currency`, `iso4217`, `bic`, `abaRouting`, `btcAddress`, `in` (code ISIN).",
    "**Codes & identifiants** — `ean`, `imei`, `issn`, `identityCard(locale)`, `freightContainerID`, `iso6346`, `iso6391`, `iso31661Alpha2`, `iso31661Alpha3`, `latLong`, `bn`, `rc`.",
];

export const validationDoc: ModuleDocI18n = {
    en: {
        title: "Validation",
        lede:
            "`opticore-validator` validates incoming data against declarative schemas: one array of rules per field, with optional custom messages. " +
            "It ships an Express middleware, a programmatic `Validator` class and a CLI that generates schemas for your features.",
        packages: ["opticore-validator"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "A schema (`ValidationSchema`) maps each field to a list of rules `{ rule, args?, message? }`. Every rule of every field runs, and each failure adds a message to the result. " +
                            "Without a custom `message`, the default one is `Field <field> failed validation rule <rule> with arguments <args>.`",
                    },
                    { kind: "code", tabs: ["register.validator.ts"], codes: [schema] },
                ],
            },
            {
                id: "middleware",
                title: "Validating a request body",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`validate(schema, enums?, options?)` returns an Express middleware that validates `req.body`. Put it in the `middlewares` of a route:",
                    },
                    { kind: "code", tabs: ["users.router.handler.ts", "400 response"], codes: [middleware, errorResponse] },
                    {
                        kind: "list",
                        items: [
                            "Absent fields are skipped unless they have a `required` rule (`skipAbsentOptional: true` is applied for you).",
                            "`enums` — a whitelist `{ field: [\"a\", \"b\"] }` checked in addition to the schema; message `Field f must be one of: a, b.`",
                            "`options.apiVersion` — copied into the error envelope.",
                            "`options.onValidationFailed({ method, url, errors })` — a hook to log or count rejected requests.",
                            "On failure the middleware answers **400** with `ResponseHandler.error(\"Validation failed\", 400, errors, apiVersion)` (see Responses & errors) and the handler is not called.",
                        ],
                    },
                ],
            },
            {
                id: "programmatic",
                title: "Programmatic validation",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Use the `Validator` class anywhere else: inside a use case, a queue consumer, a CSV import... `validate(data, options?)` returns `{}` when the data is valid, " +
                            "otherwise `{ field: [messages] }`.",
                    },
                    { kind: "code", tabs: ["publish-article.usecase.ts"], codes: [programmatic] },
                    {
                        kind: "callout",
                        title: "Note:",
                        text:
                            "without `{ skipAbsentOptional: true }`, an absent field fails all its rules, even if it has no `required` rule.",
                    },
                ],
            },
            {
                id: "rules",
                title: "Available rules",
                blocks: [
                    { kind: "p", text: "Rules are referenced by name; arguments are passed through `args` (the rule is called as `rule(value, ...args)`)." },
                    { kind: "list", items: rulesEn },
                ],
            },
            {
                id: "gotchas",
                title: "Good to know",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`in` validates an **ISIN** code, not a list of values. For a closed list, use `enum` with `args: [[\"a\", \"b\"]]`.",
                            "`password` requires at least 8 alphanumeric characters with a letter and a digit, and **rejects special characters**. For stronger policies, combine `minLength` with the `contains*` rules.",
                            "`integer` uses `Number.isInteger`: the string `\"5\"` fails. Use `int` or `digit` for values coming from query strings.",
                            "`required` rejects `null`, `undefined` and `\"\"`.",
                            "Only top-level keys are validated: there is no nested path nor array element validation (`object` and `array` only check the type).",
                            "An unknown rule name throws `Validation rule X is not defined.` — a typo is caught on the first request.",
                            "Only own properties are read: a `null` payload is treated as `{}` and `__proto__` cannot bypass the validation.",
                        ],
                    },
                ],
            },
            {
                id: "cli",
                title: "Generating a validator with the CLI",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The `make:validator` command asks for an existing feature under `src/features` and a schema name, then writes the file in the application layer of the feature:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cli], lang: "sh" },
                    { kind: "tree", tabs: ["Generated"], trees: [cliTree] },
                ],
            },
            {
                id: "gateway",
                title: "Validating at the API gateway",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The same schemas can be enforced at the edge with the `ValidationMiddleware` of `opticore-api-gateway`, so invalid payloads never reach your services:",
                    },
                    { kind: "code", tabs: ["gateway.ts"], codes: [gateway] },
                    {
                        kind: "callout",
                        title: "Note:",
                        text:
                            "`ValidationMiddleware` needs an Express response: use it when the gateway is mounted in `opticore-webapp` (see API Gateway).",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Validation",
        lede:
            "`opticore-validator` valide les données entrantes à partir de schémas déclaratifs : un tableau de règles par champ, avec des messages personnalisables. " +
            "Il fournit un middleware Express, une classe `Validator` utilisable dans le code et une CLI qui génère les schémas de vos features.",
        packages: ["opticore-validator"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Un schéma (`ValidationSchema`) associe à chaque champ une liste de règles `{ rule, args?, message? }`. Toutes les règles de tous les champs sont exécutées, et chaque échec ajoute un message au résultat. " +
                            "Sans `message` personnalisé, le message par défaut est `Field <champ> failed validation rule <règle> with arguments <args>.`",
                    },
                    { kind: "code", tabs: ["register.validator.ts"], codes: [schema] },
                ],
            },
            {
                id: "middleware",
                title: "Valider le corps d'une requête",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`validate(schema, enums?, options?)` renvoie un middleware Express qui valide `req.body`. Placez-le dans les `middlewares` d'une route :",
                    },
                    { kind: "code", tabs: ["users.router.handler.ts", "réponse 400"], codes: [middleware, errorResponse] },
                    {
                        kind: "list",
                        items: [
                            "Les champs absents sont ignorés, sauf s'ils ont une règle `required` (`skipAbsentOptional: true` est appliqué pour vous).",
                            "`enums` — une liste blanche `{ champ: [\"a\", \"b\"] }` vérifiée en plus du schéma ; message `Field f must be one of: a, b.`",
                            "`options.apiVersion` — recopié dans l'enveloppe d'erreur.",
                            "`options.onValidationFailed({ method, url, errors })` — un hook pour journaliser ou compter les requêtes rejetées.",
                            "En cas d'échec, le middleware répond **400** avec `ResponseHandler.error(\"Validation failed\", 400, errors, apiVersion)` (voir Réponses & erreurs) et le handler n'est pas appelé.",
                        ],
                    },
                ],
            },
            {
                id: "programmatic",
                title: "Validation dans le code",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Utilisez la classe `Validator` partout ailleurs : dans un cas d'usage, un consommateur de file, un import CSV... `validate(data, options?)` renvoie `{}` si les données sont valides, " +
                            "sinon `{ champ: [messages] }`.",
                    },
                    { kind: "code", tabs: ["publish-article.usecase.ts"], codes: [programmatic] },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "sans `{ skipAbsentOptional: true }`, un champ absent échoue sur toutes ses règles, même s'il n'a pas de règle `required`.",
                    },
                ],
            },
            {
                id: "rules",
                title: "Règles disponibles",
                blocks: [
                    { kind: "p", text: "Les règles sont désignées par leur nom ; les arguments passent par `args` (la règle est appelée sous la forme `rule(valeur, ...args)`)." },
                    { kind: "list", items: rulesFr },
                ],
            },
            {
                id: "gotchas",
                title: "Bon à savoir",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "`in` valide un code **ISIN**, pas une liste de valeurs. Pour une liste fermée, utilisez `enum` avec `args: [[\"a\", \"b\"]]`.",
                            "`password` exige au moins 8 caractères alphanumériques avec une lettre et un chiffre, et **refuse les caractères spéciaux**. Pour une politique plus stricte, combinez `minLength` avec les règles `contains*`.",
                            "`integer` utilise `Number.isInteger` : la chaîne `\"5\"` échoue. Utilisez `int` ou `digit` pour les valeurs issues d'une query string.",
                            "`required` refuse `null`, `undefined` et `\"\"`.",
                            "Seules les clés de premier niveau sont validées : pas de chemin imbriqué ni de validation des éléments d'un tableau (`object` et `array` ne vérifient que le type).",
                            "Un nom de règle inconnu lève `Validation rule X is not defined.` — une faute de frappe est détectée dès la première requête.",
                            "Seules les propriétés propres sont lues : un payload `null` est traité comme `{}` et `__proto__` ne permet pas de contourner la validation.",
                        ],
                    },
                ],
            },
            {
                id: "cli",
                title: "Générer un validateur avec la CLI",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La commande `make:validator` demande une feature existante dans `src/features` et un nom de schéma, puis écrit le fichier dans la couche application de la feature :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [cli], lang: "sh" },
                    { kind: "tree", tabs: ["Généré"], trees: [cliTree] },
                ],
            },
            {
                id: "gateway",
                title: "Valider au niveau de l'API Gateway",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les mêmes schémas peuvent être appliqués en entrée du système avec le `ValidationMiddleware` d'`opticore-api-gateway` : les payloads invalides n'atteignent jamais vos services.",
                    },
                    { kind: "code", tabs: ["gateway.ts"], codes: [gateway] },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "`ValidationMiddleware` a besoin d'une réponse Express : utilisez-le quand la passerelle est montée dans `opticore-webapp` (voir API Gateway).",
                    },
                ],
            },
        ],
    },
};
