// Ecosystem pages: render the BUILT server bundle, like react-router-serve.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequestHandler } from "react-router";

const build = await import("../build/server/index.js");
const handler = createRequestHandler(build, "production");

const SLUGS = [
    "webapp",
    "router",
    "dependency-injection",
    "validation",
    "errors",
    "environment",
    "logging",
    "databases",
    "orm-orchestrator",
    "cache",
    "authentication",
    "social-auth",
    "api-gateway",
    "cli",
    "feature-module",
    "profiler",
    "process-manager",
];

test("every ecosystem page renders with the security headers", async () => {
    for (const slug of SLUGS) {
        const path = `/docs/modules/${slug}`;
        const res = await handler(new Request(`http://localhost${path}`));
        assert.equal(res.status, 200, path);
        assert.equal(res.headers.get("x-content-type-options"), "nosniff", path);
        const html = await res.text();
        assert.match(html, /class="docs-body"/, path);
        assert.match(html, /<h2 id="[a-z0-9-]+" class="major">/, path);
    }
});

test("ecosystem pages are listed in the sidebar", async () => {
    const res = await handler(new Request("http://localhost/docs"));
    const html = await res.text();
    for (const slug of SLUGS) assert.match(html, new RegExp(`href="/docs/modules/${slug}"`), slug);
});

test("unknown ecosystem page returns 404", async () => {
    const res = await handler(new Request("http://localhost/docs/modules/does-not-exist"));
    assert.equal(res.status, 404);
});
