/**
 * Content model for the ecosystem ("modules") documentation pages.
 *
 * Inline text supports two light markers, rendered by `RichText`:
 *   `code`   → <code>
 *   **bold** → <strong>
 */
export type DocBlock =
    | { kind: "p"; text: string }
    | { kind: "h3"; id?: string; text: string }
    | { kind: "code"; tabs: string[]; codes: string[]; lang?: "ts" | "sh" }
    | { kind: "tree"; tabs: string[]; trees: string[] }
    | { kind: "list"; items: string[] }
    | { kind: "callout"; title: string; text: string };

export interface DocSection {
    id: string;
    title: string;
    blocks: DocBlock[];
}

export interface ModuleDoc {
    /** Page title (h1). */
    title: string;
    /** Intro paragraph under the title. */
    lede: string;
    /** npm packages documented on the page, displayed under the lede. */
    packages: string[];
    sections: DocSection[];
}

export type ModuleDocI18n = { en: ModuleDoc; fr: ModuleDoc };
