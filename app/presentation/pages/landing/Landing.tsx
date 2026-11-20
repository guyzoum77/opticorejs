import { useEffect, useState } from "react";
import { Link } from "react-router";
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
import { CodeLines } from "./CodeLines";

const HERO_CODE_LINES = [
    [
        "mix",
        [
            ["key", "export class"],
            ["t", " "],
            ["cls", "BooksUseCase"],
            ["t", " {"],
        ],
    ],
    [
        "mix",
        [
            ["t", "  "],
            ["key", "constructor"],
            ["t", "("],
            ["key", "private readonly"],
            ["t", " repository: "],
            ["cls", "IBooksRepository"],
            ["t", ") {}"],
        ],
    ],
    ["t", " "],
    [
        "mix",
        [
            ["t", "  "],
            ["key", "async"],
            ["t", " "],
            ["fn", "create"],
            ["t", "(dto: "],
            ["cls", "CreateBooksDto"],
            ["t", "): "],
            ["cls", "Promise"],
            ["t", "<"],
            ["cls", "BooksResponseDto"],
            ["t", "> {"],
        ],
    ],
    [
        "mix",
        [
            ["t", "    "],
            ["key", "const"],
            ["t", " entity = "],
            ["key", "new"],
            ["t", " "],
            ["cls", "BooksEntity"],
            ["t", "({ id: crypto."],
            ["fn", "randomUUID"],
            ["t", "(), ...dto });"],
        ],
    ],
    [
        "mix",
        [
            ["t", "    "],
            ["key", "const"],
            ["t", " saved = "],
            ["key", "await"],
            ["t", " "],
            ["key", "this"],
            ["t", ".repository."],
            ["fn", "create"],
            ["t", "(entity);"],
        ],
    ],
    [
        "mix",
        [
            ["t", "    "],
            ["key", "return"],
            ["t", " "],
            ["cls", "BooksDtoMapper"],
            ["t", "."],
            ["fn", "toResponse"],
            ["t", "(saved);"],
        ],
    ],
    ["t", "  }"],
    ["t", " "],
    [
        "mix",
        [
            ["t", "  "],
            ["key", "async"],
            ["t", " "],
            ["fn", "findById"],
            ["t", "(id: "],
            ["cls", "string"],
            ["t", "): "],
            ["cls", "Promise"],
            ["t", "<"],
            ["cls", "BooksResponseDto"],
            ["t", "> {"],
        ],
    ],
    [
        "mix",
        [
            ["t", "    "],
            ["key", "const"],
            ["t", " entity = "],
            ["key", "await"],
            ["t", " "],
            ["key", "this"],
            ["t", ".repository."],
            ["fn", "findById"],
            ["t", "(id);"],
        ],
    ],
    [
        "mix",
        [
            ["t", "    "],
            ["key", "if"],
            ["t", " (!entity) "],
            ["key", "throw new"],
            ["t", " "],
            ["cls", "BooksNotFoundException"],
            ["t", "(id);"],
        ],
    ],
    [
        "mix",
        [
            ["t", "    "],
            ["key", "return"],
            ["t", " "],
            ["cls", "BooksDtoMapper"],
            ["t", "."],
            ["fn", "toResponse"],
            ["t", "(entity);"],
        ],
    ],
    ["t", "  }"],
    ["t", "}"],
] as const;

