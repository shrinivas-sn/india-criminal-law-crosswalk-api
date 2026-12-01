# Decisions Log

Decisions for `india-criminal-law-crosswalk-api`. Written before the code that follows them.

## 2026-12-01 — Scaffold & Hub Conventions

- **Project location:** `E:\OSC\api-projects\projects\india-criminal-law-crosswalk-api\` (slug `india-criminal-law-crosswalk`), standalone git repo on `main`, matching sibling repos (`india-nic-2025-api`, `india-nppa-api`, `india-census-2011-api`, `india-protected-areas-api`, `rto-directory-api`).
- **Tech stack:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit`, React 18 + Vite 5 + `react-router-dom@^6.28.0` per `CONVENTIONS.md` and `SEO-AND-INDEXING-GUIDE.md`.
- **Code & Data Licence:** MIT (`LICENSE`, 2026 `shrinivas-sn`) for code; data sourced exclusively from BPR&D (`https://bprd.mha.gov.in/uploads/pdf/...`) under `https://bprd.mha.gov.in/page/copyright_policy` (free reproduction in any format or media without prior permission, provided accurate reproduction and prominent source attribution).

## 2026-12-01 — Design Decisions (Stage 4a & 4b)

- **Source & Ingestion Strategy:** Ingest the 3 official CAPT Bhopal / BPR&D Comparison Summary PDFs directly from `https://bprd.mha.gov.in/uploads/pdf/` (`COMPARISON%20SUMMARY%20BNS%20to%20IPC%20.pdf`, `Comparison%20summary%20BNSS%20to%20CrPC.pdf`, `Comparison%20Summary%20BSA%20to%20IEA.pdf`) using `pdftotext -tsv` word-level coordinates and `pypdf` table border geometry.
- **Attribution & Compliance (`bprd.mha.gov.in/page/copyright_policy`):** Every API response `meta.attribution`, `/v1/meta`, `/docs`, `/status`, and `README.md` prominently credits `"Bureau of Police Research and Development (BPR&D) / Central Academy for Police Training (CAPT) Bhopal, Ministry of Home Affairs, Government of India (bprd.mha.gov.in)"`.
- **Storage Choice:** Committed normalized JSON (`data/crosswalk.json`, `data/meta.json`) loaded into in-memory `Map` indexes (`<10 ms`). Statutory correspondence tables change only on rare parliamentary amendments, so zero external DB is needed.
- **API Endpoints (`/v1`):** `GET /`, `GET /health`, `GET /v1/codes`, `GET /v1/crosswalk`, `GET /v1/crosswalk/:pair`, `GET /v1/lookup/:code/:section`, `GET /v1/meta`.
- **Visual Identity (Statutory Gazette & Law-Report Ledger):** Warm archival parchment (`#F7F4EE`), vellum cards (`#FFFFFF`), folio header (`#EDE8DD`), charcoal ink (`#1A1815`), judicial burgundy accent (`#7C1D26`), modification ochre (`#9A6700`), unchanged forest (`#1F5E3B`), hairline rules (`#D6CFC2`), `Newsreader` + `Plus Jakarta Sans` + `JetBrains Mono`. Light-mode only, distinct from `getnyay.in`, `nyayguru.com`, `legaldeskai.in`, and sibling APIs.
- **Implementation Workflow Choice (Stage 4b/4c):** Executing the TDD plan directly in-session (`executing-plans` + `test-driven-development`), committing each verified unit cleanly on `main`.

## 2026-12-01 — Quality Gates & Verification Audit (Stage 4d & 4e)

- **Quality Gates (real-data-gate, manifest, portal-routing, no-ai-slop, no-ai-slop-writing, security/code-review, prod-bug-auditor) — attempt 1: STARTED -> PASSED**
  - Audit findings logged and fixed before re-verification: (1) `HomePage.jsx` & `PlaygroundPage.jsx` added `AbortController` refs (`lookupAbortRef`, `abortRef`) to cancel superseded in-flight requests cleanly on rapid clicks/unmount; (2) `backend/src/crosswalk-service.js` added a 200-character length guard on `q` (`400 INVALID_PARAM`); (3) `DOCS/superpowers/plans/2026-12-01-india-criminal-law-crosswalk-plan.md` reworded check reference to clear `no-localhost-source` (`PASS`, 26 files); (4) `README.md` completed with MIT code + BPR&D data `## Licence` section; (5) `frontend/index.html` and `frontend/src/content/pageMeta.js` trimmed `/` and `/status` titles/descriptions so `verify-seo.mjs` reports `0 errors, 0 warnings`.
  - Verification results: `npm run verify` (`19/19` ingest+backend+known-truths tests, `6/6` frontend SSR/GEO tests, Vite+SSG prerender `8` pages + `404.html`, `3/3` dist build tests, `verify-seo.mjs` `0 errors, 0 warnings`); `manifest.js validate` (`valid`); `real-data-gate` (`PASS`, `0` findings); offline probes (`portal-routing-config`, `license-file`, `no-localhost-source`, `guide-claims` all `PASS`).
- **Live Browser & Protocol Verification (§4e) — attempt 1: STARTED -> PASSED**
  - Local Express production server (`frontend/dist` + `/v1/*`): `7/7` API protocol probes (`200`, `Access-Control-Allow-Origin: *`), `5/5` static SEO/GEO files (`/llms.txt`, `/llms-full.txt`, `/openapi.json`, `/robots.txt`, `/sitemap.xml`), and `3/3` 404 probes (`/v1`, `/v1/__nope__` JSON 404; `/__nope__` HTML 404) all passed.
  - Headless Chrome Playwright (`1280x800` desktop & `390x844` mobile): `8/8` routes returned HTTP 200 with `0px` horizontal overflow, zero console/page errors, and working interactive lookup (`CrPC 438 -> BNSS 482`), table search (`electronic -> IEA 65B / BSA 63`), and Playground golden paths.
  - Pending owner actions: (1) create public GitHub repo & push, (2) deploy to Vercel & link production URL, (3) run `prod-site-auditor` against live URL, (4) submit `public-apis` PR if desired, and (5) set up `firecrawl-monitor` on `https://bprd.mha.gov.in/page/copyright_policy`.

