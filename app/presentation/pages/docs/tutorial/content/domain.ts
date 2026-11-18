import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const entity = `export interface BooksProps {
    id: string;
    title: string;
    author: string;
    isbn?: string | null;
    publishedYear?: number | null;
    available?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export type BooksChanges = Partial<Pick<BooksProps, "title" | "author" | "isbn" | "publishedYear" | "available">>;

export class BooksEntity {
    private readonly _id: string;
    private _title: string;
    private _author: string;
    private _isbn: string | null;
    private _publishedYear: number | null;
    private _available: boolean;
    private readonly _createdAt: Date;
    private _updatedAt: Date;

    constructor(props: BooksProps) {
        this._id = props.id;
        this._title = props.title;
        this._author = props.author;
        this._isbn = props.isbn ?? null;
        this._publishedYear = props.publishedYear ?? null;
        this._available = props.available ?? true;
        this._createdAt = props.createdAt ?? new Date();
        this._updatedAt = props.updatedAt ?? new Date();

        this.validate();
    }

    get id(): string { return this._id; }
    get title(): string { return this._title; }
    get author(): string { return this._author; }
    get isbn(): string | null { return this._isbn; }
    get publishedYear(): number | null { return this._publishedYear; }
    get available(): boolean { return this._available; }
    get createdAt(): Date { return this._createdAt; }
    get updatedAt(): Date { return this._updatedAt; }

    public apply(changes: BooksChanges): void {
        if (changes.title !== undefined) this._title = changes.title;
        if (changes.author !== undefined) this._author = changes.author;
        if (changes.isbn !== undefined) this._isbn = changes.isbn;
        if (changes.publishedYear !== undefined) this._publishedYear = changes.publishedYear;
        if (changes.available !== undefined) this._available = changes.available;
        this.validate();
        this.touch();
    }

    public touch(): void {
        this._updatedAt = new Date();
    }

    private validate(): void {
        if (!this._id || this._id.trim().length === 0) {
            throw new Error("[BooksEntity] id must not be empty.");
        }
        if (this._title.trim().length === 0) {
            throw new Error("[BooksEntity] title must not be empty.");
        }
        if (this._publishedYear !== null && this._publishedYear > new Date().getFullYear()) {
            throw new Error("[BooksEntity] publishedYear cannot be in the future.");
        }
    }
}`;

const dto = `import { BooksEntity } from "../../domain/entities/books.entity";

export interface CreateBooksDto {
    title: string;
    author: string;
    isbn?: string;
    publishedYear?: number;
    available?: boolean;
}

export interface UpdateBooksDto {
    id: string;
    title?: string;
    author?: string;
    isbn?: string;
    publishedYear?: number;
    available?: boolean;
}

export interface BooksResponseDto {
    id: string;
    title: string;
    author: string;
    isbn: string | null;
    publishedYear: number | null;
    available: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export class BooksDtoMapper {
    static toResponse(entity: BooksEntity): BooksResponseDto {
        return {
            id: entity.id,
            title: entity.title,
            author: entity.author,
            isbn: entity.isbn,
            publishedYear: entity.publishedYear,
            available: entity.available,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    }

    static toResponseList(entities: BooksEntity[]): BooksResponseDto[] {
        return entities.map((entity) => this.toResponse(entity));
    }
}`;

const makeValidator = `npx opticore-validator make:validator`;

const validator = `import { ValidationSchema } from "opticore-validator";

export const createBooksSchema: ValidationSchema = {
    title: [{ rule: "required", message: "title is required" }, { rule: "string" }, { rule: "maxLength", args: [200] }],
    author: [{ rule: "required", message: "author is required" }, { rule: "string" }, { rule: "maxLength", args: [120] }],
    isbn: [{ rule: "matches", args: ["^[0-9-]{10,17}$"], message: "isbn must contain 10 to 17 digits or dashes" }],
    publishedYear: [{ rule: "int", args: [{ min: 1450, max: 2100 }] }],
    available: [{ rule: "boolean" }],
};

export const updateBooksSchema: ValidationSchema = {
    title: [{ rule: "string" }, { rule: "minLength", args: [1] }, { rule: "maxLength", args: [200] }],
    author: [{ rule: "string" }, { rule: "minLength", args: [1] }, { rule: "maxLength", args: [120] }],
    isbn: [{ rule: "matches", args: ["^[0-9-]{10,17}$"] }],
    publishedYear: [{ rule: "int", args: [{ min: 1450, max: 2100 }] }],
    available: [{ rule: "boolean" }],
};`;

const repositoryInterface = `import { BooksEntity } from "../../../domain/entities/books.entity";

export interface IBooksRepository {
    findAll(): Promise<BooksEntity[]>;
    findById(id: string): Promise<BooksEntity | null>;
    create(entity: BooksEntity): Promise<BooksEntity>;
    update(entity: BooksEntity): Promise<BooksEntity | null>;
    delete(id: string): Promise<boolean>;
}`;

