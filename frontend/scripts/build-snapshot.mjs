import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CrosswalkService } from '../../backend/src/crosswalk-service.js';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(frontendDir, 'src', 'generated', 'snapshot.json');

const service = new CrosswalkService();
const codesInfo = service.listCodes();

const changeCounts = {};
for (const r of service.records) {
  changeCounts[r.change_type] = (changeCounts[r.change_type] || 0) + 1;
}

const featuredQueries = [
  ['ipc', '302'],
  ['ipc', '420'],
  ['ipc', '375'],
  ['ipc', '498A'],
  ['bns', '152'],
  ['crpc', '438'],
  ['crpc', '154'],
  ['crpc', '482'],
  ['iea', '24'],
  ['iea', '65B'],
];

const featuredMappings = [];
const seenIds = new Set();
for (const [code, sec] of featuredQueries) {
  const res = service.lookup(code, sec);
  for (const m of res.mappings) {
    if (!seenIds.has(m.id)) {
      seenIds.add(m.id);
      featuredMappings.push(m);
    }
  }
}

for (const r of service.records) {
  if (featuredMappings.length >= 24) break;
  if (!seenIds.has(r.id)) {
    seenIds.add(r.id);
    featuredMappings.push(r);
  }
}

const snapshot = {
  meta: service.provenance(),
  codes: codesInfo.codes,
  pairs: codesInfo.pairs,
  change_counts: changeCounts,
  featured_mappings: featuredMappings,
  initial_list: service.queryCrosswalk({ limit: 25, offset: 0 }).items,
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(
  `[snapshot] Wrote ${featuredMappings.length} featured mappings, ${codesInfo.codes.length} codes, ${service.records.length} total mappings.`,
);
