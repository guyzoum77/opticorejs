import type { ModuleDocI18n, SequenceActor, SequenceStep } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-social-auth-provider`;

const envFile = `GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
FACEBOOK_CLIENT_ID=...
FACEBOOK_CLIENT_SECRET=...
TWITTER_CLIENT_ID=...
TWITTER_CLIENT_SECRET=...
OAUTH_STATE_SECRET=change-me-with-at-least-32-random-bytes
JWT_SECRET=change-me-with-at-least-32-random-bytes`;

const routerSetup = `import { OauthRouter, JtiStoreService } from "opticore-social-auth-provider";
import { userRepository } from "../adapters/repositories/user.repository";
import { identityRepository } from "../adapters/repositories/identity.repository";

export const { router: oauthRouter } = OauthRouter({
    provider: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            redirectUri: "https://api.example.com/api/v1/auth/google/register/callback",
        },
        facebook: {
            clientId: process.env.FACEBOOK_CLIENT_ID!,
            clientSecret: process.env.FACEBOOK_CLIENT_SECRET!,
            redirectUri: "https://api.example.com/api/v1/auth/facebook/register/callback",
        },
        twitter: {
            clientId: process.env.TWITTER_CLIENT_ID!,
            clientSecret: process.env.TWITTER_CLIENT_SECRET!,
            redirectUri: "https://api.example.com/api/v1/auth/twitter/register/callback",
        },
    },
    security: { stateSecret: process.env.OAUTH_STATE_SECRET! },
    session: {
        jwtSecret: process.env.JWT_SECRET!,
        issuer: "https://api.example.com",
        audience: "web",
        accessTokenTtl: "15m",
        refreshTokenTtl: "30d",
        jtiStore: new JtiStoreService(),
        cookieOptions: { sameSite: "lax" },
    },
    repository: { userRepository, identityRepository },
    redirects: {
        successUrl: "https://app.example.com/dashboard",
        errorUrl: "https://app.example.com/login?error=oauth",
    },
    basePath: "/api/v1/auth",
    onError: (err, ctx) => console.error(\`[oauth:\${ctx.step}]\`, ctx.provider, err.message),
});`;

const mount = `import { oauthRouter } from "./features/auth/infrastructure/routes/oauth.router";

export const appConfig: IWebServerConfig = {
    preMiddlewares: [{ handler: oauthRouter }],
};`;

const flowActors = (browser: string, provider: string): SequenceActor[] => [
    { id: "browser", label: browser },
    { id: "api", label: "API", sub: "OauthRouter" },
    { id: "provider", label: provider, sub: "Google · Facebook · X" },
];

const flowEn: SequenceStep[] = [
    { from: "browser", to: "api", label: "GET /auth/google/register" },
    { over: "api", note: "code_verifier + S256 challenge, signed state (HMAC)" },
    { from: "api", to: "browser", label: "302 authorize URL + oauth_state cookie", reply: true },
    { from: "browser", to: "provider", label: "user consents" },
    { from: "provider", to: "browser", label: "302 /callback?code=…&state=…", reply: true },
    { from: "browser", to: "api", label: "GET /auth/google/register/callback" },
    { over: "api", note: "check cookie == state, signature, expiry, one-time nonce" },
    { from: "api", to: "provider", label: "code + code_verifier" },
    { from: "provider", to: "api", label: "tokens + profile", reply: true },
    { over: "api", note: "register or link the account" },
    { from: "api", to: "browser", label: "302 successUrl + access_token, refresh_token cookies", reply: true },
];

const flowFr: SequenceStep[] = [
    { from: "browser", to: "api", label: "GET /auth/google/register" },
    { over: "api", note: "code_verifier + challenge S256, state signé (HMAC)" },
    { from: "api", to: "browser", label: "302 URL d'autorisation + cookie oauth_state", reply: true },
    { from: "browser", to: "provider", label: "l'utilisateur consent" },
    { from: "provider", to: "browser", label: "302 /callback?code=…&state=…", reply: true },
    { from: "browser", to: "api", label: "GET /auth/google/register/callback" },
    { over: "api", note: "vérifie cookie == state, signature, expiration, nonce à usage unique" },
    { from: "api", to: "provider", label: "code + code_verifier" },
    { from: "provider", to: "api", label: "jetons + profil", reply: true },
    { over: "api", note: "crée ou lie le compte" },
    { from: "api", to: "browser", label: "302 successUrl + cookies access_token, refresh_token", reply: true },
];

const repositories = `import { UserEntity, type UserRepository, type IdentityRepository } from "opticore-social-auth-provider";
import { db } from "../../../../../core/database";

export const userRepository: UserRepository = {
    async findUserById(id) {
        const row = await db.users.findById(id);
        return row && new UserEntity(row.id, row.name, row.email, row.avatarUrl, row.emailVerified);
    },
    async findUserByEmail(email) {
        const row = await db.users.findByEmail(email);
        return row && new UserEntity(row.id, row.name, row.email, row.avatarUrl, row.emailVerified);
    },
    async create(input) {
        const row = await db.users.insert(input);
        return new UserEntity(row.id, row.name, row.email, row.avatarUrl, row.emailVerified);
    },
};

export const identityRepository: IdentityRepository = {
    async findByProvider(provider, providerUserId) {
        const row = await db.identities.find({ provider, providerUserId });
        return { userId: row?.userId ?? null };
    },
    async link(userId, provider, providerUserId) {
        await db.identities.insert({ userId, provider, providerUserId });
    },
};`;

const sessions = `import { SessionTokenService } from "opticore-social-auth-provider";

export const sessions = new SessionTokenService({
    jwtSecret: process.env.JWT_SECRET!,
    issuer: "https://api.example.com",
    audience: "web",
});

const tokens = sessions.issue(newUser.id);
sessions.setCookies(res, tokens);

const { sub } = await sessions.verifyAccessToken(accessToken);
const rotated = await sessions.refresh(refreshToken);
await sessions.revoke(refreshToken);
sessions.clearCookies(res);`;

const middleware = `import type { NextFunction, Request, Response } from "opticore-express";
import { sessions } from "../services/sessions";

export async function authenticate(req: Request, res: Response, next: NextFunction) {
    const token = /access_token=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
    if (!token) return res.status(401).json({ message: "Unauthenticated" });

    try {
        (req as any).userId = (await sessions.verifyAccessToken(decodeURIComponent(token))).sub;
        next();
    } catch {
        res.status(401).json({ message: "Unauthenticated" });
    }
}`;

const rs256 = `import fs from "node:fs";
import { SessionTokenService } from "opticore-social-auth-provider";

const issuer = new SessionTokenService({
    privateKey: fs.readFileSync("src/core/keys/private.pem", "utf8"),
    publicKey: fs.readFileSync("src/core/keys/public.pem", "utf8"),
    algorithm: "RS256",
});

const verifier = new SessionTokenService({
    publicKey: fs.readFileSync("src/core/keys/public.pem", "utf8"),
    algorithm: "RS256",
});`;

const sharedStore = `import type { IJtiStore, INonceStore } from "opticore-social-auth-provider";
import { redis } from "./redis";

export const jtiStore: IJtiStore = {
    async isRevoked(jti) {
        return (await redis.exists(\`jti:\${jti}\`)) === 1;
    },
    async revoke(jti, expiresAtMs) {
        await redis.set(\`jti:\${jti}\`, "1", "PXAT", expiresAtMs);
    },
};`;

export const socialAuthDoc: ModuleDocI18n = {
    en: {
        title: "Social login",
        lede:
            "`opticore-social-auth-provider` implements the OAuth 2.0 Authorization Code + PKCE flow for **Google**, **Facebook** and **X (Twitter)**, " +
            "without Passport. It registers or links the user through your own repositories and opens a session made of " +
            "short-lived access and refresh JWT stored in HttpOnly cookies.",
        packages: ["opticore-social-auth-provider"],
        sections: [
            {
                id: "installation",
                title: "Installation",
                blocks: [
                    { kind: "code", tabs: ["shell", ".env"], codes: [install, envFile] },
                    {
                        kind: "callout",
                        title: "Providers.",
                        text:
                            "Only `google`, `facebook` and `twitter` are supported. The package reads no environment variable: the names above are a convention for your own configuration.",
                    },
                ],
            },
            {
                id: "flow",
                title: "How the flow works",
                blocks: [
                    { kind: "sequence", title: "flow", actors: flowActors("Browser", "Provider"), steps: flowEn },
                    {
                        kind: "list",
                        items: [
                            "`GET {basePath}/:provider/register`  creates a PKCE code verifier (32 random bytes) and its S256 challenge, a `state` signed with HMAC-SHA256, stores the verifier in the nonce store, sets the `oauth_state` cookie and redirects to the provider.",
                            "`GET {basePath}/:provider/register/callback`  checks that the cookie equals `state` (anti-CSRF), the signature, the provider and the expiry, consumes the nonce (single use), exchanges the code with the `code_verifier`, fetches the profile, registers or links the account, sets the session cookies and redirects to `successUrl`.",
                            "`POST {basePath}/refresh`  reads the `refresh_token` cookie, rotates both tokens and answers `204`. On failure the cookies are cleared and the answer is `401`.",
                            "Any error calls `onError(error, { provider, step })` then redirects to `errorUrl`.",
                        ],
                    },
                ],
            },
            {
                id: "setup",
                title: "Configuring OauthRouter",
                blocks: [
                    {
                        kind: "p",
                        text: "`OauthRouter(options)` returns `{ router }`, a ready-to-mount Express router:",
                    },
                    { kind: "code", tabs: ["oauth.router.ts", "app.config.ts"], codes: [routerSetup, mount] },
                    {
                        kind: "list",
                        items: [
                            "`provider`  `{ clientId, clientSecret, redirectUri, scope?, requestTimeoutMs? }` per provider (`trustEmail` for Facebook only).",
                            "`security`  `stateSecret` (at least 32 bytes), `stateTtlSeconds` (300, between 1 and 3600), optional `nonceStore`.",
                            "`session`  `jwtSecret` (HS*) **or** `privateKey` / `publicKey` (RS*, ES*, PS*), `accessTokenTtl` (`\"15m\"`), `refreshTokenTtl` (`\"30d\"`), `cookieOptions` (`secure: true`, `sameSite: \"lax\"`, `domain`), `issuer`, `audience`, `jtiStore`.",
                            "`repository`  your `userRepository` and `identityRepository` (see below).",
                            "`redirects`  `successUrl` and `errorUrl` of your frontend; `basePath` defaults to `/auth`.",
                        ],
                    },
                ],
            },
            {
                id: "repositories",
                title: "Plugging your repositories",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The package talks to your database only through two ports. Implement them as adapters of your auth feature, " +
                            "exactly like any other repository of a clean-architecture module:",
                    },
                    { kind: "code", tabs: ["user.repository.ts"], codes: [repositories] },
                    {
                        kind: "p",
                        text: "When the callback receives a profile, the account is resolved this way:",
                    },
                    {
                        kind: "list",
                        items: [
                            "the identity `(provider, providerUserId)` is already known → that user is signed in;",
                            "otherwise, the e-mail is **verified** and a user exists with it → the identity is `link`ed to that user;",
                            "otherwise → a user is `create`d then linked.",
                        ],
                    },
                ],
            },
            {
                id: "providers",
                title: "Provider specifics",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Google**  scope `openid email profile`, `prompt=select_account`. The id_token is verified against Google's JWKS (RS256, issuer, `aud = clientId`). The e-mail is trusted only when `email_verified === true`.",
                            "**Facebook**  Graph API with `appsecret_proof` and `debug_token` verification. The e-mail is never considered verified, unless you set `trustEmail: true`.",
                            "**X (Twitter)**  scope `users.read tweet.read offline.access`. No e-mail is returned, so an X account is never linked by e-mail.",
                        ],
                    },
                ],
            },
            {
                id: "sessions",
                title: "Sessions without OAuth",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`SessionTokenService` can be used on its own, for instance to give an e-mail / password sign-up the very same cookie session, and to protect your routes:",
                    },
                    { kind: "code", tabs: ["sessions.ts", "session.guard.ts"], codes: [sessions, middleware] },
                    {
                        kind: "list",
                        items: [
                            "Every token has a `jti` (UUID); the refresh token also carries `type: \"refresh\"`.",
                            "The algorithm is pinned at verification, and tokens over 16 KiB are rejected.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Note:",
                        text:
                            "These sessions are signed with `jsonwebtoken`, not `opticore-jwt`: verify them with `SessionTokenService`, not with `JWToken`.",
                    },
                ],
            },
            {
                id: "rs256",
                title: "RS256 sessions for microservices",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "With a key pair (generated by `npx opticore-gen-keys`), only the authentication service can issue sessions while every other service verifies them:",
                    },
                    { kind: "code", tabs: ["rs256.ts"], codes: [rs256] },
                ],
            },
            {
                id: "production",
                title: "Running in production",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`JtiStoreService` and `NonceStoreService` keep their data in memory, which only works within a single process. " +
                            "Behind a load balancer or in a cluster, provide shared stores (Redis for example):",
                    },
                    { kind: "code", tabs: ["stores.ts"], codes: [sharedStore] },
                    {
                        kind: "callout",
                        title: "Fails fast.",
                        text:
                            "The router refuses to start on a weak setup: missing or short `stateSecret`, `jwtSecret` under 32 bytes, neither secret nor key pair, or `stateTtlSeconds` outside 1–3600.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Connexion sociale",
        lede:
            "`opticore-social-auth-provider` implémente le flux OAuth 2.0 Authorization Code + PKCE pour **Google**, **Facebook** et **X (Twitter)**, " +
            "sans Passport. Il inscrit ou rattache l'utilisateur via vos propres repositories et ouvre une session composée " +
            "de JWT d'accès et de rafraîchissement de courte durée, stockés dans des cookies HttpOnly.",
        packages: ["opticore-social-auth-provider"],
        sections: [
            {
                id: "installation",
                title: "Installation",
                blocks: [
                    { kind: "code", tabs: ["shell", ".env"], codes: [install, envFile] },
                    {
                        kind: "callout",
                        title: "Fournisseurs.",
                        text:
                            "Seuls `google`, `facebook` et `twitter` sont pris en charge. Le package ne lit aucune variable d'environnement : les noms ci-dessus sont une convention pour votre propre configuration.",
                    },
                ],
            },
            {
                id: "flow",
                title: "Fonctionnement du flux",
                blocks: [
                    { kind: "sequence", title: "flux", actors: flowActors("Navigateur", "Fournisseur"), steps: flowFr },
                    {
                        kind: "list",
                        items: [
                            "`GET {basePath}/:provider/register`  crée un code verifier PKCE (32 octets aléatoires) et son challenge S256, un `state` signé en HMAC-SHA256, garde le verifier dans le nonce store, pose le cookie `oauth_state` et redirige vers le fournisseur.",
                            "`GET {basePath}/:provider/register/callback`  vérifie que le cookie est égal au `state` (anti-CSRF), la signature, le fournisseur et l'expiration, consomme le nonce (usage unique), échange le code avec le `code_verifier`, récupère le profil, inscrit ou rattache le compte, pose les cookies de session et redirige vers `successUrl`.",
                            "`POST {basePath}/refresh`  lit le cookie `refresh_token`, fait tourner les deux jetons et répond `204`. En cas d'échec, les cookies sont effacés et la réponse est `401`.",
                            "Toute erreur appelle `onError(error, { provider, step })` puis redirige vers `errorUrl`.",
                        ],
                    },
                ],
            },
            {
                id: "setup",
                title: "Configurer OauthRouter",
                blocks: [
                    {
                        kind: "p",
                        text: "`OauthRouter(options)` renvoie `{ router }`, un routeur Express prêt à être monté :",
                    },
                    { kind: "code", tabs: ["oauth.router.ts", "app.config.ts"], codes: [routerSetup, mount] },
                    {
                        kind: "list",
                        items: [
                            "`provider`  `{ clientId, clientSecret, redirectUri, scope?, requestTimeoutMs? }` par fournisseur (`trustEmail` pour Facebook uniquement).",
                            "`security`  `stateSecret` (au moins 32 octets), `stateTtlSeconds` (300, entre 1 et 3600), `nonceStore` optionnel.",
                            "`session`  `jwtSecret` (HS*) **ou** `privateKey` / `publicKey` (RS*, ES*, PS*), `accessTokenTtl` (`\"15m\"`), `refreshTokenTtl` (`\"30d\"`), `cookieOptions` (`secure: true`, `sameSite: \"lax\"`, `domain`), `issuer`, `audience`, `jtiStore`.",
                            "`repository`  votre `userRepository` et votre `identityRepository` (voir ci-dessous).",
                            "`redirects`  `successUrl` et `errorUrl` de votre frontend ; `basePath` vaut `/auth` par défaut.",
                        ],
                    },
                ],
            },
            {
                id: "repositories",
                title: "Brancher vos repositories",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le package ne parle à votre base qu'à travers deux ports. Implémentez-les comme des adapters de votre feature d'authentification, " +
                            "exactement comme n'importe quel repository d'un module clean architecture :",
                    },
                    { kind: "code", tabs: ["user.repository.ts"], codes: [repositories] },
                    {
                        kind: "p",
                        text: "Quand le callback reçoit un profil, le compte est résolu ainsi :",
                    },
                    {
                        kind: "list",
                        items: [
                            "l'identité `(provider, providerUserId)` est déjà connue → cet utilisateur est connecté ;",
                            "sinon, l'e-mail est **vérifié** et un utilisateur existe avec cet e-mail → l'identité lui est rattachée (`link`) ;",
                            "sinon → un utilisateur est créé (`create`) puis rattaché.",
                        ],
                    },
                ],
            },
            {
                id: "providers",
                title: "Particularités des fournisseurs",
                blocks: [
                    {
                        kind: "list",
                        items: [
                            "**Google**  portée `openid email profile`, `prompt=select_account`. L'id_token est vérifié avec les JWKS de Google (RS256, émetteur, `aud = clientId`). L'e-mail n'est considéré comme fiable que si `email_verified === true`.",
                            "**Facebook**  Graph API avec `appsecret_proof` et vérification `debug_token`. L'e-mail n'est jamais considéré comme vérifié, sauf si vous définissez `trustEmail: true`.",
                            "**X (Twitter)**  portée `users.read tweet.read offline.access`. Aucun e-mail n'est renvoyé : un compte X n'est donc jamais rattaché par e-mail.",
                        ],
                    },
                ],
            },
            {
                id: "sessions",
                title: "Sessions sans OAuth",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`SessionTokenService` s'utilise aussi seul, par exemple pour donner exactement la même session en cookies à une inscription e-mail / mot de passe, et pour protéger vos routes :",
                    },
                    { kind: "code", tabs: ["sessions.ts", "session.guard.ts"], codes: [sessions, middleware] },
                    {
                        kind: "list",
                        items: [
                            "Chaque jeton possède un `jti` (UUID) ; le refresh token porte aussi `type: \"refresh\"`.",
                            "L'algorithme est figé à la vérification, et les jetons de plus de 16 Kio sont refusés.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text:
                            "Ces sessions sont signées avec `jsonwebtoken`, pas avec `opticore-jwt` : vérifiez-les avec `SessionTokenService`, pas avec `JWToken`.",
                    },
                ],
            },
            {
                id: "rs256",
                title: "Sessions RS256 pour les microservices",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Avec une paire de clés (générée par `npx opticore-gen-keys`), seul le service d'authentification peut émettre des sessions, tandis que tous les autres services les vérifient :",
                    },
                    { kind: "code", tabs: ["rs256.ts"], codes: [rs256] },
                ],
            },
            {
                id: "production",
                title: "En production",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`JtiStoreService` et `NonceStoreService` gardent leurs données en mémoire, ce qui ne fonctionne qu'au sein d'un seul processus. " +
                            "Derrière un répartiteur de charge ou en cluster, fournissez des stores partagés (Redis par exemple) :",
                    },
                    { kind: "code", tabs: ["stores.ts"], codes: [sharedStore] },
                    {
                        kind: "callout",
                        title: "Échec immédiat.",
                        text:
                            "Le routeur refuse de démarrer avec une configuration faible : `stateSecret` absent ou trop court, `jwtSecret` de moins de 32 octets, ni secret ni paire de clés, ou `stateTtlSeconds` hors de l'intervalle 1–3600.",
                    },
                ],
            },
        ],
    },
};
