import { type MouseEvent, type ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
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
import { recipeGroups } from "./recipes";

const TWEAK_DEFAULTS = { accent: "#0B5DF4", density: "comfortable" };

export interface RecipesTocItem {
    id: string;
    label: string;
}

function RecipesSidebar() {
    const [lang, , t] = useLang();
    const { pathname } = useLocation();
    const normPath = pathname.replace(/\/$/, "") || "/";
    const scroll = useSidebarScroll("recipes");

    return (
        <aside className="docs-side" {...scroll}>
            <div className="side-group">
                <Link to="/recipes" viewTransition className={"title" + (normPath === "/recipes" ? " active" : "")}>
                    {t.rec_title}
                </Link>
            </div>
            {recipeGroups().map((group) => (
                <div className="side-group" key={group.groupKey}>
                    <Link
                        to={group.recipes[0].path}
                        viewTransition
                        className={"title" + (group.recipes.some((r) => r.path === normPath) ? " active" : "")}
                    >
                        {t[group.groupKey]}
                    </Link>
                    {group.recipes.map((r) => (
                        <Link
                            key={r.slug}
                            to={r.path}
                            viewTransition
                            className={"side-link" + (r.path === normPath ? " active" : "")}
                        >
                            {(r.content[lang] ?? r.content.en).title}
                        </Link>
                    ))}
                </div>
            ))}
        </aside>
    );
}

export function RecipesLayout({ toc, children }: { toc: RecipesTocItem[]; children: ReactNode }) {
    const [searchOpen, setSearchOpen] = useState(false);
    const [activeId, setActiveId] = useState(toc[0]?.id ?? "");
    const [, , t] = useLang();
    useCmdK(() => setSearchOpen(true));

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
        toc.forEach((item) => {
            const el = document.getElementById(item.id);
            if (el) obs.observe(el);
        });
        return () => obs.disconnect();
    }, [toc]);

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
            <TopNav active="recipes" onSearch={() => setSearchOpen(true)} />
            <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

            <div className="docs-shell">
                <RecipesSidebar />

                <main className="docs-body">{children}</main>

                <aside className="docs-toc">
                    <h5>{t.docs_toc_label}</h5>
                    {toc.map((item) => (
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
