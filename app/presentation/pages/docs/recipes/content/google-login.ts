import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-social-auth-provider`;

const envFile = `GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-replace-me
OAUTH_STATE_SECRET=8f3a1c0e9b7d6f5a4c3e2b1d0f9a8c7e6b5d4f3a2c1e0b9d8f7a6c5e4b3d2f1a
SESSION_JWT_SECRET=2d4f6a8c0e1b3d5f7a9c2e4b6d8f0a1c3e5b7d9f2a4c6e8b0d1f3a5c7e9b2d4f
API_BASE_URL=http://localhost:4200
FRONTEND_URL=http://localhost:3000`;

const migration = `CREATE TABLE accounts (
    id uuid PRIMARY KEY,
    email text UNIQUE,
    name text,
    avatar_url text,
    email_verified boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE account_identities (
    provider text NOT NULL,
    provider_user_id text NOT NULL,
    account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
    PRIMARY KEY (provider, provider_user_id)
);`;

const repositories = `import { QueryBuilder } from "opticore-postgres";
import { IdentityRepository, TOAuthProvideName, UserEntity, UserRepository } from "opticore-social-auth-provider";
import { sql } from "../../../core/database/postgres";

interface AccountRow {
    id: string;
    email: string | null;
    name: string | null;
    avatar_url: string | null;
    email_verified: boolean;
}

interface IdentityRow {
    provider: string;
    provider_user_id: string;
    account_id: string;
}

const toUser = (row: AccountRow): UserEntity =>
    new UserEntity(row.id, row.name, row.email, row.avatar_url, row.email_verified);

export class PostgresAccountRepository implements UserRepository {
    async findUserById(id: string): Promise<UserEntity | null> {
        const row: AccountRow | null = await new QueryBuilder<AccountRow>("accounts").where("id", id).first(sql);
        return row ? toUser(row) : null;
    }

    async findUserByEmail(email: string): Promise<UserEntity | null> {
        const row: AccountRow | null = await new QueryBuilder<AccountRow>("accounts").where("email", email).first(sql);
        return row ? toUser(row) : null;
    }

    async create(input: Omit<UserEntity, "id">): Promise<UserEntity> {
        const row: AccountRow | null = await new QueryBuilder<AccountRow>("accounts").insert(sql, {
            id: crypto.randomUUID(),
            email: input.email,
            name: input.name,
            avatar_url: input.avatarUrl,
            email_verified: input.emailVerified,
        });
        return toUser(row!);
    }
}

export class PostgresIdentityRepository implements IdentityRepository {
    async findByProvider(provider: TOAuthProvideName, providerUserId: string): Promise<{ userId: string | null }> {
        const row: IdentityRow | null = await new QueryBuilder<IdentityRow>("account_identities")
            .where("provider", provider)
            .where("provider_user_id", providerUserId)
            .first(sql);
        return { userId: row?.account_id ?? null };
    }

    async link(userId: string, provider: TOAuthProvideName, providerUserId: string): Promise<void> {
        await new QueryBuilder<IdentityRow>("account_identities").insert(sql, {
            provider,
            provider_user_id: providerUserId,
            account_id: userId,
        });
    }
}`;

const session = `import { ISessionTokenOptions, JtiStoreService, SessionTokenService } from "opticore-social-auth-provider";

const jtiStore: JtiStoreService = new JtiStoreService();
let tokens: SessionTokenService | undefined;

export const sessionOptions = (): ISessionTokenOptions => ({
    jwtSecret: process.env.SESSION_JWT_SECRET,
    issuer: "bookshelf-api",
    audience: "bookshelf-web",
    accessTokenTtl: "15m",
    refreshTokenTtl: "30d",
    jtiStore,
    cookieOptions: { sameSite: "lax" },
});

export const sessionTokens = (): SessionTokenService => {
    tokens ??= new SessionTokenService(sessionOptions());
    return tokens;
};`;

