import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-jwt opticore-hashing-password opticore-asymmetric-cryption`;

const genKeys = `npx opticore-gen-keys
# ? Generation method   › Node crypto / OpenSSL
# ? Key size            › 2048 / 4096
# ? Output directory    › src/core/keys
#
# src/core/keys/private.pem   (pkcs8, mode 0600)
# src/core/keys/public.pem    (spki,  mode 0644)
# .gitignore is updated so the private key is never committed`;

const checkKeys = `// src/bootstrap/keys.ts
import fs from "node:fs";
import {
    loaderTranslationFile,
    SAsymmetricCryptionDataWithPrivateRSAKey,
} from "opticore-asymmetric-cryption";

loaderTranslationFile("en");

export const privateKey = fs.readFileSync("src/core/keys/private.pem", "utf8");
export const publicKey = fs.readFileSync("src/core/keys/public.pem", "utf8");

// Round trip: sign + verify + encrypt + decrypt "ping" with the pair.
const check = new SAsymmetricCryptionDataWithPrivateRSAKey("en", ".env").verifyRSAKey(
    privateKey,
    publicKey,
    "ping"
);
if (check instanceof Error) throw check; // invalid pair: stop the startup`;

const guardIntoConfig = `// app.config.ts
import "./bootstrap/keys"; // throws before anything starts if the RSA pair is invalid
import { IWebServerConfig } from "opticore-webapp";

export const appConfig: IWebServerConfig = {
    guards: [
        () => {
            if ((process.env.JWT_SECRET ?? "").length < 32) throw new Error("JWT_SECRET too short");
        },
    ],
    // ...
};`;

const hs256 = `import { JWToken } from "opticore-jwt";

const SECRET = process.env.JWT_SECRET!; // at least 32 bytes

const token = JWToken.sign(
    { sub: user.id, role: user.role },
    SECRET,
    "HS256",   // header algorithm
    "sha256",  // HMAC digest actually used — pass the same one to verify()
    { expiresIn: "15m", issuer: "my-api", audience: "web" }
);

const result = JWToken.verify(token, SECRET, "sha256", {
    algorithm: "HS256",
    issuer: "my-api",
    audience: "web",
    clockTolerance: 5,
});

switch (result.status) {
    case "VALID":
        console.log(result.payload);
        break;
    case "EXPIRED":   // payload is still attached
    case "INVALID":
        console.log(result.message);
}`;

const rs256 = `import { JWToken } from "opticore-jwt";
import { privateKey, publicKey } from "./bootstrap/keys";

// Only the auth service holds the private key...
const token = JWToken.sign({ sub: "42" }, privateKey, "RS256", "sha256", { expiresIn: "1h" });

// ...every other service verifies with the public key.
const result = JWToken.verify(token, publicKey, "sha256", { algorithm: "RS256" });`;

const guard = `// src/features/auth/infrastructure/guards/jwt.guard.ts
import type { NextFunction, Request, Response } from "opticore-express";
import { HttpStatusCode, ResponseHandler } from "opticore-http-response";
import { JWToken } from "opticore-jwt";

export function requireJwt(req: Request, res: Response, next: NextFunction) {
    const raw = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
    const result = JWToken.verify(raw, process.env.JWT_SECRET!, "sha256", {
        algorithm: "HS256",
        issuer: "my-api",
        audience: "web",
    });

    if (result.status !== "VALID") {
        return res
            .status(HttpStatusCode.UNAUTHORIZED)
            .json(ResponseHandler.error(result.status, HttpStatusCode.UNAUTHORIZED));
    }

    (req as any).user = result.payload;
    next();
}`;

const guardRouter = `// orders.router.handler.ts — the same check as a group authenticator
import { ICustomContext, OpticoreRoutingFactory } from "opticore-router";
import { JWToken } from "opticore-jwt";

export const OrdersHandlerRouter = () =>
    OpticoreRoutingFactory.routes(
        { basePath: "/api/v1/orders" },
        [{ path: "/", method: "get", handler: async ({ req, res }: ICustomContext) => OrdersController.findAll(req, res) }],
        ({ req }: ICustomContext) =>
            JWToken.verify(
                req.headers.authorization?.replace(/^Bearer /, "") ?? "",
                process.env.JWT_SECRET!,
                "sha256",
                { algorithm: "HS256" }
            ).status === "VALID" // false → 401 "Authentication failed"
    );`;

