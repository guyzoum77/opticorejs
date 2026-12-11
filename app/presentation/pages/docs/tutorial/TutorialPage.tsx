import { Fragment, type MouseEvent, useEffect, useState } from "react";
import { Link } from "react-router";
import { useCmdK } from "~/application/hooks/useCmdK";
import { useLang } from "~/application/hooks/useLang";
import { useSidebarScroll } from "~/application/hooks/useSidebarScroll";
import { type Theme, useTheme } from "~/application/hooks/useTheme";
import { useTweaks } from "~/application/hooks/useTweaks";
import { SearchDialog } from "~/presentation/components/shared/SearchDialog";
import { TopNav } from "~/presentation/components/shared/TopNav";
import {
    TweakColor,
    TweakRadio,
    TweakSection,
    TweaksPanel,
} from "~/presentation/components/tweaks/TweaksPanel";
import { renderBlock, RichText } from "../modules/ModuleDocPage";
import { TUTORIAL_STEPS, type TutorialStep } from "./tutorialSteps";

const TWEAK_DEFAULTS = { accent: "#0B5DF4", density: "comfortable" };

function TutorialSidebar({ current }: { current: TutorialStep }) {
    const [lang, , t] = useLang();
    const scroll = useSidebarScroll("tutorial");

    return (
        <aside className="docs-side" {...scroll}>
            <div className="side-group">
                <Link to="/tutorial" viewTransition className="title active">
                    {t.tuto_title}
                </Link>
                {TUTORIAL_STEPS.map((step) => (
                    <Link
                        key={step.slug}
                        to={step.path}
                        viewTransition
                        className={"side-link" + (step.slug === current.slug ? " active" : "")}
                    >
                        {step.number}. {(step.content[lang] ?? step.content.en).title}
                    </Link>
                ))}
            </div>
        </aside>
    );
}

export function TutorialPage({ step }: { step: TutorialStep }) {
    const [searchOpen, setSearchOpen] = useState(false);
    const [lang, , t] = useLang();
    const doc = step.content[lang] ?? step.content.en;
    const [activeId, setActiveId] = useState(doc.sections[0]?.id ?? "");
    useCmdK(() => setSearchOpen(true));

    const index = TUTORIAL_STEPS.findIndex((s) => s.slug === step.slug);
    const prev = index > 0 ? TUTORIAL_STEPS[index - 1] : undefined;
    const next = index < TUTORIAL_STEPS.length - 1 ? TUTORIAL_STEPS[index + 1] : undefined;
    const titleOf = (s: TutorialStep): string => (s.content[lang] ?? s.content.en).title;

    useEffect(() => {
        const obs = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length) setActiveId(visible[0].target.id);
            },
            { rootMargin: "-80px 0px -70% 0px", threshold: 0 }
        );
        doc.sections.forEach((section) => {
            const el = document.getElementById(section.id);
            if (el) obs.observe(el);
        });
        return () => obs.disconnect();
    }, [doc]);

    const [tw, setTweak] = useTweaks(TWEAK_DEFAULTS);
    const [theme, setTheme] = useTheme();
    useEffect(() => {
        document.documentElement.style.setProperty("--brand", tw.accent as string);
        document.documentElement.dataset.density = tw.density as string;
    }, [tw.accent, tw.density]);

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
            <TopNav active="tutorial" onSearch={() => setSearchOpen(true)} />
            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

            <div className="docs-shell">
                <TutorialSidebar current={step} />

                <main className="docs-body">
                    <p className="crumb">
                        {t.tuto_title} <span>›</span>{" "}
                        {`${t.tuto_step} ${step.number} ${t.tuto_of} ${TUTORIAL_STEPS.length}`}
                    </p>
                    <h1 style={{ color: "var(--accent)" }}>{doc.title}</h1>
                    <p className="lede">
                        <RichText text={doc.lede} />
                    </p>
                    {doc.packages.length > 0 && (
                        <p>
                            {doc.packages.map((pkg, i) => (
                                <Fragment key={pkg}>
                                    {i > 0 && " "}
                                    <Link to={"/api/" + pkg} viewTransition>
                                        <code>{pkg}</code>
                                    </Link>
                                </Fragment>
                            ))}
                        </p>
                    )}

                    {doc.sections.map((section) => (
                        <Fragment key={section.id}>
                            <h2 id={section.id} className="major">
                                {section.title}
                            </h2>
                            {section.blocks.map(renderBlock)}
                        </Fragment>
                    ))}

                    <div className="page-foot">
                        {prev ? (
                            <a href={prev.path} style={{ textAlign: "left" }}>
                                <span className="dir">{t.docs_prev}</span>
                                <span className="lbl">
                                    {prev.number}. {titleOf(prev)}
                                </span>
                            </a>
                        ) : (
                            <span />
                        )}
                        {next ? (
                            <a href={next.path}>
                                <span className="dir">{t.docs_next_link}</span>
                                <span className="lbl">
                                    {next.number}. {titleOf(next)}
                                </span>
                            </a>
                        ) : (
                            <a href="/docs">
                                <span className="dir">{t.docs_next_link}</span>
                                <span className="lbl">{t.nav_docs}</span>
                            </a>
                        )}
                    </div>
                </main>

                <aside className="docs-toc">
                    <h5>{t.docs_toc_label}</h5>
                    {doc.sections.map((item) => (
                        <a
                            key={item.id}
                            href={"#" + item.id}
                            onClick={scrollTo(item.id)}
                            className={activeId === item.id ? "active" : ""}
                        >
                            {item.title}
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
                        value={theme}
                        onChange={(v) => setTheme(v as Theme)}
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
