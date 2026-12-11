import { useCallback, useEffect, useId, useRef, useState } from "react";
import type {
    FlowDiagram as FlowDiagramData,
    FlowEdge,
    FlowIcon,
    FlowNode,
    FlowTone,
} from "~/core/entities/ModuleDoc";

/** Delay between two steps while playing, in ms. */
const STEP_MS = 2200;
/** Radius of the rounded corners of the edges. */
const CORNER = 12;
const LABEL_FONT = 12.5;
const LABEL_CHAR = LABEL_FONT * 0.6;

const TONES: FlowTone[] = ["gray", "teal", "green", "red", "orange", "purple"];

const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** SVG path through the points, with rounded corners. */
function roundedPath(points: [number, number][]): string {
    if (points.length < 2) return "";
    let d = `M${points[0][0]},${points[0][1]}`;
    for (let i = 1; i < points.length - 1; i++) {
        const [px, py] = points[i - 1];
        const [cx, cy] = points[i];
        const [nx, ny] = points[i + 1];
        const inLen = Math.hypot(cx - px, cy - py);
        const outLen = Math.hypot(nx - cx, ny - cy);
        const r = Math.min(CORNER, inLen / 2, outLen / 2);
        const ax = cx - ((cx - px) / inLen) * r;
        const ay = cy - ((cy - py) / inLen) * r;
        const bx = cx + ((nx - cx) / outLen) * r;
        const by = cy + ((ny - cy) / outLen) * r;
        d += ` L${ax},${ay} Q${cx},${cy} ${bx},${by}`;
    }
    const [lx, ly] = points[points.length - 1];
    return d + ` L${lx},${ly}`;
}

/** Middle of the longest segment: the default place of an edge label. */
function labelPosition(edge: FlowEdge): [number, number] {
    if (edge.labelAt) return edge.labelAt;
    let best: [number, number] = edge.points[0];
    let bestLen = -1;
    for (let i = 1; i < edge.points.length; i++) {
        const [ax, ay] = edge.points[i - 1];
        const [bx, by] = edge.points[i];
        const len = Math.hypot(bx - ax, by - ay);
        if (len > bestLen) {
            bestLen = len;
            best = [(ax + bx) / 2, (ay + by) / 2];
        }
    }
    return best;
}

interface FlowDiagramProps {
    diagram: FlowDiagramData;
}

/**
 * Architecture diagram in the style of a whiteboard: numbered lanes, component
 * cards and orthogonal edges. Edges that carry a caption are played in order:
 * a packet travels along the current edge and both ends are highlighted.
 */
export function FlowDiagram({ diagram }: FlowDiagramProps) {
    const uid = useId().replace(/:/g, "");
    const rootRef = useRef<HTMLDivElement>(null);
    const steps = diagram.edges.filter((e) => e.caption);
    const last = steps.length - 1;

    // Index of the current step; -1 before the first play.
    const [current, setCurrent] = useState(-1);
    const [playing, setPlaying] = useState(false);
    // Bumped on every jump so the packet animation restarts.
    const [run, setRun] = useState(0);
    const done = current >= last;

    // Start playing the first time the diagram scrolls into view.
    useEffect(() => {
        const root = rootRef.current;
        if (!root || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    setCurrent(0);
                    setPlaying(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.4 }
        );
        observer.observe(root);
        return () => observer.disconnect();
    }, []);

    // Loops: after the last step the animation starts over.
    useEffect(() => {
        if (!playing) return;
        const timer = setTimeout(() => {
            setCurrent((c) => (c >= last ? 0 : c + 1));
            setRun((r) => r + 1);
        }, STEP_MS);
        return () => clearTimeout(timer);
    }, [playing, current, last]);

    const goTo = useCallback(
        (i: number) => {
            setPlaying(false);
            setCurrent(Math.max(0, Math.min(i, last)));
            setRun((r) => r + 1);
        },
        [last]
    );

    const togglePlay = () => {
        if (current < 0) setCurrent(0);
        setPlaying((p) => !p);
    };

    const active = current >= 0 ? steps[current] : undefined;
    const activeNodes = new Set(active ? [active.from, active.to] : []);
    const marker = (tone: FlowTone) => `fd-${uid}-${tone}`;

    return (
        <div className="flowd" ref={rootRef}>
            <div className="codeblock-head">
                <div className="codeblock-tabs">
                    <button className="active" type="button">
                        {diagram.title}
                    </button>
                </div>
                <div className="flowd-controls">
                    <button
                        type="button"
                        aria-label="Previous step"
                        onClick={() => goTo(current - 1)}
                        disabled={current <= 0}
                    >
                        <ControlIcon kind="prev" />
                    </button>
                    <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={togglePlay}>
                        <ControlIcon kind={playing ? "pause" : "play"} />
                    </button>
                    <button
                        type="button"
                        aria-label="Next step"
                        onClick={() => goTo(current + 1)}
                        disabled={done}
                    >
                        <ControlIcon kind="next" />
                    </button>
                </div>
            </div>

            <div className="flowd-canvas">
                <svg
                    viewBox={`0 0 ${diagram.width} ${diagram.height}`}
                    role="img"
                    aria-label={diagram.title}
                    className={active ? "is-playing" : ""}
                >
                    <defs>
                        {TONES.map((tone) => (
                            <marker
                                key={tone}
                                id={marker(tone)}
                                className={"fd-tone-" + tone}
                                viewBox="0 0 14 12"
                                markerWidth="14"
                                markerHeight="12"
                                refX="13"
                                refY="6"
                                orient="auto"
                                markerUnits="userSpaceOnUse"
                            >
                                <path d="M0,0 L14,6 L0,12 z" className="fd-arrow" />
                            </marker>
                        ))}
                    </defs>

                    {diagram.lanes.map((lane) => (
                        <g key={lane.label} className="fd-lane">
                            <rect x={lane.x} y={lane.y} width={lane.w} height={lane.h} rx="16" />
                        </g>
                    ))}

                    {diagram.groups?.map((group) => (
                        <g key={group.label} className={"fd-group fd-tone-" + group.tone}>
                            <rect x={group.x} y={group.y} width={group.w} height={group.h} rx="12" />
                            <text x={group.x + 10} y={group.y - 6}>
                                {group.label}
                            </text>
                        </g>
                    ))}

                    {diagram.edges.map((edge, i) => {
                        const d = roundedPath(edge.points);
                        const isActive = edge === active;
                        return (
                            <g
                                key={i}
                                className={
                                    "fd-edge fd-tone-" +
                                    edge.tone +
                                    (edge.dashed ? " is-dashed" : "") +
                                    (isActive ? " is-active" : "")
                                }
                            >
                                <path d={d} markerEnd={`url(#${marker(edge.tone)})`} />
                                {isActive && (
                                    <path key={run} d={d} className="fd-flow" />
                                )}
                                {isActive && (
                                    <circle key={"p" + run} r="6" className="fd-packet">
                                        <animateMotion dur="1.5s" repeatCount="indefinite" path={d} />
                                    </circle>
                                )}
                            </g>
                        );
                    })}

                    {/* Lane titles above the edges, with a halo so crossing lines stay readable. */}
                    {diagram.lanes.map((lane) => (
                        <text key={lane.label} className="fd-lane-title" x={lane.x + 18} y={lane.y + 28}>
                            {lane.label}
                        </text>
                    ))}

                    {diagram.edges.map((edge, i) =>
                        edge.label ?<EdgeLabel key={i} edge={edge} active={edge === active} /> : null
                    )}

                    {diagram.nodes.map((node) => (
                        <Node key={node.id} node={node} active={activeNodes.has(node.id)} />
                    ))}
                </svg>
            </div>

            <div className="flowd-caption" aria-live="polite">
                <span className="flowd-step">
                    {String(Math.max(current + 1, 1)).padStart(2, "0")}/
                    {String(steps.length).padStart(2, "0")}
                </span>
                <span>
                    <InlineCode text={(active ?? steps[0])?.caption ?? ""} />
                </span>
            </div>
        </div>
    );
}

