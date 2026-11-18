/**
 * Content model of the API reference (/api).
 *
 * Descriptions support the same light markers as the docs: `code` and **bold**.
 * Signatures are code shown as is: declarations only, never comments.
 */
export type ApiEntryKind = "class" | "function" | "interface" | "type" | "const" | "enum" | "cli";

export interface ApiText {
    en: string;
    fr: string;
}

export interface ApiEntry {
    /** Exported name (or CLI command), unique within its package. */
    name: string;
    kind: ApiEntryKind;
    /** TypeScript declaration (or shell usage for "cli"). */
    signature: string;
    description: ApiText;
}

export interface ApiPackage {
    /** npm package name, e.g. "opticore-webapp". */
    name: string;
    version: string;
    /** URL segment: /api/<slug>. */
    slug: string;
    /** Translation key of the group (the same groups as the docs sidebar). */
    groupKey: string;
    /** Path of the guide page that explains the package, when there is one. */
    guide?: string;
    summary: ApiText;
    /** Install command. */
    install: string;
    entries: ApiEntry[];
}
