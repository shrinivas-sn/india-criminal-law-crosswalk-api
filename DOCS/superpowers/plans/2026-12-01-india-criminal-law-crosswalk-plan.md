# Implementation Plan: India Criminal Law Section Crosswalk API

Date: 2026-12-01
Build workflow: `executing-plans` + `test-driven-development`

## Phase 1 — Ingestion & Data Verification (`ingest/`)
1. Write failing unit tests in `ingest/test/parser.test.js` covering:
   - TSV coordinate column assignment for BNS/BNSS (`new, subject, old, summary`) and BSA (`new, old, subject, summary`)
   - Section reference normalization (`1(1)`, `29 and 29A`, `2(1)(a)`, `First proviso to section 22`, `New`, `Deleted`, `-`)
   - Change type classification (`unchanged`, `modified`, `new`, `deleted`, `merged`, `split`)
   - Cross-page continuation row merging
2. Implement `ingest/parse_pdfs.py` (using `pdftotext -tsv` + `pypdf` border coordinates) and `ingest/ingest.js` (downloads the 3 BPR&D PDFs with verified TLS, computes SHA-256, runs parser, validates invariants, writes `data/crosswalk.json` & `data/meta.json`).
3. Run `npm run ingest` against live BPR&D PDFs, spot-check rows against actual PDF pages, and commit `ingest/` + `data/`.

## Phase 2 — Express 5 Backend API (`backend/` + `api/`)
1. Write failing tests in `backend/test/api.test.js` covering:
   - `GET /`, `GET /health`, `GET /v1/codes`, `GET /v1/meta`
   - `GET /v1/crosswalk` (filtering by `pair`, `from`, `to`, `section`, `change`, `q`, pagination, `400` invalid params, `404` invalid enum values)
   - `GET /v1/crosswalk/:pair` (valid pairs + `404` invalid pair)
   - `GET /v1/lookup/:code/:section` (IPC→BNS, BNS→IPC, CrPC→BNSS, BNSS→CrPC, IEA→BSA, BSA→IEA, parent/subsection matching, `404` unknown code & missing section)
   - Unknown `/v1/*` JSON 404, CORS `*` header, rate-limit headers
2. Implement `backend/src/crosswalk-service.js`, `backend/src/app.js`, `backend/src/index.js`, `api/index.js`.
3. Write `backend/test/known-truths.test.js` with 5+ verbatim-quoted facts fetched from independent secondary sources (`indiacode.nic.in` / Gazette / official summaries).
4. Verify `npm test` passes 100%, commit backend.

## Phase 3 — React 18 + Vite 5 SSG Portal, GEO & Manifest (`frontend/`, `api.json`, `vercel.json`)
1. Create `api.json`, `vercel.json` (`framework: "vite"`, `bom1`, explicit rewrites, zero page wildcards).
2. Build `frontend/` with Statutory Gazette & Law-Report Ledger visual identity, `HomePage` (interactive bidirectional section lookup & filterable crosswalk table), `PlaygroundPage`, `DocsPage`, `GuidesIndexPage`, `GuideDetailPage` (3 research-backed guides in `guidesData.js`), `StatusPage`, `NotFoundPage`, plus reusable `JsonViewer`, `CodeSnippet`, `StatusBadge`, `CustomSelect`.
3. Add `frontend/scripts/prerender.mjs`, `geo.mjs` (`llms.txt`, `llms-full.txt`, `openapi.json`), `og-image.mjs`, `site-url.mjs`, `verify-seo.mjs`, `ssr.test.mjs`, and `after-build/dist.test.mjs`.
4. Run `npm run verify` until 0 failures and 0 SEO errors/warnings.

## Phase 4 — Quality Gates & Local Verification
1. Run `real-data-gate.js`, `manifest.js validate`, `portal-routing-config` / `no-localhost-source` / `docs-route-parity` / `guide-claims` probes offline/locally.
2. Perform `no-ai-slop`, `no-ai-slop-writing`, security, and `prod-bug-auditor` style code audit; fix any findings and log in `DOCS/DECISIONS.md`.
3. Start local production Express + `frontend/dist` server and verify HTTP protocol probes + Playwright desktop (`1280x800`) and mobile (`390x844`) layout/0px overflow/golden paths.
4. Update `README.md`, `DOCS/DECISIONS.md`, `E:\OSC\api-projects\IDEA-LOG.md` (`prod-audit-passed`), and `E:\OSC\DOCS\STATUS.md` (without pushing `E:\OSC` or touching `public-apis`).
