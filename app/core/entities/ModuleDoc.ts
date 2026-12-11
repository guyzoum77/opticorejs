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
    | { kind: "flow"; diagram: FlowDiagram };

/**
 * Architecture / flow diagram: numbered lanes holding components (nodes),
 * dashed sub-groups, and orthogonal edges. Coordinates are in the SVG
 * `viewBox` space (`width` × `height`).
 */
export interface FlowDiagram {
    title: string;
    width: number;
    height: number;
    lanes: FlowLane[];
    groups?: FlowGroup[];
    nodes: FlowNode[];
    edges: FlowEdge[];
}

export type FlowTone = "gray" | "teal" | "green" | "red" | "orange" | "purple";
export type FlowIcon = "external" | "window" | "code" | "shield" | "list" | "cloud" | "database";

export interface FlowLane {
    label: string;
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface FlowGroup {
    label: string;
    tone: FlowTone;
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface FlowNode {
    id: string;
    label: string;
    sub: string;
    tone: FlowTone;
    icon: FlowIcon;
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface FlowEdge {
    from: string;
    to: string;
    /** Polyline from the source side to the target side; corners are rounded. */
    points: [number, number][];
    tone: FlowTone;
    dashed?: boolean;
    label?: string;
    /** Centre of the label pill; defaults to the middle of the longest segment. */
    labelAt?: [number, number];
    /** Sentence shown under the diagram when the animation reaches this edge. Edges without one are not played. */
    caption?: string;
}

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
