// Tutorial pages: render the BUILT server bundle, like react-router-serve.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequestHandler } from "react-router";

const build = await import("../build/server/index.js");
const handler = createRequestHandler(build, "production");
const get = (path) => handler(new Request(`http://localhost${path}`));

const STEPS = [
    "/tutorial",
    "/tutorial/create-project",
    "/tutorial/first-feature",
    "/tutorial/domain",
    "/tutorial/database",
    "/tutorial/http",
    "/tutorial/errors",
    "/tutorial/authentication",
    "/tutorial/testing",
    "/tutorial/production",
];

const codeOf = (html) =>
    [...html.matchAll(/<pre[\s\S]*?<\/pre>/g)].map((m) => m[0].replace(/<[^>]+>/g, "")).join("\n");

test("every step renders, chains to the next one and has no comment in its code", async () => {
    for (const [i, path] of STEPS.entries()) {
        const res = await get(path);
        assert.equal(res.status, 200, path);
        assert.equal(res.headers.get("x-content-type-options"), "nosniff", path);
        const html = await res.text();
        assert.match(html, new RegExp(`Step ${i + 1} of ${STEPS.length}`), path);
        for (const step of STEPS) assert.match(html, new RegExp(`href="${step}"`), `${path}: sidebar link ${step}`);
        const code = codeOf(html);
        assert.doesNotMatch(code, /(^|[^:])\/\/\s/m, `${path}: a // comment in the code`);
        assert.doesNotMatch(code, /(^|\s)\/\*/m, `${path}: a /* */ comment in the code`);
        assert.doesNotMatch(code, /^\s*#\s/m, `${path}: a # comment in the code`);
    }
});

test("the package links of the steps point to existing API pages", async () => {
    for (const path of STEPS) {
        const html = await (await get(path)).text();
        const main = html.slice(html.indexOf('class="docs-body"'));
        for (const [, slug] of main.matchAll(/href="\/api\/([a-z0-9-]+)"/g)) {
            assert.equal((await get(`/api/${slug}`)).status, 200, `${path} → /api/${slug}`);
        }
    }
});

test("the Tutorial link of the navigation goes to /tutorial", async () => {
    const html = await (await get("/docs")).text();
    assert.match(html, /<a[^>]*href="\/tutorial"[^>]*>Tutorial<\/a>/);
});

test("an unknown step returns 404", async () => {
    assert.equal((await get("/tutorial/does-not-exist")).status, 404);
});
