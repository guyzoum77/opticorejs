import { type MouseEvent, useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import { useLang } from "~/application/hooks/useLang";
import { moduleGroups } from "./modules/modulePages";

interface DocsSidebarProps {
    activeId: string;
    onScrollTo: (id: string) => (e: MouseEvent<HTMLAnchorElement>) => void;
}

interface SideItem {
    id: string;
    label: string;
    badge?: string;
    /** When set, the item links to its own page instead of an anchor of the group page. */
    path?: string;
}

interface SideGroup {
    group: string;
    path: string;
    items: SideItem[];
}

/**
 * Each docs page mounts its own sidebar, so its scroll offset would reset to the
 * top on every navigation. Keep it at module level so it survives remounts.
 */
let savedScrollTop = 0;

export function DocsSidebar({ activeId, onScrollTo }: DocsSidebarProps) {
    const [, , t] = useLang();
    const { pathname } = useLocation();
    const sideRef = useRef<HTMLElement>(null);

    useLayoutEffect(() => {
        const side = sideRef.current;
        if (!side) return;
        side.scrollTop = savedScrollTop;

        // Make sure the selected entry is visible (e.g. after a deep link or a reload).
        const active = side.querySelector<HTMLElement>(".side-link.active, .title.active");
        if (active) {
            const sideBox = side.getBoundingClientRect();
            const box = active.getBoundingClientRect();
            if (box.top < sideBox.top || box.bottom > sideBox.bottom) {
                side.scrollTop += box.top - sideBox.top - (sideBox.height - box.height) / 2;
            }
        }
        savedScrollTop = side.scrollTop;
    }, [pathname]);

    const SIDEBAR: SideGroup[] = [
        {
            group: t.sb_started,
            path: "/docs",
            items: [
                { id: "introduction", label: t.sb_intro },
                { id: "installation", label: t.sb_install },
            ],
        },
        {
            group: t.sb_concepts,
            path: "/docs/core-concepts",
            items: [
                { id: "entities", label: t.sb_entities },
                { id: "use-cases", label: t.sb_uc },
                { id: "ports", label: t.sb_ports },
                { id: "routing", label: t.sb_routing },
                { id: "di", label: t.sb_di },
            ],
        },
        {
            group: t.sb_features,
            path: "/docs/features",
            items: [
                { id: "first-module", label: t.sb_first },
                { id: "structure", label: t.sb_struct },
                { id: "running", label: t.sb_running },
                { id: "devtools", label: t.sb_devtools },
                { id: "logger", label: t.sb_logger },
                { id: "environment", label: t.sb_environment },
                { id: "validation", label: t.sb_validation },
            ],
        },
        {
            group: t.sb_helpers,
            path: "/docs/helpers",
            items: [
                { id: "http", label: t.sb_http },
                { id: "databases", label: t.sb_databases },
                { id: "cache", label: t.sb_cache },
                { id: "gateway", label: t.sb_gateway },
                { id: "security", label: t.sb_security },
            ],
        },
        {
            group: t.sb_config,
            path: "/docs/config",
            items: [
                { id: "config-service", label: t.sb_config_service },
                { id: "env-vars", label: t.sb_env_vars },
                { id: "yaml", label: t.sb_yaml },
                { id: "i18n", label: t.sb_i18n },
            ],
        },
        {
            group: t.sb_components,
            path: "/docs/components",
            items: [
                { id: "middlewares", label: t.sb_middlewares },
                { id: "interceptors", label: t.sb_interceptors },
                { id: "guards", label: t.sb_guards },
                { id: "exceptions", label: t.sb_exceptions },
            ],
        },
        ...moduleGroups().map(
            (g): SideGroup => ({
                group: t[g.groupKey],
                path: g.pages[0].path,
                items: g.pages.map((p) => ({ id: p.slug, label: t[p.labelKey], path: p.path })),
            })
        ),
    ];

    const normPath = pathname.replace(/\/$/, "") || "/";

    return (
        <aside
            className="docs-side"
            ref={sideRef}
            onScroll={(e) => {
                savedScrollTop = e.currentTarget.scrollTop;
            }}
        >
            {SIDEBAR.map((group) => {
                const groupPath = group.path.replace(/\/$/, "");
                const isCurrent =
                    normPath === groupPath ||
                    group.items.some((item) => item.path !== undefined && item.path === normPath);

                return (
                    <div className="side-group" key={group.path}>
                        <Link
                            to={group.path}
                            viewTransition
                            className={"title" + (isCurrent ? " active" : "")}
                        >
                            {group.group}
                        </Link>
                        {group.items.map((item) =>
                            item.path ? (
                                <Link
                                    key={item.id}
                                    to={item.path}
                                    viewTransition
                                    className={
                                        "side-link" + (normPath === item.path ? " active" : "")
                                    }
                                >
                                    {item.label}
                                    {item.badge && <span className="badge">{item.badge}</span>}
                                </Link>
                            ) : isCurrent ? (
                                <a
                                    key={item.id}
                                    href={"#" + item.id}
                                    onClick={onScrollTo(item.id)}
                                    className={
                                        "side-link" + (activeId === item.id ? " active" : "")
                                    }
                                >
                                    {item.label}
                                    {item.badge && <span className="badge">{item.badge}</span>}
                                </a>
                            ) : (
                                <Link
                                    key={item.id}
                                    to={group.path + "#" + item.id}
                                    viewTransition
                                    className="side-link"
                                >
                                    {item.label}
                                    {item.badge && <span className="badge">{item.badge}</span>}
                                </Link>
                            )
                        )}
                    </div>
                );
            })}
        </aside>
    );
}
