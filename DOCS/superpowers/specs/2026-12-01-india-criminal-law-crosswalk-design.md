# Design Spec: India Criminal Law Section Crosswalk API

Date: 2026-12-01
Repo: `api-projects/projects/india-criminal-law-crosswalk-api`
Slug: `india-criminal-law-crosswalk`

## 1. Purpose & Problem

India replaced its three colonial criminal codes on `2024-07-01`:
- **Indian Penal Code, 1860 (IPC)** → **Bharatiya Nyaya Sanhita, 2023 (BNS)**
- **Code of Criminal Procedure, 1973 (CrPC)** → **Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)**
- **Indian Evidence Act, 1872 (IEA)** → **Bharatiya Sakshya Adhiniyam, 2023 (BSA)**

Sections were renumbered, split into sub-sections, merged into provisos, modified, newly added, or omitted/repealed. Developers building legal-tech apps, FIR/court-record migration tools, and legal RAG pipelines currently lack a free, keyless, CORS-enabled REST API for bidirectional lookups across all three law pairs.

## 2. Primary Source & Compliance

All data is ingested from the three official **Correspondence Table & Comparison Summary** PDFs authored by CAPT Bhopal (BPR&D, Ministry of Home Affairs, Government of India) and hosted at `https://bprd.mha.gov.in/uploads/pdf/`:
1. `COMPARISON%20SUMMARY%20BNS%20to%20IPC%20.pdf` (39 pages)
2. `Comparison%20summary%20BNSS%20to%20CrPC.pdf` (39 pages)
3. `Comparison%20Summary%20BSA%20to%20IEA.pdf` (15 pages)

License (`https://bprd.mha.gov.in/page/copyright_policy`): free reproduction in any format or media without requiring specific permission, provided accurate reproduction, non-misleading context, and prominent source attribution.

## 3. Data Shape & Storage Justification

- **Storage:** Committed normalized JSON (`data/crosswalk.json`, `data/meta.json`) loaded into memory at startup (`Map` indexes by pair and normalized section key).
- **Justification:** Statutory criminal code concordance data changes only upon rare parliamentary amendments (`Last-Modified: 22 Jun 2024`). ~1,100–1,400 rows compress well under 2 MB, load in `<10 ms` in Vercel Serverless (`bom1`), require zero external database credentials, and yield deterministic git diffs.

## 4. Ingestion & Parsing Strategy

- Download the 3 PDFs via HTTPS (verified TLS) into gitignored `data/raw/` (or read `data/raw/` when `--from-raw` is passed).
- Extract word-level `(left, top, width, height, text)` coordinates using `pdftotext -tsv` (Poppler) and PDF horizontal table borders using `pypdf` content-stream line extraction so multi-line cells, cross-page summaries, and right-aligned numbers never bleed across columns.
- Parse each PDF according to its column order:
  - BNS/BNSS: `[new_section, subject, old_section, summary]`
  - BSA: `[new_section, old_section, subject, summary]`
- Derive normalized fields per row:
  - `id` (deterministic e.g. `ipc-bns-0001`)
  - `pair` (`ipc-bns` | `crpc-bnss` | `iea-bsa`)
  - `new_code` / `old_code` (`bns`/`ipc`, `bnss`/`crpc`, `bsa`/`iea`)
  - `new_section` (verbatim cell string) & `new_section_refs` (normalized extracted section/sub-section tokens, e.g. `["103", "103(1)"]`)
  - `old_section` (verbatim cell string) & `old_section_refs` (normalized tokens, e.g. `["302"]`, `["29", "29A"]`, or `[]` for `New`)
  - `subject`
  - `summary`
  - `change_type` (`unchanged` | `modified` | `new` | `deleted` | `merged` | `split`)
- Validate non-empty totals per pair, non-empty subject/summary invariants, and known landmark mappings (`IPC 302 <-> BNS 103`, `IPC 420 <-> BNS 318`, `CrPC 438 <-> BNSS 482`, `IEA 24/28/29 <-> BSA 22`).

## 5. REST API Contract (`/v1`, `CONVENTIONS.md` envelope)

All `/v1/*` routes return `{ success: true, data, meta }` or `{ success: false, error: { code, message } }`, with CORS `*` and `express-rate-limit` (`100 req / 15 min / IP`).

- `GET /` — 200 API overview & health summary
- `GET /health` — 200 health status & dataset counts
- `GET /v1/codes` — Metadata for all 6 codes (`ipc`, `bns`, `crpc`, `bnss`, `iea`, `bsa`) and 3 pairs
- `GET /v1/crosswalk` — Filter/search across pairs (`pair`, `from`, `to`, `section`, `change`, `q`, `limit`, `offset`)
- `GET /v1/crosswalk/:pair` — Scoped list/search for `ipc-bns`, `crpc-bnss`, or `iea-bsa`
- `GET /v1/lookup/:code/:section` — Direct bidirectional section lookup (exact, sub-section prefix, and parent fallback)
- `GET /v1/meta` — Source PDF URLs, SHA-256 digests, `Last-Modified`, attribution, `not_provided`

Validation rules:
- Unknown `:pair`, `:code`, `from`, `to`, or `change` returns `404` with the list of valid values.
- Invalid `limit`/`offset` or conflicting/malformed query params returns `400 INVALID_PARAM`.
- Unmatched section lookup returns `404 SECTION_NOT_FOUND`.

## 6. Portal & SEO/GEO Design

- **Identity:** *Statutory Gazette & Law-Report Ledger* — `#F7F4EE` archival parchment, `#FFFFFF` vellum cards, `#EDE8DD` folio header, `#1A1815` charcoal ink, `#7C1D26` judicial burgundy accent, `#9A6700` modification ochre, `#1F5E3B` unchanged forest, `#D6CFC2` rules. Fonts: `Newsreader`, `Plus Jakarta Sans`, `JetBrains Mono`. Light-mode only.
- **Routes:** `/`, `/playground`, `/docs`, `/guides`, `/guides/:slug` (at least 3 domain guides), `/status`, plus `dist/404.html`.
- **SSG & GEO:** `frontend/scripts/prerender.mjs` + `geo.mjs` + `og-image.mjs` + `verify-seo.mjs` emitting prerendered HTML, canonical links, JSON-LD (`WebAPI`, `TechArticle` with `dateModified`, `BreadcrumbList`), `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, and `openapi.json` (OpenAPI 3.1.0). Explicit `vercel.json` rewrites (`framework: "vite"`, `bom1`, no wildcard page rewrites).
