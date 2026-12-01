import test from "node:test";
import assert from "node:assert/strict";
import {
  extractSectionRefs,
  classifyChangeType,
  normalizeRecord,
  validateDataset,
} from "../lib/normalize.js";

test("extractSectionRefs parses simple, subsection, compound, and proviso references", () => {
  assert.deepEqual(extractSectionRefs("420"), ["420"]);
  assert.deepEqual(extractSectionRefs("29 and 29A"), ["29", "29A"]);
  assert.deepEqual(extractSectionRefs("2(1)(a)"), ["2(1)(a)"]);
  assert.deepEqual(extractSectionRefs("318(4)"), ["318(4)"]);
  assert.deepEqual(extractSectionRefs("First proviso to section 22"), ["22"]);
  assert.deepEqual(extractSectionRefs("Section 24, 28 & 29"), ["24", "28", "29"]);
  assert.deepEqual(extractSectionRefs("230 to 232, 255, 489A"), ["230", "231", "232", "255", "489A"]);
  assert.deepEqual(extractSectionRefs("New"), []);
  assert.deepEqual(extractSectionRefs("-"), []);
  assert.deepEqual(extractSectionRefs("Deleted"), []);
});

test("classifyChangeType classifies unchanged, new, deleted, merged, split, and modified", () => {
  assert.equal(classifyChangeType({ oldSection: "47", newSection: "2(2)", summary: "No change." }), "unchanged");
  assert.equal(classifyChangeType({ oldSection: "New", newSection: "2(3)", summary: "This is a new addition." }), "new");
  assert.equal(classifyChangeType({ oldSection: "-", newSection: "2(1)(a)", summary: "New definition." }), "new");
  assert.equal(classifyChangeType({ oldSection: "309", newSection: "Deleted", summary: "Omitted." }), "deleted");
  assert.equal(classifyChangeType({ oldSection: "29 and 29A", newSection: "2(6)", summary: "Combined." }), "merged");
  assert.equal(classifyChangeType({ oldSection: "33", newSection: "2(1)", summary: "Bifurcated into 2(1) and 2(25)." }), "split");
  assert.equal(classifyChangeType({ oldSection: "20", newSection: "2(5)", summary: "Excludes the illustration." }), "modified");
});

test("normalizeRecord builds canonical crosswalk entry with base and full section refs", () => {
  const row = normalizeRecord({
    index: 1,
    pair: "ipc-bns",
    newSection: "103(1)",
    oldSection: "302",
    subject: "Punishment for murder.",
    summary: "No change in substance.",
    page: 12,
  });
  assert.equal(row.id, "ipc-bns-0001");
  assert.equal(row.pair, "ipc-bns");
  assert.equal(row.old_code, "ipc");
  assert.equal(row.new_code, "bns");
  assert.deepEqual(row.old_section_refs, ["302"]);
  assert.deepEqual(row.new_section_refs, ["103(1)"]);
  assert.deepEqual(row.old_base_sections, ["302"]);
  assert.deepEqual(row.new_base_sections, ["103"]);
  assert.equal(row.change_type, "modified");
});

test("validateDataset rejects missing pairs or missing landmark sections", () => {
  assert.throws(() => validateDataset([]), /empty/i);
});
