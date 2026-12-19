import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 Cloudflare Workers edge flaws", () => {
  const dirty = [
    "let currentUser = null;",
    "const auth = req.headers.get('Authorization');",
    "await caches.default.put(req, res);",
    "await fetch(url.searchParams.get('target'));",
    "logEvent({ ok: true });",
    "await Promise.all(ids.map((id) => fetch('https://api.example.com/' + id)));",
  ].join("\n");
  const rules = new Set(scanText(dirty, "worker.ts").map((f) => f.ruleId));
  assert.equal(rules.size, 5);
  assert.equal(scanText("ctx.waitUntil(logEvent({ ok: true }));\n", "ok.ts").length, 0);
});

test("generator pins upstream host and guards edge cache on auth headers", async () => {
  assert.equal(generate({ input: "maxSubrequests=999" }).ok, false);
  const res = generate({ input: "allowedHost=api.example.com maxSubrequests=10" });
  assert.equal(res.ok, true);
  const mod = await import("data:text/javascript;base64," + Buffer.from(res.code).toString("base64"));
  assert.throws(() => mod.validateUpstreamUrl("https://evil.example.com/x"));
  assert.equal(mod.validateUpstreamUrl("https://api.example.com/v1"), "https://api.example.com/v1");
  assert.equal(mod.canUseEdgeCache({ method: "GET", headers: new Headers({ authorization: "Bearer x" }) }), false);
  assert.equal(mod.canUseEdgeCache({ method: "GET", headers: new Headers() }), true);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({
    inject: (deps, fn) => {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
      if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  let status = 0;
  const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-cloudflare-worker-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-cloudflare-worker-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