/** Renders `code` spans of a caption. */
function InlineCode({ text }: { text: string }) {
    return (
        <>
            {text.split(/(`[^`]+`)/g).map((part, i) =>
                part.startsWith("`") && part.endsWith("`") && part.length > 1 ? (
                    <code key={i}>{part.slice(1, -1)}</code>
                ) : (
                    part
                )
            )}
        </>
    );
}

function EdgeLabel({ edge, active }: { edge: FlowEdge; active: boolean }) {
    const [cx, cy] = labelPosition(edge);
    const w = (edge.label ?? "").length * LABEL_CHAR + 18;
    const h = 24;
    return (
        <g className={"fd-label fd-tone-" + edge.tone + (active ? " is-active" : "")}>
            <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx="9" />
            <text x={cx} y={cy} dy="0.35em" textAnchor="middle">
                {edge.label}
            </text>
        </g>
    );
}

function Node({ node, active }: { node: FlowNode; active: boolean }) {
    return (
        <g
            className={"fd-node fd-tone-" + node.tone + (active ? " is-active" : "")}
            transform={`translate(${node.x},${node.y})`}
        >
            <rect width={node.w} height={node.h} rx="14" />
            <g transform="translate(13,12)" className="fd-icon">
                <NodeIcon icon={node.icon} />
            </g>
            <text className="fd-node-title" x={node.w / 2 + 8} y={node.h / 2 - 5} textAnchor="middle">
                {node.label}
            </text>
            <text className="fd-node-sub" x={node.w / 2 + 8} y={node.h / 2 + 17} textAnchor="middle">
                {node.sub}
            </text>
        </g>
    );
}

const ICON_PATHS: Record<FlowIcon, string> = {
    external: "M9 2h5v5M14 2L7.5 8.5M12 9.5V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3.5",
    window: "M2 3h12v10H2zM2 6.2h12M4.3 4.6h.01M6.3 4.6h.01",
    code: "M6 3.5L1.8 8 6 12.5M10 3.5L14.2 8 10 12.5",
    shield: "M8 1.5l5.2 2v4.1c0 3-2.3 5.5-5.2 6.6-2.9-1.1-5.2-3.6-5.2-6.6V3.5zM5.7 8.1l1.6 1.6 3-3.1",
    list: "M2.5 4h11M2.5 8h11M2.5 12h11",
    cloud: "M4.6 12.8h6.9a3.1 3.1 0 0 0 .4-6.2 4.2 4.2 0 0 0-8.1 1 2.6 2.6 0 0 0 .8 5.2z",
    database:
        "M3 3.6c0-1.1 2.2-2 5-2s5 .9 5 2-2.2 2-5 2-5-.9-5-2zM3 3.6v8.8c0 1.1 2.2 2 5 2s5-.9 5-2V3.6M3 8c0 1.1 2.2 2 5 2s5-.9 5-2",
};

function NodeIcon({ icon }: { icon: FlowIcon }) {
    return <path d={ICON_PATHS[icon]} />;
}

function ControlIcon({ kind }: { kind: "play" | "pause" | "prev" | "next" }) {
    const paths = {
        play: <path d="M7 5l12 7-12 7z" fill="currentColor" />,
        pause: <path d="M8 5v14M16 5v14" />,
        prev: <path d="M15 6l-6 6 6 6" />,
        next: <path d="M9 6l6 6-6 6" />,
    };
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
        >
            {paths[kind]}
        </svg>
    );
}