const checkScript = `import { Validator } from "opticore-validator";
import { BooksEntity } from "./src/features/books/domain/entities/books.entity";
import { createBooksSchema } from "./src/features/books/application/validators/books.validator";

const book = new BooksEntity({ id: crypto.randomUUID(), title: "Dune", author: "Frank Herbert", publishedYear: 1965 });
console.log(book.title, book.available);

console.log(new Validator(createBooksSchema).validate({ title: "", author: "Ann Leckie", publishedYear: 2013 }, { skipAbsentOptional: true }));

try {
    book.apply({ publishedYear: 3000 });
} catch (error) {
    console.log((error as Error).message);
}`;

const checkRun = `npx tsx check-domain.ts
rm check-domain.ts`;

const checkOutput = `Dune true
{ title: [ 'title is required' ] }
[BooksEntity] publishedYear cannot be in the future.`;

export const domainStep: ModuleDocI18n = {
    en: {
        title: "Model the domain",
        lede:
            "The generated entity only knows its id and its dates. In this step you give a book its fields and its business rules, " +
            "shape the data that enters and leaves the application, and declare how incoming requests are validated.",
        packages: ["opticore-validator"],
        sections: [
            {
                id: "entity",
                title: "The entity",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Replace the content of `src/features/books/domain/entities/books.entity.ts`. The entity takes a props object, keeps its " +
                            "state private and checks its invariants every time it is created or changed: a book always has a title, and it cannot " +
                            "be published in the future. `apply()` is the only way to change a book.",
                    },
                    { kind: "code", tabs: ["books.entity.ts"], codes: [entity] },
                    {
                        kind: "p",
                        text:
                            "The entity knows nothing about HTTP or PostgreSQL: it can be created and tested anywhere. For now it throws plain `Error`s; " +
                            "**Handle errors** replaces them with the domain exceptions the generator created.",
                    },
                ],
            },
            {
                id: "dto",
                title: "The DTOs",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Replace `src/features/books/application/dtos/books.dto.ts`. `CreateBooksDto` and `UpdateBooksDto` describe what the use case " +
                            "receives, `BooksResponseDto` what it returns, and `BooksDtoMapper` turns an entity into a response so the entity never leaves the application layer.",
                    },
                    { kind: "code", tabs: ["books.dto.ts"], codes: [dto] },
                ],
            },
            {
                id: "validation",
                title: "The validation schemas",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The request body is checked before it reaches the use case. Generate the schema file with the validator CLI " +
                            "(`opticore validator make:validator` runs the same command):",
                    },
                    { kind: "code", tabs: ["shell"], codes: [makeValidator], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**Which feature is this validator for?** — `books`.",
                            "**Validator name** — `books`: the file is `src/features/books/application/validators/books.validator.ts`.",
                            "**Add an enum whitelist?** — no.",
                            "**Schema name** — `createBooks`, then `updateBooks`: they become `createBooksSchema` and `updateBooksSchema`.",
                            "For each field, enter its rules one by one (`?` lists every available rule), their arguments and an optional message.",
                        ],
                    },
                    { kind: "p", text: "Once the questions are answered and the preview confirmed, the file contains:" },
                    { kind: "code", tabs: ["books.validator.ts"], codes: [validator] },
                    {
                        kind: "list",
                        items: [
                            "`required` refuses `undefined`, `null` and an empty string.",
                            "`int` accepts a JSON number or a string holding an integer, within `{ min, max }`.",
                            "`boolean` accepts `true` / `false` and their string forms.",
                            "`matches` takes the pattern as a string; a value that is not a string never matches.",
                            "In the update schema, nothing is required: the rules of a field that is absent from the body are skipped.",
                        ],
                    },
                ],
            },
            {
                id: "repository-port",
                title: "The repository port",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The generated `IBooksRepository` (`application/ports/repositories/books.repository.interface.ts`) already fits: keep it as it is. " +
                            "It is the contract the PostgreSQL repository implements in the next step.",
                    },
                    { kind: "code", tabs: ["books.repository.interface.ts"], codes: [repositoryInterface] },
                    {
                        kind: "callout",
                        title: "Work in progress.",
                        text:
                            "The generated `BooksUseCase` and in-memory `BooksRepository` still call the old `new BooksEntity(id, ...)` constructor: " +
                            "`POST /books` fails until **Persist with PostgreSQL** rewrites the repository and **Expose the HTTP API** rewrites the use case. " +
                            "`GET /books` keeps working.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Checkpoint",
                blocks: [
                    { kind: "p", text: "Create a throwaway script, `check-domain.ts`, at the root of the project:" },
                    { kind: "code", tabs: ["check-domain.ts"], codes: [checkScript] },
                    { kind: "p", text: "Run it, then delete it:" },
                    { kind: "code", tabs: ["shell", "output"], codes: [checkRun, checkOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "The entity accepts a valid book and refuses a publication year in the future, and the schema reports the empty title. " +
                            "In the next step, you create the `books` table and store the books in PostgreSQL.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "Modéliser le domaine",
        lede:
            "L'entité générée ne connaît que son identifiant et ses dates. Dans cette étape, vous donnez à un livre ses champs et ses règles métier, " +
            "vous définissez la forme des données qui entrent et sortent de l'application, et vous déclarez comment les requêtes entrantes sont validées.",
        packages: ["opticore-validator"],
        sections: [
            {
                id: "entity",
                title: "L'entité",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Remplacez le contenu de `src/features/books/domain/entities/books.entity.ts`. L'entité reçoit un objet de propriétés, garde " +
                            "son état privé et vérifie ses invariants à chaque création ou modification : un livre a toujours un titre et ne peut pas " +
                            "être publié dans le futur. `apply()` est le seul moyen de modifier un livre.",
                    },
                    { kind: "code", tabs: ["books.entity.ts"], codes: [entity] },
                    {
                        kind: "p",
                        text:
                            "L'entité ne sait rien de HTTP ni de PostgreSQL : on peut la créer et la tester n'importe où. Pour l'instant elle lève de simples `Error` ; " +
                            "**Gérer les erreurs** les remplace par les exceptions du domaine créées par le générateur.",
                    },
                ],
            },
            {
                id: "dto",
                title: "Les DTO",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Remplacez `src/features/books/application/dtos/books.dto.ts`. `CreateBooksDto` et `UpdateBooksDto` décrivent ce que reçoit le use case, " +
                            "`BooksResponseDto` ce qu'il renvoie, et `BooksDtoMapper` transforme une entité en réponse pour que l'entité ne quitte jamais la couche application.",
                    },
                    { kind: "code", tabs: ["books.dto.ts"], codes: [dto] },
                ],
            },
            {
                id: "validation",
                title: "Les schémas de validation",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Le corps des requêtes est vérifié avant d'atteindre le use case. Générez le fichier de schémas avec la CLI du validateur " +
                            "(`opticore validator make:validator` lance la même commande) :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [makeValidator], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**Which feature is this validator for?** — `books`.",
                            "**Validator name** — `books` : le fichier est `src/features/books/application/validators/books.validator.ts`.",
                            "**Add an enum whitelist?** — non.",
                            "**Schema name** — `createBooks`, puis `updateBooks` : ils deviennent `createBooksSchema` et `updateBooksSchema`.",
                            "Pour chaque champ, saisissez ses règles une à une (`?` liste toutes les règles disponibles), leurs arguments et un message optionnel.",
                        ],
                    },
                    { kind: "p", text: "Une fois les questions remplies et l'aperçu confirmé, le fichier contient :" },
                    { kind: "code", tabs: ["books.validator.ts"], codes: [validator] },
                    {
                        kind: "list",
                        items: [
                            "`required` refuse `undefined`, `null` et la chaîne vide.",
                            "`int` accepte un nombre JSON ou une chaîne contenant un entier, dans les bornes `{ min, max }`.",
                            "`boolean` accepte `true` / `false` et leurs formes en chaîne.",
                            "`matches` reçoit le motif sous forme de chaîne ; une valeur qui n'est pas une chaîne ne correspond jamais.",
                            "Dans le schéma de mise à jour, rien n'est obligatoire : les règles d'un champ absent du corps sont ignorées.",
                        ],
                    },
                ],
            },
            {
                id: "repository-port",
                title: "Le port du repository",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "L'`IBooksRepository` généré (`application/ports/repositories/books.repository.interface.ts`) convient déjà : gardez-le tel quel. " +
                            "C'est le contrat qu'implémente le repository PostgreSQL à l'étape suivante.",
                    },
                    { kind: "code", tabs: ["books.repository.interface.ts"], codes: [repositoryInterface] },
                    {
                        kind: "callout",
                        title: "Travail en cours.",
                        text:
                            "Le `BooksUseCase` et le `BooksRepository` en mémoire générés appellent encore l'ancien constructeur `new BooksEntity(id, ...)` : " +
                            "`POST /books` échoue jusqu'à ce que **Persister avec PostgreSQL** réécrive le repository et **Exposer l'API HTTP** le use case. " +
                            "`GET /books` continue de fonctionner.",
                    },
                ],
            },
            {
                id: "checkpoint",
                title: "Point de contrôle",
                blocks: [
                    { kind: "p", text: "Créez un script jetable, `check-domain.ts`, à la racine du projet :" },
                    { kind: "code", tabs: ["check-domain.ts"], codes: [checkScript] },
                    { kind: "p", text: "Exécutez-le, puis supprimez-le :" },
                    { kind: "code", tabs: ["shell", "sortie"], codes: [checkRun, checkOutput], lang: "sh" },
                    {
                        kind: "p",
                        text:
                            "L'entité accepte un livre valide et refuse une année de publication dans le futur, et le schéma signale le titre vide. " +
                            "À l'étape suivante, vous créez la table `books` et vous stockez les livres dans PostgreSQL.",
                    },
                ],
            },
        ],
    },
};
