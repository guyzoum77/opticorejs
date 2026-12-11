import { useCallback, useEffect, useState } from "react";
import { getItem, setItem } from "~/infrastructure/persistence/localStorage";

export type Theme = "dark" | "light";

/** localStorage key of the chosen theme; also read by the inline script in `root.tsx`. */
export const THEME_STORAGE_KEY = "opticore-theme";
const THEME_EVENT = "opticore:themechange";

function readTheme(): Theme {
    try {
        const stored = getItem(THEME_STORAGE_KEY);
        if (stored === "light" || stored === "dark") return stored;
    } catch {
        // Storage blocked (private mode, disabled cookies): fall back to the page.
    }
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/**
 * Theme shared by every component (top nav toggle, tweaks panel) and kept in
 * localStorage, so the visitor's choice survives a reload. The server always
 * renders "dark"; the stored theme is applied by an inline script before the
 * first paint, and synced into React state after hydration.
 */
export function useTheme(): [Theme, (t: Theme) => void] {
    const [theme, setThemeState] = useState<Theme>("dark");

    useEffect(() => {
        const sync = () => {
            const t = readTheme();
            document.documentElement.dataset.theme = t;
            setThemeState(t);
        };
        sync();
        window.addEventListener(THEME_EVENT, sync);
        // Another tab changed the theme.
        window.addEventListener("storage", sync);
        return () => {
            window.removeEventListener(THEME_EVENT, sync);
            window.removeEventListener("storage", sync);
        };
    }, []);

    const setTheme = useCallback((t: Theme) => {
        try {
            setItem(THEME_STORAGE_KEY, t);
        } catch {
            // Not persisted, but still applied for this page.
        }
        document.documentElement.dataset.theme = t;
        window.dispatchEvent(new Event(THEME_EVENT));
    }, []);

    return [theme, setTheme];
}
