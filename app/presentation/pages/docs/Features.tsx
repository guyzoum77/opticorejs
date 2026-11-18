import { type MouseEvent, useEffect, useState } from "react";
import { useCmdK } from "~/application/hooks/useCmdK";
import { useLang } from "~/application/hooks/useLang";
import { useTweaks } from "~/application/hooks/useTweaks";
import { Icon } from "~/presentation/components/shared/Icon";
import { SearchDialog } from "~/presentation/components/shared/SearchDialog";
import { TopNav } from "~/presentation/components/shared/TopNav";
import {
    TweakColor,
    TweakRadio,
    TweakSection,
    TweaksPanel,
} from "~/presentation/components/tweaks/TweaksPanel";
import { DocsSidebar } from "./DocsSidebar";
import { SyntaxCodeBlock } from "./SyntaxCodeBlock";
import { TreeBlock } from "./TreeBlock";

const scaffoldCmd = `npx create-feature-module`;

const cartPresenterInterface = `import { CartResponseDto } from "../../dtos/cart.dto";

export interface ICartPresenter {
    presentOne(data: CartResponseDto): unknown;
    presentMany(data: CartResponseDto[]): unknown;
    presentNotFound(id?: string): unknown;
}`;

const cartRepositoryInterface = `import { CartEntity } from "../../../domain/entities/cart.entity";

export interface ICartRepository {
    findAll(): Promise<CartEntity[]>;
    findById(id: string): Promise<CartEntity | null>;
    create(entity: CartEntity): Promise<CartEntity>;
    update(entity: CartEntity): Promise<CartEntity | null>;
    delete(id: string): Promise<boolean>;
}`;

const cartServiceInterface = `import { CartResponseDto } from "../../dtos/cart.dto";

export interface ICartService {
    handleCreate(data: Record<string, unknown>): Promise<CartResponseDto>;
    handleUpdate(id: string, data: Record<string, unknown>): Promise<CartResponseDto | null>;
    handleDelete(id: string): Promise<boolean>;
    sendWelcomeNotification(id: string): Promise<void>;
    exportToCsv(filters: Record<string, unknown>): Promise<Buffer>;
}`;

const cartDto = `import { CartEntity } from "../../domain/entities/cart.entity";

export interface CreateCartDto {
    name: string;
    email: string;
}

export interface UpdateCartDto {
    id: string;
    name?: string;
}

export interface CartResponseDto {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}

export class CartDtoMapper {
    static toResponse(entity: CartEntity): CartResponseDto {
        return {
            id: entity.id,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        };
    }

    static toResponseList(entities: CartEntity[]): CartResponseDto[] {
        return entities.map((entity) => this.toResponse(entity));
    }
}`;

const cartUseCase = `import { ICartRepository } from "../ports/repositories/cart.repository.interface";
import { CartEntity } from "../../domain/entities/cart.entity";
import {
    CreateCartDto,
    UpdateCartDto,
    CartResponseDto,
    CartDtoMapper,
} from "../dtos/cart.dto";

export class CartUseCase {
    constructor(private readonly repository: ICartRepository) {}

    async findAll(): Promise<CartResponseDto[]> {
        const entities = await this.repository.findAll();
        return CartDtoMapper.toResponseList(entities);
    }

    async findById(id: string): Promise<CartResponseDto | null> {
        const entity = await this.repository.findById(id);
        if (!entity) return null;
        return CartDtoMapper.toResponse(entity);
    }

    async create(dto: CreateCartDto): Promise<CartResponseDto> {
        const id = crypto.randomUUID();
        const entity = new CartEntity(id, dto.name, dto.email, new Date(), new Date());
        const saved = await this.repository.create(entity);
        return CartDtoMapper.toResponse(saved);
    }

    async update(dto: UpdateCartDto): Promise<CartResponseDto | null> {
        const existing = await this.repository.findById(dto.id);
        if (!existing) return null;
        existing.updateName(dto.name);
        existing.touch();
        const updated = await this.repository.update(existing);
        if (!updated) return null;
        return CartDtoMapper.toResponse(updated);
    }

    async delete(id: string): Promise<boolean> {
        return this.repository.delete(id);
    }
}`;

