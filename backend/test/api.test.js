import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "../src/app.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function withServer(fn) {
  const { app } = createApp({ rateLimit: false, quiet: true });
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", async () => {
      const { port } = server.address();
      const base = `http://127.0.0.1:${port}`;
      try {
        await fn(base);
        server.close(resolve);
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

test("GET / and GET /health return 200 with CORS, attribution, and coverage", async () => {
  await withServer(async (base) => {
    for (const route of ["/", "/health"]) {
      const res = await fetch(`${base}${route}`, { headers: { Accept: "application/json" } });
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("access-control-allow-origin"), "*");
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.data.status, "operational");
      assert.equal(body.data.coverage.total_mappings, 1284);
      assert.match(body.meta.attribution, /BPR&D|Bureau of Police Research/i);
    }
  });
});

test("GET /v1/codes returns all 6 codes and 3 pairs", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/v1/codes`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.codes.length, 6);
    assert.equal(body.data.pairs.length, 3);
  });
});

test("GET /v1/lookup/:code/:section performs bidirectional lookups across all 3 pairs", async () => {
  await withServer(async (base) => {
    // IPC 302 -> BNS 103(1)
    const r1 = await fetch(`${base}/v1/lookup/ipc/302`);
    assert.equal(r1.status, 200);
    const b1 = await r1.json();
    assert.equal(b1.success, true);
    assert.ok(b1.data.mappings.some((m) => m.new_base_sections.includes("103")));

    // BNS 318 -> includes IPC 420
    const r2 = await fetch(`${base}/v1/lookup/bns/318`);
    assert.equal(r2.status, 200);
    const b2 = await r2.json();
    assert.ok(b2.data.mappings.some((m) => m.old_base_sections.includes("420")));

    // CrPC 438 -> BNSS 482
    const r3 = await fetch(`${base}/v1/lookup/crpc/438`);
    assert.equal(r3.status, 200);
    const b3 = await r3.json();
    assert.ok(b3.data.mappings.some((m) => m.new_base_sections.includes("482")));

    // IEA 24 -> BSA 22(1)
    const r4 = await fetch(`${base}/v1/lookup/iea/24`);
    assert.equal(r4.status, 200);
    const b4 = await r4.json();
    assert.ok(b4.data.mappings.some((m) => m.new_base_sections.includes("22")));
  });
});

test("GET /v1/lookup returns 404 with valid codes for unknown code and 404 SECTION_NOT_FOUND for missing section", async () => {
  await withServer(async (base) => {
    const badCode = await fetch(`${base}/v1/lookup/xyz/302`);
    assert.equal(badCode.status, 404);
    const bBad = await badCode.json();
    assert.equal(bBad.success, false);
    assert.match(bBad.error.message, /ipc.*bns.*crpc.*bnss.*iea.*bsa/i);

    const missingSec = await fetch(`${base}/v1/lookup/ipc/9999`);
    assert.equal(missingSec.status, 404);
    const bMiss = await missingSec.json();
    assert.equal(bMiss.error.code, "SECTION_NOT_FOUND");
  });
});

test("GET /v1/crosswalk filters by pair, change, q, limit, offset and validates inputs", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/v1/crosswalk?pair=ipc-bns&change=new&limit=5`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.length > 0 && body.data.length <= 5);
    assert.ok(body.data.every((m) => m.pair === "ipc-bns" && m.change_type === "new"));

    const qRes = await fetch(`${base}/v1/crosswalk?q=cheating&limit=5`);
    assert.equal(qRes.status, 200);
    const qBody = await qRes.json();
    assert.ok(qBody.data.length > 0);

    const badLimit = await fetch(`${base}/v1/crosswalk?limit=abc`);
    assert.equal(badLimit.status, 400);

    const badPair = await fetch(`${base}/v1/crosswalk?pair=unknown`);
    assert.equal(badPair.status, 404);
    const bPair = await badPair.json();
    assert.match(bPair.error.message, /ipc-bns.*crpc-bnss.*iea-bsa/i);
  });
});

test("GET /v1/crosswalk/:pair scopes results and rejects unknown pairs", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/v1/crosswalk/iea-bsa?limit=10`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.data.every((m) => m.pair === "iea-bsa"));

    const bad = await fetch(`${base}/v1/crosswalk/bad-pair`);
    assert.equal(bad.status, 404);
  });
});

test("GET /v1/meta and unknown /v1 routes behave per CONVENTIONS", async () => {
  await withServer(async (base) => {
    const metaRes = await fetch(`${base}/v1/meta`);
    assert.equal(metaRes.status, 200);
    const metaBody = await metaRes.json();
    assert.equal(metaBody.data.sources.length, 3);
    assert.ok(Array.isArray(metaBody.data.not_provided));

    for (const u of ["/v1", "/v1/does-not-exist"]) {
      const r404 = await fetch(`${base}${u}`);
      assert.equal(r404.status, 404);
      assert.match(r404.headers.get("content-type"), /application\/json/);
      const j404 = await r404.json();
      assert.equal(j404.success, false);
    }
  });
});

test("DocsPage.jsx documents every API route from api.json", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(projectRoot, "api.json"), "utf8"));
  const docsSrc = fs.readFileSync(path.join(projectRoot, "frontend", "src", "pages", "DocsPage.jsx"), "utf8");
  for (const r of manifest.routes.filter((x) => x.kind === "api")) {
    const clean = r.path.split("?")[0].replace(/\/ipc\/420$/, "/:code/:section").replace(/\/iea-bsa$/, "/:pair");
    assert.ok(docsSrc.includes(clean), `DocsPage.jsx missing route ${clean}`);
  }
});
