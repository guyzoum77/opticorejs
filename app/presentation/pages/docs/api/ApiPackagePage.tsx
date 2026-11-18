import { Fragment } from "react";
import { Link } from "react-router";
import { useLang } from "~/application/hooks/useLang";
import type { ApiPackage } from "~/core/entities/ApiReference";
import { RichText } from "../modules/ModuleDocPage";
import { SyntaxCodeBlock } from "../SyntaxCodeBlock";
import { ApiLayout, type ApiTocItem } from "./ApiLayout";
import { API_KIND_SECTIONS, API_PACKAGES, apiEntryId } from "./apiPackages";

export function ApiPackagePage({ pkg }: { pkg: ApiPackage }) {
    const [lang, , t] = useLang();

    const sections = API_KIND_SECTIONS.map((section) => ({
        ...section,
        entries: pkg.entries.filter((e) => e.kind === section.kind),
    })).filter((section) => section.entries.length > 0);

    const toc: ApiTocItem[] = [{ id: "installation", label: t.api_install }];
    for (const section of sections) {
        toc.push({ id: "kind-" + section.kind, label: t[section.titleKey] });
        for (const entry of section.entries) {
            toc.push({ id: apiEntryId(entry.kind, entry.name), label: entry.name, indent: true });
        }
    }

    const index = API_PACKAGES.findIndex((p) => p.slug === pkg.slug);
    const prev = index > 0 ? API_PACKAGES[index - 1] : undefined;
    const next = index < API_PACKAGES.length - 1 ? API_PACKAGES[index + 1] : undefined;

    return (
        <ApiLayout toc={toc}>
            <p className="crumb">
                {t.crumb} <span>›</span> {t.api_title} <span>›</span> {t[pkg.groupKey]}
            </p>
            <h1 style={{ color: "var(--accent)" }}>{pkg.name}</h1>
            <p className="lede">
                <RichText text={pkg.summary[lang] ?? pkg.summary.en} />
            </p>
            <p>
                <code>v{pkg.version}</code>
                {pkg.guide && (
                    <>
                        {" "}
                        — {t.api_guide_a}
                        <Link to={pkg.guide} viewTransition style={{ color: "var(--accent)" }}>
                            {t.api_guide_b}
                        </Link>
                        {t.api_guide_c}
                    </>
                )}
            </p>

            <h2 id="installation" className="major">
                {t.api_install}
            </h2>
            <SyntaxCodeBlock tabs={["shell"]} codes={[pkg.install]} lang="sh" />

            {sections.map((section) => (
                <Fragment key={section.kind}>
                    <h2 id={"kind-" + section.kind} className="major">
                        {t[section.titleKey]}
                    </h2>
                    {section.entries.map((entry) => (
                        <Fragment key={entry.kind + entry.name}>
                            <h3 id={apiEntryId(entry.kind, entry.name)}>
                                <code>{entry.name}</code>
                            </h3>
                            <p>
                                <RichText text={entry.description[lang] ?? entry.description.en} />
                            </p>
                            <SyntaxCodeBlock
                                tabs={[entry.kind === "cli" ? "shell" : pkg.name]}
                                codes={[entry.signature]}
                                lang={entry.kind === "cli" ? "sh" : "ts"}
                            />
                        </Fragment>
                    ))}
                </Fragment>
            ))}

            <div className="page-foot">
                {prev ? (
                    <a href={"/api/" + prev.slug} style={{ textAlign: "left" }}>
                        <span className="dir">{t.docs_prev}</span>
                        <span className="lbl">{prev.name}</span>
                    </a>
                ) : (
                    <a href="/api" style={{ textAlign: "left" }}>
                        <span className="dir">{t.docs_prev}</span>
                        <span className="lbl">{t.api_title}</span>
                    </a>
                )}
                {next ? (
                    <a href={"/api/" + next.slug}>
                        <span className="dir">{t.docs_next_link}</span>
                        <span className="lbl">{next.name}</span>
                    </a>
                ) : (
                    <span />
                )}
            </div>
        </ApiLayout>
    );
}
