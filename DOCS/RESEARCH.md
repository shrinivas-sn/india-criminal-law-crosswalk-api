# Candidate: India Criminal Law Section Crosswalk API (IPC↔BNS, CrPC↔BNSS, IEA↔BSA)

Date: 2026-12-01
Researched by: api-idea-scout (validation mode).

## Idea

A free, keyless REST API providing a structured **bidirectional crosswalk** between India's repealed colonial criminal codes (**IPC 1860**, **CrPC 1973**, **IEA 1872**) and the 2023 criminal law Sanhitas (**BNS 2023**, **BNSS 2023**, **BSA 2023**, effective 1 July 2024), complete with section/sub-section mappings, subject headings, change classification, and verbatim comparison summaries.

**Named user:** Legal-tech developers, e-Courts/police FIR workflow integrators, and legal RAG/NLP builders migrating pre-July-2024 IPC/CrPC/IEA citations to BNS/BNSS/BSA (and resolving legacy equivalents for post-July-2024 sections). Concrete demand signals:
- Hugging Face datasets [`GSMS-B/ipc-bns-crpc-bnss-iea-bsa-respective-old-new-sections-mapping`](https://huggingface.co/datasets/GSMS-B/ipc-bns-crpc-bnss-iea-bsa-respective-old-new-sections-mapping) and [`GSMS-B/indian-legal-sections-bns-bnss-bsa-2023`](https://huggingface.co/datasets/GSMS-B/indian-legal-sections-bns-bnss-bsa-2023) built for RAG/legal AI pipelines.
- Commercial/hosted marketplace API wrappers (e.g. `parse.bot` devgan.in wrapper noted in `api-projects/PLAN.md`).
- Hand-rolled GitHub repositories (`Pranshu321/IndLegal`, `Shashankcodelover/NyayaNode`, `ipc-to-bns-converter/ipc-to-bns-converter`) and standalone HTML web converters (`getnyay.in`, `nyayguru.com`, `legaldeskai.in`, `lawandsections.com`).

## Gates

- `dedupe-gate`: `proceed-unknown` (from `api-projects/PLAN.md` Phase 5 Task 5.2, tagged `dedupe-unknown`; distinct from all 38+ logged ideas).
- `prescreen-gate`: `ask-user` (`1:unsure 2:unsure 5:unsure`, advisory — resolved below).

## Data source

Primary authority: **Bureau of Police Research and Development (BPR&D)**, Ministry of Home Affairs, Government of India — Correspondence Table & Comparison Summary PDFs authored by CAPT Bhopal (`Anil Kishore Yadav, IPS, Director, CAPT Bhopal`), hosted on `https://bprd.mha.gov.in/` (verified `2026-12-01` via `curl.exe` with verified TLS, HTTP 200):

1. **BNS ↔ IPC (39 pages, 716,640 bytes, `Last-Modified: Sat, 22 Jun 2024 08:25:42 GMT`):**
   `https://bprd.mha.gov.in/uploads/pdf/COMPARISON%20SUMMARY%20BNS%20to%20IPC%20.pdf`
   Columns: `BNS Sections/Subsections | Subject | IPC Sections | Summary of comparison`.
2. **BNSS ↔ CrPC (39 pages, 674,648 bytes, `Last-Modified: Sat, 22 Jun 2024 08:25:42 GMT`):**
   `https://bprd.mha.gov.in/uploads/pdf/Comparison%20summary%20BNSS%20to%20CrPC.pdf`
   Columns: `BNSS Sections | Subject | CrPC Sections | Summary of Comparison`.
3. **BSA ↔ IEA (15 pages, 403,032 bytes, `Last-Modified: Sat, 22 Jun 2024 08:25:42 GMT`):**
   `https://bprd.mha.gov.in/uploads/pdf/Comparison%20Summary%20BSA%20to%20IEA.pdf`
   Columns: `BSA Section | IEA Section | Subject | Summary of comparision`.

Note on rejected alternative official hosts checked during validation (`2026-12-01`):
- `https://www.mha.gov.in/website-policies`: prohibits partial or full reproduction without prior permission (`"The contents of this website may not be reproduced partially or fully, without due permission from Ministry of Home Affairs, Govt. of India."`).
- `https://www.ncrb.mha.gov.in/en`: footer states `"All Rights Reserved ... राष्ट्रीय अपराध रिकॉर्ड ब्यूरो"`.
- `https://uppolice.gov.in/article/en/copyright-policy` and `delhipolice.gov.in`: permit personal download only, requiring approval for wider reproduction.
- `https://bprd.nic.in/`: expired TLS certificate (`certificate has expired`); replaced by `https://bprd.mha.gov.in/`.

## License findings (criterion 1)

Verified verbatim on `https://bprd.mha.gov.in/page/copyright_policy` (English session via `https://bprd.mha.gov.in/home/en`, `2026-12-01`):

> Material featured on this site may be reproduced free of charge in any format or media without requiring specific permission. This is subject to the material being reproduced accurately and not being used in a derogatory manner or in a misleading context. Where the material is being published or issued to others, the source must be prominently acknowledged. However, the permission to reproduce this material does not extend to any material on this site, which is explicitly identified as being the copyright of a third party. Authorisation to reproduce such material must be obtained from the copyright holders concerned.

All three PDFs are authored by CAPT Bhopal / BPR&D and contain no third-party copyright mark.

Criterion 1: **pass**.

## Duplication check (criterion 2)

Checked `2026-12-01`:
- Live `public-apis` README (`https://raw.githubusercontent.com/public-apis/public-apis/master/README.md`, 400,511 bytes): zero entries for IPC, BNS, BNSS, BSA, CrPC, IEA, or Indian criminal law crosswalks.
- GitHub repository search (`bns ipc api`, `bnss crpc`): no standalone free public REST API exists. Only raw JSON/CSV datasets (`Pranshu321/IndLegal`, `civictech-India/Indian-Law-Penal-Code-Json`, `raivivek/open-bns` BNS-only Act text) and monolithic apps (`Shashankcodelover/NyayaNode` with `license: null`, `TheGhostHacker-Ai/e-Nyayalaya`).
- Web search (`"IPC" "BNS" "API" "free" India criminal law section converter OR crosswalk`): surfaces HTML web converters (`getnyay.in`, `nyayguru.com`, `legaldeskai.in`, `lawandsections.com`) and paid/hosted marketplace scrapers, not a free, keyless, CORS-enabled public REST API.

Criterion 2: **pass**.

## Update cadence (criterion 3)

- The three Sanhitas (BNS, BNSS, BSA 2023) took effect `2024-07-01`; all three BPR&D Comparison Summary PDFs report `Last-Modified: Sat, 22 Jun 2024 08:25:42 GMT`.
- Amendments to substantive/procedural criminal codes occur via rare parliamentary legislation. A monthly GitHub Actions `HEAD`/hash check (`0 6 1 * *`) or static committed JSON with `HEAD` re-check fits the statutory cadence cleanly.

Criterion 3: **pass**.

## Scope sketch (criterion 4)

Value over raw file: parses 93 multi-column PDF pages across all three law pairs into clean, queryable bidirectional crosswalk records, handling 1-to-many splits (e.g. `IPC 1` / `IPC 2..5` → `BNS 1(1)..1(6)`), many-to-1 consolidations (`IEA 24, 28, 29` → `BSA 22` provisos), `New` provisions, `No change` vs substantive modification notes, and keyword search.

Endpoints (`/v1`, `CONVENTIONS.md` envelope, committed JSON + Express 5 + React 18 Vite 5 SSG portal):
- `GET /` — 200 API info / health summary
- `GET /health` — health check
- `GET /v1/codes` — lists all 6 codes (`ipc`, `bns`, `crpc`, `bnss`, `iea`, `bsa`) with act names, effective dates, and mapped row counts
- `GET /v1/crosswalk` — bidirectional query (`?from=ipc&section=420` or `?to=bns&section=318` or `?pair=ipc-bns&change=modified&q=...&limit=...&offset=...`)
- `GET /v1/crosswalk/:pair` — list/search mappings for a specific law pair (`ipc-bns`, `crpc-bnss`, `iea-bsa`)
- `GET /v1/lookup/:code/:section` — direct single-section bidirectional lookup across old/new codes (accepts section/sub-section formats like `302`, `420`, `2(1)(a)`, `103`)
- `GET /v1/meta` — source PDF URLs, `Last-Modified` timestamps, attribution, and dataset counts

Volume: ~1,100–1,400 normalized crosswalk rows across all 3 pairs — fast in-memory indexed committed JSON (~0.5–1.5 MB), zero external database needed.

Criterion 4: **pass**.

## Awesome-list fit (criterion 5)

Keyless, HTTPS, CORS `*`, root route `/` returns 200, zero authentication required on either BPR&D PDF ingestion or public API endpoints.

Criterion 5: **pass**.

## Scorecard

| # | Criterion | Result |
|---|---|---|
| 1 | Source and redistribution | **pass** — BPR&D (`bprd.mha.gov.in/page/copyright_policy`) permits free reproduction in any format without prior permission, subject to attribution |
| 2 | Not already well-served | **pass** — no free, keyless, CORS-enabled criminal law crosswalk REST API in `public-apis`, GitHub, or web search |
| 3 | Sane update cadence | **pass** — static/rare-amendment statutory dataset (`Last-Modified: 22 Jun 2024`), monthly `HEAD`/hash check |
| 4 | Buildable v1 scope | **pass** — 93 PDF pages across 3 law pairs, committed JSON + 5 `/v1/*` endpoints |
| 5 | Awesome-list fit | **pass** — keyless, CORS `*`, HTTPS, root route 200 |

## Verdict: go
