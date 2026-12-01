import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_DATA_DIR = fileURLToPath(new URL("../../data", import.meta.url));

export const VALID_PAIRS = ["ipc-bns", "crpc-bnss", "iea-bsa"];
export const VALID_CODES = ["ipc", "bns", "crpc", "bnss", "iea", "bsa"];
export const VALID_CHANGE_TYPES = ["unchanged", "modified", "new", "merged", "split", "deleted"];

export const NOT_PROVIDED = [
  "Full statutory bare-act text of every section (only section headings, cross-references, and BPR&D comparison summaries are served)",
  "Standalone list of repealed IPC/CrPC/IEA sections without a counterpart in BNS/BNSS/BSA (e.g. IPC 124A, 309, 377, 497), as BPR&D tables index from BNS/BNSS/BSA back to the prior codes",
  "Judicial case law, sentencing calculators, state police notifications, or FIR legal advice",
];

const CODE_DETAILS = [
  { code: "bns", name: "Bharatiya Nyaya Sanhita, 2023", short_name: "BNS 2023", era: "new", enacted_year: 2023, effective_date: "2024-07-01", pair: "ipc-bns", counterpart: "ipc", total_sections: 358 },
  { code: "ipc", name: "Indian Penal Code, 1860", short_name: "IPC 1860", era: "repealed", enacted_year: 1860, effective_date: "1862-01-01", repealed_on: "2024-07-01", pair: "ipc-bns", counterpart: "bns", total_sections: 511 },
  { code: "bnss", name: "Bharatiya Nagarik Suraksha Sanhita, 2023", short_name: "BNSS 2023", era: "new", enacted_year: 2023, effective_date: "2024-07-01", pair: "crpc-bnss", counterpart: "crpc", total_sections: 531 },
  { code: "crpc", name: "Code of Criminal Procedure, 1973", short_name: "CrPC 1973", era: "repealed", enacted_year: 1973, effective_date: "1974-04-01", repealed_on: "2024-07-01", pair: "crpc-bnss", counterpart: "bnss", total_sections: 484 },
  { code: "bsa", name: "Bharatiya Sakshya Adhiniyam, 2023", short_name: "BSA 2023", era: "new", enacted_year: 2023, effective_date: "2024-07-01", pair: "iea-bsa", counterpart: "iea", total_sections: 170 },
  { code: "iea", name: "Indian Evidence Act, 1872", short_name: "IEA 1872", era: "repealed", enacted_year: 1872, effective_date: "1872-09-01", repealed_on: "2024-07-01", pair: "iea-bsa", counterpart: "bsa", total_sections: 167 },
];

const PAIR_DETAILS = [
  { pair: "ipc-bns", old_code: "ipc", new_code: "bns", label: "IPC 1860 ↔ BNS 2023" },
  { pair: "crpc-bnss", old_code: "crpc", new_code: "bnss", label: "CrPC 1973 ↔ BNSS 2023" },
  { pair: "iea-bsa", old_code: "iea", new_code: "bsa", label: "IEA 1872 ↔ BSA 2023" },
];

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function singleParam(value, name) {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) {
    throw new ApiError(400, "INVALID_PARAM", `Query parameter '${name}' must be provided at most once.`);
  }
  return String(value).trim();
}

function parseIntParam(raw, name, { min, max, defaultValue }) {
  const str = singleParam(raw, name);
  if (str === undefined || str === "") return defaultValue;
  if (!/^-?\d+$/.test(str)) {
    throw new ApiError(400, "INVALID_PARAM", `Query parameter '${name}' must be an integer between ${min} and ${max}.`);
  }
  const n = Number(str);
  if (n < min || n > max) {
    throw new ApiError(400, "INVALID_PARAM", `Query parameter '${name}' must be between ${min} and ${max}.`);
  }
  return n;
}

function normalizeSectionToken(raw) {
  return String(raw || "")
    .replace(/\s+/g, "")
    .replace(/^section/i, "")
    .trim()
    .toUpperCase();
}

