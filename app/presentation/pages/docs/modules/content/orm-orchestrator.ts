import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";

const install = `npm install --save-dev opticore-orm-orchestrator

# or use it through the unified CLI
npm install -g opticore-cli`;

const commands = `npx orm-orchestrator init          # choose the ORM, the provider, the URL and the target folder
npx orm-orchestrator make:model    # alias: generate, g
npx orm-orchestrator make:enum     # alias: enum
npx orm-orchestrator list          # alias: ls

# same commands through the unified CLI
opticore orm-orchestrator init
opticore orm-orchestrator make:model`;

const initSession = `$ npx orm-orchestrator init
◆  Which ORM do you want to use?
│  ● Prisma   ○ TypeORM   ○ Drizzle   ○ MikroORM   ○ Sequelize
◆  Database provider?
│  ● postgresql   ○ mysql   ○ sqlite   ○ sqlserver   ○ mongodb
◆  Missing packages: prisma, @prisma/client. Install missing packages?  Yes
◆  Set the connection URL now?  Yes
│  postgresql://app:secret@localhost:5432/shop
└  ormOrchestrator.json written, DATABASE_URL saved in config/env/.env`;

const envAfterInit = `# config/env/.env  (DATA_BASE_* are used to pre-fill the URL)
DATA_BASE_USER=app
DATA_BASE_PASSWORD=secret
DATA_BASE_PORT=5432
DATA_BASE_NAME=shop

# added or updated by "init"
DATABASE_URL="postgresql://app:secret@localhost:5432/shop"`;

const makeModelSession = `$ npx orm-orchestrator make:model
◆  Model name (PascalCase)          Post
◆  Primary key                      ● Int autoincrement  ○ String cuid()  ○ String uuid()  ○ none
◆  Add createdAt / updatedAt?       Yes
◆  Field name (empty to finish, ? for types)   title
│  Type: string · Default: – · Unique? Yes · Nullable? No
◆  Field name                       price
│  Type: decimal · precision 10 · scale 2
◆  Field name                       (empty)
◆  Define relations?                Yes
│  ManyToOne → User  (field: author, inverse side: posts)
◆  Define a table alias?            posts
│  ── preview ──────────────────────────────
◆  Write files?                     Yes`;

const prismaOutput = `model Post {
  id        Int      @id @default(autoincrement())
  title     String   @unique
  price     Decimal  @db.Decimal(10, 2)
  author    User?    @relation(fields: [authorId], references: [id])
  authorId  Int?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@map("posts")
}`;

const typeormOutput = `import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("posts")
export class Post {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ unique: true })
    title!: string;

    @Column({ type: "decimal", precision: 10, scale: 2 })
    price!: string;

    @ManyToOne(() => User, (user) => user.posts, { nullable: true })
    author?: User;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}`;

const treePrisma = `my-api/
├── ormOrchestrator.json
├── config/
│   └── env/
│       └── .env
└── prisma/
    └── schema.prisma`;

const treeTypeorm = `my-api/
├── ormOrchestrator.json
└── src/
    └── core/
        └── models/
            ├── user.entity.ts
            └── post.entity.ts`;

const treeDrizzle = `my-api/
├── ormOrchestrator.json
└── src/
    └── core/
        └── models/
            └── schema.ts`;

const treeSequelize = `my-api/
├── ormOrchestrator.json
└── src/
    └── core/
        └── models/
            ├── index.ts
            ├── user.model.ts
            ├── post.model.ts
            └── post-tag.model.ts`;

const programmatic = `import { createAdapter, type ModelDefinition } from "opticore-orm-orchestrator";

const adapter = createAdapter({ orm: "typeorm", entitiesDir: "src/core/models" }, process.cwd());

const model: ModelDefinition = {
    name: "Post",
    fields: [
        { name: "id", type: "number", primary: true, default: "autoincrement()" },
        { name: "title", type: "string", unique: true },
    ],
    relations: [{ type: "ManyToOne", target: "User", field: "user", nullable: true, inverseField: "posts" }],
};

console.log(adapter.preview(model));          // print the generated code
const files = await adapter.writeModel(model); // returns the written file paths
console.log(await adapter.listModels());      // [{ name, file }]`;

const embedCli = `import { Command } from "commander";
import { forceOpticoreColors, registerOrmCommand } from "opticore-orm-orchestrator/cli";

forceOpticoreColors();

const program = new Command("my-cli");
registerOrmCommand(program);   // adds "my-cli orm-orchestrator <command>"
program.parse(process.argv);`;

const nextSteps = `# Prisma
npx prisma migrate dev --name add-post
npx prisma generate

# Drizzle
npx drizzle-kit generate
npx drizzle-kit migrate`;

