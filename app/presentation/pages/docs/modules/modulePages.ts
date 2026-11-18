import type { ModuleDocI18n } from "~/core/entities/ModuleDoc";
import { apiGatewayDoc } from "./content/api-gateway";
import { authenticationDoc } from "./content/authentication";
import { cacheDoc } from "./content/cache";
import { cliDoc } from "./content/cli";
import { databasesDoc } from "./content/databases";
import { diDoc } from "./content/dependency-injection";
import { environmentDoc } from "./content/environment";
import { errorsDoc } from "./content/errors";
import { featureModuleDoc } from "./content/feature-module";
import { loggingDoc } from "./content/logging";
import { ormDoc } from "./content/orm-orchestrator";
import { processManagerDoc } from "./content/process-manager";
import { profilerDoc } from "./content/profiler";
import { routerDoc } from "./content/router";
import { socialAuthDoc } from "./content/social-auth";
import { validationDoc } from "./content/validation";
import { webappDoc } from "./content/webapp";

export interface ModulePage {
    slug: string;
    path: string;
    /** Translation key of the sidebar label. */
    labelKey: string;
    /** Translation key of the sidebar group. */
    groupKey: string;
    content: ModuleDocI18n;
}

function page(slug: string, labelKey: string, groupKey: string, content: ModuleDocI18n): ModulePage {
    return { slug, path: "/docs/modules/" + slug, labelKey, groupKey, content };
}

/** Ecosystem pages, in reading order (drives the sidebar and the previous / next links). */
export const MODULE_PAGES: ModulePage[] = [
    page("webapp", "sb_mod_webapp", "sb_mod_fundamentals", webappDoc),
    page("router", "sb_mod_router", "sb_mod_fundamentals", routerDoc),
    page("dependency-injection", "sb_mod_di", "sb_mod_fundamentals", diDoc),
    page("validation", "sb_mod_validation", "sb_mod_fundamentals", validationDoc),
    page("errors", "sb_mod_errors", "sb_mod_fundamentals", errorsDoc),
    page("environment", "sb_mod_environment", "sb_mod_fundamentals", environmentDoc),
    page("logging", "sb_mod_logging", "sb_mod_fundamentals", loggingDoc),

    page("databases", "sb_mod_databases", "sb_mod_data", databasesDoc),
    page("orm-orchestrator", "sb_mod_orm", "sb_mod_data", ormDoc),
    page("cache", "sb_mod_cache", "sb_mod_data", cacheDoc),

    page("authentication", "sb_mod_auth", "sb_mod_security", authenticationDoc),
    page("social-auth", "sb_mod_social", "sb_mod_security", socialAuthDoc),

    page("api-gateway", "sb_mod_gateway", "sb_mod_microservices", apiGatewayDoc),

    page("cli", "sb_mod_cli", "sb_mod_cli_group", cliDoc),
    page("feature-module", "sb_mod_feature", "sb_mod_cli_group", featureModuleDoc),

    page("profiler", "sb_mod_profiler", "sb_mod_devtools", profilerDoc),
    page("process-manager", "sb_mod_pm", "sb_mod_devtools", processManagerDoc),
];

export function findModulePage(path: string): ModulePage | undefined {
    const norm = path.replace(/\/$/, "");
    return MODULE_PAGES.find((p) => p.path === norm);
}

export function findModulePageBySlug(slug: string | undefined): ModulePage | undefined {
    return MODULE_PAGES.find((p) => p.slug === slug);
}

/** Sidebar groups, in order, each with its pages. */
export function moduleGroups(): { groupKey: string; pages: ModulePage[] }[] {
    const groups: { groupKey: string; pages: ModulePage[] }[] = [];
    for (const p of MODULE_PAGES) {
        const last = groups[groups.length - 1];
        if (last && last.groupKey === p.groupKey) last.pages.push(p);
        else groups.push({ groupKey: p.groupKey, pages: [p] });
    }
    return groups;
}
