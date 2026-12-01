import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizeRecord, validateDataset } from "./lib/normalize.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const RAW_DIR = path.join(PROJECT_ROOT, "data", "raw");
const DATA_DIR = path.join(PROJECT_ROOT, "data");

export const SOURCES = [
  {
    pair: "ipc-bns",
    filename: "bns-to-ipc-comparison.pdf",
    title: "Correspondence Table and Comparison Summary of BNS 2023 to IPC 1860",
    url: "https://bprd.mha.gov.in/uploads/pdf/COMPARISON%20SUMMARY%20BNS%20to%20IPC%20.pdf",
  },
  {
    pair: "crpc-bnss",
    filename: "bnss-to-crpc-comparison.pdf",
    title: "Correspondence Table and Comparison Summary of BNSS 2023 and CrPC 1973",
    url: "https://bprd.mha.gov.in/uploads/pdf/Comparison%20summary%20BNSS%20to%20CrPC.pdf",
  },
  {
    pair: "iea-bsa",
    filename: "bsa-to-iea-comparison.pdf",
    title: "Correspondence Table and Comparison Summary of BSA 2023 and IEA 1872",
    url: "https://bprd.mha.gov.in/uploads/pdf/Comparison%20Summary%20BSA%20to%20IEA.pdf",
  },
];

async function downloadSource(source, destPath) {
  const res = await fetch(source.url, {
    headers: { "User-Agent": "india-criminal-law-crosswalk-ingest/1.0" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${source.url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
  return {
    bytes: buf.length,
    last_modified: res.headers.get("last-modified") || null,
    etag: res.headers.get("etag") || null,
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
  };
}

function fileInfo(filePath) {
  const buf = fs.readFileSync(filePath);
  return {
    bytes: buf.length,
    last_modified: null,
    etag: null,
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
  };
}

export async function runIngest({ fromRaw = false } = {}) {
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const manifestInput = {};
  const sourceRecords = [];

  for (const src of SOURCES) {
    const dest = path.join(RAW_DIR, src.filename);
    let info;
    if (fromRaw && fs.existsSync(dest)) {
      info = fileInfo(dest);
    } else {
      info = await downloadSource(src, dest);
    }
    manifestInput[src.pair] = dest;
    sourceRecords.push({
      pair: src.pair,
      title: src.title,
      url: src.url,
      bytes: info.bytes,
      sha256: info.sha256,
      last_modified: info.last_modified,
    });
  }

  const manifestTmp = path.join(RAW_DIR, "parse-manifest.json");
  fs.writeFileSync(manifestTmp, JSON.stringify(manifestInput, null, 2));

  const pythonScript = path.join(__dirname, "parse_pdfs.py");
  const rawOutput = execFileSync("python", [pythonScript, manifestTmp], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const parsedByPair = JSON.parse(rawOutput);

  const records = [];
  const countsByPair = {};
  for (const src of SOURCES) {
    const rawRows = parsedByPair[src.pair] || [];
    let idx = 1;
    let lastSummary = "";
    for (const r of rawRows) {
      let summary = (r.summary || "").trim();
      if (/^ditto\.?$/i.test(summary) && lastSummary) {
        summary = `Ditto. (${lastSummary})`;
      } else if (summary) {
        lastSummary = summary;
      }
      const norm = normalizeRecord({
        index: idx++,
        pair: src.pair,
        newSection: r.new_section,
        oldSection: r.old_section,
        subject: r.subject,
        summary,
        page: r.page,
      });
      records.push(norm);
    }
    countsByPair[src.pair] = rawRows.length;
  }

  validateDataset(records);

  const meta = {
    dataset: "India Criminal Law Section Crosswalk (IPC↔BNS, CrPC↔BNSS, IEA↔BSA)",
    latest_fetched_at: new Date().toISOString(),
    effective_date: "2024-07-01",
    total_mappings: records.length,
    counts_by_pair: countsByPair,
    attribution:
      "Bureau of Police Research and Development (BPR&D) / Central Academy for Police Training (CAPT) Bhopal, Ministry of Home Affairs, Government of India (bprd.mha.gov.in)",
    license:
      "BPR&D Copyright Policy (bprd.mha.gov.in/page/copyright_policy): free reproduction in any format or media without requiring specific permission, subject to accurate reproduction and prominent source acknowledgement.",
    sources: sourceRecords,
  };

  fs.writeFileSync(path.join(DATA_DIR, "crosswalk.json"), JSON.stringify(records, null, 2));
  fs.writeFileSync(path.join(DATA_DIR, "meta.json"), JSON.stringify(meta, null, 2));

  return { records, meta };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const fromRaw = process.argv.includes("--from-raw");
  runIngest({ fromRaw })
    .then(({ meta }) => {
      console.log(`Ingested ${meta.total_mappings} mappings:`, meta.counts_by_pair);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
