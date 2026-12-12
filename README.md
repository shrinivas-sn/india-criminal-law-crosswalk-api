# India Criminal Law Section Crosswalk API

Free, keyless REST API providing a bidirectional section crosswalk across India's 2023 criminal law overhaul:

- **IPC 1860 ↔ BNS 2023** (`533` mapped entries across `358` BNS sections)
- **CrPC 1973 ↔ BNSS 2023** (`558` mapped entries across `531` BNSS sections)
- **IEA 1872 ↔ BSA 2023** (`193` mapped entries across `170` BSA sections)

All `1,284` mappings are extracted from the three official **Correspondence Table & Comparison Summary** PDFs published by the **Bureau of Police Research and Development (BPR&D) / Central Academy for Police Training (CAPT) Bhopal**, Ministry of Home Affairs, Government of India (`https://bprd.mha.gov.in/page/new_criminal_laws`).

## Endpoints

- `GET /` & `GET /health` — API overview, coverage counts, and rate-limit metadata
- `GET /v1/codes` — Metadata for all 6 codes (`ipc`, `bns`, `crpc`, `bnss`, `iea`, `bsa`) and 3 pairs
- `GET /v1/lookup/:code/:section` — Direct bidirectional lookup (e.g. `/v1/lookup/ipc/420`, `/v1/lookup/bns/103`, `/v1/lookup/crpc/438`, `/v1/lookup/iea/65B`)
- `GET /v1/crosswalk` — Filter/search by `pair`, `from`, `to`, `section`, `change`, `q`, `limit`, `offset`
- `GET /v1/crosswalk/:pair` — Pair-scoped list/search (`ipc-bns`, `crpc-bnss`, `iea-bsa`)
- `GET /v1/meta` — Source PDF URLs, SHA-256 checksums, `Last-Modified` dates, and attribution

All `/v1/*` routes return `{ success, data, meta }` (or `{ success: false, error: { code, message } }`), enable CORS (`*`), and enforce `100 requests / 15 minutes / IP`.

## Local Development & Verification

```bash
npm install
npm --prefix frontend install
npm run ingest   # downloads BPR&D PDFs and regenerates data/crosswalk.json + data/meta.json
npm run verify   # runs ingest/backend tests, frontend SSR tests, Vite+SSG build, dist tests, and SEO audit
npm start        # starts Express server serving frontend/dist + /v1/*
```

## Licence

Code: MIT (see [LICENSE](LICENSE)).
Data: BPR&D Copyright Policy (`bprd.mha.gov.in/page/copyright_policy`): free reproduction in any format or media without requiring specific permission, subject to accurate reproduction and prominent source acknowledgement.
Attribution: Bureau of Police Research and Development (BPR&D) / Central Academy for Police Training (CAPT) Bhopal, Ministry of Home Affairs, Government of India (`bprd.mha.gov.in`).

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://india-criminal-law-crosswalk-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [23 more on the About page](https://india-criminal-law-crosswalk-api.vercel.app/about#more-apis).
<!-- identity:end -->