const refresh = `import { JWToken } from "opticore-jwt";

// Re-issues a token ONLY if it is EXPIRED and otherwise valid (signature, claims).
const renewed = JWToken.refreshToken(
    expiredToken,
    privateKey,
    publicKey,
    "RS256",
    "sha256",
    { expiresIn: "1h" },        // sign options
    { algorithm: "RS256" },     // verify options
    Math.floor(Date.now() / 1000) + 3600 // optional new exp, default now + 1h
);
if (!renewed) {
    // still valid, invalid, or tampered → ask the user to log in again
}

// Opaque refresh token to persist server-side (156 random chars, expires in 1h)
const stored = JWToken.generateStoredRefreshToken(user.id);
// { userId, hashedToken, expiresToken, createdAt } — hash hashedToken yourself before storing it`;

const pbkdf2 = `import { randomBytes } from "node:crypto";
import { HashPasswordService } from "opticore-hashing-password";

const hasher = new HashPasswordService();
const ITERATIONS = 210_000; // sha512 minimum (600 000 for sha256 / sha3-256)
const KEY_LENGTH = 64;      // >= 16 bytes

const salt = randomBytes(16).toString("hex"); // >= 16 bytes, no "$"
const result = await hasher.hashPassword(
    "correct horse battery staple",
    salt,
    "sha512",
    ITERATIONS,
    KEY_LENGTH,
    "hex",
    "" // no RSA key needed for PBKDF2
);

if (!result) throw new Error("Password refused"); // never throws: undefined on refusal
// result.signedHash === "salt$hash"  → store this single value

const ok = await hasher.verifyHashPassword(
    "",                 // ignored for PBKDF2
    result.signedHash,  // "salt$hash" — the only value read
    null,               // ignored for PBKDF2
    "correct horse battery staple",
    "sha512",
    ITERATIONS,
    KEY_LENGTH,
    "hex",
    ""
); // true | false (false on any error), constant-time comparison`;

const argon2 = `import { HashPasswordService } from "opticore-hashing-password";
import { privateKey, publicKey } from "./bootstrap/keys";

const hasher = new HashPasswordService();

// argon2id: salt is ignored, iterations = timeCost (>= 2), keyLength = memoryCost in KiB (>= 19 456)
const r = await hasher.hashPassword(plain, "", "argon2", 2, 19_456, "hex", privateKey);
if (!r) throw new Error("Password refused");
// store BOTH r.hashedPassword and r.signedHash (RSA sha3-512 signature of the hash)

const ok = await hasher.verifyHashPassword(
    r.hashedPassword, r.signedHash, null, plain, "argon2", 0, 0, "hex", publicKey
); // the signature is checked first: a tampered hash in the database is rejected

// bcrypt works the same way but returns { signedHash, hashPassword } (note the key name)
// and refuses passwords longer than 72 bytes.`;

const recipe = `// src/features/auth/infrastructure/routes/auth.router.ts
import { randomBytes } from "node:crypto";
import { express } from "opticore-express";
import { HttpStatusCode, ResponseHandler } from "opticore-http-response";
import { HashPasswordService } from "opticore-hashing-password";
import { JWToken } from "opticore-jwt";
import { validate, type ValidationSchema } from "opticore-validator";
import { users } from "../adapters/repositories/user.repository";

const router = express.Router();
const hasher = new HashPasswordService();
const ITER = 210_000;
const KEYLEN = 64;

const credentialsSchema: ValidationSchema = {
    email: [{ rule: "required" }, { rule: "email", message: "Invalid email" }],
    password: [{ rule: "required" }, { rule: "minLength", args: [12] }],
};

router.post("/register", validate(credentialsSchema), async (req, res) => {
    const salt = randomBytes(16).toString("hex");
    const hashed = await hasher.hashPassword(req.body.password, salt, "sha512", ITER, KEYLEN, "hex", "");
    if (!hashed) {
        return res.status(400).json(ResponseHandler.error("Password could not be hashed", 400));
    }
    const user = await users.create({ email: req.body.email, passwordHash: hashed.signedHash });
    res.status(HttpStatusCode.CREATED).json(ResponseHandler.success({ id: user.id }, "created", 201));
});

router.post("/login", validate(credentialsSchema), async (req, res) => {
    const user = await users.findByEmail(req.body.email);
    const ok =
        user &&
        (await hasher.verifyHashPassword("", user.passwordHash, null, req.body.password, "sha512", ITER, KEYLEN, "hex", ""));

    if (!ok) {
        return res.status(401).json(ResponseHandler.error("Invalid credentials", 401));
    }

    const accessToken = JWToken.sign({ sub: user.id }, process.env.JWT_SECRET!, "HS256", "sha256", {
        expiresIn: "15m",
        issuer: "my-api",
        audience: "web",
    });
    res.json(ResponseHandler.success({ accessToken }));
});

export default router;`;

