// API reference pages: render the BUILT server bundle, like react-router-serve.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequestHandler } from "react-router";

const build = await import("../build/server/index.js");
const handler = createRequestHandler(build, "production");
const get = (path) => handler(new Request(`http://localhost${path}`));

const PACKAGES = [
    "opticore-webapp",
    "opticore-express",
    "opticore-router",
    "opticore-dependency-inject",
    "opticore-validator",
    "opticore-http-response",
    "opticore-catch-exception-error",
    "opticore-env-access",
    "opticore-translator",
    "opticore-loader-translation",
    "opticore-logger",
    "opticore-server-logger",
    "opticore-watcher",
    "opticore-request-call-event",
    "opticore-postgres",
    "opticore-mysqldb",
    "opticore-mongodb",
    "opticore-orm-orchestrator",
    "opticore-cache",
    "opticore-jwt",
    "opticore-hashing-password",
    "opticore-asymmetric-cryption",
    "opticore-social-auth-provider",
    "opticore-api-gateway",
    "opticore-installer",
    "opticore-cli",
    "opticore-feature-component",
    "opticore-profiler",
    "opticore-process-manager",
];

/** Text of the code blocks of a page. */
const codeOf = (html) =>
    [...html.matchAll(/<pre[\s\S]*?<\/pre>/g)].map((m) => m[0].replace(/<[^>]+>/g, "")).join("\n");

test("the API index lists every package", async () => {
    const res = await get("/api");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    const html = await res.text();
    for (const name of PACKAGES) assert.match(html, new RegExp(`href="/api/${name}"`), name);
});

test("every package page renders its exports, without comments in the signatures", async () => {
    for (const name of PACKAGES) {
        const res = await get(`/api/${name}`);
        assert.equal(res.status, 200, name);
        assert.equal(res.headers.get("x-content-type-options"), "nosniff", name);
        const html = await res.text();
        assert.match(html, /<h3 id="[a-z0-9-]+"><code>/, `${name}: at least one entry`);
        const code = codeOf(html);
        assert.doesNotMatch(code, /(^|[^:])\/\/\s/m, `${name}: a // comment in a signature`);
        assert.doesNotMatch(code, /\/\*/, `${name}: a /* */ comment in a signature`);
    }
});

test("the API link of the navigation goes to /api", async () => {
    const html = await (await get("/docs")).text();
    assert.match(html, /<a[^>]*href="\/api"[^>]*>API<\/a>/);
});

test("an unknown package returns 404", async () => {
    const res = await get("/api/does-not-exist");
    assert.equal(res.status, 404);
});
