import { Fragment } from "react";
import { Link } from "react-router";
import { useLang } from "~/application/hooks/useLang";
import { renderBlock, RichText } from "../modules/ModuleDocPage";
import { RecipesLayout } from "./RecipesLayout";
import { RECIPES, recipeGroups, type Recipe } from "./recipes";

export function RecipesIndexPage() {
    const [lang, , t] = useLang();
    const groups = recipeGroups();

    return (
        <RecipesLayout toc={groups.map((g) => ({ id: "group-" + g.groupKey, label: t[g.groupKey] }))}>
            <p className="crumb">
                {t.crumb} <span>›</span> {t.rec_title}
            </p>
            <h1 style={{ color: "var(--accent)" }}>{t.rec_title}</h1>
            <p className="lede">{t.rec_lede}</p>
            <p>
                {t.rec_index_p_a}
                <Link to="/tutorial" viewTransition style={{ color: "var(--accent)" }}>
                    {t.tuto_title}
                </Link>
                {t.rec_index_p_b}
            </p>

            {groups.map((group) => (
                <Fragment key={group.groupKey}>
                    <h2 id={"group-" + group.groupKey} className="major">
                        {t[group.groupKey]}
                    </h2>
                    <ul>
                        {group.recipes.map((r) => {
                            const doc = r.content[lang] ?? r.content.en;
                            return (
                                <li key={r.slug}>
                                    <Link to={r.path} viewTransition style={{ color: "var(--accent)" }}>
                                        <strong>{doc.title}</strong>
                                    </Link>{" "}
                                    — <RichText text={doc.lede} />
                                </li>
                            );
                        })}
                    </ul>
                </Fragment>
            ))}
        </RecipesLayout>
    );
}

export function RecipePage({ recipe }: { recipe: Recipe }) {
    const [lang, , t] = useLang();
    const doc = recipe.content[lang] ?? recipe.content.en;
    const index = RECIPES.findIndex((r) => r.slug === recipe.slug);
    const prev = index > 0 ? RECIPES[index - 1] : undefined;
    const next = index < RECIPES.length - 1 ? RECIPES[index + 1] : undefined;
    const titleOf = (r: Recipe): string => (r.content[lang] ?? r.content.en).title;

    return (
        <RecipesLayout toc={doc.sections.map((s) => ({ id: s.id, label: s.title }))}>
            <p className="crumb">
                {t.rec_title} <span>›</span> {t[recipe.groupKey]}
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
                        <span className="lbl">{titleOf(prev)}</span>
                    </a>
                ) : (
                    <a href="/recipes" style={{ textAlign: "left" }}>
                        <span className="dir">{t.docs_prev}</span>
                        <span className="lbl">{t.rec_title}</span>
                    </a>
                )}
                {next ? (
                    <a href={next.path}>
                        <span className="dir">{t.docs_next_link}</span>
                        <span className="lbl">{titleOf(next)}</span>
                    </a>
                ) : (
                    <span />
                )}
            </div>
        </RecipesLayout>
    );
}