const structureCleanFull = `src/features/<featureName>/
├── domain/
│   ├── entities/
│   │   └── <featureName>.entity.ts
│   ├── events/
│   │   └── <featureName>.event.ts
│   └── exceptions/
│       └── <featureName>.exception.ts
├── application/
│   ├── use-cases/
│   │   └── <featureName>.usecase.ts
│   ├── dtos/
│   │   └── <featureName>.dto.ts
│   └── ports/
│       ├── repositories/
│       │   └── <featureName>.repository.interface.ts
│       ├── presenters/
│       │   └── <featureName>.presenter.interface.ts
│       └── services/
│           └── <featureName>.service.ts
└── infrastructure/
    ├── adapters/
    │   ├── controllers/
    │   │   └── <featureName>.controller.ts
    │   ├── repositories/
    │   │   └── <featureName>.repository.ts
    │   └── presenters/
    │       └── <featureName>.presenter.ts
    └── routes/
        ├── <featureName>.router.handler.ts
        └── <featureName>.router.ts`;

const structureCleanStep = `Domain
├── domain/entities/<n>.entity.ts
├── domain/events/<n>.event.ts
└── domain/exceptions/<n>.exception.ts

Application
├── application/ports/repositories/<n>.repository.interface.ts
├── application/ports/presenters/<n>.presenter.interface.ts
├── application/ports/services/<n>.service.ts
├── application/dtos/<n>.dto.ts
└── application/use-cases/<n>.usecase.ts

Infrastructure
├── infrastructure/adapters/repositories/<n>.repository.ts
├── infrastructure/adapters/presenters/<n>.presenter.ts
├── infrastructure/adapters/controllers/<n>.controller.ts
├── infrastructure/routes/<n>.router.handler.ts
└── infrastructure/routes/<n>.router.ts`;

const structureSimple = `<featureName>/
├── controllers/
│   └── <featureName>.controller.ts
├── models/
│   └── <featureName>.model.ts
├── repositories/
│   └── <featureName>.repository.ts
├── routes/
│   ├── <featureName>.router.ts
│   └── <featureName>.router.handler.ts
└── services/
    └── <featureName>.service.ts`;

const structureCustom = `src/features/login/
├── app/
├── core/
│   ├── middlewares/
│   └── handler/
├── shared/
│   ├── utils/
│   ├── errors/
│   └── constants/
└── login.router.ts`;

const bootTree = `<project>/
├── server.ts
├── ecosystem.config.js
├── config/
│   ├── env/
│   │   └── .env
│   └── cors/
│       └── corsOptions.yaml
└── src/
    ├── bootstrap/
    │   ├── server/
    │   │   └── webApp.server.ts
    │   ├── config/
    │   │   └── app.config.ts
    │   └── providers/
    │       ├── webServerOptions.provider.ts
    │       └── database.provider.ts
    ├── app/
    │   └── router/
    │       └── register.router.ts
    ├── helpers/
    │   └── providers/
    │       └── dependencies.provider.ts
    └── features/`;

const serverTs = `// server.ts — the entry point run by npm scripts and pm2
require("./src/bootstrap/server/webApp.server");`;

const webAppServerTs = `// src/bootstrap/server/webApp.server.ts
import { bootstrapWebServer } from "opticore-webapp";
import { appConfig } from "../config/app.config";

/**
 * Starts the web server from its startup configuration: the routes, the database,
 * the profiler, the server's events — in the order the WebServer sets.
 */
bootstrapWebServer(appConfig);`;

