import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install opticore-jwt opticore-asymmetric-cryption
npx opticore-gen-keys`;

const tree = `src/core/keys/
├── .gitignore
├── private.pem
└── public.pem`;

const keys = `import fs from "node:fs";
import path from "node:path";

const read = (file: string): string => fs.readFileSync(path.resolve(process.cwd(), "src/core/keys", file), "utf8");

export const privateKey: string = read("private.pem");
export const publicKey: string = read("public.pem");

export const TOKEN_ISSUER = "bookshelf-api";
export const TOKEN_AUDIENCE = "bookshelf";`;

const keyGuard = `import { envPath } from "opticore-webapp";
import { loaderTranslationFile, SAsymmetricCryptionDataWithPrivateRSAKey } from "opticore-asymmetric-cryption";
import { privateKey, publicKey } from "../../core/security/keys";

export const verifyRsaKeyPair = (): void => {
    loaderTranslationFile("en");
    const result: string | Error = new SAsymmetricCryptionDataWithPrivateRSAKey("en", envPath)
        .verifyRSAKey(privateKey, publicKey, "opticore-key-check");
    if (result instanceof Error) {
        throw new Error(\`Invalid RSA key pair: \${result.message}\`);
    }
};`;

const appConfig = `import { envPath, IWebServerConfig } from "opticore-webapp";
import { getEnvironmentValue } from "opticore-env-access";
import { registerRouter } from "../../app/router/register.router";
import { dependenciesProvider } from "../../helpers/providers/dependencies.provider";
import { webServerOptions } from "../providers/webServerOptions.provider";
import { connectPostgres } from "../providers/database.provider";
import { verifyRsaKeyPair } from "../guards/rsaKeys.guard";

getEnvironmentValue(envPath);

export const appConfig: IWebServerConfig = {
    guards: [verifyRsaKeyPair],
    server: webServerOptions,
    routers: registerRouter(),
    database: connectPostgres,
    dependencies: dependenciesProvider,
};`;

const tokens = `import { JWToken, VerifyAccessToken } from "opticore-jwt";
import { privateKey, publicKey, TOKEN_AUDIENCE, TOKEN_ISSUER } from "./keys";

export const issueAccessToken = (userId: string): string =>
    JWToken.sign({ sub: userId }, privateKey, "RS256", "sha256", {
        expiresIn: "15m",
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
    });

export const verifyAccessToken = (token: string): VerifyAccessToken =>
    JWToken.verify(token, publicKey, "sha256", {
        algorithm: "RS256",
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
        clockTolerance: 5,
    });`;

const guard = `import { NextFunction, Request, Response } from "opticore-express";
import { HttpStatusCode, ResponseHandler } from "opticore-http-response";
import { verifyAccessToken } from "../../core/security/tokens";

export const requireJwt = (req: Request, res: Response, next: NextFunction): void => {
    const header: string = req.headers.authorization ?? "";
    const token: string = header.startsWith("Bearer ") ? header.slice(7) : "";
    const result = verifyAccessToken(token);

    if (result.status !== "VALID") {
        res.status(HttpStatusCode.UNAUTHORIZED).json(
            ResponseHandler.error(result.status === "EXPIRED" ? "Token expired" : "Invalid token", HttpStatusCode.UNAUTHORIZED)
        );
        return;
    }

    res.locals.userId = result.payload?.sub;
    next();
};`;

const verifyOnly = `import fs from "node:fs";
import { JWToken } from "opticore-jwt";

const publicKey: string = fs.readFileSync("keys/public.pem", "utf8");

export const readUserId = (token: string): string | null => {
    const result = JWToken.verify(token, publicKey, "sha256", {
        algorithm: "RS256",
        issuer: "bookshelf-api",
        audience: "bookshelf",
    });
    return result.status === "VALID" ? String(result.payload?.sub) : null;
};`;

const checkpoint = `curl -s -X POST http://localhost:4200/auth/login -H "Content-Type: application/json" -d '{"email":"ada@example.com","password":"Str0ng-Passw0rd"}'

curl -i -X POST http://localhost:4200/books -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert"}'

curl -i -X POST http://localhost:4200/books -H "Authorization: Bearer abc.def.ghi" -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert"}'`;

export const rsaJwtRecipe: ModuleDocI18n = {
    en: {
        title: "Sign JWTs with RSA keys",
        lede:
            "Sign access tokens with a private RSA key and verify them with the public key (RS256): only the API that holds the private key can issue tokens, " +
            "any other service can check them with the public key alone.",
        packages: ["opticore-jwt", "opticore-asymmetric-cryption", "opticore-webapp", "opticore-http-response"],
        sections: [
            {
                id: "why-rs256",
                title: "Why RS256",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "With HS256 (tutorial, step 8) the same secret signs and verifies: every service that verifies tokens could also forge them. " +
                            "With RS256 the **private key** signs and stays on the API that authenticates users; the **public key** only verifies and can be copied anywhere.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`opticore-asymmetric-cryption` generates the key pair (`npx opticore-gen-keys`) and checks it works.",
                            "`opticore-jwt` signs with `JWToken.sign(payload, privateKey, \"RS256\", ...)` and verifies with `JWToken.verify(token, publicKey, ...)`.",
                            "Keys under 2048 bits, an RSA token checked with a plain secret or an HMAC token checked with a PEM key are refused (no algorithm confusion).",
                        ],
                    },
                ],
            },
            {
                id: "generate-keys",
                title: "Generate the key pair",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "The interactive command asks for the generation method (Node `crypto`, or OpenSSL when it is installed), the key size (**2048** or **4096** bits) " +
                            "and the folder, `src/core/keys` by default. The private key is written with mode `0600` and added to the folder's `.gitignore`:",
                    },
                    { kind: "tree", tabs: ["src/core/keys"], trees: [tree] },
                    {
                        kind: "callout",
                        title: "Never commit private.pem.",
                        text:
                            "In production, give the key to the process from your secret manager (a mounted file or a variable written to disk at startup); " +
                            "only `public.pem` may be shared with the services that verify tokens.",
                    },
                ],
            },
            {
                id: "check-at-startup",
                title: "Check the pair at startup",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Load the keys once, then let a **guard** of the startup configuration verify them: `verifyRSAKey()` signs a payload with the private key, " +
                            "checks the signature with the public key and runs an encrypt / decrypt round trip. It never throws: it **returns** an `Error` " +
                            "(missing key, not RSA, under 2048 bits, keys that do not match), so the guard throws it and the server does not start.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/core/security/keys.ts", "src/bootstrap/guards/rsaKeys.guard.ts", "src/bootstrap/config/app.config.ts"],
                        codes: [keys, keyGuard, appConfig],
                    },
                ],
            },
            {
                id: "sign-and-verify",
                title: "Sign and verify tokens",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "For RS* algorithms the `\"sha256\"` argument is ignored (the algorithm decides the hash); keep it for the signature of the method. " +
                            "`verify()` never throws: it returns `{ status, payload?, message? }` where `status` is `\"VALID\"`, `\"EXPIRED\"` or `\"INVALID\"`.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/core/security/tokens.ts", "src/helpers/middleware/auth.guard.ts"],
                        codes: [tokens, guard],
                    },
                    {
                        kind: "p",
                        text:
                            "Call `issueAccessToken(user.id)` in your login handler and put `requireJwt` in the `middlewares` of the routes to protect, exactly like the HS256 guard of the tutorial.",
                    },
                ],
            },
            {
                id: "verify-only-service",
                title: "A service that only verifies",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Another service (a reporting API, a gateway...) receives only `public.pem`. It can read the user id of a token, never create one:",
                    },
                    { kind: "code", tabs: ["reporting/src/auth.ts"], codes: [verifyOnly] },
                    {
                        kind: "callout",
                        title: "Rotating keys.",
                        text:
                            "To rotate, generate a new pair, deploy the new public key next to the old one on the verifying services, switch the API to the new private key, " +
                            "then drop the old public key once the last tokens signed with it have expired (15 minutes here).",
                    },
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
                            "the server starts; with a `public.pem` from another pair, it stops at the guard with `Invalid RSA key pair`;",
                            "the login answers a token whose header, decoded, is `{ \"alg\": \"RS256\", \"typ\": \"JWT\" }`;",
                            "the request with that token answers **201**, the one with a forged token **401** `Invalid token`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Going further: `/docs/modules/authentication` and the references `/api/opticore-jwt` and `/api/opticore-asymmetric-cryption`.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Signer des JWT avec des clés RSA",
        lede:
            "Signer les jetons d'accès avec une clé RSA privée et les vérifier avec la clé publique (RS256) : seule l'API qui détient la clé privée peut émettre des jetons, " +
            "tout autre service peut les contrôler avec la seule clé publique.",
        packages: ["opticore-jwt", "opticore-asymmetric-cryption", "opticore-webapp", "opticore-http-response"],
        sections: [
            {
                id: "why-rs256",
                title: "Pourquoi RS256",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Avec HS256 (tutoriel, étape 8), le même secret signe et vérifie : tout service qui vérifie des jetons pourrait aussi en fabriquer. " +
                            "Avec RS256, la **clé privée** signe et reste sur l'API qui authentifie les utilisateurs ; la **clé publique** ne fait que vérifier et peut être copiée partout.",
                    },
                    {
                        kind: "list",
                        items: [
                            "`opticore-asymmetric-cryption` génère la paire de clés (`npx opticore-gen-keys`) et vérifie qu'elle fonctionne.",
                            "`opticore-jwt` signe avec `JWToken.sign(payload, privateKey, \"RS256\", ...)` et vérifie avec `JWToken.verify(token, publicKey, ...)`.",
                            "Les clés de moins de 2048 bits, un jeton RSA vérifié avec un simple secret ou un jeton HMAC vérifié avec une clé PEM sont refusés (pas de confusion d'algorithme).",
                        ],
                    },
                ],
            },
            {
                id: "generate-keys",
                title: "Générer la paire de clés",
                blocks: [
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "La commande interactive demande la méthode de génération (`crypto` de Node, ou OpenSSL s'il est installé), la taille de clé (**2048** ou **4096** bits) " +
                            "et le dossier, `src/core/keys` par défaut. La clé privée est écrite en mode `0600` et ajoutée au `.gitignore` du dossier :",
                    },
                    { kind: "tree", tabs: ["src/core/keys"], trees: [tree] },
                    {
                        kind: "callout",
                        title: "Ne commitez jamais private.pem.",
                        text:
                            "En production, fournissez la clé au processus depuis votre gestionnaire de secrets (fichier monté ou variable écrite sur disque au démarrage) ; " +
                            "seul `public.pem` peut être partagé avec les services qui vérifient les jetons.",
                    },
                ],
            },
            {
                id: "check-at-startup",
                title: "Vérifier la paire au démarrage",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chargez les clés une fois, puis laissez une **garde** de la configuration de démarrage les vérifier : `verifyRSAKey()` signe une donnée avec la clé privée, " +
                            "contrôle la signature avec la clé publique et fait un aller-retour chiffrement / déchiffrement. Elle ne lève jamais d'exception : elle **renvoie** une `Error` " +
                            "(clé absente, pas RSA, moins de 2048 bits, clés qui ne vont pas ensemble), la garde la lève donc et le serveur ne démarre pas.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/core/security/keys.ts", "src/bootstrap/guards/rsaKeys.guard.ts", "src/bootstrap/config/app.config.ts"],
                        codes: [keys, keyGuard, appConfig],
                    },
                ],
            },
            {
                id: "sign-and-verify",
                title: "Signer et vérifier les jetons",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Pour les algorithmes RS*, l'argument `\"sha256\"` est ignoré (l'algorithme choisit le hachage) ; gardez-le pour la signature de la méthode. " +
                            "`verify()` ne lève jamais d'exception : il renvoie `{ status, payload?, message? }` où `status` vaut `\"VALID\"`, `\"EXPIRED\"` ou `\"INVALID\"`.",
                    },
                    {
                        kind: "code",
                        tabs: ["src/core/security/tokens.ts", "src/helpers/middleware/auth.guard.ts"],
                        codes: [tokens, guard],
                    },
                    {
                        kind: "p",
                        text:
                            "Appelez `issueAccessToken(user.id)` dans votre handler de connexion et placez `requireJwt` dans les `middlewares` des routes à protéger, exactement comme la garde HS256 du tutoriel.",
                    },
                ],
            },
            {
                id: "verify-only-service",
                title: "Un service qui ne fait que vérifier",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Un autre service (une API de reporting, une gateway...) ne reçoit que `public.pem`. Il peut lire l'identifiant de l'utilisateur d'un jeton, jamais en créer un :",
                    },
                    { kind: "code", tabs: ["reporting/src/auth.ts"], codes: [verifyOnly] },
                    {
                        kind: "callout",
                        title: "Rotation des clés.",
                        text:
                            "Pour changer de clés, générez une nouvelle paire, déployez la nouvelle clé publique à côté de l'ancienne sur les services qui vérifient, passez l'API à la nouvelle clé privée, " +
                            "puis retirez l'ancienne clé publique une fois les derniers jetons signés avec elle expirés (15 minutes ici).",
                    },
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
                            "le serveur démarre ; avec un `public.pem` d'une autre paire, il s'arrête à la garde avec `Invalid RSA key pair` ;",
                            "la connexion renvoie un jeton dont l'en-tête décodé est `{ \"alg\": \"RS256\", \"typ\": \"JWT\" }` ;",
                            "la requête avec ce jeton répond **201**, celle avec un jeton forgé **401** `Invalid token`.",
                        ],
                    },
                    {
                        kind: "p",
                        text: "Pour aller plus loin : `/docs/modules/authentication` et les références `/api/opticore-jwt` et `/api/opticore-asymmetric-cryption`.",
                    },
                ],
            },
        ],
    },
};
