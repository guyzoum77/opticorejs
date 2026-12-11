import { Fragment, type MouseEvent, type ReactNode, useEffect, useState } from "react";
import { useCmdK } from "~/application/hooks/useCmdK";
import { useLang } from "~/application/hooks/useLang";
import { useTweaks } from "~/application/hooks/useTweaks";
import type { DocBlock, ModuleDocI18n } from "~/core/entities/ModuleDoc";
import { Icon } from "~/presentation/components/shared/Icon";
import { SearchDialog } from "~/presentation/components/shared/SearchDialog";
import { TopNav } from "~/presentation/components/shared/TopNav";
import {
    TweakColor,
    TweakRadio,
    TweakSection,
    TweaksPanel,
} from "~/presentation/components/tweaks/TweaksPanel";
import { DocsSidebar } from "../DocsSidebar";
import { SequenceDiagram } from "../SequenceDiagram";
import { SyntaxCodeBlock } from "../SyntaxCodeBlock";
import { TreeBlock } from "../TreeBlock";
import { findModulePage, MODULE_PAGES } from "./modulePages";

const TWEAK_DEFAULTS = { accent: "#0B5DF4", theme: "dark", density: "comfortable" };

/** Renders `code` and **bold** markers inside a plain string. */
export function RichText({ text }: { text: string }) {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return (
        <>
            {parts.map((part, i) => {
                if (part.startsWith("`") && part.endsWith("`") && part.length > 1) {
                    return <code key={i}>{part.slice(1, -1)}</code>;
                }
                if (part.startsWith("**") && part.endsWith("**") && part.length > 3) {
                    return <strong key={i}>{part.slice(2, -2)}</strong>;
                }
                return <Fragment key={i}>{part}</Fragment>;
            })}
        </>
    );
}

export function renderBlock(block: DocBlock, key: number): ReactNode {
    switch (block.kind) {
        case "p":
            return (
                <p key={key}>
                    <RichText text={block.text} />
                </p>
            );
        case "h3":
            return (
                <h3 key={key} id={block.id}>
                    <RichText text={block.text} />
                </h3>
            );
        case "code":
            return (
                <SyntaxCodeBlock key={key} tabs={block.tabs} codes={block.codes} lang={block.lang} />
            );
        case "tree":
            return <TreeBlock key={key} tabs={block.tabs} trees={block.trees} />;
        case "sequence":
            return (
                <SequenceDiagram
                    key={key}
                    title={block.title}
                    actors={block.actors}
                    steps={block.steps}
                />
            );
        case "list":
            return (
                <ul key={key}>
                    {block.items.map((item, i) => (
                        <li key={i}>
                            <RichText text={item} />
                        </li>
                    ))}
                </ul>
            );
        case "callout":
            return (
                <div className="callout" key={key}>
                    <Icon name="info" size={20} className="icon" />
                    <p>
                        <strong>{block.title}</strong> <RichText text={block.text} />
                    </p>
                </div>
            );
    }
}

interface ModuleDocPageProps {
    /** Route path of the page, e.g. "/docs/modules/webapp". */
    path: string;
    content: ModuleDocI18n;
}

export function ModuleDocPage({ path, content }: ModuleDocPageProps) {
    const [searchOpen, setSearchOpen] = useState(false);
    const [lang, , t] = useLang();
    const doc = content[lang] ?? content.en;
    const [activeId, setActiveId] = useState(doc.sections[0]?.id ?? "");
    useCmdK(() => setSearchOpen(true));

    const page = findModulePage(path);
    const index = MODULE_PAGES.findIndex((p) => p.path === path);
    const prev = index > 0 ? MODULE_PAGES[index - 1] : undefined;
    const next = index >= 0 && index < MODULE_PAGES.length - 1 ? MODULE_PAGES[index + 1] : undefined;

    useEffect(() => {
        const ids = doc.sections.map((s) => s.id);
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
    }, [doc]);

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
                        {t.crumb} <span>›</span> {page ? t[page.groupKey] : ""} <span>›</span>{" "}
                        {doc.title}
                    </p>
                    <h1 style={{ color: "var(--accent)" }}>{doc.title}</h1>
                    <p className="lede">
                        <RichText text={doc.lede} />
                    </p>
                    <p>
                        {doc.packages.map((pkg, i) => (
                            <Fragment key={pkg}>
                                {i > 0 && " "}
                                <code>{pkg}</code>
                            </Fragment>
                        ))}
                    </p>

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
                                <span className="lbl">{t[prev.labelKey]}</span>
                            </a>
                        ) : (
                            <a href="/docs/components" style={{ textAlign: "left" }}>
                                <span className="dir">{t.docs_prev}</span>
                                <span className="lbl">{t.sb_components}</span>
                            </a>
                        )}
                        {next ? (
                            <a href={next.path}>
                                <span className="dir">{t.docs_next_link}</span>
                                <span className="lbl">{t[next.labelKey]}</span>
                            </a>
                        ) : (
                            <span />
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