const appConfigTs = `// src/bootstrap/config/app.config.ts
import { envPath, IWebServerConfig } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { LoggerCore } from "opticore-logger";
import { OptiCoreMySQLDriver } from "opticore-mysqldb";
import { FileStorage, instrumentLogger, instrumentMySQL } from "opticore-profiler";
import { registerRouter } from "../../app/router/register.router";
import { dependenciesProvider } from "../../helpers/providers/dependencies.provider";
import { webServerOptions } from "../providers/webServerOptions.provider";
import { connectMySQL } from "../providers/database.provider";

const environment: IEnvVariables = getEnvironmentValue(envPath);

/**
 * Only \`server\` and \`routers\` are required. Add the other keys when the project needs them:
 * guards, bodyParsers, preMiddlewares, postMiddlewares, eventSubscribers, startupTasks,
 * scheduledJobs, intervals, workers, serverAttachments, serverEvents, shutdown.
 */
export const appConfig: IWebServerConfig = {
    server: webServerOptions,
    // the DB driver and the logger decorated once for the profiler; business code is never touched
    instrumentation: [
        (): void => { instrumentMySQL(OptiCoreMySQLDriver); },
        (): void => { instrumentLogger(LoggerCore); },
    ],
    // web debug toolbar, gated by PROFILE_WEB_TOOL_BAR in config/env/.env
    profiler: { enabled: environment.profileWebToolbar, storage: new FileStorage(environment.profileCachePath) },
    routers: registerRouter(),
    database: connectMySQL,
    dependencies: dependenciesProvider,
};`;

const webServerOptionsTs = `// src/bootstrap/providers/webServerOptions.provider.ts
import { LocalLanguageLoader, loggerConfig, YamlParsing } from "opticore-webapp-core";
import { express } from "opticore-express";
import { envPath, TWebServerOptions } from "opticore-webapp";
import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { ILoggerConfig, LoggerCore } from "opticore-logger";

export const webServerOptions = (): TWebServerOptions => {
    const environment: IEnvVariables = getEnvironmentValue(envPath);
    const yamlParsing: YamlParsing = new YamlParsing(environment.defaultLocal, envPath);
    new LocalLanguageLoader(environment.defaultLocal, yamlParsing.absolutPath()).load();

    return {
        app: express(),
        corsOriginOptions: yamlParsing.readFile(environment.corsOptions),   // CORS_OPTIONS
        environmentPath: envPath,
        localLanguage: environment.defaultLocal,
        loggerConfig: new LoggerCore(loggerConfig(envPath) as ILoggerConfig),
        hotReload: {                                                     // HMR_ENABLED=true turns it on
            rootDir: environment.rootDir,
            watchExtensions: environment.watchExtensions,
            ignore: environment.ignore,
            debounceMs: environment.debounceMs,
        },
    };
};`;

const dependenciesTs = `// src/helpers/providers/dependencies.provider.ts
import { TDependency } from "opticore-dependency-inject";
import { LoggerCore } from "opticore-logger";
import { OpticoreLogger } from "opticore-server-logger";

export const dependenciesProvider: TDependency[] = [
    { key: "LoggerCore", factory: (): LoggerCore => new LoggerCore(), scope: "singleton" },
    { key: "OpticoreLogger", factory: (): OpticoreLogger => new OpticoreLogger(), scope: "singleton" },
];`;

const registerRouterTs = `// src/app/router/register.router.ts
import { OpticoreRegisterRouter, TFeatureRoutes } from "opticore-router";
import { CartRouter } from "../../features/cart/infrastructure/routes/cart.router";

export const registerRouter = (extraRoutes: TFeatureRoutes[] = []): TFeatureRoutes[] =>
    new OpticoreRegisterRouter().registered([
        ...extraRoutes,
        CartRouter,
        // add new features here (create-feature-module does it for you)
    ]);`;

const databaseMySQL = `// src/bootstrap/providers/database.provider.ts
import { IWebServerContext } from "opticore-webapp";
import { OptiCoreMySQLDriver } from "opticore-mysqldb";

/**
 * Built once the server listens. It connects on the first query: its connection check
 * (connect()) ends the process when the database cannot be reached, so it is not run at startup.
 */
export const connectMySQL = ({ environment }: IWebServerContext): OptiCoreMySQLDriver =>
    new OptiCoreMySQLDriver(environment, environment.defaultLocal);`;

const databasePostgres = `// src/bootstrap/providers/database.provider.ts
import { IWebServerContext } from "opticore-webapp";
import { PostgresCore } from "opticore-postgres";

/** Opened and checked (select 1) once the server listens; a failure is logged, the server keeps running. */
export const connectPostgres = ({ environment }: IWebServerContext): PostgresCore => {
    const postgres: PostgresCore = new PostgresCore(
        environment.dataBaseUser,
        environment.dataBasePassword,
        environment.dataBaseHost,
        Number.parseInt(environment.dataBasePort),
        environment.defaultLocal,
        environment.dataBaseName
    );
    postgres.connection();
    return postgres;
};`;

