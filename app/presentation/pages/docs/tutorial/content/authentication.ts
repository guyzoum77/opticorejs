import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-jwt opticore-hashing-password`;

const usersMigration = `CREATE TABLE users (
    id uuid PRIMARY KEY,
    email text UNIQUE NOT NULL,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);`;

const runMigration = `psql "$DATABASE_URL" -f database/migrations/002_create_users.sql`;

const envSecret = `openssl rand -hex 32`;

const envFile = `JWT_ACCESS_SECRET=3f1c9a0e5b7d4c2a8e6f0b1d3c5a7e9f2b4d6f8a0c2e4a6b8d0f2a4c6e8b0d2f
JWT_ACCESS_EXPIRES_IN=15m`;

const generate = `npx create-feature-module`;

const authTree = `src/features/auth/
├── controllers/
│   └── auth.controller.ts
├── models/
│   └── auth.model.ts
├── repositories/
│   └── auth.repository.ts
├── routes/
│   ├── auth.router.handler.ts
│   └── auth.router.ts
├── services/
│   └── auth.service.ts
└── validators/
    └── auth.validator.ts`;

const authModel = `export class AuthModel {
    id: string;
    email: string;
    passwordHash: string;
    createdAt: Date;

    constructor(id: string, email: string, passwordHash: string, createdAt?: Date) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.createdAt = createdAt ?? new Date();
    }
}`;

const authRepository = `import { QueryBuilder, Sql } from "opticore-postgres";
import { AuthModel } from "../models/auth.model";
import { sql as defaultSql } from "../../../core/database/postgres";

interface UserRow {
    id: string;
    email: string;
    password_hash: string;
    created_at: Date;
}

export class AuthRepository {
    constructor(private readonly sql: Sql = defaultSql) {}

    async findByEmail(email: string): Promise<AuthModel | null> {
        const row: UserRow | null = await new QueryBuilder<UserRow>("users").where("email", email).first(this.sql);
        return row ? this.toModel(row) : null;
    }

    async create(model: AuthModel): Promise<AuthModel> {
        const row: UserRow | null = await new QueryBuilder<UserRow>("users").insert(this.sql, {
            id: model.id,
            email: model.email,
            password_hash: model.passwordHash,
            created_at: model.createdAt,
        });
        return this.toModel(row!);
    }

    private toModel(row: UserRow): AuthModel {
        return new AuthModel(row.id, row.email, row.password_hash, row.created_at);
    }
}`;

const authService = `import { randomBytes } from "node:crypto";
import { HashPasswordService } from "opticore-hashing-password";
import { JWToken } from "opticore-jwt";
import { AuthModel } from "../models/auth.model";
import { AuthRepository } from "../repositories/auth.repository";

const ALGORITHM = "sha512";
const ITERATIONS = 210_000;
const KEY_LENGTH = 64;

export class EmailAlreadyUsedError extends Error {}

export interface LoginResult {
    accessToken: string;
    tokenType: "Bearer";
    expiresIn: string;
}

export class AuthService {
    private readonly hasher: HashPasswordService = new HashPasswordService();

    constructor(private readonly repository: AuthRepository = new AuthRepository()) {}

    async register(email: string, password: string): Promise<AuthModel> {
        const normalized: string = email.trim().toLowerCase();
        if (await this.repository.findByEmail(normalized)) {
            throw new EmailAlreadyUsedError(normalized);
        }

        const salt: string = randomBytes(16).toString("hex");
        const hashed = await this.hasher.hashPassword(password, salt, ALGORITHM, ITERATIONS, KEY_LENGTH, "hex", "");
        if (!hashed) {
            throw new Error("The password could not be hashed");
        }

        return this.repository.create(new AuthModel(crypto.randomUUID(), normalized, hashed.signedHash));
    }

    async login(email: string, password: string): Promise<LoginResult | null> {
        const account: AuthModel | null = await this.repository.findByEmail(email.trim().toLowerCase());
        if (!account) {
            return null;
        }

        const valid: boolean = await this.hasher.verifyHashPassword(
            "",
            account.passwordHash,
            null,
            password,
            ALGORITHM,
            ITERATIONS,
            KEY_LENGTH,
            "hex",
            ""
        );
        if (!valid) {
            return null;
        }

        const expiresIn: string = process.env.JWT_ACCESS_EXPIRES_IN ?? "15m";
        const accessToken: string = JWToken.sign(
            { sub: account.id, email: account.email },
            process.env.JWT_ACCESS_SECRET ?? "",
            "HS256",
            "sha256",
            { expiresIn }
        );

        return { accessToken, tokenType: "Bearer", expiresIn };
    }
}`;

const authController = `import { Request, Response } from "opticore-express";
import { ResponseHandler, HttpStatusCode, IResponseHandlerSuccessData } from "opticore-http-response";
import { AuthService, EmailAlreadyUsedError, LoginResult } from "../services/auth.service";

