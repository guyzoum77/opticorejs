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
    | { kind: "callout"; title: string; text: string }
    | { kind: "sequence"; title: string; actors: SequenceActor[]; steps: SequenceStep[] };

/** A participant of a sequence diagram, drawn as a column with a lifeline. */
export interface SequenceActor {
    id: string;
    label: string;
    /** Optional second line under the label (e.g. the class handling the calls). */
    sub?: string;
}

/**
 * One step of a sequence diagram: either a message between two actors
 * (`reply` draws it dashed) or a note about what one actor does on its own.
 */
export type SequenceStep =
    | { from: string; to: string; label: string; reply?: boolean }
    | { over: string; note: string };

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