const MAIN_CODE_LINES = [
    [
        "mix",
        [
            ["key", "import"],
            ["t", " { envPath, "],
            ["cls", "IWebServerConfig"],
            ["t", " } "],
            ["key", "from"],
            ["t", " "],
            ["str", '"opticore-webapp"'],
            ["t", ";"],
        ],
    ],
    [
        "mix",
        [
            ["key", "import"],
            ["t", " { "],
            ["fn", "getEnvironmentValue"],
            ["t", " } "],
            ["key", "from"],
            ["t", " "],
            ["str", '"opticore-env-access"'],
            ["t", ";"],
        ],
    ],
    [
        "mix",
        [
            ["key", "import"],
            ["t", " { "],
            ["cls", "FileStorage"],
            ["t", " } "],
            ["key", "from"],
            ["t", " "],
            ["str", '"opticore-profiler"'],
            ["t", ";"],
        ],
    ],
    [
        "mix",
        [
            ["key", "import"],
            ["t", " { "],
            ["fn", "registerRouter"],
            ["t", " } "],
            ["key", "from"],
            ["t", " "],
            ["str", '"../../app/router/register.router"'],
            ["t", ";"],
        ],
    ],
    [
        "mix",
        [
            ["key", "import"],
            ["t", " { "],
            ["fn", "webServerOptions"],
            ["t", " } "],
            ["key", "from"],
            ["t", " "],
            ["str", '"../providers/webServerOptions.provider"'],
            ["t", ";"],
        ],
    ],
    [
        "mix",
        [
            ["key", "import"],
            ["t", " { "],
            ["fn", "connectPostgres"],
            ["t", " } "],
            ["key", "from"],
            ["t", " "],
            ["str", '"../providers/database.provider"'],
            ["t", ";"],
        ],
    ],
    ["t", " "],
    [
        "mix",
        [
            ["key", "const"],
            ["t", " environment = "],
            ["fn", "getEnvironmentValue"],
            ["t", "(envPath);"],
        ],
    ],
    ["t", " "],
    [
        "mix",
        [
            ["key", "export const"],
            ["t", " appConfig: "],
            ["cls", "IWebServerConfig"],
            ["t", " = {"],
        ],
    ],
    [
        "mix",
        [
            ["t", "  server: "],
            ["fn", "webServerOptions"],
            ["t", ","],
        ],
    ],
    ["t", "  profiler: {"],
    ["t", "    enabled: environment.profileWebToolbar,"],
    [
        "mix",
        [
            ["t", "    storage: "],
            ["key", "new"],
            ["t", " "],
            ["cls", "FileStorage"],
            ["t", "(environment.profileCachePath),"],
        ],
    ],
    ["t", "  },"],
    [
        "mix",
        [
            ["t", "  routers: "],
            ["fn", "registerRouter"],
            ["t", "(),"],
        ],
    ],
    [
        "mix",
        [
            ["t", "  database: "],
            ["fn", "connectPostgres"],
            ["t", ","],
        ],
    ],
    ["t", "};"],
] as const;

const TWEAK_DEFAULTS = { accent: "#0B5DF4", theme: "dark", density: "comfortable" };
type PkgManager = "npx" | "npm -g";

