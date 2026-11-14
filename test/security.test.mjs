// Security tests: render the BUILT server bundle (build/server/index.js) in production mode, like react-router-serve.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequestHandler } from "react-router";

const build = await import("../build/server/index.js");
const handler = createRequestHandler(build, "production");

test("document responses carry the security headers", async () => {
    for (const path of ["/", "/docs", "/docs/features"]) {
        const res = await handler(new Request(`http://localhost${path}`));
        assert.equal(res.status, 200, path);
        assert.equal(res.headers.get("x-content-type-options"), "nosniff", path);
        assert.equal(res.headers.get("x-frame-options"), "DENY", path);
        assert.match(res.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/, path);
        assert.ok(res.headers.get("referrer-policy"), path);
    }
});

test("unknown pages: 404 without stack trace, reflected path escaped", async () => {
    const payload = `/nope/%3Cscript%3Ealert(1)%3C%2Fscript%3E"><img src=x onerror=alert(1)>`;
    const res = await handler(new Request(`http://localhost${payload}`));
    assert.equal(res.status, 404);
    const html = await res.text();
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.doesNotMatch(html, /<img src=x onerror/);
    assert.doesNotMatch(html, /\n\s+at .+\.(js|ts|tsx):\d+:\d+/);
});
