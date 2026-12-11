import type { FlowDiagram, FlowNode, ModuleDocI18n } from "~/core/entities/ModuleDoc";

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

/** Texts of the OAuth flow diagram, so the layout below is shared by both languages. */
interface FlowTexts {
    title: string;
    lanes: [string, string, string];
    group: string;
    nodes: Record<
        "browser" | "error" | "signedIn" | "register" | "nonce" | "account" | "callback" | "guard" | "consent" | "token",
        [string, string]
    >;
    labels: Record<"register" | "authorize" | "code" | "consume" | "exchange" | "tokens" | "cookies" | "invalid", string>;
    captions: string[];
}

// Grid: 3 columns of 200 × 74 cards (x = 30, 280, 530), 3 lanes.
const C = [30, 280, 530];
const W = 200;
const H = 74;

function oauthFlow(t: FlowTexts): FlowDiagram {
    const node = (
        id: keyof FlowTexts["nodes"],
        col: number,
        y: number,
        tone: FlowNode["tone"],
        icon: FlowNode["icon"]
    ): FlowNode => ({ id, label: t.nodes[id][0], sub: t.nodes[id][1], tone, icon, x: C[col], y, w: W, h: H });

    return {
        title: t.title,
        width: 850,
        height: 632,
        lanes: [
            { label: t.lanes[0], x: 10, y: 10, w: 740, h: 140 },
            { label: t.lanes[1], x: 10, y: 172, w: 740, h: 288 },
            { label: t.lanes[2], x: 10, y: 482, w: 740, h: 140 },
        ],
        groups: [{ label: t.group, tone: "red", x: 266, y: 352, w: 478, h: 100 }],
        nodes: [
            node("browser", 0, 58, "gray", "external"),
            node("error", 1, 58, "red", "shield"),
            node("signedIn", 2, 58, "green", "code"),
            node("register", 0, 222, "teal", "window"),
            node("nonce", 1, 222, "purple", "database"),
            node("account", 2, 222, "green", "code"),
            node("callback", 1, 366, "teal", "window"),
            node("guard", 2, 366, "red", "shield"),
            node("consent", 0, 530, "orange", "cloud"),
            node("token", 2, 530, "orange", "cloud"),
        ],
        edges: [
            { from: "browser", to: "register", points: [[130, 132], [130, 222]], tone: "teal", label: t.labels.register, caption: t.captions[0] },
            { from: "register", to: "nonce", points: [[230, 259], [280, 259]], tone: "purple", dashed: true, caption: t.captions[1] },
            { from: "register", to: "consent", points: [[130, 296], [130, 530]], tone: "teal", label: t.labels.authorize, caption: t.captions[2] },
            { from: "consent", to: "callback", points: [[230, 567], [380, 567], [380, 440]], tone: "orange", label: t.labels.code, caption: t.captions[3] },
            { from: "callback", to: "guard", points: [[480, 403], [530, 403]], tone: "gray", caption: t.captions[4] },
            { from: "callback", to: "nonce", points: [[380, 366], [380, 296]], tone: "purple", dashed: true, label: t.labels.consume, labelAt: [380, 318], caption: t.captions[5] },
            { from: "guard", to: "token", points: [[630, 440], [630, 530]], tone: "teal", label: t.labels.exchange, caption: t.captions[6] },
            { from: "token", to: "account", points: [[730, 567], [776, 567], [776, 259], [730, 259]], tone: "orange", label: t.labels.tokens, labelAt: [776, 330], caption: t.captions[7] },
            { from: "account", to: "signedIn", points: [[630, 222], [630, 132]], tone: "green", label: t.labels.cookies, caption: t.captions[8] },
            { from: "guard", to: "error", points: [[560, 366], [560, 330], [505, 330], [505, 160], [380, 160], [380, 132]], tone: "red", dashed: true, label: t.labels.invalid, labelAt: [440, 160], caption: t.captions[9] },
        ],
    };
}