const databaseMongo = `// src/bootstrap/providers/database.provider.ts
import { IWebServerContext } from "opticore-webapp";
import { MongoClientOptions, MongoCore } from "opticore-mongodb";

/** Checked once the server listens; a failure is logged, the server keeps running. */
export const connectMongo = ({ environment }: IWebServerContext): MongoCore => {
    const mongo: MongoCore = new MongoCore(
        environment.dataBaseUser,
        environment.dataBasePassword,
        environment.dataBaseHost,
        Number(environment.dataBasePort),
        environment.defaultLocal,
        environment.dataBaseDefaultAuth,
        environment.dataBaseParamList,
        ({} as MongoClientOptions)
    );
    mongo.connection();
    return mongo;
};`;

const runCommands = `# development: tsx runs server.ts directly, hot reload on (HMR_ENABLED=true)
npm run start:dev

# production with pm2 (cluster mode, see ecosystem.config.js)
npm run deploy:prod

# the OptiCore CLI of the project (feature, validator, orm-orchestrator...)
npm run opticore -- --list`;

const devtoolsCli = `# Scaffold a brand-new OpticoreJS project from a starter template
npx opticore-installer

# Generate a feature module inside an existing project
npx create-feature-module

# Run & monitor long-lived processes with a live dashboard (http://localhost:3000)
npx app-manager`;

const hotReloadExample = `import { createServer } from "http";
import { HotReloadWatcher } from "opticore-watcher";

const server = createServer(app);

const hotReload = new HotReloadWatcher({
    rootDir: process.cwd(),
    watchExtensions: [".ts", ".json", ".env"],
    hotReloadExtensions: [".json", ".env"], // reloaded in-process, no restart
    debounceMs: 300,
});

await hotReload.attach(server);
server.listen(3000);`;

const loggerExample = `import { LoggerCore } from "opticore-logger";
import { loggerConfig } from "opticore-webapp-core";

const logger = new LoggerCore(loggerConfig(envPath));

logger.info({ title: "Server started", message: "Listening on port 3000" });
logger.warn({ title: "Deprecated route", message: "GET /v1/users is deprecated" });
logger.error({ title: "Unhandled exception", message: err.message, stackTrace: err.stack });`;

const envExample = `import { getEnvironmentValue, IEnvVariables } from "opticore-env-access";
import { envPath } from "opticore-webapp";

const env: IEnvVariables = getEnvironmentValue(envPath);

console.log(env.appPort);       // typed: string
console.log(env.defaultLocal);  // typed: string`;

const validationExample = `import { Validator, ValidationResultInterface } from "opticore-validator";
import { ResponseHandler, HttpStatusCode } from "opticore-http-response";

const schema = {
    email: [
        { rule: "required", message: "Email is required" },
        { rule: "email", message: "Must be a valid email address" },
    ],
    password: [
        { rule: "required" },
        { rule: "minLength", args: [8], message: "At least 8 characters" },
        { rule: "containsUppercase", message: "Add at least one uppercase letter" },
    ],
};

const errors: ValidationResultInterface = new Validator(schema).validate(req.body);

if (Object.keys(errors).length) {
    return ResponseHandler.error("Validation failed", HttpStatusCode.BAD_REQUEST, errors);
}`;

const TWEAK_DEFAULTS = { accent: "#0B5DF4", theme: "dark", density: "comfortable" };

