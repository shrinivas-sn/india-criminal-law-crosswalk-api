const PAIR_METADATA = {
  "ipc-bns": { old_code: "ipc", new_code: "bns", old_name: "Indian Penal Code, 1860", new_name: "Bharatiya Nyaya Sanhita, 2023" },
  "crpc-bnss": { old_code: "crpc", new_code: "bnss", old_name: "Code of Criminal Procedure, 1973", new_name: "Bharatiya Nagarik Suraksha Sanhita, 2023" },
  "iea-bsa": { old_code: "iea", new_code: "bsa", old_name: "Indian Evidence Act, 1872", new_name: "Bharatiya Sakshya Adhiniyam, 2023" },
};

const NON_REF_TOKENS = new Set(["", "-", "—", "–", "new", "deleted", "omitted", "nil", "none", "repealed", "n/a", "na"]);

export function extractSectionRefs(rawText) {
  if (!rawText) return [];
  const cleaned = String(rawText).replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  if (NON_REF_TOKENS.has(cleaned.toLowerCase())) return [];

  // Strip leading act labels like "IEA 3" or "IPC" or "Section(s)"
  const stripped = cleaned
    .replace(/\b(?:IPC|BNS|CrPC|BNSS|IEA|BSA)\b/gi, " ")
    .replace(/\b(?:First|Second|Third|Fourth|Fifth)\s+proviso\s+to\s+sections?\b/gi, " ")
    .replace(/\b(?:proviso|explanation|illustration)\s+to\s+sections?\b/gi, " ")
    .replace(/\bsections?\b/gi, " ");

  // Expand integer ranges like "230 to 232" before token extraction
  const expanded = stripped.replace(/\b(\d+)\s+to\s+(\d+)\b/gi, (full, a, b) => {
    const start = Number(a);
    const end = Number(b);
    if (Number.isInteger(start) && Number.isInteger(end) && end > start && end - start <= 50) {
      return Array.from({ length: end - start + 1 }, (_, i) => String(start + i)).join(", ");
    }
    return full;
  });

  // Match section numbers like 103, 103(1), 2(1)(a), 29A, 304B, 124-A, 376DA
  const matches = expanded.match(/\b\d+[A-Za-z]{0,2}(?:\s*\([A-Za-z0-9]+\))*/g) || [];
  const refs = [];
  const seen = new Set();
  for (const m of matches) {
    const compact = m.replace(/\s+/g, "");
    if (!seen.has(compact)) {
      seen.add(compact);
      refs.push(compact);
    }
  }
  return refs;
}

export function toBaseSections(refs) {
  const bases = [];
  const seen = new Set();
  for (const ref of refs) {
    const m = /^(\d+[A-Za-z]{0,2})/.exec(ref);
    if (m && !seen.has(m[1])) {
      seen.add(m[1]);
      bases.push(m[1]);
    }
  }
  return bases;
}

export function classifyChangeType({ oldSection, newSection, summary }) {
  const oldNorm = (oldSection || "").trim().toLowerCase();
  const newNorm = (newSection || "").trim().toLowerCase();
  const sumNorm = (summary || "").trim().toLowerCase();

  if (newNorm === "deleted" || newNorm === "omitted" || newNorm === "repealed" || /\b(deleted|omitted)\b/.test(newNorm)) {
    return "deleted";
  }
  if (oldNorm === "new" || oldNorm === "-" || oldNorm === "" || /\bnewly added\b|^new addition\b/.test(sumNorm)) {
    const oldRefs = extractSectionRefs(oldSection);
    if (oldRefs.length === 0) return "new";
  }
  if (/\bbifurcat|\bsplit(?:s|ted)?\b|\bdivided into\b/.test(sumNorm)) {
    return "split";
  }
  const oldRefs = extractSectionRefs(oldSection);
  const newRefs = extractSectionRefs(newSection);
  if (oldRefs.length > 1 || /\bcombined\b|\bmerged\b|\bincluded as provisos?\b|\bincluded as a? sub-?section/.test(sumNorm)) {
    return oldRefs.length > 1 ? "merged" : "modified";
  }
  if (
    sumNorm === "no change." ||
    sumNorm === "no change" ||
    sumNorm === "ditto." ||
    sumNorm === "ditto" ||
    /^ditto\.\s*\(no change\.?\)$/i.test(sumNorm)
  ) {
    return "unchanged";
  }
  if (newRefs.length > 1) {
    return "split";
  }
  return "modified";
}

export function normalizeRecord({ index, pair, newSection, oldSection, subject, summary, page }) {
  const pairMeta = PAIR_METADATA[pair];
  if (!pairMeta) {
    throw new Error(`Unknown pair: ${pair}`);
  }
  const cleanNew = String(newSection || "").replace(/\s+/g, " ").trim();
  const cleanOld = String(oldSection || "").replace(/\s+/g, " ").trim();
  const cleanSubject = String(subject || "").replace(/\s+/g, " ").trim();
  const cleanSummary = String(summary || "").replace(/\s+/g, " ").trim();

  const newRefs = extractSectionRefs(cleanNew);
  const oldRefs = extractSectionRefs(cleanOld);

  return {
    id: `${pair}-${String(index).padStart(4, "0")}`,
    pair,
    old_code: pairMeta.old_code,
    new_code: pairMeta.new_code,
    old_section: cleanOld || "-",
    new_section: cleanNew || "-",
    old_section_refs: oldRefs,
    new_section_refs: newRefs,
    old_base_sections: toBaseSections(oldRefs),
    new_base_sections: toBaseSections(newRefs),
    subject: cleanSubject,
    summary: cleanSummary,
    change_type: classifyChangeType({ oldSection: cleanOld, newSection: cleanNew, summary: cleanSummary }),
    page: Number(page) || 1,
  };
}

export function validateDataset(records) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("Dataset cannot be empty");
  }
  const byPair = new Map();
  for (const r of records) {
    byPair.set(r.pair, (byPair.get(r.pair) || 0) + 1);
  }
  for (const pair of Object.keys(PAIR_METADATA)) {
    if (!byPair.get(pair)) {
      throw new Error(`Missing records for pair: ${pair}`);
    }
  }
  const hasLookup = (code, base) =>
    records.some(
      (r) =>
        (r.old_code === code && r.old_base_sections.includes(base)) ||
        (r.new_code === code && r.new_base_sections.includes(base))
    );

  const landmarks = [
    ["ipc", "302"],
    ["bns", "103"],
    ["ipc", "420"],
    ["bns", "318"],
    ["crpc", "438"],
    ["bnss", "482"],
    ["iea", "24"],
    ["bsa", "22"],
  ];
  for (const [code, sec] of landmarks) {
    if (!hasLookup(code, sec)) {
      throw new Error(`Missing landmark section ${code.toUpperCase()} ${sec}`);
    }
  }

  const expectedMax = { "ipc-bns": 358, "crpc-bnss": 531, "iea-bsa": 170 };
  for (const [pair, maxSec] of Object.entries(expectedMax)) {
    const seen = new Set();
    for (const r of records) {
      if (r.pair !== pair) continue;
      for (const b of r.new_base_sections) {
        const m = /^(\d+)/.exec(b);
        if (m) seen.add(Number(m[1]));
      }
    }
    for (let s = 1; s <= maxSec; s++) {
      if (!seen.has(s)) {
        throw new Error(`Missing ${pair} new section ${s}`);
      }
    }
  }
  return true;
}

export { PAIR_METADATA };