type TAuthResponse = IResponseHandlerSuccessData | ReturnType<typeof ResponseHandler.error>;

export class AuthController {
    private static buildService(): AuthService {
        return new AuthService();
    }

    static async register(req: Request, res: Response): Promise<TAuthResponse> {
        try {
            const { email, password } = req.body;
            const account = await AuthController.buildService().register(email, password);
            return AuthController.reply(
                res,
                ResponseHandler.success({ id: account.id, email: account.email }, "created", HttpStatusCode.CREATED)
            );
        } catch (error) {
            if (error instanceof EmailAlreadyUsedError) {
                return AuthController.reply(res, ResponseHandler.error("Email already used", HttpStatusCode.CONFLICT));
            }
            return AuthController.reply(res, AuthController.handleError());
        }
    }

    static async login(req: Request, res: Response): Promise<TAuthResponse> {
        try {
            const { email, password } = req.body;
            const result: LoginResult | null = await AuthController.buildService().login(email, password);
            if (!result) {
                return AuthController.reply(res, ResponseHandler.error("Invalid credentials", HttpStatusCode.UNAUTHORIZED));
            }
            return AuthController.reply(res, ResponseHandler.success(result, "success", HttpStatusCode.OK));
        } catch {
            return AuthController.reply(res, AuthController.handleError());
        }
    }

    private static reply(res: Response, body: TAuthResponse): TAuthResponse {
        res.status(body.statusCode);
        return body;
    }

    private static handleError() {
        return ResponseHandler.error("Internal server error", HttpStatusCode.INTERNAL_SERVER_ERROR);
    }
}`;

const authValidator = `import { ValidationSchema } from "opticore-validator";

export const credentialsSchema: ValidationSchema = {
    email: [
        { rule: "required", message: "email is required" },
        { rule: "email", message: "email is invalid" },
    ],
    password: [
        { rule: "required", message: "password is required" },
        { rule: "string" },
        { rule: "minLength", args: [12], message: "password must contain at least 12 characters" },
    ],
};`;

const authRouterHandler = `import { OpticoreRoutingFactory, ICustomContext, IMultipleRouteDefinition } from "opticore-router";
import { validate } from "opticore-validator";
import { AuthController } from "../controllers/auth.controller";
import { credentialsSchema } from "../validators/auth.validator";

