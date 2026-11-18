import { Fragment } from "react";
import { Link } from "react-router";
import { useLang } from "~/application/hooks/useLang";
import { RichText } from "../modules/ModuleDocPage";
import { SyntaxCodeBlock } from "../SyntaxCodeBlock";
import { ApiLayout, type ApiTocItem } from "./ApiLayout";
import { apiGroups } from "./apiPackages";

const quickStart = `npx --package=opticore-installer opticore-new my-api
cd my-api
npm run start:dev`;

export function ApiIndexPage() {
    const [lang, , t] = useLang();
    const groups = apiGroups();
    const toc: ApiTocItem[] = groups.map((g) => ({ id: "group-" + g.groupKey, label: t[g.groupKey] }));

    return (
        <ApiLayout toc={toc}>
            <p className="crumb">
                {t.crumb} <span>›</span> {t.api_title}
            </p>
            <h1 style={{ color: "var(--accent)" }}>{t.api_title}</h1>
            <p className="lede">{t.api_lede}</p>
            <p>{t.api_index_p}</p>
            <SyntaxCodeBlock tabs={["shell"]} codes={[quickStart]} lang="sh" />

            {groups.map((group) => (
                <Fragment key={group.groupKey}>
                    <h2 id={"group-" + group.groupKey} className="major">
                        {t[group.groupKey]}
                    </h2>
                    <ul>
                        {group.packages.map((p) => (
                            <li key={p.slug}>
                                <Link to={"/api/" + p.slug} viewTransition style={{ color: "var(--accent)" }}>
                                    <code>{p.name}</code>
                                </Link>{" "}
                                — <RichText text={p.summary[lang] ?? p.summary.en} />
                            </li>
                        ))}
                    </ul>
                </Fragment>
            ))}
        </ApiLayout>
    );
}