export class CrosswalkService {
  constructor({ dataDir = DEFAULT_DATA_DIR } = {}) {
    this.dataDir = dataDir;
    this.records = JSON.parse(fs.readFileSync(path.join(dataDir, "crosswalk.json"), "utf8"));
    this.meta = JSON.parse(fs.readFileSync(path.join(dataDir, "meta.json"), "utf8"));
    this.codeMap = new Map(CODE_DETAILS.map((c) => [c.code, c]));
    this.pairMap = new Map(PAIR_DETAILS.map((p) => [p.pair, p]));
  }

  coverage() {
    return {
      total_mappings: this.records.length,
      counts_by_pair: this.meta.counts_by_pair,
      codes: VALID_CODES.length,
      pairs: VALID_PAIRS.length,
    };
  }

  listCodes() {
    return {
      codes: CODE_DETAILS.map((c) => ({
        ...c,
        mapped_rows: this.meta.counts_by_pair[c.pair] || 0,
      })),
      pairs: PAIR_DETAILS.map((p) => ({
        ...p,
        mapped_rows: this.meta.counts_by_pair[p.pair] || 0,
      })),
    };
  }

  provenance() {
    return {
      ...this.meta,
      not_provided: NOT_PROVIDED,
      valid_codes: VALID_CODES,
      valid_pairs: VALID_PAIRS,
      valid_change_types: VALID_CHANGE_TYPES,
    };
  }

