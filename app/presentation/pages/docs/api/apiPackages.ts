import type { ApiEntryKind, ApiPackage } from "~/core/entities/ApiReference";
import { apiDataDevtools } from "./data/data-devtools";
import { apiFundamentalsA } from "./data/fundamentals-a";
import { apiFundamentalsB } from "./data/fundamentals-b";
import { apiSecurityCli } from "./data/security-cli";

const GROUP_ORDER: string[] = [
    "sb_mod_fundamentals",
    "sb_mod_data",
    "sb_mod_security",
    "sb_mod_microservices",
    "sb_mod_cli_group",
    "sb_mod_devtools",
];

/** Every documented package, in reading order (group order, then the order of the data files). */
export const API_PACKAGES: ApiPackage[] = [...apiFundamentalsA, ...apiFundamentalsB, ...apiDataDevtools, ...apiSecurityCli].sort(
    (a, b) => GROUP_ORDER.indexOf(a.groupKey) - GROUP_ORDER.indexOf(b.groupKey)
);

/** Order of the sections of a package page, and the translation key of each section title. */
export const API_KIND_SECTIONS: { kind: ApiEntryKind; titleKey: string }[] = [
    { kind: "class", titleKey: "api_kind_class" },
    { kind: "function", titleKey: "api_kind_function" },
    { kind: "interface", titleKey: "api_kind_interface" },
    { kind: "type", titleKey: "api_kind_type" },
    { kind: "const", titleKey: "api_kind_const" },
    { kind: "enum", titleKey: "api_kind_enum" },
    { kind: "cli", titleKey: "api_kind_cli" },
];

export function findApiPackage(slug: string | undefined): ApiPackage | undefined {
    return API_PACKAGES.find((p) => p.slug === slug);
}

export function apiGroups(): { groupKey: string; packages: ApiPackage[] }[] {
    return GROUP_ORDER.map((groupKey) => ({
        groupKey,
        packages: API_PACKAGES.filter((p) => p.groupKey === groupKey),
    })).filter((g) => g.packages.length > 0);
}

/** Anchor id of an entry on its package page. */
export function apiEntryId(kind: ApiEntryKind, name: string): string {
    return (kind + "-" + name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