export function Landing() {
    const [searchOpen, setSearchOpen] = useState(false);
    const [pkg, setPkg] = useState<PkgManager>("npx");
    const [installCopied, setInstallCopied] = useState(false);
    const [, , t] = useLang();
    useCmdK(() => setSearchOpen(true));

    const installCmd: Record<PkgManager, string> = {
        npx: "npx --package=opticore-installer opticore-new my-api",
        "npm -g": "npm install -g opticore-installer && opticore-new my-api",
    };

    const copyInstall = () => {
        navigator.clipboard?.writeText(installCmd[pkg]);
        setInstallCopied(true);
        setTimeout(() => setInstallCopied(false), 1400);
    };

    const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
    useEffect(() => {
        document.documentElement.style.setProperty("--brand", tw.accent as string);
        document.documentElement.dataset.theme = tw.theme as string;
        document.documentElement.dataset.density = tw.density as string;
    }, [tw.accent, tw.theme, tw.density]);

    return (
        <>
            <TopNav active="home" onSearch={() => setSearchOpen(true)} />
            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

            {/* HERO */}
            <section className="hero">
                <div className="hero-inner">
                    <div>
                        <div className="eyebrow">
                            <span className="dot" /> {t.hero_eyebrow}
                        </div>
                        <h1>
                            {t.hero_title_a}
                            <em>{t.hero_title_em}</em>
                            {t.hero_title_b}
                        </h1>
                        <p className="lede">{t.hero_lede}</p>
                        <div className="cta-row">
                            <Link to="/docs" className="btn btn-primary">
                                {t.hero_cta_docs} <Icon name="arrow" size={14} className="arrow" />
                            </Link>
                            <a href="https://github.com/guyzoum77/opticorejs.git" className="btn btn-ghost">
                                <Icon name="github" size={14} /> {t.hero_cta_github}
                            </a>
                        </div>

                        <div className="code-tabs" style={{ marginTop: 32 }}>
                            {(["npx", "npm -g"] as PkgManager[]).map((p) => (
                                <button
                                    key={p}
                                    className={pkg === p ? "active" : ""}
                                    onClick={() => setPkg(p)}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                        <div className="install-line" style={{ maxWidth: "100%" }}>
                            <span className="prompt">$</span>
                            <span style={{ color: "var(--fg)", minWidth: 0, overflowWrap: "anywhere" }}>
                                {installCmd[pkg]}
                            </span>
                            <button onClick={copyInstall} title="Copy">
                                <Icon name={installCopied ? "check" : "copy"} size={14} />
                            </button>
                        </div>
                    </div>

                    <div className="terminal">
                        <div className="terminal-bar">
                            <div className="dots">
                                <span className="dot" />
                                <span className="dot" />
                                <span className="dot" />
                            </div>
                            <span className="filename">books.usecase.ts</span>
                            <div style={{ width: 36 }} />
                        </div>
                        <CodeLines lines={HERO_CODE_LINES as unknown as Parameters<typeof CodeLines>[0]["lines"]}/>
                    </div>
                </div>
            </section>

            {/* TRUST */}
            <div className="trust">
                <div className="trust-inner">
                    <span className="label">{t.trust_label}</span>
                    <div className="marks">
                        <span>webapp</span>
                        <span>router</span>
                        <span>validator</span>
                        <span>orm-orchestrator</span>
                        <span>jwt</span>
                        <span>api-gateway</span>
                        <span>profiler</span>
                    </div>
                </div>
            </div>

            {/* PILLARS */}
            <section className="section">
                <div className="section-inner">
                    <div className="section-head">
                        <div>
                            <div className="section-eyebrow">{t.pillars_eyebrow}</div>
                            <h2>
                                {t.pillars_title_a}
                                <em>{t.pillars_title_em}</em>
                                {t.pillars_title_b}
                            </h2>
                        </div>
                        <p>{t.pillars_intro}</p>
                    </div>
                    <div className="pillars">
                        {[
                            {
                                num: "01",
                                icon: "layers" as const,
                                title: t.pillar_1_title,
                                body: t.pillar_1_body,
                            },
                            {
                                num: "02",
                                icon: "plug" as const,
                                title: t.pillar_2_title,
                                body: t.pillar_2_body,
                            },
                            {
                                num: "03",
                                icon: "test" as const,
                                title: t.pillar_3_title,
                                body: t.pillar_3_body,
                            },
                            {
                                num: "04",
                                icon: "bolt" as const,
                                title: t.pillar_4_title,
                                body: t.pillar_4_body,
                            },
                        ].map((p) => (
                            <div key={p.num} className="pillar">
                                <div className="pillar-num">{p.num}</div>
                                <div style={{ marginTop: "auto" }}>
                                    <Icon name={p.icon} size={26} className="pillar-icon" />
                                    <h3>{p.title}</h3>
                                    <p>{p.body}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ARCHITECTURE */}
            <section className="section" style={{ paddingTop: 0 }}>
                <div className="section-inner">
                    <div className="section-head">
                        <div>
                            <div className="section-eyebrow">{t.arch_eyebrow}</div>
                            <h2>
                                {t.arch_title_a}
                                <em>{t.arch_title_em}</em>
                                {t.arch_title_b}
                            </h2>
                        </div>
                        <p>{t.arch_intro}</p>
                    </div>
                    <div className="arch">
                        <div className="arch-text">
                            <ul className="item-list">
                                <li>
                                    <span className="ring" />
                                    <div>
                                        <b>{t.arch_layer_1}</b>
                                        <span className="desc">{t.arch_layer_1_desc}</span>
                                    </div>
                                </li>
                                <li>
                                    <span className="ring l2" />
                                    <div>
                                        <b>{t.arch_layer_2}</b>
                                        <span className="desc">{t.arch_layer_2_desc}</span>
                                    </div>
                                </li>
                                <li>
                                    <span className="ring l3" />
                                    <div>
                                        <b>{t.arch_layer_3}</b>
                                        <span className="desc">{t.arch_layer_3_desc}</span>
                                    </div>
                                </li>
                                <li>
                                    <span className="ring l4" />
                                    <div>
                                        <b>{t.arch_layer_4}</b>
                                        <span className="desc">{t.arch_layer_4_desc}</span>
                                    </div>
                                </li>
                            </ul>
                        </div>
                        <div className="arch-diagram">
                            <div className="ring-stack">
                                <div className="ring-layer l1">
                                    <span className="label">{t.arch_ring_4}</span>
                                </div>
                                <div className="ring-layer l2">
                                    <span className="label">{t.arch_ring_3}</span>
                                </div>
                                <div className="ring-layer l3">
                                    <span className="label">{t.arch_ring_2}</span>
                                </div>
                                <div className="ring-layer l4">{t.arch_ring_1}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CODE SHOWCASE */}
            <section className="section" style={{ paddingTop: 40 }}>
                <div className="section-inner">
                    <div className="code-show">
                        <div className="desc-side">
                            <div className="section-eyebrow">{t.dx_eyebrow}</div>
                            <h3>{t.dx_title}</h3>
                            <p>
                                <code
                                    style={{
                                        fontFamily: "var(--font-mono)",
                                        color: "var(--accent)",
                                    }}
                                >
                                    bootstrapWebServer()
                                </code>
                                ,&nbsp;
                                <code
                                    style={{
                                        fontFamily: "var(--font-mono)",
                                        color: "var(--accent)",
                                    }}
                                >
                                    create-feature-module
                                </code>
                                ,&nbsp;
                                <code
                                    style={{
                                        fontFamily: "var(--font-mono)",
                                        color: "var(--accent)",
                                    }}
                                >
                                    opticore
                                </code>
                                {t.dx_intro_post}
                            </p>
                            <ul className="feature-list">
                                <li>
                                    <span className="check">✓</span> {t.dx_feat_1}
                                </li>
                                <li>
                                    <span className="check">✓</span> {t.dx_feat_2}
                                </li>
                                <li>
                                    <span className="check">✓</span> {t.dx_feat_3}
                                </li>
                                <li>
                                    <span className="check">✓</span> {t.dx_feat_4}
                                </li>
                            </ul>
                        </div>
                        <div className="terminal">
                            <div className="terminal-bar">
                                <div className="dots">
                                    <span className="dot" />
                                    <span className="dot" />
                                    <span className="dot" />
                                </div>
                                <span className="filename">src/bootstrap/config/app.config.ts</span>
                                <div style={{ width: 36 }} />
                            </div>
                            <CodeLines
                                lines={
                                    MAIN_CODE_LINES as unknown as Parameters<
                                        typeof CodeLines
                                    >[0]["lines"]
                                }
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* STATS */}
            <div className="stats">
                <div className="stats-inner">
                    <div className="stat">
                        <div className="num">29</div>
                        <div className="lbl">{t.stat_1}</div>
                    </div>
                    <div className="stat">
                        <div className="num">5</div>
                        <div className="lbl">{t.stat_2}</div>
                    </div>
                    <div className="stat">
                        <div className="num">3</div>
                        <div className="lbl">{t.stat_3}</div>
                    </div>
                    <div className="stat">
                        <div className="num">
                            en<em>/fr</em>
                        </div>
                        <div className="lbl">{t.stat_4}</div>
                    </div>
                </div>
            </div>

            {/* CTA BAND */}
            <section className="cta-band">
                <div className="cta-band-inner">
                    <h2>
                        {t.cta_title_a}
                        <em>{t.cta_title_em}</em>
                        {t.cta_title_b}
                    </h2>
                    <p>{t.cta_lede}</p>
                    <div className="cta-row center">
                        <Link to="/docs" className="btn btn-primary">
                            {t.cta_get_started} <Icon name="arrow" size={14} className="arrow" />
                        </Link>
                        <Link to="/tutorial" className="btn btn-ghost">
                            {t.cta_concepts}
                        </Link>
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="footer">
                <div className="footer-inner">
                    <div className="footer-brand">
                        <div className="brand">
                            <img src="/assets/opticorejs-logo.png" alt="" className="brand-logo" />
                            <span className="brand-name">
                                OptiCore<b>JS</b>
                            </span>
                        </div>
                        <p>{t.foot_brand_desc}</p>
                    </div>
                    <div>
                        <h4>{t.foot_docs}</h4>
                        <ul>
                            <li>
                                <a href="/docs#introduction">{t.foot_intro}</a>
                            </li>
                            <li>
                                <a href="/docs#installation">{t.foot_install}</a>
                            </li>
                            <li>
                                <a href="/docs/features#first-module">{t.foot_first_module}</a>
                            </li>
                            <li>
                                <a href="/docs/core-concepts">{t.foot_concepts}</a>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h4>{t.foot_api}</h4>
                        <ul>
                            <li>
                                <a href="/api/opticore-webapp">bootstrapWebServer</a>
                            </li>
                            <li>
                                <a href="/api/opticore-router">OpticoreRoutingFactory</a>
                            </li>
                            <li>
                                <a href="/api/opticore-validator">validate</a>
                            </li>
                            <li>
                                <a href="/api/opticore-dependency-inject">SContainer</a>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h4>{t.foot_community}</h4>
                        <ul>
                            <li>
                                <a href="/tutorial">{t.tuto_title}</a>
                            </li>
                            <li>
                                <a href="/recipes">{t.rec_title}</a>
                            </li>
                            <li>
                                <a href="/api">{t.api_title}</a>
                            </li>
                            <li>
                                <a href="https://github.com/guyzoum77/opticorejs">GitHub</a>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <h4>{t.foot_about}</h4>
                        <ul>
                            <li>
                                <a href="https://github.com/guyzoum77/opticorejs">{t.foot_roadmap}</a>
                            </li>
                            <li>
                                <a href="https://github.com/guyzoum77/opticorejs/issues">{t.foot_changelog}</a>
                            </li>
                            <li>
                                <a href="https://www.npmjs.com/search?q=opticore">{t.foot_sponsors}</a>
                            </li>
                            <li>
                                <a href="https://opensource.org/license/mit">{t.foot_brand}</a>
                            </li>
                        </ul>
                    </div>
                </div>
                <div className="footer-bottom">
                    <span>{t.foot_copy}</span>
                    <span>{t.foot_build}</span>
                </div>
            </footer>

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
