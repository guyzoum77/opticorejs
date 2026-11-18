import type { ApiPackage } from "~/core/entities/ApiReference";

export const apiSecurityCli: ApiPackage[] = [
    {
        name: "opticore-jwt",
        version: "1.0.7",
        slug: "opticore-jwt",
        groupKey: "sb_mod_security",
        guide: "/docs/modules/authentication",
        summary: {
            en: "Signs and verifies JSON Web Tokens with HMAC (`HS256/384/512`) or RSA (`RS256/384/512`) keys, with a strict key policy.",
            fr: "Signe et vérifie des JSON Web Tokens avec des clés HMAC (`HS256/384/512`) ou RSA (`RS256/384/512`), avec une politique de clés stricte.",
        },
        install: "npm install opticore-jwt",
        entries: [
            {
                name: "JWToken",
                kind: "class",
                signature: `class JWToken {
    static sign(payload: object, secretKey: string, headerAlgorithm: Algorithm, signAlgorithm: HashAlgorithm, options: SignOptions): string;
    static verify(token: string, secretKey: string, signAlgorithm: HashAlgorithm, options: VerifyOptions): VerifyAccessToken;
    static refreshToken(token: string, privateSecretKey: string, publicSecretKey: string, headerAlgorithm: Algorithm, signAlgorithm: HashAlgorithm, signOptions: SignOptions, verifyOptions: VerifyOptions, expiresTime?: number): string | null;
    static generateStoredRefreshToken(userId: string): { userId: string; hashedToken: string; expiresToken: Date | object; createdAt: Date };
    static defineExpiresTokenHour(hours: number, date?: Date): Date | object;
}`,
                description: {
                    en: "Static API. `sign()` throws on an unsupported algorithm (`none`, `ES*`, `PS*`), an HMAC secret under 32 bytes, a PEM key used with `HS*` or an RSA key under 2048 bits. `verify()` **never throws**: it returns `{ status: \"VALID\" | \"EXPIRED\" | \"INVALID\", payload?, message? }`. `refreshToken()` only re-issues an `EXPIRED` token whose signature and claims are valid (new `exp`: `expiresTime`, else now + 1 h). For `HS*`, pass the same `signAlgorithm` digest to `sign()` and `verify()`.",
                    fr: "API statique. `sign()` lève une erreur pour un algorithme non supporté (`none`, `ES*`, `PS*`), un secret HMAC de moins de 32 octets, une clé PEM utilisée en `HS*` ou une clé RSA de moins de 2048 bits. `verify()` **ne lève jamais** : il renvoie `{ status: \"VALID\" | \"EXPIRED\" | \"INVALID\", payload?, message? }`. `refreshToken()` ne ré-émet qu'un token `EXPIRED` dont la signature et les claims sont valides (nouvel `exp` : `expiresTime`, sinon maintenant + 1 h). En `HS*`, passez le même condensat `signAlgorithm` à `sign()` et `verify()`.",
                },
            },
            {
                name: "SignOptions",
                kind: "interface",
                signature: `interface SignOptions {
    algorithm?: Algorithm;
    expiresIn?: string | number;
    notBefore?: string | number;
    audience?: string | string[];
    subject?: string;
    issuer?: string;
    jwtId?: string;
    mutatePayload?: boolean;
    noTimestamp?: boolean;
    header?: JwtHeader;
    encoding?: string;
    allowInsecureKeySizes?: boolean;
    allowInvalidAsymmetricKeyTypes?: boolean;
}`,
                description: {
                    en: "Options of `JWToken.sign()`. Durations are `\"<n>s|m|h|d\"` or a number of seconds; any other format throws.",
                    fr: "Options de `JWToken.sign()`. Les durées s'écrivent `\"<n>s|m|h|d\"` ou en nombre de secondes ; tout autre format lève une erreur.",
                },
            },
            {
                name: "VerifyOptions",
                kind: "interface",
                signature: `interface VerifyOptions {
    algorithm?: Algorithm;
    audience?: string | string[];
    subject?: string;
    issuer?: string;
    jwtId?: string;
    maxAge?: string | number;
    clockTolerance?: number;
    clockTimestamp?: number;
    allowInsecureKeySizes?: boolean;
    allowInvalidAsymmetricKeyTypes?: boolean;
}`,
                description: {
                    en: "Options of `JWToken.verify()`. A token whose `nbf`, `aud`, `sub`, `iss` or `jti` does not match is `INVALID`; `clockTolerance` defaults to 0.",
                    fr: "Options de `JWToken.verify()`. Un token dont `nbf`, `aud`, `sub`, `iss` ou `jti` ne correspond pas est `INVALID` ; `clockTolerance` vaut 0 par défaut.",
                },
            },
            {
                name: "VerifyAccessToken",
                kind: "interface",
                signature: `interface VerifyAccessToken {
    status: "VALID" | "EXPIRED" | "INVALID";
    payload?: VerifyDecodePayload;
    message?: string;
}`,
                description: {
                    en: "Result of `JWToken.verify()`. An `EXPIRED` result still carries the `payload`.",
                    fr: "Résultat de `JWToken.verify()`. Un résultat `EXPIRED` contient tout de même le `payload`.",
                },
            },
            {
                name: "VerifyDecodePayload",
                kind: "interface",
                signature: `interface VerifyDecodePayload {
    exp?: number;
    nbf?: number;
    iat?: number;
    [key: string]: any;
}`,
                description: {
                    en: "Decoded claims returned in `VerifyAccessToken.payload`.",
                    fr: "Claims décodés renvoyés dans `VerifyAccessToken.payload`.",
                },
            },
            {
                name: "JwtInterface",
                kind: "interface",
                signature: `interface JwtInterface {
    header: JwtHeader;
    payload: JwtPayload | string;
    signature: string;
}`,
                description: {
                    en: "The three parts of a decoded token.",
                    fr: "Les trois parties d'un token décodé.",
                },
            },
            {
                name: "JwtHeader",
                kind: "interface",
                signature: `interface JwtHeader {
    alg: string | Algorithm;
    typ?: string;
    cty?: string;
    crit?: Array<string | Exclude<keyof JwtHeader, "crit">>;
    kid?: string;
    jku?: string;
    x5u?: string | string[];
    "x5t#S256"?: string;
    x5t?: string;
    x5c?: string | string[];
    [key: string]: any;
}`,
                description: {
                    en: "JOSE header. A token carrying a `crit` header is rejected by `verify()`.",
                    fr: "En-tête JOSE. Un token qui porte un en-tête `crit` est refusé par `verify()`.",
                },
            },
            {
                name: "JwtPayload",
                kind: "interface",
                signature: `interface JwtPayload {
    iss?: string;
    sub?: string;
    aud?: string | string[];
    exp?: number;
    nbf?: number;
    iat?: number;
    jti?: string;
    [key: string]: any;
}`,
                description: {
                    en: "Registered claims plus any custom claim.",
                    fr: "Claims enregistrés, plus tout claim personnalisé.",
                },
            },
            {
                name: "Algorithm",
                kind: "type",
                signature: `type Algorithm = "HS256" | "HS384" | "HS512" | "RS256" | "RS384" | "RS512" | "ES256" | "ES384" | "ES512" | "PS256" | "PS384" | "PS512" | "none";`,
                description: {
                    en: "Header algorithm. Only `HS256/384/512` and `RS256/384/512` are accepted by `sign()` and `verify()`.",
                    fr: "Algorithme d'en-tête. Seuls `HS256/384/512` et `RS256/384/512` sont acceptés par `sign()` et `verify()`.",
                },
            },
            {
                name: "HashAlgorithm",
                kind: "type",
                signature: `type HashAlgorithm = "sha256" | "sha512" | "sha3-256" | "sha3-512";`,
                description: {
                    en: "HMAC digest actually used for `HS*` tokens (ignored for `RS*`): use `\"sha256\"` with `HS256`.",
                    fr: "Condensat HMAC réellement utilisé pour les tokens `HS*` (ignoré en `RS*`) : utilisez `\"sha256\"` avec `HS256`.",
                },
            },
        ],
    },
    {
        name: "opticore-hashing-password",
        version: "1.0.7",
        slug: "opticore-hashing-password",
        groupKey: "sb_mod_security",
        guide: "/docs/modules/authentication",
        summary: {
            en: "Hashes and verifies passwords with PBKDF2 (`sha256`, `sha512`, `sha3-256`, `sha3-512`, `blake2b512`), bcrypt or argon2id; bcrypt and argon2 hashes are signed with an RSA key to detect tampering.",
            fr: "Hache et vérifie des mots de passe avec PBKDF2 (`sha256`, `sha512`, `sha3-256`, `sha3-512`, `blake2b512`), bcrypt ou argon2id ; les hachages bcrypt et argon2 sont signés avec une clé RSA pour détecter toute altération.",
        },
        install: "npm install opticore-hashing-password",
        entries: [
            {
                name: "HashPasswordService",
                kind: "class",
                signature: `class HashPasswordService {
    hashPassword(password: string, salt: string, algorithm: "sha256" | "sha512" | "sha3-256" | "sha3-512" | "blake2b512" | "bcrypt" | "argon2", iterations: number, keyLength: number, bufferEncoding: BufferEncoding | BinaryToTextEncoding, privateRSAKey: string, options?: HashPasswordOptions): Promise<any>;
    verifyHashPassword(storedHashedPassword: string, signedHashStored: any, storedSalt: any, providedPassword: string, algorithm: "sha256" | "sha512" | "sha3-256" | "sha3-512" | "blake2b512" | "bcrypt" | "argon2", iterations: number, keyLength: number, bufferEncoding: BufferEncoding | BinaryToTextEncoding, publicRSAKey: string): Promise<boolean>;
    decryptPasswordRSA(encryptedPassword: string, privateKey: string, bufferEncoding: BufferEncoding): string;
}`,
                description: {
                    en: "`hashPassword()` **never throws**: on a refused parameter it logs the reason and resolves `undefined`, so always check the result. PBKDF2 resolves `{ signedHash: \"salt$hash\", hashedPassword }` (no RSA signature; at least 600 000 iterations for sha256 / sha3-256, 210 000 otherwise, 16-byte salt and key); argon2 resolves `{ signedHash, hashedPassword }`; bcrypt resolves `{ signedHash, hashPassword }` (note the key name). `verifyHashPassword()` resolves `false` on any error; for PBKDF2 only `signedHashStored` is read.",
                    fr: "`hashPassword()` **ne lève jamais** : pour un paramètre refusé, il affiche le motif et résout `undefined`, il faut donc toujours tester le résultat. PBKDF2 résout `{ signedHash: \"salt$hash\", hashedPassword }` (sans signature RSA ; au moins 600 000 itérations en sha256 / sha3-256, 210 000 sinon, sel et clé de 16 octets) ; argon2 résout `{ signedHash, hashedPassword }` ; bcrypt résout `{ signedHash, hashPassword }` (attention au nom de la clé). `verifyHashPassword()` résout `false` en cas d'erreur ; en PBKDF2, seul `signedHashStored` est lu.",
                },
            },
            {
                name: "HashPasswordOptions",
                kind: "interface",
                signature: `interface HashPasswordOptions {
    allowWeakParameters?: boolean;
}`,
                description: {
                    en: "`allowWeakParameters: true` lifts the PBKDF2 minimums (iterations, salt and key length). Keep it for tests only.",
                    fr: "`allowWeakParameters: true` lève les minimums PBKDF2 (itérations, longueur du sel et de la clé). À réserver aux tests.",
                },
            },
        ],
    },
    {
        name: "opticore-asymmetric-cryption",
        version: "1.0.9",
        slug: "opticore-asymmetric-cryption",
        groupKey: "sb_mod_security",
        guide: "/docs/modules/authentication",
        summary: {
            en: "RSA helpers and the `opticore-gen-keys` command that creates the key pair used by `opticore-jwt` (RS*), `opticore-hashing-password` (bcrypt / argon2) and RS256 sessions.",
            fr: "Utilitaires RSA et commande `opticore-gen-keys`, qui crée la paire de clés utilisée par `opticore-jwt` (RS*), `opticore-hashing-password` (bcrypt / argon2) et les sessions RS256.",
        },
        install: "npm install opticore-asymmetric-cryption",
        entries: [
            {
                name: "SAsymmetricCryptionDataWithPrivateRSAKey",
                kind: "class",
                signature: `class SAsymmetricCryptionDataWithPrivateRSAKey {
    constructor(localeLanguage: string, environmentPath: any);
    verifyRSAKey(privateKey: string, publicKey: string, payload: any): string | Error;
}`,
                description: {
                    en: "Checks that a key pair works: signs the payload with SHA-256, verifies the signature, encrypts with the private key, decrypts with the public key and returns the original payload. Errors (missing key, not RSA, under 2048 bits, mismatched pair) are **returned**, never thrown.",
                    fr: "Vérifie qu'une paire de clés fonctionne : signe le payload en SHA-256, vérifie la signature, chiffre avec la clé privée, déchiffre avec la clé publique et renvoie le payload d'origine. Les erreurs (clé absente, non RSA, de moins de 2048 bits, paire incohérente) sont **renvoyées**, jamais levées.",
                },
            },
            {
                name: "SAsymmetricCryptionDataWithPublicRSAKey",
                kind: "class",
                signature: `class SAsymmetricCryptionDataWithPublicRSAKey {
    constructor(localeLanguage: string, environmentPath: any);
    verifyPublicRSAKey(privateKey: string, publicKey: string, payload: any): string | StackTraceError;
}`,
                description: {
                    en: "Same round-trip check, encrypting with the public key and decrypting with the private key. Use either class at startup to stop on an invalid pair.",
                    fr: "Même vérification aller-retour, en chiffrant avec la clé publique et en déchiffrant avec la clé privée. Utilisez l'une ou l'autre classe au démarrage pour s'arrêter sur une paire invalide.",
                },
            },
            {
                name: "RSAKeyEncryption",
                kind: "class",
                signature: `class RSAKeyEncryption {
    static privateEncrypt(privateKey: any, encryptData: any): Buffer;
    static publicEncrypt(publicKey: any, encryptData: any): Buffer;
}`,
                description: {
                    en: "Thin wrappers over Node's `crypto.privateEncrypt` / `crypto.publicEncrypt`.",
                    fr: "Surcouches de `crypto.privateEncrypt` / `crypto.publicEncrypt` de Node.",
                },
            },
            {
                name: "RSAKeyDecryption",
                kind: "class",
                signature: `class RSAKeyDecryption {
    static privateDecrypt(privateKey: any, decryptData: any): Buffer;
    static publicDecrypt(publicKey: any, decryptData: any): Buffer;
}`,
                description: {
                    en: "Thin wrappers over Node's `crypto.privateDecrypt` / `crypto.publicDecrypt`.",
                    fr: "Surcouches de `crypto.privateDecrypt` / `crypto.publicDecrypt` de Node.",
                },
            },
            {
                name: "loaderTranslationFile",
                kind: "function",
                signature: `function loaderTranslationFile(localLanguage: string): void;`,
                description: {
                    en: "Loads the package's `en` / `fr` messages. Call it once before the services so their errors are translated.",
                    fr: "Charge les messages `en` / `fr` du package. Appelez-la une fois avant les services pour que leurs erreurs soient traduites.",
                },
            },
            {
                name: "CSignRSAKeyComponent",
                kind: "const",
                signature: `const CSignRSAKeyComponent: {
    algorithm: typeof CAlgorithm;
    keyType: typeof CKeyType;
    outputFormat: typeof COutputFormat;
    encodingFormat: typeof CEncodingFormat;
};`,
                description: {
                    en: "The four constant tables below, grouped.",
                    fr: "Les quatre tables de constantes ci-dessous, regroupées.",
                },
            },
            {
                name: "CAlgorithm",
                kind: "const",
                signature: `const CAlgorithm: {
    RSA_SHA256: "RSA-SHA256";
    RSA_SHA512: "RSA-SHA512";
    RSA_SHA3_256: "RSA-SHA3-256";
    sha256: "SHA256";
    sha512: "sha512";
    sha3_512: "sha3-512";
    [name: string]: string;
};`,
                description: {
                    en: "Names of the signature / digest algorithms known to Node `crypto` (RSA-SHA*, sha*, sha3-*, blake2*, shake*, sm3...).",
                    fr: "Noms des algorithmes de signature et de condensat connus de `crypto` (RSA-SHA*, sha*, sha3-*, blake2*, shake*, sm3...).",
                },
            },
            {
                name: "CKeyType",
                kind: "const",
                signature: `const CKeyType: { private: "Private"; public: "Public" };`,
                description: { en: "Key kinds.", fr: "Types de clé." },
            },
            {
                name: "COutputFormat",
                kind: "const",
                signature: `const COutputFormat: { base64: "base64"; base64url: "base64url"; hex: "hex"; binary: "binary" };`,
                description: { en: "Output encodings of a signature.", fr: "Encodages de sortie d'une signature." },
            },
            {
                name: "CEncodingFormat",
                kind: "const",
                signature: `const CEncodingFormat: {
    ascii: "ascii";
    utf8: "utf8";
    utf16le: "utf16le";
    ucs2: "ucs2";
    base64: "base64";
    base64url: "base64url";
    latin1: "latin1";
    binary: "binary";
    hex: "hex";
    [name: string]: string;
};`,
                description: { en: "Node `BufferEncoding` names.", fr: "Noms des `BufferEncoding` de Node." },
            },
            {
                name: "opticore-gen-keys",
                kind: "cli",
                signature: `npx opticore-gen-keys`,
                description: {
                    en: "Interactive key-pair generator: Node `crypto` or OpenSSL, 2048 or 4096 bits, `src/core/keys` by default. Writes `private.pem` (pkcs8, mode 0600) and `public.pem` (spki, 0644) and adds the private key to `.gitignore`.",
                    fr: "Générateur interactif de paire de clés : `crypto` de Node ou OpenSSL, 2048 ou 4096 bits, `src/core/keys` par défaut. Écrit `private.pem` (pkcs8, mode 0600) et `public.pem` (spki, 0644) et ajoute la clé privée au `.gitignore`.",
                },
            },
        ],
    },
    {
        name: "opticore-social-auth-provider",
        version: "1.0.5",
        slug: "opticore-social-auth-provider",
        groupKey: "sb_mod_security",
        guide: "/docs/modules/social-auth",
        summary: {
            en: "OAuth 2.0 Authorization Code + PKCE sign-in with **Google, Facebook and X** (no GitHub), without Passport: it creates or links the account through your repositories and issues rotating JWT sessions in HttpOnly cookies.",
            fr: "Connexion OAuth 2.0 Authorization Code + PKCE avec **Google, Facebook et X** (pas GitHub), sans Passport : il crée ou relie le compte via vos repositories et émet des sessions JWT renouvelées dans des cookies HttpOnly.",
        },
        install: "npm install opticore-social-auth-provider",
        entries: [
            {
                name: "OAuthSecurityService",
                kind: "class",
                signature: `class OAuthSecurityService {
    constructor(options: IOAuthSecurityOptions);
    generateCodeVerifier(): string;
    deriveCodeChallenge(codeVerifier: string): string;
    createSignedState(provider: string, codeVerifier: string): Promise<string>;
    verifyAndConsumeState(state: string, expectedProvider: string): Promise<{ codeVerifier: string }>;
}`,
                description: {
                    en: "PKCE verifier / S256 challenge and the HMAC-SHA256 signed, single-use `state`. Throws at construction when `stateSecret` is missing or under 32 bytes, or when `stateTtlSeconds` is not an integer between 1 and 3600.",
                    fr: "Code verifier PKCE, challenge S256 et `state` signé en HMAC-SHA256, à usage unique. Lève une erreur à la construction si `stateSecret` est absent ou fait moins de 32 octets, ou si `stateTtlSeconds` n'est pas un entier entre 1 et 3600.",
                },
            },
            {
                name: "OAuthRegistrationService",
                kind: "class",
                signature: `class OAuthRegistrationService {
    constructor(userRepository: UserRepository, identityRepository: IdentityRepository);
    registerOrLinkAccount(profile: IOAuthUserProfile): Promise<UserEntity>;
}`,
                description: {
                    en: "Known identity → existing user; otherwise a **verified** email matching a user → `link`; otherwise `create` then `link`.",
                    fr: "Identité connue → utilisateur existant ; sinon un e-mail **vérifié** correspondant à un utilisateur → `link` ; sinon `create` puis `link`.",
                },
            },
            {
                name: "SessionTokenService",
                kind: "class",
                signature: `class SessionTokenService {
    constructor(options: ISessionTokenOptions);
    issue(userId: string): TResponseToken;
    refresh(refreshToken: string): Promise<TResponseToken>;
    verifyAccessToken(token: string): Promise<ISessionTokenPayload>;
    verifyRefreshToken(token: string): Promise<ISessionTokenPayload>;
    revoke(token: string): Promise<void>;
    setCookies(res: express.Response, tokens: TResponseToken): void;
    clearCookies(res: express.Response): void;
}`,
                description: {
                    en: "Issues and rotates access / refresh JWTs (each with a `jti`), usable on its own for email / password accounts. The algorithm is pinned at verification and tokens over 16 KiB are refused. `revoke()` requires a `jtiStore`. Throws at construction without `jwtSecret` or a key pair, or with a secret under 32 bytes.",
                    fr: "Émet et renouvelle les JWT d'accès et de rafraîchissement (chacun avec un `jti`), utilisable seul pour les comptes e-mail / mot de passe. L'algorithme est figé à la vérification et les tokens de plus de 16 Kio sont refusés. `revoke()` exige un `jtiStore`. Lève une erreur à la construction sans `jwtSecret` ni paire de clés, ou avec un secret de moins de 32 octets.",
                },
            },
            {
                name: "JtiStoreService",
                kind: "class",
                signature: `class JtiStoreService implements IJtiStore {
    constructor(sweepIntervalMs?: number);
    isRevoked(jti: string): boolean;
    revoke(jti: string, expiresAtMs: number): void;
    consume(jti: string, expiresAtMs: number): boolean;
    dispose(): void;
}`,
                description: {
                    en: "In-memory revocation registry (sweep every 60 s by default). Single process only: in a cluster, implement `IJtiStore` over a shared store such as Redis.",
                    fr: "Registre de révocation en mémoire (nettoyage toutes les 60 s par défaut). Valable dans un seul processus : en cluster, implémentez `IJtiStore` sur un stockage partagé comme Redis.",
                },
            },
            {
                name: "NonceStoreService",
                kind: "class",
                signature: `class NonceStoreService implements INonceStore {
    constructor(ttlSeconds?: number, maxEntries?: number);
    save(nonce: string, data: IPendingRegistration): Promise<void> | void;
    consume(nonce: string): Promise<IPendingRegistration> | IPendingRegistration;
    dispose(): void;
}`,
                description: {
                    en: "In-memory store of pending sign-ins (600 s TTL, 100 000 entries by default). Single process only, like `JtiStoreService`.",
                    fr: "Stockage en mémoire des connexions en cours (TTL de 600 s, 100 000 entrées par défaut). Valable dans un seul processus, comme `JtiStoreService`.",
                },
            },
            {
                name: "GoogleProvider",
                kind: "class",
                signature: `class GoogleProvider implements IAuthProvider {
    constructor(credentials: IProvideCredentials);
    buildAuthorizationUrl(state: string, codeChallenge: string): string;
    exchangeCodeForToken(code: string, codeVerifier: string): Promise<IExchangedToken>;
    fetchUserProfile(token: IExchangedToken): Promise<IOAuthUserProfile>;
}`,
                description: {
                    en: "Scope `openid email profile`, `prompt=select_account`; the id_token is verified through Google's JWKS (RS256, issuer, `aud = clientId`). The email counts as verified only when `email_verified` is `true`.",
                    fr: "Portée `openid email profile`, `prompt=select_account` ; l'id_token est vérifié via le JWKS de Google (RS256, émetteur, `aud = clientId`). L'e-mail n'est considéré vérifié que si `email_verified` vaut `true`.",
                },
            },
            {
                name: "FacebookProvider",
                kind: "class",
                signature: `class FacebookProvider implements IAuthProvider {
    constructor(credentials: IProvideCredentials);
    buildAuthorizationUrl(state: string, codeChallenge: string): string;
    exchangeCodeForToken(code: string, codeVerifier: string): Promise<IExchangedToken>;
    fetchUserProfile(token: IExchangedToken): Promise<IOAuthUserProfile>;
}`,
                description: {
                    en: "Graph API v19.0 with `appsecret_proof` and a `debug_token` check. The email is never considered verified unless `trustEmail: true`.",
                    fr: "Graph API v19.0 avec `appsecret_proof` et vérification `debug_token`. L'e-mail n'est jamais considéré vérifié, sauf avec `trustEmail: true`.",
                },
            },
            {
                name: "TwitterProvider",
                kind: "class",
                signature: `class TwitterProvider implements IAuthProvider {
    constructor(credentials: IProvideCredentials);
    buildAuthorizationUrl(state: string, codeChallenge: string): string;
    exchangeCodeForToken(code: string, codeVerifier: string): Promise<IExchangedToken>;
    fetchUserProfile(token: IExchangedToken): Promise<IOAuthUserProfile>;
}`,
                description: {
                    en: "X / Twitter, scope `users.read tweet.read offline.access`. No email (`email: null`), so no linking by email.",
                    fr: "X / Twitter, portée `users.read tweet.read offline.access`. Pas d'e-mail (`email: null`), donc pas de liaison par e-mail.",
                },
            },
            {
                name: "UserEntity",
                kind: "class",
                signature: `class UserEntity {
    constructor(id: string, name: string | null, email: string | null, avatarUrl: string | null, emailVerified: boolean);
    get id(): string;
    get name(): string | null;
    get email(): string | null;
    get avatarUrl(): string | null;
    get emailVerified(): boolean;
}`,
                description: {
                    en: "The user your `UserRepository` returns and creates (read-only getters).",
                    fr: "L'utilisateur que votre `UserRepository` renvoie et crée (getters en lecture seule).",
                },
            },
            {
                name: "OauthRouter",
                kind: "function",
                signature: `function OauthRouter(options: IOAuthRegistrationKitOptions): { router: express.Router };`,
                description: {
                    en: "Builds the Express router: `GET {basePath}/:provider/register` (redirects to the provider), `GET {basePath}/:provider/register/callback` (checks state and cookie, exchanges the code, creates or links the account, sets the cookies, redirects to `successUrl`) and `POST {basePath}/refresh` (204 with new cookies, or 401). Any error calls `onError` then redirects to `errorUrl`. `basePath` defaults to `/auth`.",
                    fr: "Construit le routeur Express : `GET {basePath}/:provider/register` (redirige vers le fournisseur), `GET {basePath}/:provider/register/callback` (vérifie le state et le cookie, échange le code, crée ou relie le compte, pose les cookies, redirige vers `successUrl`) et `POST {basePath}/refresh` (204 avec de nouveaux cookies, ou 401). Toute erreur appelle `onError` puis redirige vers `errorUrl`. `basePath` vaut `/auth` par défaut.",
                },
            },
            {
                name: "buildProviders",
                kind: "function",
                signature: `function buildProviders(config: IProvidersConfig): Map<TOAuthProvideName, IAuthProvider>;`,
                description: {
                    en: "Creates one provider per configured entry of `IProvidersConfig`.",
                    fr: "Crée un fournisseur par entrée configurée de `IProvidersConfig`.",
                },
            },
            {
                name: "IOAuthRegistrationKitOptions",
                kind: "interface",
                signature: `interface IOAuthRegistrationKitOptions {
    provider: IProvidersConfig;
    security: IOAuthSecurityOptions;
    session: ISessionTokenOptions;
    repository: { userRepository: UserRepository; identityRepository: IdentityRepository };
    redirects: { successUrl: string; errorUrl: string };
    basePath?: string;
    onError?: (error: Error, context: { provider?: string; step: "initiate" | "callback" | "refresh" }) => void;
}`,
                description: {
                    en: "Options of `OauthRouter()`.",
                    fr: "Options de `OauthRouter()`.",
                },
            },
            {
                name: "IOAuthRegistrationKit",
                kind: "interface",
                signature: `interface IOAuthRegistrationKit {
    router: express.Router;
}`,
                description: { en: "Value returned by `OauthRouter()`.", fr: "Valeur renvoyée par `OauthRouter()`." },
            },
            {
                name: "IProvideCredentials",
                kind: "interface",
                signature: `interface IProvideCredentials {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    scope?: string;
    trustEmail?: boolean;
    requestTimeoutMs?: number;
}`,
                description: {
                    en: "Credentials of one provider. `trustEmail` only applies to Facebook; `requestTimeoutMs` defaults to 10 000.",
                    fr: "Identifiants d'un fournisseur. `trustEmail` ne concerne que Facebook ; `requestTimeoutMs` vaut 10 000 par défaut.",
                },
            },
            {
                name: "IProvidersConfig",
                kind: "interface",
                signature: `interface IProvidersConfig {
    google?: IProvideCredentials;
    facebook?: IProvideCredentials;
    twitter?: IProvideCredentials;
}`,
                description: { en: "Enabled providers.", fr: "Fournisseurs activés." },
            },
            {
                name: "IOAuthSecurityOptions",
                kind: "interface",
                signature: `interface IOAuthSecurityOptions {
    stateSecret: string;
    stateTtlSeconds?: number;
    nonceStore?: INonceStore;
    allowInsecureStateSecret?: boolean;
}`,
                description: {
                    en: "`stateSecret` must be at least 32 bytes; `stateTtlSeconds` defaults to 300 (1 to 3600).",
                    fr: "`stateSecret` doit faire au moins 32 octets ; `stateTtlSeconds` vaut 300 par défaut (de 1 à 3600).",
                },
            },
            {
                name: "ISessionTokenOptions",
                kind: "interface",
                signature: `interface ISessionTokenOptions {
    jwtSecret?: string;
    privateKey?: string;
    publicKey?: string;
    algorithm?: TSessionSigningAlgorithm;
    accessTokenTtl?: string;
    refreshTokenTtl?: string;
    cookieOptions?: { secure?: boolean; sameSite?: "lax" | "strict" | "none"; domain?: string };
    jtiStore?: IJtiStore;
    issuer?: string;
    audience?: string;
    allowInsecureKeySizes?: boolean;
}`,
                description: {
                    en: "`HS256` by default with `jwtSecret`, `RS256` with keys; `accessTokenTtl` `\"15m\"`, `refreshTokenTtl` `\"30d\"`; cookies `secure: true`, `sameSite: \"lax\"` by default. A service that only verifies needs the `publicKey` alone.",
                    fr: "`HS256` par défaut avec `jwtSecret`, `RS256` avec des clés ; `accessTokenTtl` `\"15m\"`, `refreshTokenTtl` `\"30d\"` ; cookies `secure: true`, `sameSite: \"lax\"` par défaut. Un service qui ne fait que vérifier n'a besoin que de la `publicKey`.",
                },
            },
            {
                name: "UserRepository",
                kind: "interface",
                signature: `interface UserRepository {
    findUserById(id: string): Promise<UserEntity | null> | UserEntity | null;
    findUserByEmail(email: string): Promise<UserEntity | null> | UserEntity | null;
    create(input: Omit<UserEntity, "id">): Promise<UserEntity>;
}`,
                description: {
                    en: "Port you implement over your users table or collection.",
                    fr: "Port à implémenter sur votre table ou collection d'utilisateurs.",
                },
            },
            {
                name: "IdentityRepository",
                kind: "interface",
                signature: `interface IdentityRepository {
    findByProvider(provider: TOAuthProvideName, providerUserId: string): Promise<{ userId: string | null }>;
    link(user: string, provider: TOAuthProvideName, providerUserId: string): Promise<void>;
}`,
                description: {
                    en: "Port you implement over the table that links a user to provider identities.",
                    fr: "Port à implémenter sur la table qui relie un utilisateur à ses identités chez les fournisseurs.",
                },
            },
            {
                name: "IJtiStore",
                kind: "interface",
                signature: `interface IJtiStore {
    isRevoked(jti: string): Promise<boolean> | boolean;
    revoke(jti: string, expiresAtMs: number): Promise<void> | void;
    consume?(jti: string, expiresAtMs: number): Promise<boolean> | boolean;
}`,
                description: {
                    en: "Revocation registry contract (implement it over Redis or a database in a cluster).",
                    fr: "Contrat du registre de révocation (à implémenter sur Redis ou une base en cluster).",
                },
            },
            {
                name: "INonceStore",
                kind: "interface",
                signature: `interface INonceStore {
    save(nonce: string, data: IPendingRegistration): Promise<void> | void;
    consume(nonce: string): Promise<IPendingRegistration> | IPendingRegistration;
}`,
                description: { en: "Pending sign-in store contract.", fr: "Contrat du stockage des connexions en cours." },
            },
            {
                name: "IPendingRegistration",
                kind: "interface",
                signature: `interface IPendingRegistration {
    codeVerifier: string;
    provider: string;
    createdAt: number;
}`,
                description: { en: "Data kept between the redirect and the callback.", fr: "Données conservées entre la redirection et le callback." },
            },
            {
                name: "IStatePayload",
                kind: "interface",
                signature: `interface IStatePayload {
    nonce: string;
    provider: string;
    purpose: "register";
    exp: number;
}`,
                description: { en: "Content of the signed `state`.", fr: "Contenu du `state` signé." },
            },
            {
                name: "IAuthProvider",
                kind: "interface",
                signature: `interface IAuthProvider {
    name: TOAuthProvideName;
    buildAuthorizationUrl(state: string, codeChallenge: string): string;
    exchangeCodeForToken(code: string, codeVerifier: string): Promise<IExchangedToken>;
    fetchUserProfile(token: IExchangedToken): Promise<IOAuthUserProfile>;
}`,
                description: { en: "Contract shared by the three providers.", fr: "Contrat commun aux trois fournisseurs." },
            },
            {
                name: "IOAuthUserProfile",
                kind: "interface",
                signature: `interface IOAuthUserProfile {
    provider: TOAuthProvideName;
    providerUserId: string;
    email: string | null;
    emailVerified: boolean;
    name: string | null;
    avatarUrl: string | null;
}`,
                description: { en: "Normalised profile returned by a provider.", fr: "Profil normalisé renvoyé par un fournisseur." },
            },
            {
                name: "IExchangedToken",
                kind: "interface",
                signature: `interface IExchangedToken {
    accessToken: string;
    idToken?: string;
}`,
                description: { en: "Provider tokens obtained for the code.", fr: "Tokens du fournisseur obtenus contre le code." },
            },
            {
                name: "ISessionTokenPayload",
                kind: "interface",
                signature: `interface ISessionTokenPayload {
    sub: string;
}`,
                description: { en: "Verified session claims: `sub` is the user id.", fr: "Claims de session vérifiés : `sub` est l'identifiant de l'utilisateur." },
            },
            {
                name: "TOAuthProvideName",
                kind: "type",
                signature: `type TOAuthProvideName = "google" | "facebook" | "twitter";`,
                description: { en: "Supported providers.", fr: "Fournisseurs supportés." },
            },
            {
                name: "TSessionSigningAlgorithm",
                kind: "type",
                signature: `type TSessionSigningAlgorithm = "HS256" | "HS384" | "HS512" | "RS256" | "RS384" | "RS512" | "ES256" | "ES384" | "ES512" | "PS256" | "PS384" | "PS512";`,
                description: { en: "Session token algorithms.", fr: "Algorithmes des tokens de session." },
            },
            {
                name: "TResponseToken",
                kind: "type",
                signature: `type TResponseToken = { accessToken: string; refreshToken: string };`,
                description: { en: "Token pair issued by `SessionTokenService`.", fr: "Paire de tokens émise par `SessionTokenService`." },
            },
            {
                name: "TOAuthRouterResponse",
                kind: "type",
                signature: `type TOAuthRouterResponse = (options: IOAuthRegistrationKitOptions) => { router: express.Router };`,
                description: { en: "Type of `OauthRouter`.", fr: "Type de `OauthRouter`." },
            },
            {
                name: "oauthConstant",
                kind: "const",
                signature: `const oauthConstant: {
    googleProviderName: "google";
    facebookProviderName: "facebook";
    twitterProviderName: "twitter";
    googleAuthUrl: string;
    facebookDialogAuthUrl: string;
    twitterAuthUrl: string;
    [name: string]: string;
};`,
                description: {
                    en: "Provider names, endpoints (authorization, token, JWKS, Graph, Twitter API) and OAuth parameter names used by the package.",
                    fr: "Noms des fournisseurs, endpoints (autorisation, token, JWKS, Graph, API Twitter) et noms des paramètres OAuth utilisés par le package.",
                },
            },
        ],
    },
    {
        name: "opticore-api-gateway",
        version: "1.0.8",
        slug: "opticore-api-gateway",
        groupKey: "sb_mod_microservices",
        guide: "/docs/modules/api-gateway",
        summary: {
            en: "Reverse proxy with a service registry, load balancing, a middleware chain, per-instance circuit breakers, retries and health checks, standalone or mounted in `opticore-webapp`. Configurable circuit breakers, retries, polled health checks, `getMetrics()` and log levels arrive with the release following 1.0.8.",
            fr: "Proxy inverse avec registre de services, répartition de charge, chaîne de middlewares, disjoncteur par instance, retries et health checks, en autonome ou monté dans `opticore-webapp`. Les disjoncteurs configurables, les retries, les health checks interrogés, `getMetrics()` et les niveaux de log arrivent avec la version qui suit la 1.0.8.",
        },
        install: "npm install opticore-api-gateway",
        entries: [
            {
                name: "APIGateway",
                kind: "class",
                signature: `class APIGateway {
    constructor(config: IGatewayConfig);
    start(): Promise<void>;
    stop(): Promise<void>;
    addRoute(routeConfig: IRouteConfig): void;
    addMiddleware(middleware: TMiddlewareFunction): void;
    registerService(service: IServiceConfig): void;
    getOpticoreRoutes(): TFeatureRoutes[];
    getExpressMiddleware(): (req: any, res: any, next: () => void) => void;
    getMetrics(): Record<string, IGatewayServiceMetrics>;
}`,
                description: {
                    en: "`start()` opens a standalone HTTP server on `port` (404 for unknown routes, 413 over `maxBodySize`); `getOpticoreRoutes()` returns the routes to mount in `opticore-webapp` instead. `stop()` clears the health checks and closes the server: call it on shutdown in both modes. Answers 503 when no healthy instance is left and 502 on an upstream failure.",
                    fr: "`start()` ouvre un serveur HTTP autonome sur `port` (404 pour une route inconnue, 413 au-delà de `maxBodySize`) ; `getOpticoreRoutes()` renvoie à la place les routes à monter dans `opticore-webapp`. `stop()` arrête les health checks et ferme le serveur : appelez-la à l'arrêt dans les deux modes. Répond 503 quand plus aucune instance n'est saine et 502 quand le service amont échoue.",
                },
            },
            {
                name: "AuthMiddleware",
                kind: "class",
                signature: `class AuthMiddleware extends BaseMiddleware {
    constructor(apiKeys?: string[]);
    handle(): TMiddlewareFunction;
}`,
                description: {
                    en: "Reads the `x-api-key` header or `?apiKey=`: missing → 401, unknown → 403, constant-time SHA-256 comparison. An empty key list refuses everything.",
                    fr: "Lit l'en-tête `x-api-key` ou `?apiKey=` : absente → 401, inconnue → 403, comparaison SHA-256 en temps constant. Une liste vide refuse tout.",
                },
            },
            {
                name: "RateLimitMiddleware",
                kind: "class",
                signature: `class RateLimitMiddleware extends BaseMiddleware {
    constructor(requestsPerWindow?: number, windowMs?: number, options?: { trustProxy?: boolean });
    handle(): TMiddlewareFunction;
}`,
                description: {
                    en: "Fixed window per IP (100 requests / 60 s by default), `X-RateLimit-Limit / Remaining / Reset` headers, 429 `{ error, retryAfter }` when exceeded. `X-Forwarded-For` is only trusted with `trustProxy`.",
                    fr: "Fenêtre fixe par IP (100 requêtes / 60 s par défaut), en-têtes `X-RateLimit-Limit / Remaining / Reset`, 429 `{ error, retryAfter }` en cas de dépassement. `X-Forwarded-For` n'est pris en compte qu'avec `trustProxy`.",
                },
            },
            {
                name: "LoggingMiddleware",
                kind: "class",
                signature: `class LoggingMiddleware extends BaseMiddleware {
    constructor(logLevel?: "info" | "debug" | "error");
    handle(): TMiddlewareFunction;
}`,
                description: {
                    en: "Logs method, path (never the query string), status and duration. `\"info\"` (default) logs every request, `\"debug\"` also a line on arrival, `\"error\"` only the 5xx answers.",
                    fr: "Journalise la méthode, le chemin (jamais la query string), le statut et la durée. `\"info\"` (par défaut) journalise chaque requête, `\"debug\"` aussi une ligne à l'arrivée, `\"error\"` uniquement les réponses 5xx.",
                },
            },
            {
                name: "ValidationMiddleware",
                kind: "class",
                signature: `class ValidationMiddleware extends BaseMiddleware {
    constructor(schema: any, target?: "body" | "query" | "params" | "all");
    handle(): TMiddlewareFunction;
}`,
                description: {
                    en: "Validates with an `opticore-validator` schema and answers 400 `{ message: \"Validation failed\", errors }`, mounted in a web app as well as with `start()`.",
                    fr: "Valide avec un schéma `opticore-validator` et répond 400 `{ message: \"Validation failed\", errors }`, aussi bien monté dans une application web qu'avec `start()`.",
                },
            },
            {
                name: "BaseMiddleware",
                kind: "class",
                signature: `abstract class BaseMiddleware {
    abstract handle(): TMiddlewareFunction;
}`,
                description: {
                    en: "Extend it to write your own middleware: `handle()` returns a `(req, res, next)` function.",
                    fr: "À étendre pour écrire vos propres middlewares : `handle()` renvoie une fonction `(req, res, next)`.",
                },
            },
            {
                name: "MiddlewareChain",
                kind: "class",
                signature: `class MiddlewareChain {
    add(middleware: TMiddlewareFunction): void;
    execute(req: any, res: any, finalHandler: TMiddlewareFunction): Promise<void>;
    getAll(): TMiddlewareFunction[];
}`,
                description: {
                    en: "Runs middlewares in order then the final handler; a middleware that throws gets a 500.",
                    fr: "Exécute les middlewares dans l'ordre puis le handler final ; un middleware qui lève une erreur produit un 500.",
                },
            },
            {
                name: "ServiceRegistry",
                kind: "class",
                signature: `class ServiceRegistry {
    constructor(httpClient?: HttpClient);
    registerService(service: IServiceConfig): void;
    getServiceInstances(serviceName: string): IServiceInstance[];
    getHealthyInstances(serviceName: string): IServiceInstance[];
    recordSuccess(serviceName: string, url: string): void;
    recordFailure(serviceName: string, url: string): void;
    deregisterService(serviceName: string, url: string): void;
    getAllServices(): Map<string, IServiceInstance[]>;
    dispose(): void;
}`,
                description: {
                    en: "Instances of each service (entries sharing a `name`), their circuit breakers and health checks. An instance is healthy when its last health check passed and its breaker allows requests; `circuitState` is visible on each instance. `dispose()` stops every health check.",
                    fr: "Instances de chaque service (entrées partageant un `name`), leurs disjoncteurs et leurs health checks. Une instance est saine si son dernier health check a réussi et que son disjoncteur laisse passer ; `circuitState` est visible sur chaque instance. `dispose()` arrête tous les health checks.",
                },
            },
            {
                name: "LoadBalancer",
                kind: "class",
                signature: `class LoadBalancer {
    constructor(strategy?: TLoadBalancingStrategy);
    selectInstance(serviceName: string, instances: IServiceInstance[]): IServiceInstance | null;
    setStrategy(strategy: TLoadBalancingStrategy): void;
}`,
                description: {
                    en: "Picks an instance with `round-robin` (default), `weighted` (uses `weight`), `random` or `least-connections`.",
                    fr: "Choisit une instance en `round-robin` (par défaut), `weighted` (utilise `weight`), `random` ou `least-connections`.",
                },
            },
            {
                name: "HttpClient",
                kind: "class",
                signature: `class HttpClient {
    request(url: string, options: { method: string; headers?: Record<string, string>; body?: any; timeout?: number; maxResponseSize?: number }): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }>;
    get(url: string, headers?: Record<string, string>): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }>;
    post(url: string, body: any, headers?: Record<string, string>): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }>;
    put(url: string, body: any, headers?: Record<string, string>): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }>;
    patch(url: string, body: any, headers?: Record<string, string>): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }>;
    delete(url: string, headers?: Record<string, string>): Promise<{ status: number; headers: Record<string, string | string[]>; body: string }>;
}`,
                description: {
                    en: "The client used to forward requests, handy for service-to-service calls: `http:` / `https:` only, 10 s timeout and 50 MiB response limit by default, redirects not followed.",
                    fr: "Le client qui relaie les requêtes, pratique pour les appels entre services : `http:` / `https:` uniquement, timeout de 10 s et réponse limitée à 50 Mio par défaut, redirections non suivies.",
                },
            },
            {
                name: "GatewayRoute",
                kind: "class",
                signature: `class GatewayRoute {
    constructor(config: IRouteConfig, routeHandler: TRouteHandler, localLanguage: string);
    getConfig(): IRouteConfig;
    getMultipleRouteDefinition(): IMultipleRouteDefinition;
    static createOpticoreRouteDefinition(path: string, handler: TRouteHandler): { path: string; handler: any };
}`,
                description: {
                    en: "Internal representation of a configured route, exported for advanced integrations with `opticore-router`.",
                    fr: "Représentation interne d'une route configurée, exportée pour les intégrations avancées avec `opticore-router`.",
                },
            },
            {
                name: "flattenServiceRoutes",
                kind: "function",
                signature: `function flattenServiceRoutes(...serviceRoutes: IServiceRoutes[]): IRouteConfig[];`,
                description: {
                    en: "Merges routes grouped by service (one file per service) into the flat `routes` array.",
                    fr: "Fusionne des routes regroupées par service (un fichier par service) en un tableau `routes` à plat.",
                },
            },
            {
                name: "IGatewayConfig",
                kind: "interface",
                signature: `interface IGatewayConfig {
    port: number;
    services: IServiceConfig[];
    routes: IRouteConfig[];
    globalMiddlewares?: any[];
    loadBalancer?: "round-robin" | "weighted" | "random" | "least-connections";
    enableLogging?: boolean;
    enableMetrics?: boolean;
    maxBodySize?: number;
}`,
                description: {
                    en: "`globalMiddlewares` accepts `(req, res, next)` functions or `BaseMiddleware` instances; `maxBodySize` (1 MiB by default) applies to `start()` only; `enableMetrics` turns on `getMetrics()`.",
                    fr: "`globalMiddlewares` accepte des fonctions `(req, res, next)` ou des instances de `BaseMiddleware` ; `maxBodySize` (1 Mio par défaut) ne s'applique qu'à `start()` ; `enableMetrics` active `getMetrics()`.",
                },
            },
            {
                name: "IServiceConfig",
                kind: "interface",
                signature: `interface IServiceConfig {
    name: string;
    url: string;
    healthCheck?: string;
    healthCheckInterval?: number;
    healthCheckTimeout?: number;
    weight?: number;
    timeout?: number;
    retries?: number;
    circuitBreaker?: ICircuitBreakerConfig;
}`,
                description: {
                    en: "Entries sharing a `name` are instances of the same service. `healthCheck` (same origin only) is polled with GET every `healthCheckInterval` ms (30 000 by default); 2xx / 3xx keeps the instance healthy. `circuitBreaker` set here wins over the routes'.",
                    fr: "Les entrées partageant un `name` sont des instances du même service. `healthCheck` (même origine uniquement) est interrogé en GET toutes les `healthCheckInterval` ms (30 000 par défaut) ; un 2xx / 3xx garde l'instance saine. Un `circuitBreaker` défini ici l'emporte sur celui des routes.",
                },
            },
            {
                name: "IRouteConfig",
                kind: "interface",
                signature: `interface IRouteConfig {
    path: string;
    method: "get" | "post" | "put" | "delete" | "patch" | "options" | "head";
    target: string | string[];
    middlewares?: any[];
    timeout?: number;
    retries?: number;
    circuitBreaker?: ICircuitBreakerConfig;
    serviceName?: string;
}`,
                description: {
                    en: "`path` matches on whole segments and only `method` is proxied (HEAD with GET). Requests are balanced over every instance of the route's service; `timeout` wins over the service's (30 000 ms by default); `retries` (max 10) resend idempotent requests after a network error, a timeout or a 502 / 503 / 504, and POST / PATCH only when the connection was refused.",
                    fr: "`path` correspond par segments entiers et seule la `method` est relayée (HEAD avec GET). Les requêtes sont réparties sur toutes les instances du service de la route ; `timeout` l'emporte sur celui du service (30 000 ms par défaut) ; `retries` (10 max) renvoie les requêtes idempotentes après une erreur réseau, un timeout ou un 502 / 503 / 504, et les POST / PATCH seulement si la connexion a été refusée.",
                },
            },
            {
                name: "ICircuitBreakerConfig",
                kind: "interface",
                signature: `interface ICircuitBreakerConfig {
    failureThreshold: number;
    resetTimeout: number;
    halfOpenMaxAttempts: number;
}`,
                description: {
                    en: "Defaults `5` / `30000` / `3`. A failure is a network error, a timeout or a 502 / 503 / 504 answer; a 500 does not count against the instance.",
                    fr: "Valeurs par défaut `5` / `30000` / `3`. Un échec est une erreur réseau, un timeout ou une réponse 502 / 503 / 504 ; un 500 ne pénalise pas l'instance.",
                },
            },
            {
                name: "IGatewayServiceMetrics",
                kind: "interface",
                signature: `interface IGatewayServiceMetrics {
    requests: number;
    errors: number;
    retries: number;
    averageDurationMs: number;
}`,
                description: {
                    en: "Per-service counters returned by `getMetrics()` when `enableMetrics` is set; errors are 5xx answers and gateway failures.",
                    fr: "Compteurs par service renvoyés par `getMetrics()` quand `enableMetrics` est activé ; les erreurs sont les réponses 5xx et les échecs de la gateway.",
                },
            },
            {
                name: "IServiceRoutes",
                kind: "type",
                signature: `type IServiceRoutes = Record<string, IRouteConfig[]>;`,
                description: { en: "Routes grouped by service name.", fr: "Routes regroupées par nom de service." },
            },
            {
                name: "TMiddlewareFunction",
                kind: "type",
                signature: `type TMiddlewareFunction = (req: any, res: any, next: () => void) => void | Promise<void>;`,
                description: { en: "Gateway middleware signature.", fr: "Signature d'un middleware de la gateway." },
            },
            {
                name: "TLoadBalancingStrategy",
                kind: "type",
                signature: `type TLoadBalancingStrategy = "round-robin" | "weighted" | "random" | "least-connections";`,
                description: { en: "Load balancing strategies.", fr: "Stratégies de répartition de charge." },
            },
        ],
    },
    {
        name: "opticore-installer",
        version: "1.2.64",
        slug: "opticore-installer",
        groupKey: "sb_mod_cli_group",
        guide: "/docs/modules/cli",
        summary: {
            en: "`opticore-new` creates an OptiCoreJS REST API project from the MySQL, PostgreSQL or MongoDB template, installs the dependencies and `opticore-cli`, writes `config/env/.env` and creates the database.",
            fr: "`opticore-new` crée un projet d'API REST OptiCoreJS à partir du template MySQL, PostgreSQL ou MongoDB, installe les dépendances et `opticore-cli`, écrit `config/env/.env` et crée la base de données.",
        },
        install: "npx --package=opticore-installer opticore-new my-api",
        entries: [
            {
                name: "installerCore",
                kind: "function",
                signature: `import { installerCore } from "opticore-installer/lib";

function installerCore(initialProjectName?: string): Promise<void>;`,
                description: {
                    en: "The interactive flow of `opticore-new`, without its side effect at import. Exported from `opticore-installer/lib`.",
                    fr: "Le déroulé interactif d'`opticore-new`, sans effet de bord à l'import. Exporté par `opticore-installer/lib`.",
                },
            },
            {
                name: "SIsSafeDatabaseName",
                kind: "function",
                signature: `function SIsSafeDatabaseName(name: unknown): name is string;`,
                description: {
                    en: "Whether a database name matches `CDatabaseNamePattern` (`opticore-installer/lib`).",
                    fr: "Indique si un nom de base respecte `CDatabaseNamePattern` (`opticore-installer/lib`).",
                },
            },
            {
                name: "SQuoteMySQLIdentifier",
                kind: "function",
                signature: `function SQuoteMySQLIdentifier(name: string): string;`,
                description: {
                    en: "Quotes a database name for MySQL; throws `Invalid database name` when the name is not safe.",
                    fr: "Met un nom de base entre délimiteurs MySQL ; lève `Invalid database name` si le nom n'est pas sûr.",
                },
            },
            {
                name: "SQuotePostgresIdentifier",
                kind: "function",
                signature: `function SQuotePostgresIdentifier(name: string): string;`,
                description: {
                    en: "Same for PostgreSQL.",
                    fr: "Même chose pour PostgreSQL.",
                },
            },
            {
                name: "CDatabaseNamePattern",
                kind: "const",
                signature: `const CDatabaseNamePattern: "^[A-Za-z_][A-Za-z0-9_$-]{0,62}$";`,
                description: {
                    en: "Accepted database names.",
                    fr: "Noms de base acceptés.",
                },
            },
            {
                name: "opticore-new",
                kind: "cli",
                signature: `npx --package=opticore-installer opticore-new [projectName]
cd my-api
npm run start:dev`,
                description: {
                    en: "Asks for the project name (`^[a-zA-Z0-9][a-zA-Z0-9_-]*$`), the starter, the database (MySQL, MongoDB or PostgreSQL) and optionally its credentials, then clones the template, sets every `opticore-*` dependency to its latest version, runs `npm install` and installs `opticore-cli` globally. The host field accepts letters only: use `localhost`, not `127.0.0.1`. An existing folder stops the installer without deleting anything.",
                    fr: "Demande le nom du projet (`^[a-zA-Z0-9][a-zA-Z0-9_-]*$`), le starter, la base de données (MySQL, MongoDB ou PostgreSQL) et éventuellement ses identifiants, puis clone le template, passe chaque dépendance `opticore-*` à sa dernière version, lance `npm install` et installe `opticore-cli` globalement. Le champ hôte n'accepte que des lettres : utilisez `localhost`, pas `127.0.0.1`. Un dossier déjà existant arrête l'installeur sans rien supprimer.",
                },
            },
        ],
    },
    {
        name: "opticore-cli",
        version: "1.0.14",
        slug: "opticore-cli",
        groupKey: "sb_mod_cli_group",
        guide: "/docs/modules/cli",
        summary: {
            en: "The `opticore` command: one entry point for the feature generator, the validator generator and ORM Orchestrator.",
            fr: "La commande `opticore` : un point d'entrée unique pour le générateur de features, le générateur de validateurs et ORM Orchestrator.",
        },
        install: "npm install -g opticore-cli",
        entries: [
            {
                name: "runOpticoreCli",
                kind: "function",
                signature: `function runOpticoreCli(): void;`,
                description: {
                    en: "Starts the CLI on `process.argv`; a project generated by the installer calls it from `src/app/bin/console.bin.ts` (`npm run opticore`).",
                    fr: "Démarre la CLI sur `process.argv` ; un projet généré par l'installeur l'appelle depuis `src/app/bin/console.bin.ts` (`npm run opticore`).",
                },
            },
            {
                name: "OPTICORE_CLI_VERSION",
                kind: "const",
                signature: `const OPTICORE_CLI_VERSION: string;`,
                description: { en: "Version printed by `opticore -v`.", fr: "Version affichée par `opticore -v`." },
            },
            {
                name: "opticore --list",
                kind: "cli",
                signature: `opticore --list
opticore -l`,
                description: {
                    en: "Lists every command with its aliases and options. There is no `opticore list` command.",
                    fr: "Liste toutes les commandes avec leurs alias et options. Il n'existe pas de commande `opticore list`.",
                },
            },
            {
                name: "opticore --version",
                kind: "cli",
                signature: `opticore --version
opticore -v`,
                description: { en: "Prints the CLI version.", fr: "Affiche la version de la CLI." },
            },
            {
                name: "opticore feature",
                kind: "cli",
                signature: `opticore feature`,
                description: {
                    en: "Runs the `opticore-feature-component` generator.",
                    fr: "Lance le générateur `opticore-feature-component`.",
                },
            },
            {
                name: "opticore validator make:validator",
                kind: "cli",
                signature: `opticore validator make:validator
opticore validator generate
opticore validator mv`,
                description: {
                    en: "Creates a validation schema for an existing feature in `src/features/<feature>/application/validators/<name>.validator.ts`.",
                    fr: "Crée un schéma de validation pour une feature existante dans `src/features/<feature>/application/validators/<name>.validator.ts`.",
                },
            },
            {
                name: "opticore orm-orchestrator",
                kind: "cli",
                signature: `opticore orm-orchestrator init
opticore orm-orchestrator make:model
opticore orm-orchestrator make:enum
opticore orm-orchestrator list`,
                description: {
                    en: "The ORM Orchestrator commands (aliases: `generate` / `g` for `make:model`, `enum` for `make:enum`, `ls` for `list`).",
                    fr: "Les commandes d'ORM Orchestrator (alias : `generate` / `g` pour `make:model`, `enum` pour `make:enum`, `ls` pour `list`).",
                },
            },
        ],
    },
    {
        name: "opticore-feature-component",
        version: "1.1.4",
        slug: "opticore-feature-component",
        groupKey: "sb_mod_cli_group",
        guide: "/docs/modules/feature-module",
        summary: {
            en: "`create-feature-module` generates a feature in `src/features/<name>` (CLEAN, MVC, Layered or your own architecture) and registers its router in `src/app/router/register.router.ts`.",
            fr: "`create-feature-module` génère une feature dans `src/features/<name>` (architecture CLEAN, MVC, en couches ou la vôtre) et inscrit son routeur dans `src/app/router/register.router.ts`.",
        },
        install: "npm install --save-dev opticore-feature-component",
        entries: [
            {
                name: "UFsModule",
                kind: "class",
                signature: `import { UFsModule } from "opticore-feature-component/lib";

class UFsModule {
    static createDirectoryRecursively(dirPath: any): void;
    static createFile(filePath: any, fileContent: any): boolean;
    static removeDir(directory: any, recursive?: boolean, force?: boolean): void;
}`,
                description: {
                    en: "File helpers used by the generator (`opticore-feature-component/lib`).",
                    fr: "Utilitaires de fichiers utilisés par le générateur (`opticore-feature-component/lib`).",
                },
            },
            {
                name: "UIdentifier",
                kind: "class",
                signature: `import { UIdentifier } from "opticore-feature-component/lib";

class UIdentifier {
    static isIdentifier(value: string): boolean;
    static isTypeExpression(value: string): boolean;
    static filterIdentifiers(names: string[]): string[];
    static filterFieldDefinitions(raw: string[]): { name: string; type: string }[];
}`,
                description: {
                    en: "Validates the names and `name:type` fields typed in the prompts.",
                    fr: "Valide les noms et les champs `name:type` saisis dans les questions.",
                },
            },
            {
                name: "registerFeatureCommand",
                kind: "function",
                signature: `import { registerFeatureCommand } from "opticore-feature-component/cli";

function registerFeatureCommand(program: Command): Command;`,
                description: {
                    en: "Adds the `feature` sub-command to your own `commander` program (this is how `opticore feature` works).",
                    fr: "Ajoute la sous-commande `feature` à votre propre programme `commander` (c'est ainsi que fonctionne `opticore feature`).",
                },
            },
            {
                name: "runFeatureCommand",
                kind: "function",
                signature: `import { runFeatureCommand } from "opticore-feature-component/lib";

function runFeatureCommand(): Promise<void>;`,
                description: {
                    en: "The interactive flow of `create-feature-module`, without its side effect at import.",
                    fr: "Le déroulé interactif de `create-feature-module`, sans effet de bord à l'import.",
                },
            },
            {
                name: "generateBuildYourOwnControllerTemplate",
                kind: "function",
                signature: `import { generateBuildYourOwnControllerTemplate } from "opticore-feature-component/lib";

function generateBuildYourOwnControllerTemplate(fileName: string, methods: string[]): string;`,
                description: {
                    en: "Source of a `<Name>Controller` with the given methods, as written by \"Build your own architecture\".",
                    fr: "Code source d'un `<Name>Controller` avec les méthodes données, tel qu'écrit par « Build your own architecture ».",
                },
            },
            {
                name: "generateBuildYourOwnDtoTemplate",
                kind: "function",
                signature: `import { generateBuildYourOwnDtoTemplate } from "opticore-feature-component/lib";

function generateBuildYourOwnDtoTemplate(fileName: string, fields: { name: string; type: string }[]): string;`,
                description: {
                    en: "Source of a `<Name>Dto` with the given fields.",
                    fr: "Code source d'un `<Name>Dto` avec les champs donnés.",
                },
            },
            {
                name: "create-feature-module",
                kind: "cli",
                signature: `npx create-feature-module`,
                description: {
                    en: "Asks for the principle (CLEAN, MVC, Layered, Build your own), the feature name (`^[a-z][A-Za-z_-]+$`), the CLEAN component type (Simple, by step, Full) and the controller methods, whose names map to routes (`findAll` → `GET /<f>`, `findById` → `GET /<f>/:id`, `create` → `POST /<f>`, `update` → `PUT /<f>/:id`, `delete` → `DELETE /<f>/:id`). Requires `src/features`; Ctrl+C removes the folder already created.",
                    fr: "Demande le principe (CLEAN, MVC, en couches, Build your own), le nom de la feature (`^[a-z][A-Za-z_-]+$`), le type de composant CLEAN (Simple, pas à pas, Full) et les méthodes du contrôleur, dont les noms donnent les routes (`findAll` → `GET /<f>`, `findById` → `GET /<f>/:id`, `create` → `POST /<f>`, `update` → `PUT /<f>/:id`, `delete` → `DELETE /<f>/:id`). Exige `src/features` ; Ctrl+C supprime le dossier déjà créé.",
                },
            },
        ],
    },
];
