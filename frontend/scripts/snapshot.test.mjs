import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const snapPath = path.join(projectDir, 'src', 'generated', 'snapshot.json');

test('snapshot.json includes all 6 codes, 3 pairs, and featured mappings', () => {
  assert.ok(fs.existsSync(snapPath), 'snapshot.json missing');
  const snap = JSON.parse(fs.readFileSync(snapPath, 'utf8'));
  assert.equal(snap.codes.length, 6);
  assert.equal(snap.pairs.length, 3);
  assert.equal(snap.meta.total_mappings, 1284);
  assert.ok(snap.featured_mappings.length >= 10);
});