const flowEn = oauthFlow({
    title: "oauth flow",
    lanes: ["01 / Client", "02 / API · OauthRouter", "03 / OAuth provider"],
    group: "Anti-CSRF checks",
    nodes: {
        browser: ["Browser", "Sign in with Google"],
        error: ["Error page", "errorUrl"],
        signedIn: ["Signed in", "successUrl"],
        register: ["GET /register", "PKCE + signed state"],
        nonce: ["Nonce store", "one-time verifier"],
        account: ["Account", "register or link"],
        callback: ["GET /callback", "code + state"],
        guard: ["State check", "HMAC · expiry · nonce"],
        consent: ["Consent screen", "Google · Facebook · X"],
        token: ["Token endpoint", "tokens + profile"],
    },
    labels: {
        register: "GET /register",
        authorize: "302 authorize",
        code: "code + state",
        consume: "consume",
        exchange: "code + verifier",
        tokens: "tokens + profile",
        cookies: "set cookies",
        invalid: "invalid?",
    },
    captions: [
        "The browser calls `GET /auth/google/register`.",
        "The router creates the PKCE `code_verifier` and keeps it in the nonce store.",
        "302 to the provider's authorize URL with the S256 challenge and a signed `state`; the `oauth_state` cookie is set.",
        "Once the user consents, the provider redirects to `/callback` with `code` and `state`.",
        "The callback checks cookie == `state`, the HMAC signature, the provider and the expiry.",
        "The nonce is consumed: a `state` can be used only once.",
        "The code is exchanged with the `code_verifier` at the provider's token endpoint.",
        "With the tokens and the profile, the account is registered or linked.",
        "`access_token` and `refresh_token` cookies are set, then 302 to `successUrl`.",
        "Any failure calls `onError(error, { provider, step })`, then redirects to `errorUrl`.",
    ],
});

const flowFr = oauthFlow({
    title: "flux oauth",
    lanes: ["01 / Client", "02 / API · OauthRouter", "03 / Fournisseur OAuth"],
    group: "Contrôles anti-CSRF",
    nodes: {
        browser: ["Navigateur", "connexion Google"],
        error: ["Page d'erreur", "errorUrl"],
        signedIn: ["Connecté", "successUrl"],
        register: ["GET /register", "PKCE + state signé"],
        nonce: ["Nonce store", "verifier à usage unique"],
        account: ["Compte", "création ou liaison"],
        callback: ["GET /callback", "code + state"],
        guard: ["Contrôle state", "HMAC · délai · nonce"],
        consent: ["Consentement", "Google · Facebook · X"],
        token: ["Endpoint token", "jetons + profil"],
    },
    labels: {
        register: "GET /register",
        authorize: "302 authorize",
        code: "code + state",
        consume: "consomme",
        exchange: "code + verifier",
        tokens: "jetons + profil",
        cookies: "cookies",
        invalid: "invalide ?",
    },
    captions: [
        "Le navigateur appelle `GET /auth/google/register`.",
        "Le routeur crée le `code_verifier` PKCE et le garde dans le nonce store.",
        "302 vers l'URL d'autorisation du fournisseur avec le challenge S256 et un `state` signé ; le cookie `oauth_state` est posé.",
        "Après le consentement, le fournisseur redirige vers `/callback` avec `code` et `state`.",
        "Le callback vérifie cookie == `state`, la signature HMAC, le fournisseur et l'expiration.",
        "Le nonce est consommé : un `state` ne sert qu'une fois.",
        "Le code est échangé avec le `code_verifier` auprès de l'endpoint token du fournisseur.",
        "Avec les jetons et le profil, le compte est créé ou lié.",
        "Les cookies `access_token` et `refresh_token` sont posés, puis 302 vers `successUrl`.",
        "Toute erreur appelle `onError(error, { provider, step })`, puis redirige vers `errorUrl`.",
    ],
});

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
                    { kind: "flow", diagram: flowEn },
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
                    { kind: "flow", diagram: flowFr },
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