  matchesSection(record, code, token) {
    const isOld = record.old_code === code;
    const refs = isOld ? record.old_section_refs : record.new_section_refs;
    const bases = isOld ? record.old_base_sections : record.new_base_sections;
    const upperRefs = refs.map((r) => r.toUpperCase());
    const upperBases = bases.map((b) => b.toUpperCase());
    if (upperRefs.includes(token) || upperBases.includes(token)) return true;
    const basePart = token.replace(/\(.*$/, "");
    return basePart !== token && (upperRefs.includes(basePart) || upperBases.includes(basePart));
  }

  lookup(rawCode, rawSection) {
    const code = String(rawCode || "").trim().toLowerCase();
    if (!this.codeMap.has(code)) {
      throw new ApiError(
        404,
        "INVALID_CODE",
        `Unknown criminal code '${rawCode}'. Valid codes: ${VALID_CODES.join(", ")}.`,
      );
    }
    const token = normalizeSectionToken(rawSection);
    if (!token || !/^\d+[A-Z]{0,2}(?:\([A-Z0-9]+\))*$/.test(token)) {
      throw new ApiError(
        400,
        "INVALID_PARAM",
        "Section identifier must look like '302', '498A', '103(1)', or '2(1)(a)'.",
      );
    }

    const info = this.codeMap.get(code);
    const pairRecords = this.records.filter((r) => r.pair === info.pair);

    const exact = pairRecords.filter((r) => {
      const refs = r.old_code === code ? r.old_section_refs : r.new_section_refs;
      return refs.some((x) => x.toUpperCase() === token);
    });
    const byBase = exact.length
      ? exact
      : pairRecords.filter((r) => this.matchesSection(r, code, token));

    if (byBase.length === 0) {
      throw new ApiError(
        404,
        "SECTION_NOT_FOUND",
        `No crosswalk mapping found for ${code.toUpperCase()} section '${rawSection}' in the BPR&D ${info.pair} comparison table.`,
      );
    }

    return {
      code,
      code_name: info.name,
      section: String(rawSection).trim(),
      normalized_section: token,
      pair: info.pair,
      counterpart_code: info.counterpart,
      counterpart_name: this.codeMap.get(info.counterpart).name,
      mappings: byBase,
    };
  }

  queryCrosswalk(query = {}, fixedPair = null) {
    const pairRaw = fixedPair ?? singleParam(query.pair, "pair")?.toLowerCase();
    const fromRaw = singleParam(query.from, "from")?.toLowerCase();
    const toRaw = singleParam(query.to, "to")?.toLowerCase();
    const changeRaw = singleParam(query.change, "change")?.toLowerCase();
    const sectionRaw = singleParam(query.section, "section");
    const qRaw = singleParam(query.q, "q");
    if (qRaw && qRaw.length > 200) {
      throw new ApiError(400, "INVALID_PARAM", "Query parameter 'q' must be 200 characters or fewer.");
    }
    const limit = parseIntParam(query.limit, "limit", { min: 1, max: 100, defaultValue: 25 });
    const offset = parseIntParam(query.offset, "offset", { min: 0, max: 10000, defaultValue: 0 });

    if (pairRaw && !this.pairMap.has(pairRaw)) {
      throw new ApiError(
        404,
        "INVALID_PAIR",
        `Unknown law pair '${pairRaw}'. Valid pairs: ${VALID_PAIRS.join(", ")}.`,
      );
    }
    if (fromRaw && !this.codeMap.has(fromRaw)) {
      throw new ApiError(
        404,
        "INVALID_CODE",
        `Unknown 'from' code '${fromRaw}'. Valid codes: ${VALID_CODES.join(", ")}.`,
      );
    }
    if (toRaw && !this.codeMap.has(toRaw)) {
      throw new ApiError(
        404,
        "INVALID_CODE",
        `Unknown 'to' code '${toRaw}'. Valid codes: ${VALID_CODES.join(", ")}.`,
      );
    }
    if (changeRaw && !VALID_CHANGE_TYPES.includes(changeRaw)) {
      throw new ApiError(
        404,
        "INVALID_CHANGE_TYPE",
        `Unknown change_type '${changeRaw}'. Valid change types: ${VALID_CHANGE_TYPES.join(", ")}.`,
      );
    }

    let resolvedPair = pairRaw || null;
    if (fromRaw) {
      const fromPair = this.codeMap.get(fromRaw).pair;
      if (resolvedPair && resolvedPair !== fromPair) {
        throw new ApiError(400, "INVALID_PARAM", `Code '${fromRaw}' belongs to pair '${fromPair}', not '${resolvedPair}'.`);
      }
      resolvedPair = fromPair;
    }
    if (toRaw) {
      const toPair = this.codeMap.get(toRaw).pair;
      if (resolvedPair && resolvedPair !== toPair) {
        throw new ApiError(400, "INVALID_PARAM", `Code '${toRaw}' belongs to pair '${toPair}', not '${resolvedPair}'.`);
      }
      resolvedPair = toPair;
    }
    if (fromRaw && toRaw && fromRaw === toRaw) {
      throw new ApiError(400, "INVALID_PARAM", `'from' and 'to' cannot be the same code ('${fromRaw}').`);
    }

    let sectionToken = null;
    if (sectionRaw) {
      sectionToken = normalizeSectionToken(sectionRaw);
      if (!sectionToken) {
        throw new ApiError(400, "INVALID_PARAM", "Query parameter 'section' cannot be empty.");
      }
    }

    const qLower = qRaw ? qRaw.toLowerCase() : null;

    const matched = this.records.filter((r) => {
      if (resolvedPair && r.pair !== resolvedPair) return false;
      if (changeRaw && r.change_type !== changeRaw) return false;
      if (sectionToken) {
        const targetCode = fromRaw || (toRaw ? this.codeMap.get(toRaw).counterpart : null);
        if (targetCode) {
          if (!this.matchesSection(r, targetCode, sectionToken)) return false;
        } else {
          const hitOld = this.matchesSection(r, r.old_code, sectionToken);
          const hitNew = this.matchesSection(r, r.new_code, sectionToken);
          if (!hitOld && !hitNew) return false;
        }
      }
      if (qLower) {
        const hay = `${r.old_section} ${r.new_section} ${r.subject} ${r.summary}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    const items = matched.slice(offset, offset + limit);
    return {
      items,
      total_matched: matched.length,
      filters: {
        ...(resolvedPair ? { pair: resolvedPair } : {}),
        ...(fromRaw ? { from: fromRaw } : {}),
        ...(toRaw ? { to: toRaw } : {}),
        ...(changeRaw ? { change: changeRaw } : {}),
        ...(sectionRaw ? { section: sectionRaw } : {}),
        ...(qRaw ? { q: qRaw } : {}),
        limit,
        offset,
      },
    };
  }
}