export function Features() {
    const [searchOpen, setSearchOpen] = useState(false);
    const [activeId, setActiveId] = useState("first-module");
    const [, , t] = useLang();
    useCmdK(() => setSearchOpen(true));

    const TOC = [
        { id: "first-module", label: t.sb_first },
        { id: "structure", label: t.sb_struct },
        { id: "running", label: t.sb_running },
        { id: "devtools", label: t.sb_devtools },
        { id: "logger", label: t.sb_logger },
        { id: "environment", label: t.sb_environment },
        { id: "validation", label: t.sb_validation },
    ];

    useEffect(() => {
        const ids = [
            "first-module",
            "structure",
            "running",
            "devtools",
            "logger",
            "environment",
            "validation",
        ];
        const obs = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length) setActiveId(visible[0].target.id);
            },
            { rootMargin: "-80px 0px -70% 0px", threshold: 0 }
        );
        ids.forEach((id) => {
            const el = document.getElementById(id);
            if (el) obs.observe(el);
        });
        return () => obs.disconnect();
    }, []);

    const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
    useEffect(() => {
        document.documentElement.style.setProperty("--brand", tw.accent as string);
        document.documentElement.dataset.theme = tw.theme as string;
        document.documentElement.dataset.density = tw.density as string;
    }, [tw.accent, tw.theme, tw.density]);

    const scrollTo = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
        const el = document.getElementById(id);
        if (el) {
            e.preventDefault();
            el.scrollIntoView({ behavior: "smooth" });
            setActiveId(id);
        }
    };

    return (
        <>
            <TopNav active="docs" onSearch={() => setSearchOpen(true)} />
            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

            <div className="docs-shell">
                <DocsSidebar activeId={activeId} onScrollTo={scrollTo} />

                <main className="docs-body">
                    <p className="crumb">
                        {t.crumb} <span>›</span> {t.sb_features}
                    </p>
                    <h1 style={{ color: "var(--accent)" }}>{t.feat_title}</h1>

                    <h2 id="first-module" className="major">
                        {t.docs_first_module}
                    </h2>
                    <p>{t.docs_first_module_p}</p>
                    <SyntaxCodeBlock tabs={["npx"]} codes={[scaffoldCmd]} lang="sh" />
                    <ul>
                        <li>
                            <code>npx create-feature-module</code> — {t.feat_ex_scaffold}
                        </li>
                    </ul>

                    <p>{t.docs_presenter_p}</p>
                    <SyntaxCodeBlock
                        tabs={["cart.presenter.interface.ts"]}
                        codes={[cartPresenterInterface]}
                    />
                    <ul>
                        <li>
                            <code>presentOne / presentMany / presentNotFound</code> —{" "}
                            {t.feat_ex_presenter_methods}
                        </li>
                    </ul>

                    <p>{t.docs_repo_p}</p>
                    <SyntaxCodeBlock
                        tabs={["cart.repository.interface.ts"]}
                        codes={[cartRepositoryInterface]}
                    />
                    <ul>
                        <li>
                            <code>findAll / findById / create / update / delete</code> —{" "}
                            {t.feat_ex_repo_methods}
                        </li>
                    </ul>

                    <p>{t.docs_service_p}</p>
                    <SyntaxCodeBlock
                        tabs={["cart.service.interface.ts"]}
                        codes={[cartServiceInterface]}
                    />
                    <ul>
                        <li>
                            <code>handleCreate / handleUpdate / handleDelete</code> —{" "}
                            {t.feat_ex_service_methods}
                        </li>
                    </ul>

                    <p>{t.docs_dto_p}</p>
                    <SyntaxCodeBlock tabs={["cart.dto.ts"]} codes={[cartDto]} />
                    <ul>
                        <li>
                            <code>CreateCartDto / UpdateCartDto</code> — {t.feat_ex_dto_input}
                        </li>
                        <li>
                            <code>CartResponseDto</code> — {t.feat_ex_dto_response}
                        </li>
                        <li>
                            <code>CartDtoMapper.toResponse(List)</code> — {t.feat_ex_dto_mapper}
                        </li>
                    </ul>

                    <p>{t.docs_use_case_p}</p>
                    <SyntaxCodeBlock tabs={["cart.use-case.ts"]} codes={[cartUseCase]} />
                    <ul>
                        <li>
                            <code>constructor(private readonly repository)</code> —{" "}
                            {t.feat_ex_uc_ctor}
                        </li>
                        <li>
                            <code>crypto.randomUUID()</code> — {t.feat_ex_uc_uuid}
                        </li>
                        <li>
                            <code>existing.updateName(dto.name) / existing.touch()</code> —{" "}
                            {t.feat_ex_uc_update}
                        </li>
                        <li>
                            <code>delete(id): Promise&lt;boolean&gt;</code> — {t.feat_ex_uc_delete}
                        </li>
                    </ul>

                    <h2 id="structure" className="major">
                        {t.docs_structure}
                    </h2>
                    <p>{t.docs_structure_p}</p>

                    <TreeBlock
                        tabs={["Clean Arch", "Step by Step", "Simple", "Custom"]}
                        trees={[
                            structureCleanFull,
                            structureCleanStep,
                            structureSimple,
                            structureCustom,
                        ]}
                    />
                    <ul>
                        <li>
                            <code>Clean Arch</code> — {t.feat_ex_tree_clean}
                        </li>
                        <li>
                            <code>Step by Step</code> — {t.feat_ex_tree_step}
                        </li>
                        <li>
                            <code>Simple</code> — {t.feat_ex_tree_simple}
                        </li>
                        <li>
                            <code>Custom</code> — {t.feat_ex_tree_custom}
                        </li>
                    </ul>

                    <div className="callout">
                        <Icon name="info" size={20} className="icon" />
                        <p>
                            <strong>{t.docs_callout_2_b}</strong>
                            {t.docs_callout_2_a}
                            <code>create-feature-module</code>
                            {t.docs_callout_2_c}
                        </p>
                    </div>

                    <h2 id="running" className="major">
                        {t.docs_running}
                    </h2>
                    <p>{t.docs_running_p}</p>
                    <TreeBlock tabs={["Startup files"]} trees={[bootTree]} />
                    <p>{t.feat_run_chain_p}</p>
                    <SyntaxCodeBlock
                        tabs={[
                            "server.ts",
                            "webApp.server.ts",
                            "app.config.ts",
                            "webServerOptions.provider.ts",
                            "dependencies.provider.ts",
                            "register.router.ts",
                        ]}
                        codes={[
                            serverTs,
                            webAppServerTs,
                            appConfigTs,
                            webServerOptionsTs,
                            dependenciesTs,
                            registerRouterTs,
                        ]}
                        lang="ts"
                    />
                    <ul>
                        <li>
                            <code>server.ts → webApp.server.ts</code> — {t.feat_run_ex_entry}
                        </li>
                        <li>
                            <code>bootstrapWebServer(appConfig)</code> — {t.feat_run_ex_bootstrap}
                        </li>
                        <li>
                            <code>server: webServerOptions</code> — {t.feat_run_ex_options}
                        </li>
                        <li>
                            <code>instrumentation / profiler</code> — {t.feat_run_ex_profiler}
                        </li>
                        <li>
                            <code>routers: registerRouter()</code> — {t.feat_run_ex_routers}
                        </li>
                        <li>
                            <code>dependencies: dependenciesProvider</code> — {t.feat_run_ex_deps}
                        </li>
                    </ul>
                    <p>{t.feat_run_db_p}</p>
                    <SyntaxCodeBlock
                        tabs={["MySQL", "PostgreSQL", "MongoDB"]}
                        codes={[databaseMySQL, databasePostgres, databaseMongo]}
                        lang="ts"
                    />
                    <p>{t.feat_run_cmd_p}</p>
                    <SyntaxCodeBlock tabs={["shell"]} codes={[runCommands]} lang="sh" />
                    <div className="callout">
                        <Icon name="info" size={20} className="icon" />
                        <p>
                            <strong>{t.feat_run_callout_b}</strong>
                            {t.feat_run_callout}
                        </p>
                    </div>
                    <p>
                        {t.docs_running_after_a}
                        <code>GET /cart</code>
                        {t.docs_running_after_b}
                    </p>

                    <h2 id="devtools" className="major">
                        {t.feat_devtools_h}
                    </h2>
                    <p>{t.feat_devtools_p}</p>
                    <SyntaxCodeBlock tabs={["shell"]} codes={[devtoolsCli]} lang="sh" />
                    <ul>
                        <li>
                            <code>opticore-installer</code> — {t.feat_ex_devtools_installer}
                        </li>
                        <li>
                            <code>create-feature-module</code> — {t.feat_ex_devtools_feature}
                        </li>
                        <li>
                            <code>app-manager</code> — {t.feat_ex_devtools_manager}
                        </li>
                    </ul>
                    <p>{t.feat_devtools_p2}</p>
                    <SyntaxCodeBlock tabs={["server.ts"]} codes={[hotReloadExample]} lang="ts" />
                    <ul>
                        <li>
                            <code>watchExtensions</code> — {t.feat_ex_hotreload_watch}
                        </li>
                        <li>
                            <code>hotReloadExtensions</code> — {t.feat_ex_hotreload_hot}
                        </li>
                        <li>
                            <code>debounceMs</code> — {t.feat_ex_hotreload_debounce}
                        </li>
                        <li>
                            <code>hotReload.attach(server)</code> — {t.feat_ex_hotreload_attach}
                        </li>
                    </ul>

                    <h2 id="logger" className="major">
                        {t.feat_logger_h}
                    </h2>
                    <p>{t.feat_logger_p}</p>
                    <SyntaxCodeBlock tabs={["logger.ts"]} codes={[loggerExample]} />
                    <ul>
                        <li>
                            <code>new LoggerCore(loggerConfig(envPath))</code> —{" "}
                            {t.feat_ex_logger_core}
                        </li>
                        <li>
                            <code>logger.info / warn / error({"{"} title, message {"}"})</code> —{" "}
                            {t.feat_ex_logger_levels}
                        </li>
                    </ul>

                    <h2 id="environment" className="major">
                        {t.feat_env_h}
                    </h2>
                    <p>{t.feat_env_p}</p>
                    <SyntaxCodeBlock tabs={["env.ts"]} codes={[envExample]} />
                    <ul>
                        <li>
                            <code>getEnvironmentValue(envPath)</code> — {t.feat_ex_env_get}
                        </li>
                        <li>
                            <code>env.appPort / env.defaultLocal</code> — {t.feat_ex_env_typed}
                        </li>
                    </ul>

                    <h2 id="validation" className="major">
                        {t.feat_validation_h}
                    </h2>
                    <p>{t.feat_validation_p}</p>
                    <SyntaxCodeBlock tabs={["create-order.dto.ts"]} codes={[validationExample]} />
                    <ul>
                        <li>
                            <code>schema: {"{"} field: [{"{"} rule, message {"}"}] {"}"}</code> —{" "}
                            {t.feat_ex_val_schema}
                        </li>
                        <li>
                            <code>{"{"} rule: "minLength", args: [8] {"}"}</code> —{" "}
                            {t.feat_ex_val_args}
                        </li>
                        <li>
                            <code>new Validator(schema).validate(req.body)</code> —{" "}
                            {t.feat_ex_val_validate}
                        </li>
                        <li>
                            <code>ResponseHandler.error(...)</code> — {t.feat_ex_val_response}
                        </li>
                    </ul>

                    <div className="page-foot">
                        <a href="/docs/core-concepts" style={{ textAlign: "left" }}>
                            <span className="dir">{t.docs_prev}</span>
                            <span className="lbl">{t.sb_concepts}</span>
                        </a>
                        <a href="/docs/helpers">
                            <span className="dir">{t.docs_next_link}</span>
                            <span className="lbl">{t.sb_helpers}</span>
                        </a>
                    </div>
                </main>

                <aside className="docs-toc">
                    <h5>{t.docs_toc_label}</h5>
                    {TOC.map((item) => (
                        <a
                            key={item.id}
                            href={"#" + item.id}
                            onClick={scrollTo(item.id)}
                            className={activeId === item.id ? "active" : ""}
                        >
                            {item.label}
                        </a>
                    ))}
                </aside>
            </div>

            <TweaksPanel title="Tweaks">
                <TweakSection label="Accent">
                    <TweakColor
                        label="Color"
                        value={tw.accent as string}
                        onChange={(v) => setTweak("accent", v)}
                        options={["#0B5DF4", "#276FF5", "#094CC8", "#073B9C"]}
                    />
                </TweakSection>
                <TweakSection label="Appearance">
                    <TweakRadio
                        label="Theme"
                        value={tw.theme as string}
                        onChange={(v) => setTweak("theme", v)}
                        options={[
                            { value: "dark", label: "Dark" },
                            { value: "light", label: "Light" },
                        ]}
                    />
                    <TweakRadio
                        label="Density"
                        value={tw.density as string}
                        onChange={(v) => setTweak("density", v)}
                        options={[
                            { value: "comfortable", label: "Comfortable" },
                            { value: "compact", label: "Compact" },
                        ]}
                    />
                </TweakSection>
            </TweaksPanel>
        </>
    );
}
