# Decisions Log

Decisions for `india-criminal-law-crosswalk-api`. Written before the code that follows them.

## 2026-12-01 — Scaffold & Hub Conventions

- **Project location:** `E:\OSC\api-projects\projects\india-criminal-law-crosswalk-api\` (slug `india-criminal-law-crosswalk`), standalone git repo on `main`, matching sibling repos (`india-nic-2025-api`, `india-nppa-api`, `india-census-2011-api`, `india-protected-areas-api`, `rto-directory-api`).
- **Tech stack:** Node.js >=22 + Express 5 (`"type": "module"`), `cors`, `express-rate-limit`, React 18 + Vite 5 + `react-router-dom@^6.28.0` per `CONVENTIONS.md` and `SEO-AND-INDEXING-GUIDE.md`.
- **Code & Data Licence:** MIT (`LICENSE`, 2026 `shrinivas-sn`) for code; data sourced exclusively from BPR&D (`https://bprd.mha.gov.in/uploads/pdf/...`) under `https://bprd.mha.gov.in/page/copyright_policy` (free reproduction in any format or media without prior permission, provided accurate reproduction and prominent source attribution).