const oauthProvider = `import { IMiddlewareDefinition } from "opticore-webapp";
import { OauthRouter } from "opticore-social-auth-provider";
import { LoggerCore } from "opticore-logger";
import { PostgresAccountRepository, PostgresIdentityRepository } from "../../features/accounts/infrastructure/account.repositories";
import { sessionOptions } from "../../features/accounts/infrastructure/session";

const logger: LoggerCore = new LoggerCore();

export const oauthMiddleware = (): IMiddlewareDefinition => {
    const { router } = OauthRouter({
        basePath: "/api/v1/auth",
        provider: {
            google: {
                clientId: process.env.GOOGLE_CLIENT_ID!,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
                redirectUri: \`\${process.env.API_BASE_URL}/api/v1/auth/google/register/callback\`,
            },
        },
        security: { stateSecret: process.env.OAUTH_STATE_SECRET! },
        session: sessionOptions(),
        repository: {
            userRepository: new PostgresAccountRepository(),
            identityRepository: new PostgresIdentityRepository(),
        },
        redirects: {
            successUrl: \`\${process.env.FRONTEND_URL}/dashboard\`,
            errorUrl: \`\${process.env.FRONTEND_URL}/login?error=oauth\`,
        },
        onError: (error, context) => {
            logger.warn({ title: \`OAuth \${context.step}\`, message: \`\${context.provider ?? "-"}: \${error.message}\` });
        },
    });

    return { handler: router };
};`;

const appConfig = `import { envPath, IWebServerConfig } from "opticore-webapp";
import { getEnvironmentValue } from "opticore-env-access";
import { registerRouter } from "../../app/router/register.router";
import { dependenciesProvider } from "../../helpers/providers/dependencies.provider";
import { webServerOptions } from "../providers/webServerOptions.provider";
import { connectPostgres } from "../providers/database.provider";
import { oauthMiddleware } from "../providers/oauth.provider";

getEnvironmentValue(envPath);

const REQUIRED = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "OAUTH_STATE_SECRET", "SESSION_JWT_SECRET", "API_BASE_URL", "FRONTEND_URL"];

export const appConfig: IWebServerConfig = {
    guards: [
        (): void => {
            const missing: string[] = REQUIRED.filter((name) => !process.env[name]);
            if (missing.length > 0) {
                throw new Error(\`Missing environment variables: \${missing.join(", ")}\`);
            }
        },
    ],
    server: webServerOptions,
    preMiddlewares: [oauthMiddleware],
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
};`;

const guard = `import { NextFunction, Request, Response } from "opticore-express";
import { HttpStatusCode, ResponseHandler } from "opticore-http-response";
import { sessionTokens } from "../../features/accounts/infrastructure/session";

const readCookie = (req: Request, name: string): string | undefined => {
    for (const part of (req.headers.cookie ?? "").split(";")) {
        const [key, ...value] = part.trim().split("=");
        if (key === name) {
            return decodeURIComponent(value.join("="));
        }
    }
    return undefined;
};

export const requireSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const token: string | undefined = readCookie(req, "access_token");
    try {
        if (!token) {
            throw new Error("No session");
        }
        res.locals.userId = (await sessionTokens().verifyAccessToken(token)).sub;
        next();
    } catch {
        res.status(HttpStatusCode.UNAUTHORIZED).json(ResponseHandler.error("Unauthenticated", HttpStatusCode.UNAUTHORIZED));
    }
};`;

const meRouter = `import { ICustomContext, OpticoreRoutingFactory, TFeatureRoutes } from "opticore-router";
import { ResponseHandler } from "opticore-http-response";
import { requireSession } from "../../../helpers/middleware/session.guard";

export const MeRouter: TFeatureRoutes = {
    routes: [
        OpticoreRoutingFactory.routes({ basePath: "/api/v1" }, [
            {
                path: "/me",
                method: "get",
                middlewares: [requireSession],
                handler: async ({ res }: ICustomContext) => ResponseHandler.success({ userId: res.locals.userId }),
            },
        ]),
    ],
};`;

const checkpoint = `open http://localhost:4200/api/v1/auth/google/register

curl -i http://localhost:4200/api/v1/me

curl -i --cookie "access_token=<value copied from the browser>" http://localhost:4200/api/v1/me

curl -i -X POST --cookie "refresh_token=<value copied from the browser>" http://localhost:4200/api/v1/auth/refresh`;

