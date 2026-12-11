import { type UIEvent, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";

/**
 * Scroll offsets of the sidebars, by key. Each page mounts its own sidebar, so
 * the offset would reset to the top on every navigation; keeping it at module
 * level lets it survive the remount.
 */
const savedScrollTops = new Map<string, number>();

/**
 * Keeps a scrollable sidebar where it was across navigations, and makes sure
 * its active entry (`.active`) is visible after a deep link or a reload.
 * Spread the result on the sidebar element: `<aside {...useSidebarScroll("api")}>`.
 */
export function useSidebarScroll(key: string) {
    const ref = useRef<HTMLElement>(null);
    const { pathname } = useLocation();

    useLayoutEffect(() => {
        const side = ref.current;
        if (!side) return;
        side.scrollTop = savedScrollTops.get(key) ?? 0;

        // The most specific active entry is the last one (a link after its group title).
        const actives = side.querySelectorAll<HTMLElement>(".active");
        const active = actives[actives.length - 1];
        if (active) {
            const sideBox = side.getBoundingClientRect();
            const box = active.getBoundingClientRect();
            if (box.top < sideBox.top || box.bottom > sideBox.bottom) {
                side.scrollTop += box.top - sideBox.top - (sideBox.height - box.height) / 2;
            }
        }
        savedScrollTops.set(key, side.scrollTop);
    }, [key, pathname]);

    const onScroll = (e: UIEvent<HTMLElement>) => {
        savedScrollTops.set(key, e.currentTarget.scrollTop);
    };

    return { ref, onScroll };
}
