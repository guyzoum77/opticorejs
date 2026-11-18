// Recipes pages: render the BUILT server bundle, like react-router-serve.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequestHandler } from "react-router";

const build = await import("../build/server/index.js");
const handler = createRequestHandler(build, "production");
const get = (path) => handler(new Request(`http://localhost${path}`));

const RECIPES = [
    "mongodb",
    "mysql",
    "prisma",
    "caching",
    "google-login",
    "rsa-jwt",
    "microservices-gateway",
    "background-jobs",
    "websockets",
    "i18n-messages",
    "profiling",
    "docker",
    "testing-di",
];

const codeOf = (html) =>
    [...html.matchAll(/<pre[\s\S]*?<\/pre>/g)].map((m) => m[0].replace(/<[^>]+>/g, "")).join("\n");

test("the recipes index lists every recipe", async () => {
    const res = await get("/recipes");
    assert.equal(res.status, 200);
    const html = await res.text();
    for (const slug of RECIPES) assert.match(html, new RegExp(`href="/recipes/${slug}"`), slug);
});

test("every recipe renders, with code and without comments in it", async () => {
    for (const slug of RECIPES) {
        const res = await get(`/recipes/${slug}`);
        assert.equal(res.status, 200, slug);
        assert.equal(res.headers.get("x-content-type-options"), "nosniff", slug);
        const html = await res.text();
        assert.match(html, /<pre/, `${slug}: at least one code block`);
        const code = codeOf(html);
        assert.doesNotMatch(code, /(^|[^:])\/\/\s/m, `${slug}: a // comment in the code`);
        assert.doesNotMatch(code, /(^|\s)\/\*/m, `${slug}: a /* */ comment in the code`);
        assert.doesNotMatch(code, /^\s*#\s/m, `${slug}: a # comment in the code`);
    }
});

test("the package links of the recipes point to existing API pages", async () => {
    for (const slug of RECIPES) {
        const html = await (await get(`/recipes/${slug}`)).text();
        const main = html.slice(html.indexOf('class="docs-body"'));
        for (const [, pkg] of main.matchAll(/href="\/api\/([a-z0-9-]+)"/g)) {
            assert.equal((await get(`/api/${pkg}`)).status, 200, `${slug} → /api/${pkg}`);
        }
    }
});

test("the Recipes link of the navigation goes to /recipes, an unknown recipe is a 404", async () => {
    const html = await (await get("/docs")).text();
    assert.match(html, /<a[^>]*href="\/recipes"[^>]*>Recipes<\/a>/);
    assert.equal((await get("/recipes/does-not-exist")).status, 404);
});