export const ormDoc: ModuleDocI18n = {
    en: {
        title: "ORM Orchestrator",
        lede:
            "`opticore-orm-orchestrator` is an interactive CLI that generates your models and entities in the **native format of your ORM** — " +
            "Prisma, TypeORM, Drizzle, MikroORM or Sequelize. It adds no runtime layer: the generated files are plain ORM code that you own and edit.",
        packages: ["opticore-orm-orchestrator", "opticore-cli"],
        sections: [
            {
                id: "overview",
                title: "Overview",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Each ORM has its own syntax for columns, primary keys and relations. The orchestrator asks you the same questions whatever the ORM " +
                            "and writes the right file at the right place, so switching from Prisma to TypeORM (or onboarding a teammate) does not mean learning a new DSL.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**ORMs** — Prisma, TypeORM, Drizzle, MikroORM, Sequelize.",
                            "**Providers** (Prisma, Drizzle, MikroORM) — postgresql, mysql, sqlite, sqlserver, mongodb.",
                            "**Scalar types** — `string`, `number`, `boolean`, `Date`, `bigint`, `object`, `Buffer`, `float`, `decimal`, `enum`.",
                            "**Relations** — ManyToOne, OneToMany, ManyToMany, OneToOne, with an optional inverse side.",
                        ],
                    },
                    { kind: "code", tabs: ["commands"], codes: [commands], lang: "sh" },
                ],
            },
            {
                id: "init",
                title: "Initialising a project",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`init` is run once per project. It records your choices in `ormOrchestrator.json`, which every other command reads.",
                    },
                    { kind: "code", tabs: ["init", "config/env/.env"], codes: [initSession, envAfterInit], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "If `ormOrchestrator.json` already exists you are asked whether to reset it (no by default).",
                            "Missing ORM packages are detected and can be installed for you; for Prisma, `npx prisma init` may be run.",
                            "The connection URL is pre-filled from `DATA_BASE_USER`, `DATA_BASE_PASSWORD`, `DATA_BASE_PORT` and `DATA_BASE_NAME`, then written as `DATABASE_URL` in `config/env/.env`.",
                            "Default target folder: `src/core/models` for TypeORM, MikroORM and Sequelize, `src/core/models/schema.ts` for Drizzle, `prisma/schema.prisma` for Prisma. MikroORM also gets a `mikro-orm.config.ts`.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Good to know:",
                        text:
                            "`init` expects `config/env/.env` to exist (it is created by the project installer) and refuses a URL containing a double quote or a line break.",
                    },
                ],
            },
            {
                id: "make-model",
                title: "Generating a model",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`make:model` (alias `generate` or `g`) walks you through the model definition and shows a preview before writing anything.",
                    },
                    { kind: "code", tabs: ["make:model"], codes: [makeModelSession], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**Primary key** — Int autoincrement, String `cuid()`, String `uuid()` or none.",
                            "**Timestamps** — optional `createdAt` / `updatedAt`.",
                            "**Fields** — one per prompt; an empty name ends the loop and `?` prints the types table. Each field asks for a default, Unique? and Nullable? (precision and scale for `decimal`).",
                            "**Relations** — the wizard asks the type, the target model and the inverse side; typing `relation` as a field name opens it too.",
                            "**Alias** — an optional table name (`@@map`, `@Entity(\"posts\")`, ...).",
                            "If the model already exists, the command offers to **add properties** without overwriting the file.",
                        ],
                    },
                    { kind: "h3", id: "generated-output", text: "Generated output" },
                    { kind: "code", tabs: ["schema.prisma", "post.entity.ts"], codes: [prismaOutput, typeormOutput] },
                    {
                        kind: "tree",
                        tabs: ["Prisma", "TypeORM", "Drizzle", "Sequelize"],
                        trees: [treePrisma, treeTypeorm, treeDrizzle, treeSequelize],
                    },
                    {
                        kind: "list",
                        items: [
                            "`Prisma` — `model {}` blocks appended to `prisma/schema.prisma`.",
                            "`TypeORM` / `MikroORM` — one `<kebab-name>.entity.ts` per model.",
                            "`Drizzle` — a single schema file using `pgTable`, `mysqlTable` or `sqliteTable` depending on the provider (ManyToMany is not supported).",
                            "`Sequelize` — one `<kebab-name>.model.ts` per model, an `index.ts` barrel and a join-table model for ManyToMany.",
                        ],
                    },
                ],
            },
            {
                id: "enums-list",
                title: "Enums and listing models",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`make:enum` (alias `enum`) creates an enum and attaches it to an existing model: enum name and values, target model, field name, nullable and default value. " +
                            "`list` (alias `ls`) prints every model defined for the active ORM.",
                    },
                    {
                        kind: "callout",
                        title: "Note:",
                        text: "`make:model` and `make:enum` require `ormOrchestrator.json`: run `init` first. Cancelling a prompt exits with code 130.",
                    },
                ],
            },
            {
                id: "next-steps",
                title: "Migrations",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "The orchestrator writes models, it does not run migrations. Once the files are generated, use the tooling of your ORM:",
                    },
                    { kind: "code", tabs: ["shell"], codes: [nextSteps], lang: "sh" },
                ],
            },
            {
                id: "programmatic",
                title: "Programmatic API",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Everything the CLI does is available as code. `createAdapter(config, projectRoot)` returns the adapter of the configured ORM " +
                            "(`PrismaAdapter`, `TypeOrmAdapter`, `DrizzleAdapter`, `MikroOrmAdapter`, `SequelizeAdapter`), handy for code generators or tests.",
                    },
                    { kind: "code", tabs: ["generate.ts"], codes: [programmatic] },
                    {
                        kind: "list",
                        items: [
                            "`preview(model)` — returns the code without writing it.",
                            "`writeModel(model)` — writes the files and returns their paths.",
                            "`listModels()` — `{ name, file }[]` of the existing models.",
                            "`addField(modelName, field)` / `addRelation(modelName, relation)` — extend an existing model.",
                        ],
                    },
                    { kind: "h3", id: "embed-cli", text: "Embedding the commands in your own CLI" },
                    { kind: "code", tabs: ["my-cli.ts"], codes: [embedCli] },
                    {
                        kind: "p",
                        text: "This is exactly how `opticore-cli` exposes `opticore orm-orchestrator ...`. Colours are forced unless `NO_COLOR` or `FORCE_COLOR` is set.",
                    },
                ],
            },
        ],
    },
    fr: {
        title: "ORM Orchestrator",
        lede:
            "`opticore-orm-orchestrator` est une CLI interactive qui génère vos modèles et entités dans le **format natif de votre ORM** — " +
            "Prisma, TypeORM, Drizzle, MikroORM ou Sequelize. Elle n'ajoute aucune couche à l'exécution : les fichiers générés sont du code ORM classique, que vous possédez et modifiez librement.",
        packages: ["opticore-orm-orchestrator", "opticore-cli"],
        sections: [
            {
                id: "overview",
                title: "Vue d'ensemble",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Chaque ORM a sa propre syntaxe pour les colonnes, les clés primaires et les relations. L'orchestrateur vous pose les mêmes questions quel que soit l'ORM " +
                            "et écrit le bon fichier au bon endroit : passer de Prisma à TypeORM (ou accueillir un nouveau développeur) ne demande pas d'apprendre un nouveau DSL.",
                    },
                    { kind: "code", tabs: ["shell"], codes: [install], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**ORM** — Prisma, TypeORM, Drizzle, MikroORM, Sequelize.",
                            "**Fournisseurs** (Prisma, Drizzle, MikroORM) — postgresql, mysql, sqlite, sqlserver, mongodb.",
                            "**Types scalaires** — `string`, `number`, `boolean`, `Date`, `bigint`, `object`, `Buffer`, `float`, `decimal`, `enum`.",
                            "**Relations** — ManyToOne, OneToMany, ManyToMany, OneToOne, avec un côté inverse optionnel.",
                        ],
                    },
                    { kind: "code", tabs: ["commandes"], codes: [commands], lang: "sh" },
                ],
            },
            {
                id: "init",
                title: "Initialiser un projet",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`init` s'exécute une seule fois par projet. Vos choix sont enregistrés dans `ormOrchestrator.json`, que toutes les autres commandes lisent.",
                    },
                    { kind: "code", tabs: ["init", "config/env/.env"], codes: [initSession, envAfterInit], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "Si `ormOrchestrator.json` existe déjà, la commande propose de le réinitialiser (non par défaut).",
                            "Les paquets manquants de l'ORM sont détectés et peuvent être installés pour vous ; pour Prisma, `npx prisma init` peut être lancé.",
                            "L'URL de connexion est préremplie à partir de `DATA_BASE_USER`, `DATA_BASE_PASSWORD`, `DATA_BASE_PORT` et `DATA_BASE_NAME`, puis écrite dans `DATABASE_URL` du fichier `config/env/.env`.",
                            "Dossier cible par défaut : `src/core/models` pour TypeORM, MikroORM et Sequelize, `src/core/models/schema.ts` pour Drizzle, `prisma/schema.prisma` pour Prisma. MikroORM reçoit aussi un `mikro-orm.config.ts`.",
                        ],
                    },
                    {
                        kind: "callout",
                        title: "Bon à savoir :",
                        text:
                            "`init` attend que `config/env/.env` existe (il est créé par l'installeur de projet) et refuse une URL contenant un guillemet double ou un retour à la ligne.",
                    },
                ],
            },
            {
                id: "make-model",
                title: "Générer un modèle",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`make:model` (alias `generate` ou `g`) vous guide dans la définition du modèle et affiche un aperçu avant d'écrire quoi que ce soit.",
                    },
                    { kind: "code", tabs: ["make:model"], codes: [makeModelSession], lang: "sh" },
                    {
                        kind: "list",
                        items: [
                            "**Clé primaire** — Int autoincrement, String `cuid()`, String `uuid()` ou aucune.",
                            "**Horodatage** — `createdAt` / `updatedAt` en option.",
                            "**Champs** — un par question ; un nom vide termine la saisie et `?` affiche la table des types. Chaque champ demande une valeur par défaut, Unique? et Nullable? (précision et échelle pour `decimal`).",
                            "**Relations** — l'assistant demande le type, le modèle cible et le côté inverse ; taper `relation` comme nom de champ l'ouvre aussi.",
                            "**Alias** — un nom de table optionnel (`@@map`, `@Entity(\"posts\")`, ...).",
                            "Si le modèle existe déjà, la commande propose d'**ajouter des propriétés** sans écraser le fichier.",
                        ],
                    },
                    { kind: "h3", id: "generated-output", text: "Fichiers générés" },
                    { kind: "code", tabs: ["schema.prisma", "post.entity.ts"], codes: [prismaOutput, typeormOutput] },
                    {
                        kind: "tree",
                        tabs: ["Prisma", "TypeORM", "Drizzle", "Sequelize"],
                        trees: [treePrisma, treeTypeorm, treeDrizzle, treeSequelize],
                    },
                    {
                        kind: "list",
                        items: [
                            "`Prisma` — blocs `model {}` ajoutés à `prisma/schema.prisma`.",
                            "`TypeORM` / `MikroORM` — un fichier `<nom-kebab>.entity.ts` par modèle.",
                            "`Drizzle` — un seul fichier de schéma utilisant `pgTable`, `mysqlTable` ou `sqliteTable` selon le fournisseur (ManyToMany n'est pas pris en charge).",
                            "`Sequelize` — un fichier `<nom-kebab>.model.ts` par modèle, un barrel `index.ts` et un modèle de table de jointure pour ManyToMany.",
                        ],
                    },
                ],
            },
            {
                id: "enums-list",
                title: "Enums et liste des modèles",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "`make:enum` (alias `enum`) crée un enum et l'attache à un modèle existant : nom et valeurs de l'enum, modèle cible, nom du champ, nullable et valeur par défaut. " +
                            "`list` (alias `ls`) affiche tous les modèles définis pour l'ORM actif.",
                    },
                    {
                        kind: "callout",
                        title: "À noter :",
                        text: "`make:model` et `make:enum` exigent `ormOrchestrator.json` : lancez d'abord `init`. Annuler une question fait sortir avec le code 130.",
                    },
                ],
            },
            {
                id: "next-steps",
                title: "Migrations",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "L'orchestrateur écrit les modèles, il ne lance pas les migrations. Une fois les fichiers générés, utilisez l'outillage de votre ORM :",
                    },
                    { kind: "code", tabs: ["shell"], codes: [nextSteps], lang: "sh" },
                ],
            },
            {
                id: "programmatic",
                title: "API programmatique",
                blocks: [
                    {
                        kind: "p",
                        text:
                            "Tout ce que fait la CLI est disponible en code. `createAdapter(config, projectRoot)` renvoie l'adaptateur de l'ORM configuré " +
                            "(`PrismaAdapter`, `TypeOrmAdapter`, `DrizzleAdapter`, `MikroOrmAdapter`, `SequelizeAdapter`), pratique pour des générateurs de code ou des tests.",
                    },
                    { kind: "code", tabs: ["generate.ts"], codes: [programmatic] },
                    {
                        kind: "list",
                        items: [
                            "`preview(model)` — renvoie le code sans l'écrire.",
                            "`writeModel(model)` — écrit les fichiers et renvoie leurs chemins.",
                            "`listModels()` — `{ name, file }[]` des modèles existants.",
                            "`addField(modelName, field)` / `addRelation(modelName, relation)` — enrichissent un modèle existant.",
                        ],
                    },
                    { kind: "h3", id: "embed-cli", text: "Intégrer les commandes dans votre propre CLI" },
                    { kind: "code", tabs: ["my-cli.ts"], codes: [embedCli] },
                    {
                        kind: "p",
                        text: "C'est exactement ainsi que `opticore-cli` expose `opticore orm-orchestrator ...`. Les couleurs sont forcées sauf si `NO_COLOR` ou `FORCE_COLOR` est défini.",
                    },
                ],
            },
        ],
    },
};
