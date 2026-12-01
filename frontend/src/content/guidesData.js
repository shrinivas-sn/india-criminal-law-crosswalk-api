export const GUIDES = [
  {
    id: 'ipc-to-bns-migration-guide',
    title: 'Migrating IPC, CrPC, and IEA Citations to BNS, BNSS, and BSA (2023)',
    seoTitle: 'IPC to BNS, CrPC to BNSS & IEA to BSA Crosswalk Guide',
    date: '2026-12-01',
    readTime: '4 min read',
    summary:
      'How India’s three 2023 criminal codes restructure legacy sections, and how to query bidirectional crosswalks via /v1/lookup and /v1/crosswalk.',
    apiExample: '/v1/lookup/ipc/420',
    sections: [
      {
        heading: 'Three Code Pairs Effective 1 July 2024',
        paragraphs: [
          'On 1 July 2024, India replaced three colonial criminal statutes with three Sanhitas: the Indian Penal Code, 1860 (IPC) became the Bharatiya Nyaya Sanhita, 2023 (BNS, 358 sections); the Code of Criminal Procedure, 1973 (CrPC) became the Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS, 531 sections); and the Indian Evidence Act, 1872 (IEA) became the Bharatiya Sakshya Adhiniyam, 2023 (BSA, 170 sections).',
          'Because older FIRs, charge sheets, and judicial citations use legacy section numbers while new filings cite BNS, BNSS, or BSA, software systems need deterministic bidirectional resolution rather than static keyword guesses.',
        ],
      },
      {
        heading: 'Direct Bidirectional Lookups with /v1/lookup',
        paragraphs: [
          'Pass any supported code (ipc, bns, crpc, bnss, iea, bsa) and section number to GET /v1/lookup/:code/:section. For example, GET /v1/lookup/ipc/302 resolves to BNS Section 103(1) ("Punishment for murder"), and GET /v1/lookup/bns/318 resolves back to IPC Sections 415, 417, 418, 419, and 420.',
          'Sub-section queries such as /v1/lookup/bns/103(1) match exact sub-sections first and fall back to the parent section when a code groups provisions under a single number.',
        ],
      },
      {
        heading: 'What This Crosswalk Does Not Serve',
        paragraphs: [
          'This API serves section headings, cross-references, and BPR&D comparison summaries; it does not serve full bare-act statutory text, judicial case law, sentencing calculators, or FIR legal advice. Repealed legacy sections that have no counterpart in the new Sanhitas are not listed separately because the BPR&D tables index from BNS, BNSS, and BSA back to prior codes.',
        ],
      },
    ],
  },
  {
    id: 'splits-mergers-and-provisos',
    title: 'Handling 1-to-Many Splits, Merged Provisions, and New Offences',
    seoTitle: 'Handling Splits, Mergers & New Offences in BNS, BNSS & BSA',
    date: '2026-12-01',
    readTime: '4 min read',
    summary:
      'Why Indian criminal law mappings are rarely 1:1—covering consolidated cheating and defamation clauses, IEA provisos, and newly introduced offences.',
    apiExample: '/v1/crosswalk?pair=ipc-bns&change=new&limit=10',
    sections: [
      {
        heading: 'Why Many Sections Consolidate or Split',
        paragraphs: [
          'BNS consolidates related IPC sections into sub-sections under a single parent section. For instance, IPC Sections 499, 500, 501, and 502 (defamation and printing/sale of defamatory matter) map to BNS 356(1)–356(4), while IPC 230–232, 246–249, 255, and 489A combine into BNS 178 on counterfeiting coin, stamps, and currency.',
          'Conversely, definitions such as IPC 33 ("Act" and "Omission") bifurcate into BNS 2(1) and BNS 2(25). In the Evidence Act transition, IEA Sections 24, 28, and 29 consolidate into BSA Section 22 and its first and second provisos.',
        ],
      },
      {
        heading: 'Filtering by Change Type',
        paragraphs: [
          'Every record includes a normalized change_type field: unchanged, modified, new, merged, or split. Use GET /v1/crosswalk?pair=ipc-bns&change=new&limit=10 to inspect newly introduced provisions such as BNS 152 (acts endangering sovereignty, unity, and integrity of India) or BNS 2(3) ("child").',
          'For electronic evidence under BSA, GET /v1/lookup/iea/65B resolves directly to BSA Section 63 ("Admissibility of electronic records").',
        ],
      },
    ],
  },
  {
    id: 'bprd-source-provenance-and-attribution',
    title: 'BPR&D Source Provenance, Parsing Methodology, and Attribution',
    seoTitle: 'BPR&D Source Provenance & Copyright Attribution Guide',
    date: '2026-12-01',
    readTime: '3 min read',
    summary:
      'How all 1,284 crosswalk mappings are extracted from CAPT Bhopal / BPR&D comparison PDFs with coordinate alignment and SHA-256 verification.',
    apiExample: '/v1/meta',
    sections: [
      {
        heading: 'Official BPR&D / CAPT Bhopal Sources',
        paragraphs: [
          'All records are ingested directly from the three Correspondence Table and Comparison Summary PDFs authored by CAPT Bhopal (Director, CAPT Bhopal) and hosted by the Bureau of Police Research and Development (BPR&D), Ministry of Home Affairs, Government of India at bprd.mha.gov.in.',
          'Each ingest records the exact PDF URL, byte size, HTTP Last-Modified timestamp (22 Jun 2024), and SHA-256 digest, exposed live via GET /v1/meta and on the Status page.',
        ],
      },
      {
        heading: 'Copyright Compliance & Attribution',
        paragraphs: [
          'Under BPR&D’s Copyright Policy (bprd.mha.gov.in/page/copyright_policy), material featured on the site may be reproduced free of charge in any format or media without requiring specific permission, provided it is reproduced accurately, not used in a derogatory or misleading context, and prominently acknowledges BPR&D / CAPT Bhopal as the source.',
          'Every API response includes the attribution line inside meta.attribution so downstream legal-tech applications can propagate source credit automatically.',
        ],
      },
    ],
  },
];

export function findGuideById(id) {
  return GUIDES.find((g) => g.id === id) || null;
}