export const AuthHandlerRouter: () => IMultipleRouteDefinition = () => {
    return OpticoreRoutingFactory.routes(
        AuthController,
        [
            {
                path: \`/auth/register\`,
                method: "post",
                middlewares: [validate(credentialsSchema)],
                handler: async (ctx: ICustomContext) => await AuthController.register(ctx.req, ctx.res)
            },
            {
                path: \`/auth/login\`,
                method: "post",
                middlewares: [validate(credentialsSchema)],
                handler: async (ctx: ICustomContext) => await AuthController.login(ctx.req, ctx.res)
            }
        ]
    );
};`;

const guard = `import { NextFunction, Request, Response } from "opticore-express";
import { HttpStatusCode, ResponseHandler } from "opticore-http-response";
import { JWToken } from "opticore-jwt";

export const requireJwt = (req: Request, res: Response, next: NextFunction): void => {
    const header: string = req.headers.authorization ?? "";
    const token: string = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";

    const result = JWToken.verify(token, process.env.JWT_ACCESS_SECRET ?? "", "sha256", { algorithm: "HS256" });
    if (result.status !== "VALID") {
        res
            .status(HttpStatusCode.UNAUTHORIZED)
            .json(ResponseHandler.error("Authentication required", HttpStatusCode.UNAUTHORIZED));
        return;
    }

    res.locals.userId = result.payload?.sub;
    next();
};`;

const booksRouterHandler = `import { OpticoreRoutingFactory, ICustomContext, IMultipleRouteDefinition } from "opticore-router";
import { validate } from "opticore-validator";
import { BooksController } from "../adapters/controllers/books.controller";
import { createBooksSchema, updateBooksSchema } from "../../application/validators/books.validator";
import { requireJwt } from "../../../../helpers/middleware/auth.guard";

export const BooksHandlerRouter: () => IMultipleRouteDefinition = () => {
    return OpticoreRoutingFactory.routes(
        BooksController,
        [
            {
                path: \`/books\`,
                method: "post",
                middlewares: [requireJwt, validate(createBooksSchema)],
                handler: async (ctx: ICustomContext) => await BooksController.create(ctx.req, ctx.res)
            },
            {
                path: \`/books\`,
                method: "get",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.findAll(ctx.req, ctx.res)
            },
            {
                path: \`/books/:id\`,
                method: "get",
                middlewares: [],
                handler: async (ctx: ICustomContext) => await BooksController.findById(ctx.req, ctx.res)
            },
            {
                path: \`/books/:id\`,
                method: "put",
                middlewares: [requireJwt, validate(updateBooksSchema)],
                handler: async (ctx: ICustomContext) => await BooksController.update(ctx.req, ctx.res)
            },
            {
                path: \`/books/:id\`,
                method: "delete",
                middlewares: [requireJwt],
                handler: async (ctx: ICustomContext) => await BooksController.delete(ctx.req, ctx.res)
            }
        ]
    );
};`;

const checkpoint = `curl -i -X POST http://localhost:4200/auth/register \\
     -H "Content-Type: application/json" \\
     -d '{"email":"ada@example.com","password":"correct-horse-battery"}'

curl -s -X POST http://localhost:4200/auth/login \\
     -H "Content-Type: application/json" \\
     -d '{"email":"ada@example.com","password":"correct-horse-battery"}'

TOKEN="<the accessToken returned by the login>"

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"title":"Dune","author":"Frank Herbert"}'

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -H "Authorization: Bearer $TOKEN" \\
     -d '{"title":"Dune","author":"Frank Herbert"}'`;

const checkpointFr = `curl -i -X POST http://localhost:4200/auth/register \\
     -H "Content-Type: application/json" \\
     -d '{"email":"ada@example.com","password":"correct-horse-battery"}'

curl -s -X POST http://localhost:4200/auth/login \\
     -H "Content-Type: application/json" \\
     -d '{"email":"ada@example.com","password":"correct-horse-battery"}'

TOKEN="<l'accessToken renvoyé par le login>"

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -d '{"title":"Dune","author":"Frank Herbert"}'

curl -i -X POST http://localhost:4200/books \\
     -H "Content-Type: application/json" \\
     -H "Authorization: Bearer $TOKEN" \\
     -d '{"title":"Dune","author":"Frank Herbert"}'`;

const loginAnswer = `{
    "status": "success",
    "message": "success",
    "statusCode": 200,
    "data": {
        "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        "tokenType": "Bearer",
        "expiresIn": "15m"
    },
    "apiVersion": null
}`;

export const authenticationStep: ModuleDocI18n = {
    en: {
        title: "Secure the API",
        lede:
            "Anyone can still create, change or delete books. In this step we add accounts: users register with an email and a password, " +
            "log in to get a JWT, and only requests carrying a valid token may write to `/books`. Reading the catalogue stays public.",
        packages: ["opticore-jwt", "opticore-hashing-password", "opticore-validator", "opticore-postgres", "opticore-feature-component"],
        sections: [
            {
                id: "plan",
                title: "What we add",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "a `users` table that stores the email and a **hash** of the password, never the password itself;",
                            "an `auth` feature with `POST /auth/register` and `POST /auth/login`;",
                            "a `requireJwt` guard, placed in front of `POST`, `PUT` and `DELETE /books`.",
                        ],
                    },
                    { kind: "p", text: "Install the two security packages:" },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                ],
            },
            {
                id: "users-table",
                title: "The users table and the JWT secret",
                blocks: [
                    { kind: "p", text: "Add a second migration next to the books one, then run it:" },
                    {
                        kind: "code",
                        tabs: ["database/migrations/002_create_users.sql", "shell"],
                        codes: [usersMigration, runMigration],
                        lang: "sh",
                    },
                    {
                        kind: "p",
                        text:
                            "The template's `config/env/.env` already has empty `JWT_ACCESS_SECRET` and `JWT_ACCESS_EXPIRES_IN` keys. Generate a random secret " +
                            "of at least 32 bytes — `opticore-jwt` refuses to sign with a shorter HMAC key — and fill both keys:",
                    },
                    { kind: "code", tabs: ["shell", "config/env/.env"], codes: [envSecret, envFile], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Where the secret is read.",
                        text:
                            "`IEnvVariables` has no field for the JWT secret (only `jwtAccessExpiresInSeconds`), so the code reads `process.env.JWT_ACCESS_SECRET`. " +
                            "The `.env` file is loaded into `process.env` when the web server starts. Never commit a real secret.",
                    },
                ],
            },
            {
                id: "auth-feature",
                title: "Generate the auth feature",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Authentication is not a rich domain, so a **Simple component** is enough. Run the generator, choose `OptiCoreJs CLEAN Module`, " +
                            "name the feature `auth`, pick `Simple component`, and enter the methods `register, login`:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [generate], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "The generator creates `models/`, `repositories/`, `services/`, `controllers/` and `routes/`, and registers `AuthRouter` in " +
                            "`src/app/router/register.router.ts`. Add a `validators/` folder by hand; this is the layout at the end of the step:",
                    },
                    { kind: "tree", tabs: ["src/features/auth"], trees: [authTree] },
                    {
                        kind: "callout",
                        title: "Watch the HTTP verbs.",
                        text:
                            "`register` and `login` match none of the CRUD names, so the generated routes are `GET /auth/register` and `GET /auth/login`. " +
                            "Credentials must never travel in a URL: we switch both to `post` below.",
                    },
                ],
            },
            {
                id: "hash-and-sign",
                title: "Hash passwords and sign tokens",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Replace the generated model and repository: the model holds an account, the repository reads and writes the `users` table with the " +
                            "same shared connection as the books.",
                    },
                    { kind: "code", tabs: ["auth.model.ts", "auth.repository.ts"], codes: [authModel, authRepository] },
                    {
                        kind: "p",
                        text:
                            "The service does the real work. `register()` hashes the password with **PBKDF2-SHA512** (210 000 iterations, 64-byte key, a random " +
                            "16-byte salt) and stores `signedHash`, which is `salt$hash`. `login()` checks the password, then signs a JWT whose `sub` is the account id:",
                    },
                    { kind: "code", tabs: ["auth.service.ts"], codes: [authService] },
                    {
                        kind: "list",
                        items: [
                            "`hashPassword()` never throws: when it refuses the parameters it resolves `undefined`, hence the check.",
                            "`verifyHashPassword()` only reads the stored `salt$hash` (second argument) for PBKDF2 and compares in constant time.",
                            "`JWToken.sign(payload, secret, \"HS256\", \"sha256\", { expiresIn })`: for HS256 the HMAC digest is `sha256` — pass the same one to `verify()`.",
                            "An unknown email and a wrong password both return `null`: the API answers the same `401` so it does not reveal which accounts exist.",
                        ],
                    },
                ],
            },
            {
                id: "routes",
                title: "Controller, validation and routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The controller follows the books pattern: it returns `ResponseHandler` envelopes and sets the real HTTP status with `reply()`. " +
                            "An email already taken answers `409`, wrong credentials `401`:",
                    },
                    { kind: "code", tabs: ["auth.controller.ts"], codes: [authController] },
                    {
                        kind: "p",
                        text:
                            "Both routes validate the body before reaching the controller, and use `post`. The validator only checks the shape; passwords are not " +
                            "checked with the `password` rule, which refuses special characters:",
                    },
                    { kind: "code", tabs: ["auth.validator.ts", "auth.router.handler.ts"], codes: [authValidator, authRouterHandler] },
                ],
            },
            {
                id: "guard",
                title: "Protect the write routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The guard is a plain Express middleware. It reads the `Authorization: Bearer <token>` header, verifies the token — `JWToken.verify()` " +
                            "never throws, it returns `VALID`, `EXPIRED` or `INVALID` — and answers `401` unless the token is valid. On success the account id is " +
                            "kept in `res.locals.userId` for the next handlers:",
                    },
                    { kind: "code", tabs: ["src/helpers/middleware/auth.guard.ts"], codes: [guard] },
                    {
                        kind: "p",
                        text:
                            "opticore-router runs a route's `middlewares` in order before its handler. Put `requireJwt` **first** on the three write routes, so an " +
                            "anonymous request is refused before its body is even validated:",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts"], codes: [booksRouterHandler] },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Restart the server if it was not reloaded, then register, log in, and try to create a book with and without the token:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [checkpoint], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "the registration answers `201` with the account id and email (a second call answers `409`);",
                            "the login answers `200` with the token below;",
                            "the first `POST /books` answers `401` `Authentication required`, the second one `201`;",
                            "`GET /books` still answers without a token.",
                        ],
                    },
                    { kind: "code", tabs: ["login response"], codes: [loginAnswer] },
                    {
                        kind: "p",
                        text:
                            "The API is now complete. In the next step we make sure it stays correct: unit tests for the use case and HTTP tests for the guard and the validation.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Sécuriser l'API",
        lede:
            "N'importe qui peut encore créer, modifier ou supprimer des livres. Dans cette étape, on ajoute des comptes : un utilisateur s'inscrit avec un e-mail " +
            "et un mot de passe, se connecte pour obtenir un JWT, et seules les requêtes portant un jeton valide peuvent écrire sur `/books`. La lecture du catalogue reste publique.",
        packages: ["opticore-jwt", "opticore-hashing-password", "opticore-validator", "opticore-postgres", "opticore-feature-component"],
        sections: [
            {
                id: "plan",
                title: "Ce que l'on ajoute",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "une table `users` qui stocke l'e-mail et une **empreinte** du mot de passe, jamais le mot de passe lui-même ;",
                            "une feature `auth` avec `POST /auth/register` et `POST /auth/login` ;",
                            "une garde `requireJwt`, placée devant `POST`, `PUT` et `DELETE /books`.",
                        ],
                    },
                    { kind: "p", text: "Installez les deux packages de sécurité :" },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                ],
            },
            {
                id: "users-table",
                title: "La table users et le secret JWT",
                blocks: [
                    { kind: "p", text: "Ajoutez une seconde migration à côté de celle des livres, puis exécutez-la :" },
                    {
                        kind: "code",
                        tabs: ["database/migrations/002_create_users.sql", "shell"],
                        codes: [usersMigration, runMigration],
                        lang: "sh",
                    },
                    {
                        kind: "p",
                        text:
                            "Le `config/env/.env` du template contient déjà les clés vides `JWT_ACCESS_SECRET` et `JWT_ACCESS_EXPIRES_IN`. Générez un secret aléatoire " +
                            "d'au moins 32 octets — `opticore-jwt` refuse de signer avec une clé HMAC plus courte — et remplissez les deux clés :",
                    },
                    { kind: "code", tabs: ["shell", "config/env/.env"], codes: [envSecret, envFile], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Où le secret est lu.",
                        text:
                            "`IEnvVariables` n'a pas de champ pour le secret JWT (seulement `jwtAccessExpiresInSeconds`) : le code lit donc `process.env.JWT_ACCESS_SECRET`. " +
                            "Le fichier `.env` est chargé dans `process.env` au démarrage du serveur web. Ne commitez jamais un vrai secret.",
                    },
                ],
            },
            {
                id: "auth-feature",
                title: "Générer la feature auth",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "L'authentification n'est pas un domaine riche : un **Simple component** suffit. Lancez le générateur, choisissez `OptiCoreJs CLEAN Module`, " +
                            "nommez la feature `auth`, choisissez `Simple component` et saisissez les méthodes `register, login` :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [generate], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Le générateur crée `models/`, `repositories/`, `services/`, `controllers/` et `routes/`, et enregistre `AuthRouter` dans " +
                            "`src/app/router/register.router.ts`. Ajoutez un dossier `validators/` à la main ; voici l'organisation à la fin de l'étape :",
                    },
                    { kind: "tree", tabs: ["src/features/auth"], trees: [authTree] },
                    {
                        kind: "callout",
                        title: "Attention aux verbes HTTP.",
                        text:
                            "`register` et `login` ne correspondent à aucun nom CRUD : les routes générées sont donc `GET /auth/register` et `GET /auth/login`. " +
                            "Des identifiants ne doivent jamais passer dans une URL : on passe les deux en `post` plus bas.",
                    },
                ],
            },
            {
                id: "hash-and-sign",
                title: "Hacher les mots de passe et signer les jetons",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Remplacez le modèle et le repository générés : le modèle représente un compte, le repository lit et écrit la table `users` avec la même " +
                            "connexion partagée que les livres.",
                    },
                    { kind: "code", tabs: ["auth.model.ts", "auth.repository.ts"], codes: [authModel, authRepository] },
                    {
                        kind: "p",
                        text:
                            "Le service fait le vrai travail. `register()` hache le mot de passe en **PBKDF2-SHA512** (210 000 itérations, clé de 64 octets, sel " +
                            "aléatoire de 16 octets) et stocke `signedHash`, c'est-à-dire `sel$empreinte`. `login()` vérifie le mot de passe, puis signe un JWT dont le `sub` est l'id du compte :",
                    },
                    { kind: "code", tabs: ["auth.service.ts"], codes: [authService] },
                    {
                        kind: "list",
                        items: [
                            "`hashPassword()` ne lève jamais d'erreur : s'il refuse les paramètres, il renvoie `undefined`, d'où la vérification.",
                            "`verifyHashPassword()` ne lit que le `sel$empreinte` stocké (deuxième argument) en PBKDF2 et compare en temps constant.",
                            "`JWToken.sign(payload, secret, \"HS256\", \"sha256\", { expiresIn })` : en HS256, le condensat HMAC est `sha256` — passez le même à `verify()`.",
                            "Un e-mail inconnu et un mauvais mot de passe renvoient tous deux `null` : l'API répond le même `401` pour ne pas révéler quels comptes existent.",
                        ],
                    },
                ],
            },
            {
                id: "routes",
                title: "Contrôleur, validation et routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le contrôleur suit le modèle des livres : il renvoie des enveloppes `ResponseHandler` et fixe le vrai code HTTP avec `reply()`. " +
                            "Un e-mail déjà pris répond `409`, de mauvais identifiants `401` :",
                    },
                    { kind: "code", tabs: ["auth.controller.ts"], codes: [authController] },
                    {
                        kind: "p",
                        text:
                            "Les deux routes valident le corps avant d'atteindre le contrôleur, et utilisent `post`. Le validateur ne vérifie que la forme ; les mots de passe " +
                            "ne passent pas par la règle `password`, qui refuse les caractères spéciaux :",
                    },
                    { kind: "code", tabs: ["auth.validator.ts", "auth.router.handler.ts"], codes: [authValidator, authRouterHandler] },
                ],
            },
            {
                id: "guard",
                title: "Protéger les routes d'écriture",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "La garde est un simple middleware Express. Elle lit l'en-tête `Authorization: Bearer <token>`, vérifie le jeton — `JWToken.verify()` " +
                            "ne lève jamais d'erreur, il renvoie `VALID`, `EXPIRED` ou `INVALID` — et répond `401` si le jeton n'est pas valide. En cas de succès, l'id " +
                            "du compte est gardé dans `res.locals.userId` pour les handlers suivants :",
                    },
                    { kind: "code", tabs: ["src/helpers/middleware/auth.guard.ts"], codes: [guard] },
                    {
                        kind: "p",
                        text:
                            "opticore-router exécute les `middlewares` d'une route dans l'ordre, avant son handler. Placez `requireJwt` **en premier** sur les trois " +
                            "routes d'écriture : une requête anonyme est refusée avant même que son corps soit validé.",
                    },
                    { kind: "code", tabs: ["books.router.handler.ts"], codes: [booksRouterHandler] },
                ],
            },
            {
                id: "checkpoint",
                title: "Point d'étape",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Redémarrez le serveur s'il ne s'est pas rechargé, puis inscrivez-vous, connectez-vous et essayez de créer un livre avec et sans le jeton :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [checkpointFr], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "l'inscription répond `201` avec l'id et l'e-mail du compte (un second appel répond `409`) ;",
                            "la connexion répond `200` avec le jeton ci-dessous ;",
                            "le premier `POST /books` répond `401` `Authentication required`, le second `201` ;",
                            "`GET /books` répond toujours sans jeton.",
                        ],
                    },
                    { kind: "code", tabs: ["réponse du login"], codes: [loginAnswer] },
                    {
                        kind: "p",
                        text:
                            "L'API est maintenant complète. À l'étape suivante, on s'assure qu'elle le reste : des tests unitaires pour le use case et des tests HTTP pour la garde et la validation.",
                    },
                ],
            },
        ],
    },
};
