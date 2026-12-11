import { type CSSProperties, Fragment, useCallback, useEffect, useRef, useState } from "react";
import type { SequenceActor, SequenceStep } from "~/core/entities/ModuleDoc";

interface SequenceDiagramProps {
    title: string;
    actors: SequenceActor[];
    steps: SequenceStep[];
}

/** Delay between two steps while playing, in ms. */
const STEP_MS = 1700;

const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Animated sequence diagram: actors with lifelines, and messages that are drawn
 * one after the other with a packet travelling from the sender to the receiver.
 * Notes describe what an actor does on its own between two messages.
 */
export function SequenceDiagram({ title, actors, steps }: SequenceDiagramProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    // Index of the current step; -1 before the first play.
    const [current, setCurrent] = useState(-1);
    const [playing, setPlaying] = useState(false);
    // Bumped on every replay so the current step's animation restarts.
    const [run, setRun] = useState(0);

    const last = steps.length - 1;
    const done = current >= last;

    const indexOf = (id: string) => Math.max(0, actors.findIndex((a) => a.id === id));
    const center = (i: number) => ((i + 0.5) / actors.length) * 100;

    // Start playing the first time the diagram scrolls into view.
    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
            setCurrent(last);
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    setCurrent(0);
                    setPlaying(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.35 }
        );
        observer.observe(root);
        return () => observer.disconnect();
    }, [last]);

    useEffect(() => {
        if (!playing) return;
        if (done) {
            setPlaying(false);
            return;
        }
        const timer = setTimeout(() => setCurrent((c) => Math.min(c + 1, last)), STEP_MS);
        return () => clearTimeout(timer);
    }, [playing, current, done, last]);

    const goTo = useCallback(
        (i: number) => {
            setPlaying(false);
            setCurrent(Math.max(0, Math.min(i, last)));
            setRun((r) => r + 1);
        },
        [last]
    );

    const togglePlay = () => {
        if (done) {
            setCurrent(0);
            setRun((r) => r + 1);
            setPlaying(true);
            return;
        }
        if (current < 0) setCurrent(0);
        setPlaying((p) => !p);
    };

    const step = current >= 0 ? steps[current] : undefined;
    const activeActors = new Set<string>(
        step ? ("over" in step ? [step.over] : [step.from, step.to]) : []
    );

    return (
        <div className="seq" ref={rootRef}>
            <div className="codeblock-head seq-head">
                <div className="codeblock-tabs">
                    <button className="active" type="button">
                        {title}
                    </button>
                </div>
                <div className="seq-controls">
                    <button
                        type="button"
                        aria-label="Previous step"
                        onClick={() => goTo(current - 1)}
                        disabled={current <= 0}
                    >
                        <ControlIcon kind="prev" />
                    </button>
                    <button
                        type="button"
                        aria-label={playing ? "Pause" : done ? "Replay" : "Play"}
                        onClick={togglePlay}
                    >
                        <ControlIcon kind={playing ? "pause" : done ? "replay" : "play"} />
                    </button>
                    <button
                        type="button"
                        aria-label="Next step"
                        onClick={() => goTo(current + 1)}
                        disabled={done}
                    >
                        <ControlIcon kind="next" />
                    </button>
                    <span className="seq-count">
                        {Math.max(current + 1, 0)}/{steps.length}
                    </span>
                </div>
            </div>

            <div className="seq-body">
                <div className="seq-actors">
                    {actors.map((actor) => (
                        <div
                            key={actor.id}
                            className={"seq-actor" + (activeActors.has(actor.id) ? " is-active" : "")}
                        >
                            <span className="seq-actor-name">{actor.label}</span>
                            {actor.sub && <span className="seq-actor-sub">{actor.sub}</span>}
                        </div>
                    ))}
                </div>

                <div className="seq-lanes">
                    {actors.map((actor, i) => (
                        <span
                            key={actor.id}
                            className={"seq-lifeline" + (activeActors.has(actor.id) ? " is-active" : "")}
                            style={{ left: center(i) + "%" }}
                        />
                    ))}

                    {steps.map((s, i) => {
                        const state =
                            i === current ? " is-current" : i < current ? " is-past" : " is-future";

                        if ("over" in s) {
                            const at = indexOf(s.over);
                            // Notes sit right of their lifeline, or left of the last one.
                            const toRight = at < actors.length - 1;
                            const style: CSSProperties = toRight
                                ? { marginLeft: `calc(${center(at)}% + 10px)`, width: `calc(${100 / actors.length}% - 20px)` }
                                : { marginLeft: `calc(${center(at - 1)}% + 10px)`, width: `calc(${100 / actors.length}% - 20px)` };
                            return (
                                <button
                                    type="button"
                                    key={i + ":" + (i === current ? run : 0)}
                                    className={"seq-row seq-note" + state + (toRight ? "" : " to-left")}
                                    onClick={() => goTo(i)}
                                >
                                    <span className="seq-note-box" style={style}>
                                        {s.note}
                                    </span>
                                </button>
                            );
                        }

                        const from = indexOf(s.from);
                        const to = indexOf(s.to);
                        const left = Math.min(center(from), center(to));
                        const width = Math.abs(center(to) - center(from));
                        const reverse = to < from;

                        return (
                            <button
                                type="button"
                                key={i + ":" + (i === current ? run : 0)}
                                className={
                                    "seq-row seq-msg" +
                                    state +
                                    (reverse ? " is-reverse" : "") +
                                    (s.reply ? " is-reply" : "")
                                }
                                onClick={() => goTo(i)}
                            >
                                <span
                                    className="seq-msg-span"
                                    style={{ marginLeft: left + "%", width: width + "%" }}
                                >
                                    <span className="seq-msg-label">
                                        <BreakableText text={s.label} />
                                    </span>
                                    <span className="seq-msg-line">
                                        <span className="seq-packet" />
                                    </span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

/** Lets long URLs and identifiers wrap after `/`, `?`, `&` and `_` instead of mid-word. */
function BreakableText({ text }: { text: string }) {
    const parts = text.split(/(?<=[/?&_])/);
    return (
        <>
            {parts.map((part, i) => (
                <Fragment key={i}>
                    {i > 0 && <wbr />}
                    {part}
                </Fragment>
            ))}
        </>
    );
}

function ControlIcon({ kind }: { kind: "play" | "pause" | "replay" | "prev" | "next" }) {
    const common = {
        width: 14,
        height: 14,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
        "aria-hidden": true,
    };
    switch (kind) {
        case "play":
            return (
                <svg {...common}>
                    <path d="M7 5l12 7-12 7z" fill="currentColor" />
                </svg>
            );
        case "pause":
            return (
                <svg {...common}>
                    <path d="M8 5v14M16 5v14" />
                </svg>
            );
        case "replay":
            return (
                <svg {...common}>
                    <path d="M4 12a8 8 0 1 0 2.4-5.7" />
                    <path d="M4 4v4h4" />
                </svg>
            );
        case "prev":
            return (
                <svg {...common}>
                    <path d="M15 6l-6 6 6 6" />
                </svg>
            );
        case "next":
            return (
                <svg {...common}>
                    <path d="M9 6l6 6-6 6" />
                </svg>
            );
    }
}