export const authenticationDoc: ModuleDocI18n = {
    en: {
        title: "Authentication",
        lede:
            "Three small, independent packages cover local authentication: `opticore-jwt` signs and verifies tokens, " +
            "`opticore-hashing-password` hashes passwords (PBKDF2, argon2id, bcrypt) and `opticore-asymmetric-cryption` " +
            "generates and checks the RSA key pair used by both.",
        packages: ["opticore-jwt", "opticore-hashing-password", "opticore-asymmetric-cryption"],
        sections: [
            {
                id: "installation",
                title: "Installation",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Package name.",
                        text:
                            "The hashing package is published as `opticore-hashing-password` (its source folder is `opticore-hashpassword`). " +
                            "None of these packages depends on the others: you combine them in your own feature.",
                    },
                ],
            },
            {
                id: "rsa-keys",
                title: "RSA keys",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "RS256 tokens and argon2id / bcrypt hashes need an RSA key pair. `opticore-asymmetric-cryption` ships an interactive generator:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [genKeys], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Its services perform a full round trip (sign, verify, encrypt, decrypt) with a payload. Use them to **validate the key pair at startup**, " +
                            "for instance from a web app guard. Errors are returned, never thrown: a missing key, a non-RSA key, a key under 2048 bits or a mismatched pair.",
                    },
                    { kind: "code", tabs: ["keys.ts", "app.config.ts"], codes: [checkKeys, guardIntoConfig] },
                ],
            },
            {
                id: "jwt",
                title: "Signing & verifying JWT",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`JWToken` is a static class supporting `HS256/384/512` (shared secret) and `RS256/384/512` (RSA PEM keys). " +
                            "Durations are written `\"<n>s|m|h|d\"` or as a number of seconds.",
                    },
                    { kind: "code", tabs: ["HS256", "RS256"], codes: [hs256, rs256] },
                    {
                        kind: "list",
                        items: [
                            "`sign()` **throws** on an unsafe setup: unsupported algorithm (`none`, `ES*`, `PS*`), HMAC secret shorter than 32 bytes, a PEM key used with HS*, or an RSA key under 2048 bits.",
                            "`verify()` **never throws**: it returns `{ status: \"VALID\" | \"EXPIRED\" | \"INVALID\", payload?, message? }`. `EXPIRED` still carries the payload.",
                            "A token is `INVALID` when it exceeds 64 KiB, has a `crit` header, a wrong signature or algorithm, or when `nbf`, `aud`, `sub`, `iss`, `jti` do not match the options.",
                            "For HS*, the fourth argument is the HMAC digest really used: pass the same value to `sign()` and `verify()` (`\"sha256\"` for HS256). For RS* it is ignored.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "HS256 or RS256?",
                        text:
                            "Use HS256 for a single service. Prefer RS256 as soon as several services verify tokens: only the issuer keeps the private key.",
                    },
                ],
            },
            {
                id: "guards",
                title: "Protecting routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-jwt` doesn't impose a middleware, so a guard is a few lines. Write it as an Express middleware, or as the authenticator of an `opticore-router` group:",
                    },
                    { kind: "code", tabs: ["jwt.guard.ts", "orders.router.handler.ts"], codes: [guard, guardRouter] },
                ],
            },
            {
                id: "refresh",
                title: "Refreshing tokens",
                blocks: [
                    { kind: "code", tabs: ["refresh.ts"], codes: [refresh] },
                    {
                        kind: "list",
                        items: [
                            "`refreshToken()` re-issues **only an expired token** whose signature and claims are valid; it returns `null` otherwise. It is a re-issue of an expired access token, not a full refresh-token rotation.",
                            "`generateStoredRefreshToken(userId)` creates an opaque value to persist server-side. `hashedToken` is random but **not hashed**: hash it before storing it.",
                            "`defineExpiresTokenHour(hours)` returns the matching expiration `Date`.",
                        ],
                    },
                ],
            },
            {
                id: "passwords",
                title: "Hashing passwords",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`HashPasswordService` supports PBKDF2 (`sha256`, `sha512`, `sha3-256`, `sha3-512`, `blake2b512`), `argon2` (argon2id) and `bcrypt`. " +
                            "Its API is positional: read the comments of each argument carefully.",
                    },
                    { kind: "code", tabs: ["PBKDF2", "argon2id / bcrypt"], codes: [pbkdf2, argon2] },
                    {
                        kind: "list",
                        items: [
                            "**PBKDF2** — at least 600 000 iterations for sha256 / sha3-256, 210 000 for sha512 / sha3-512 / blake2b512; key length and salt of at least 16 bytes; the salt must not contain `$`. `signedHash` holds `salt$hash`, the only value read at verification.",
                            "**argon2id / bcrypt** — need the RSA key pair: the hash is signed (sha3-512) and the signature is verified before the password, so a hash modified in the database is rejected.",
                            "`allowWeakParameters: true` (last argument) lifts the minimums — for tests only.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Always check the result.",
                        text:
                            "`hashPassword()` never throws: on a refused parameter it logs the reason and resolves `undefined`. `verifyHashPassword()` resolves `false` on any error.",
                    },
                ],
            },
            {
                id: "local-login",
                title: "Use case: register & login",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "This feature router combines `opticore-validator` (input), `opticore-hashing-password` (storage) and `opticore-jwt` (session) into a complete local login:",
                    },
                    { kind: "code", tabs: ["auth.router.ts"], codes: [recipe] },
                    {
                        kind: "p",
                        text:
                            "Need Google, Facebook or X sign-in with cookie sessions? See **Social login**, which provides its own `SessionTokenService`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Authentification",
        lede:
            "Trois petits packages indépendants couvrent l'authentification locale : `opticore-jwt` signe et vérifie les jetons, " +
            "`opticore-hashing-password` hache les mots de passe (PBKDF2, argon2id, bcrypt) et `opticore-asymmetric-cryption` " +
            "génère et contrôle la paire de clés RSA utilisée par les deux.",
        packages: ["opticore-jwt", "opticore-hashing-password", "opticore-asymmetric-cryption"],
        sections: [
            {
                id: "installation",
                title: "Installation",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "callout",
                        title: "Nom du package.",
                        text:
                            "Le package de hachage est publié sous le nom `opticore-hashing-password` (son dossier source est `opticore-hashpassword`). " +
                            "Aucun de ces packages ne dépend des autres : vous les combinez dans votre propre feature.",
                    },
                ],
            },
            {
                id: "rsa-keys",
                title: "Clés RSA",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Les jetons RS256 et les hachages argon2id / bcrypt ont besoin d'une paire de clés RSA. `opticore-asymmetric-cryption` fournit un générateur interactif :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [genKeys], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "Ses services effectuent un aller-retour complet (signature, vérification, chiffrement, déchiffrement) avec un message. Servez-vous-en pour **valider la paire de clés au démarrage**, " +
                            "par exemple depuis une garde de l'application web. Les erreurs sont renvoyées, jamais levées : clé absente, clé non RSA, clé de moins de 2048 bits ou paire incohérente.",
                    },
                    { kind: "code", tabs: ["keys.ts", "app.config.ts"], codes: [checkKeys, guardIntoConfig] },
                ],
            },
            {
                id: "jwt",
                title: "Signer et vérifier des JWT",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`JWToken` est une classe statique qui gère `HS256/384/512` (secret partagé) et `RS256/384/512` (clés RSA au format PEM). " +
                            "Les durées s'écrivent `\"<n>s|m|h|d\"` ou en nombre de secondes.",
                    },
                    { kind: "code", tabs: ["HS256", "RS256"], codes: [hs256, rs256] },
                    {
                        kind: "list",
                        items: [
                            "`sign()` **lève une erreur** si la configuration n'est pas sûre : algorithme non supporté (`none`, `ES*`, `PS*`), secret HMAC de moins de 32 octets, clé PEM utilisée en HS*, ou clé RSA de moins de 2048 bits.",
                            "`verify()` **ne lève jamais** : il renvoie `{ status: \"VALID\" | \"EXPIRED\" | \"INVALID\", payload?, message? }`. `EXPIRED` contient toujours le payload.",
                            "Un jeton est `INVALID` s'il dépasse 64 Kio, possède un en-tête `crit`, une signature ou un algorithme incorrect, ou si `nbf`, `aud`, `sub`, `iss`, `jti` ne correspondent pas aux options.",
                            "En HS*, le quatrième argument est le condensat HMAC réellement utilisé : passez la même valeur à `sign()` et `verify()` (`\"sha256\"` pour HS256). En RS*, il est ignoré.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "HS256 ou RS256 ?",
                        text:
                            "Utilisez HS256 pour un service unique. Préférez RS256 dès que plusieurs services vérifient les jetons : seul l'émetteur conserve la clé privée.",
                    },
                ],
            },
            {
                id: "guards",
                title: "Protéger des routes",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`opticore-jwt` n'impose pas de middleware : une garde tient en quelques lignes. Écrivez-la comme middleware Express, ou comme authenticator d'un groupe `opticore-router` :",
                    },
                    { kind: "code", tabs: ["jwt.guard.ts", "orders.router.handler.ts"], codes: [guard, guardRouter] },
                ],
            },
            {
                id: "refresh",
                title: "Renouveler les jetons",
                blocks: [
                    { kind: "code", tabs: ["refresh.ts"], codes: [refresh] },
                    {
                        kind: "list",
                        items: [
                            "`refreshToken()` réémet **uniquement un jeton expiré** dont la signature et les claims sont valides ; sinon il renvoie `null`. C'est une réémission d'un jeton d'accès expiré, pas une rotation complète de refresh token.",
                            "`generateStoredRefreshToken(userId)` crée une valeur opaque à conserver côté serveur. `hashedToken` est aléatoire mais **non haché** : hachez-le avant de le stocker.",
                            "`defineExpiresTokenHour(hours)` renvoie la `Date` d'expiration correspondante.",
                        ],
                    },
                ],
            },
            {
                id: "passwords",
                title: "Hacher les mots de passe",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`HashPasswordService` gère PBKDF2 (`sha256`, `sha512`, `sha3-256`, `sha3-512`, `blake2b512`), `argon2` (argon2id) et `bcrypt`. " +
                            "Son API est positionnelle : lisez attentivement le commentaire de chaque argument.",
                    },
                    { kind: "code", tabs: ["PBKDF2", "argon2id / bcrypt"], codes: [pbkdf2, argon2] },
                    {
                        kind: "list",
                        items: [
                            "**PBKDF2** — au moins 600 000 itérations en sha256 / sha3-256, 210 000 en sha512 / sha3-512 / blake2b512 ; longueur de clé et sel d'au moins 16 octets ; le sel ne doit pas contenir `$`. `signedHash` contient `salt$hash`, seule valeur lue à la vérification.",
                            "**argon2id / bcrypt** — exigent la paire RSA : le hachage est signé (sha3-512) et la signature est vérifiée avant le mot de passe ; un hachage modifié en base est donc rejeté.",
                            "`allowWeakParameters: true` (dernier argument) lève les minimums — à réserver aux tests.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Testez toujours le résultat.",
                        text:
                            "`hashPassword()` ne lève jamais : si un paramètre est refusé, il journalise le motif et renvoie `undefined`. `verifyHashPassword()` renvoie `false` en cas d'erreur.",
                    },
                ],
            },
            {
                id: "local-login",
                title: "Cas d'usage : inscription & connexion",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Ce routeur de feature combine `opticore-validator` (entrées), `opticore-hashing-password` (stockage) et `opticore-jwt` (session) pour une connexion locale complète :",
                    },
                    { kind: "code", tabs: ["auth.router.ts"], codes: [recipe] },
                    {
                        kind: "p",
                        text:
                            "Besoin d'une connexion Google, Facebook ou X avec sessions en cookies ? Consultez **Connexion sociale**, qui fournit son propre `SessionTokenService`.",
                    },
                ],
            },
        ],
    },
};
