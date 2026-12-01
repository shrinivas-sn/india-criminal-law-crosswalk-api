import test from "node:test";
import assert from "node:assert/strict";
import { CrosswalkService } from "../src/crosswalk-service.js";

const service = new CrosswalkService();

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBNS.html
// Quote: "103. Punishment for murder. (Change) <==> 302. Punishment for murder."
test("known truth: IPC 302 maps to BNS 103 (Punishment for murder)", () => {
  const res = service.lookup("ipc", "302");
  assert.ok(res.mappings.some((m) => m.new_base_sections.includes("103") && /murder/i.test(m.subject)));
});

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBNS.html
// Quote: "318 (4) <==> 420. Cheating and dishonestly inducing delivery of property."
test("known truth: IPC 420 maps to BNS 318(4) (Cheating)", () => {
  const res = service.lookup("ipc", "420");
  assert.ok(res.mappings.some((m) => m.new_section_refs.includes("318(4)") && /cheating/i.test(m.subject)));
});

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBNS.html
// Quote: "85. Husband or relative of husband of a woman subjecting her to cruelty. <==> 498A. Husband or relative of husband of a woman subjecting her to cruelty."
test("known truth: IPC 498A maps to BNS 85", () => {
  const res = service.lookup("ipc", "498A");
  assert.ok(res.mappings.some((m) => m.new_base_sections.includes("85")));
});

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBNS.html
// Quote: "152. Acts endangering sovereignty, unity and integrity of India. <==> New Section"
test("known truth: BNS 152 is a newly added section", () => {
  const res = service.lookup("bns", "152");
  assert.ok(res.mappings.some((m) => m.change_type === "new" && m.old_section_refs.length === 0));
});

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBNSS.html
// Quote: "482. Direction for grant of bail to person apprehending arrest. (Change) <==> 438. Direction for grant of bail to person apprehending arrest."
test("known truth: CrPC 438 maps to BNSS 482 (Anticipatory bail)", () => {
  const res = service.lookup("crpc", "438");
  assert.ok(res.mappings.some((m) => m.new_base_sections.includes("482") && /bail/i.test(m.subject)));
});

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBSA.html
// Quote: "63. Admissibility of electronic records. (Change) <==> 65B. Admissibility of electronic records."
test("known truth: IEA 65B maps to BSA 63 (Admissibility of electronic records)", () => {
  const res = service.lookup("iea", "65B");
  assert.ok(res.mappings.some((m) => m.new_base_sections.includes("63") && /electronic/i.test(m.subject)));
});

// Source: https://www.ncrb.mha.gov.in/uploads/SankalanPortal/SectionTableBSA.html
// Quote: "22. Proviso 1 <==> 28. Confession made after removal of impression caused by inducement, threat or promise"
test("known truth: IEA 28 maps to First proviso of BSA 22", () => {
  const res = service.lookup("iea", "28");
  assert.ok(res.mappings.some((m) => m.new_base_sections.includes("22") && /proviso/i.test(m.new_section)));
});
