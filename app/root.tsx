import {
    isRouteErrorResponse,
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
    useLocation,
    useNavigation,
} from "react-router";

import type { Route } from "./+types/root";
import { THEME_STORAGE_KEY } from "~/application/hooks/useTheme";
import "./app.css";

/**
 * Defensive headers on every document response: no MIME sniffing, no framing (clickjacking), a strict referrer
 * policy and no access to powerful browser features. Child routes without their own `headers` inherit these.
 */
export const headers: Route.HeadersFunction = () => ({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
});

export const links: Route.LinksFunction = () => [
    { rel: "icon", type: "image/png", href: "/logo/logo_truite_pro_hexagone_png.png" },
    { rel: "apple-touch-icon", href: "/logo/logo_truite_pro_hexagone_png.png" },
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
    {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,wght@0,400;0,500;0,600;1,400;1,500&family=JetBrains+Mono:wght@400;500&display=swap",
    },
];

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" data-theme="dark" suppressHydrationWarning>
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                {/* Applies the stored theme before the first paint, so a reload never flashes the default one. */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`,
                    }}
                />
                <Meta />
                <Links />
            </head>
            <body>
                {children}
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

export default function App() {
    const navigation = useNavigation();
    const location = useLocation();
    const isNavigating = navigation.state !== "idle";

    return (
        <>
            {isNavigating && <div className="nav-progress" />}
            <div key={location.pathname} className="page-wrapper">
                <Outlet />
            </div>
        </>
    );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
    let message = "Oops!";
    let details = "An unexpected error occurred.";
    let stack: string | undefined;

    if (isRouteErrorResponse(error)) {
        message = error.status === 404 ? "404" : "Error";
        details =
            error.status === 404
                ? "The requested page could not be found."
                : error.statusText || details;
    } else if (import.meta.env.DEV && error && error instanceof Error) {
        details = error.message;
        stack = error.stack;
    }

    return (
        <main style={{ paddingTop: 64, padding: 16, maxWidth: 720, margin: "0 auto" }}>
            <h1>{message}</h1>
            <p>{details}</p>
            {stack && (
                <pre style={{ width: "100%", padding: 16, overflowX: "auto" }}>
                    <code>{stack}</code>
                </pre>
            )}
        </main>
    );
}
