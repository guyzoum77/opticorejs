// Home page and introduction: aligned with the documentation (built server bundle, like react-router-serve).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequestHandler } from "react-router";

const build = await import("../build/server/index.js");
const handler = createRequestHandler(build, "production");
const get = (path) => handler(new Request(`http://localhost${path}`));

const OUTDATED = [/@opticore\//, /@UseCase/, /@Adapter/, /createApp/, /create opticore/, /Fastify/, /OrderModule/];

const codeOf = (html) =>
    [...html.matchAll(/<pre[\s\S]*?<\/pre>|<div class="terminal"[\s\S]*?<\/div>\s*<\/div>/g)]
        .map((m) => m[0].replace(/<[^>]+>/g, ""))
        .join("\n");

test("the home page and the introduction only describe the real framework", async () => {
    for (const path of ["/", "/docs"]) {
        const html = await (await get(path)).text();
        for (const pattern of OUTDATED) assert.doesNotMatch(html, pattern, `${path}: ${pattern}`);
        assert.doesNotMatch(codeOf(html), /(^|[^:])\/\/\s/m, `${path}: a // comment in the code`);
    }
    const home = await (await get("/")).text();
    assert.match(home, /npx --package=opticore-installer opticore-new my-api/);
    assert.match(home, /BooksUseCase/);
    assert.match(home, /IWebServerConfig/);
});

test("every internal link of the home page leads to an existing page", async () => {
    const html = await (await get("/")).text();
    const links = new Set([...html.matchAll(/href="(\/[^"#]*)(#[^"]*)?"/g)].map((m) => m[1]));
    for (const link of links) {
        if (link.startsWith("/assets/")) continue;
        if (existsSync(new URL(`../public${link}`, import.meta.url))) continue;
        assert.equal((await get(link)).status, 200, link);
    }
});

test("the fixed search entries point to existing pages and anchors", async () => {
    const source = readFileSync(new URL("../app/adapters/search/searchCorpus.ts", import.meta.url), "utf8");
    const hrefs = [...source.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
    assert.ok(hrefs.length > 0);
    for (const href of hrefs) {
        const [path, anchor] = href.split("#");
        const res = await get(path);
        assert.equal(res.status, 200, href);
        if (anchor) assert.match(await res.text(), new RegExp(`id="${anchor}"`), href);
    }
});