const frontLink = `<a href="http://localhost:4200/api/v1/auth/google/register">Continue with Google</a>`;

export const googleLoginRecipe: ModuleDocI18n = {
    en: {
        title: "Sign in with Google",
        lede:
            "Let users sign in with their Google account: `opticore-social-auth-provider` runs the OAuth 2.0 Authorization Code + PKCE flow, " +
            "creates or links the account in PostgreSQL and puts a session (access + refresh JWT) in HttpOnly cookies.",
        packages: ["opticore-social-auth-provider", "opticore-postgres", "opticore-webapp", "opticore-router", "opticore-http-response"],
        sections: [
            {
                id: "what-we-build",
                title: "What we build",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "A **Continue with Google** button on the front end, three routes on the API (`GET /api/v1/auth/google/register`, its `/callback`, " +
                            "`POST /api/v1/auth/refresh`) and a protected `GET /api/v1/me`. No Passport and no Google SDK: the package talks to Google itself.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`/register` creates a PKCE verifier, signs a short-lived `state`, stores it in an `oauth_state` cookie and redirects to Google.",
                            "`/register/callback` checks the `state` (anti-CSRF, single use), exchanges the code with the verifier, verifies Google's ID token and reads the profile.",
                            "The account is found by its Google identity, else **linked** to an existing account with the same **verified** e-mail, else created — then the session cookies are set and the browser goes to `successUrl`.",
                            "Any error redirects to `errorUrl`; `onError` tells you why.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Providers.",
                        text: "Google, Facebook and X (Twitter) are supported. GitHub is not. X returns no e-mail, so an X login can never be linked to an existing account by e-mail.",
                    },
                ],
            },
            {
                id: "setup",
                title: "Setup",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "In the Google Cloud console, create an **OAuth client ID** of type *Web application* and add the authorized redirect URI " +
                            "`http://localhost:4200/api/v1/auth/google/register/callback`. Then add the credentials and two random secrets of at least 32 bytes " +
                            "(the package refuses shorter ones) to `config/env/.env`:",
                    },
                    { kind: "code", tabs: [".env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "p",
                        text: "The accounts and their provider identities get their own tables:",
                    },
                    { kind: "code", tabs: ["database/migrations/003_create_accounts.sql"], codes: [migration], lang: "sh" },
                ],
            },
            {
                id: "repositories",
                title: "Implement the two repositories",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The package owns the flow, you own the storage: implement its `UserRepository` and `IdentityRepository` ports. Here with " +
                            "`opticore-postgres` and the shared connection `sql` of `src/core/database/postgres.ts` (see the tutorial, step 5).",
                    },
                    { kind: "code", tabs: ["src/features/accounts/infrastructure/account.repositories.ts"], codes: [repositories] },
                    {
                        kind: "p",
                        text:
                            "The session options are shared by the OAuth router and by your own guard, so that both sign and verify with the same secret, " +
                            "issuer and audience. They are built on first use, once `getEnvironmentValue(envPath)` has loaded `config/env/.env` into `process.env` " +
                            "(a module-level `process.env.SESSION_JWT_SECRET` could still be empty when the file is imported). `JtiStoreService` makes every refresh token usable once:",
                    },
                    { kind: "code", tabs: ["src/features/accounts/infrastructure/session.ts"], codes: [session] },
                    {
                        kind: "callout",
                        title: "Several instances?",
                        text:
                            "`JtiStoreService` and the default nonce store live in memory: with pm2 in cluster mode or several containers, pass shared stores " +
                            "(`jtiStore`, `security.nonceStore`) backed by Redis or your database, otherwise a callback or a refresh can land on an instance that never saw its state.",
                    },
                ],
            },
            {
                id: "mount",
                title: "Mount the OAuth router",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`OauthRouter()` returns an Express router whose routes already carry `basePath`: mount it without a path, ahead of the feature routes, " +
                            "with the `preMiddlewares` key of the startup configuration.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/bootstrap/providers/oauth.provider.ts", "src/bootstrap/config/app.config.ts"],
                        codes: [oauthProvider, appConfig],
                    },
                    {
                        kind: "p",
                        text: "The front end only needs a link; Google brings the user back to `successUrl` with the cookies set:",
                    },
                    { kind: "code", tabs: ["login.html"], codes: [frontLink], lang: "sh" },
                ],
            },
            {
                id: "protect",
                title: "Protect your routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`SessionTokenService.verifyAccessToken()` checks the `access_token` cookie (signature, algorithm, expiry, issuer, audience, revocation) " +
                            "and returns `{ sub }`, the account id. Put it in a middleware and use it on any route:",
                    },
                    {
                        kind: "code",
                        tabs: ["src/helpers/middleware/session.guard.ts", "src/features/accounts/routes/me.router.ts"],
                        codes: [guard, meRouter],
                    },
                    { kind: "p", text: "Add `MeRouter` to `registered([...])` in `src/app/router/register.router.ts`." },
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
                            "the browser goes to Google, then back to `http://localhost:3000/dashboard` with `access_token` and `refresh_token` cookies;",
                            "`GET /api/v1/me` without cookie answers **401**, with the access token **200** and `{ \"userId\": \"...\" }`;",
                            "`POST /api/v1/auth/refresh` answers **204** with new cookies; replaying the same refresh token answers **401**;",
                            "a row appears in `accounts` and in `account_identities`.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Going further: the full option reference is in `/docs/modules/social-auth` and every export in `/api/opticore-social-auth-provider`. " +
                            "For a service that only verifies tokens, see the recipe Sign JWTs with RSA keys.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Connexion avec Google",
        lede:
            "Permettre aux utilisateurs de se connecter avec leur compte Google : `opticore-social-auth-provider` déroule le flux OAuth 2.0 Authorization Code + PKCE, " +
            "crée ou relie le compte dans PostgreSQL et pose une session (JWT d'accès + de rafraîchissement) dans des cookies HttpOnly.",
        packages: ["opticore-social-auth-provider", "opticore-postgres", "opticore-webapp", "opticore-router", "opticore-http-response"],
        sections: [
            {
                id: "what-we-build",
                title: "Ce que nous construisons",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un bouton **Continuer avec Google** côté front, trois routes côté API (`GET /api/v1/auth/google/register`, son `/callback`, " +
                            "`POST /api/v1/auth/refresh`) et une route protégée `GET /api/v1/me`. Ni Passport ni SDK Google : le package dialogue lui-même avec Google.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`/register` crée un vérificateur PKCE, signe un `state` de courte durée, le range dans un cookie `oauth_state` et redirige vers Google.",
                            "`/register/callback` contrôle le `state` (anti-CSRF, usage unique), échange le code avec le vérificateur, vérifie l'ID token de Google et lit le profil.",
                            "Le compte est retrouvé par son identité Google, sinon **relié** à un compte existant ayant le même e-mail **vérifié**, sinon créé — puis les cookies de session sont posés et le navigateur part vers `successUrl`.",
                            "Toute erreur redirige vers `errorUrl` ; `onError` vous en donne la raison.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Fournisseurs.",
                        text: "Google, Facebook et X (Twitter) sont pris en charge, GitHub non. X ne renvoie pas d'e-mail : une connexion X ne peut donc jamais être reliée par e-mail à un compte existant.",
                    },
                ],
            },
            {
                id: "setup",
                title: "Mise en place",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Dans la console Google Cloud, créez un **ID client OAuth** de type *Application Web* et ajoutez l'URI de redirection autorisée " +
                            "`http://localhost:4200/api/v1/auth/google/register/callback`. Ajoutez ensuite les identifiants et deux secrets aléatoires d'au moins 32 octets " +
                            "(le package refuse les plus courts) à `config/env/.env` :",
                    },
                    { kind: "code", tabs: [".env"], codes: [envFile], lang: "sh" },
                    {
                        kind: "p",
                        text: "Les comptes et leurs identités chez les fournisseurs ont leurs propres tables :",
                    },
                    { kind: "code", tabs: ["database/migrations/003_create_accounts.sql"], codes: [migration], lang: "sh" },
                ],
            },
            {
                id: "repositories",
                title: "Implémenter les deux repositories",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le package gère le flux, vous gérez le stockage : implémentez ses ports `UserRepository` et `IdentityRepository`. Ici avec " +
                            "`opticore-postgres` et la connexion partagée `sql` de `src/core/database/postgres.ts` (voir le tutoriel, étape 5).",
                    },
                    { kind: "code", tabs: ["src/features/accounts/infrastructure/account.repositories.ts"], codes: [repositories] },
                    {
                        kind: "p",
                        text:
                            "Les options de session sont partagées par le routeur OAuth et par votre propre garde, pour que les deux signent et vérifient avec le même secret, " +
                            "le même émetteur et la même audience. Elles sont construites à la première utilisation, une fois que `getEnvironmentValue(envPath)` a chargé `config/env/.env` dans `process.env` " +
                            "(un `process.env.SESSION_JWT_SECRET` lu au niveau du module pourrait encore être vide à l'import du fichier). `JtiStoreService` rend chaque refresh token utilisable une seule fois :",
                    },
                    { kind: "code", tabs: ["src/features/accounts/infrastructure/session.ts"], codes: [session] },
                    {
                        kind: "callout",
                        title: "Plusieurs instances ?",
                        text:
                            "`JtiStoreService` et le magasin de nonces par défaut vivent en mémoire : avec pm2 en mode cluster ou plusieurs conteneurs, fournissez des magasins partagés " +
                            "(`jtiStore`, `security.nonceStore`) adossés à Redis ou à votre base, sinon un callback ou un rafraîchissement peut tomber sur une instance qui n'a jamais vu son état.",
                    },
                ],
            },
            {
                id: "mount",
                title: "Monter le routeur OAuth",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`OauthRouter()` renvoie un routeur Express dont les routes portent déjà `basePath` : montez-le sans chemin, avant les routes des features, " +
                            "avec la clé `preMiddlewares` de la configuration de démarrage.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/bootstrap/providers/oauth.provider.ts", "src/bootstrap/config/app.config.ts"],
                        codes: [oauthProvider, appConfig],
                    },
                    {
                        kind: "p",
                        text: "Le front n'a besoin que d'un lien ; Google ramène l'utilisateur vers `successUrl` avec les cookies posés :",
                    },
                    { kind: "code", tabs: ["login.html"], codes: [frontLink], lang: "sh" },
                ],
            },
            {
                id: "protect",
                title: "Protéger vos routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`SessionTokenService.verifyAccessToken()` contrôle le cookie `access_token` (signature, algorithme, expiration, émetteur, audience, révocation) " +
                            "et renvoie `{ sub }`, l'identifiant du compte. Placez-le dans un middleware et utilisez-le sur n'importe quelle route :",
                    },
                    {
                        kind: "code",
                        tabs: ["src/helpers/middleware/session.guard.ts", "src/features/accounts/routes/me.router.ts"],
                        codes: [guard, meRouter],
                    },
                    { kind: "p", text: "Ajoutez `MeRouter` à `registered([...])` dans `src/app/router/register.router.ts`." },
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
                            "le navigateur part chez Google, puis revient sur `http://localhost:3000/dashboard` avec les cookies `access_token` et `refresh_token` ;",
                            "`GET /api/v1/me` sans cookie répond **401**, avec le jeton d'accès **200** et `{ \"userId\": \"...\" }` ;",
                            "`POST /api/v1/auth/refresh` répond **204** avec de nouveaux cookies ; rejouer le même refresh token répond **401** ;",
                            "une ligne apparaît dans `accounts` et dans `account_identities`.",
                        ],
                    },
                    {
                        kind: "p",
                        text:
                            "Pour aller plus loin : toutes les options sont dans `/docs/modules/social-auth` et tous les exports dans `/api/opticore-social-auth-provider`. " +
                            "Pour un service qui ne fait que vérifier des jetons, voir la recette Signer des JWT avec des clés RSA.",
                    },
                ],
            },
        ],
    },
};
