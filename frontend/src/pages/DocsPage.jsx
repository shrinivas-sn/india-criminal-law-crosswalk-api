import CodeSnippet from '../components/CodeSnippet';
import JsonViewer from '../components/JsonViewer';
import { useOrigin } from '../lib/site';

const SAMPLE_RESPONSE = {
  success: true,
  data: {
    code: 'ipc',
    section: '420',
    normalized_section: '420',
    pair: 'ipc-bns',
    counterpart_code: 'bns',
    mappings: [
      {
        id: 'ipc-bns-0483',
        pair: 'ipc-bns',
        old_code: 'ipc',
        new_code: 'bns',
        old_section: '420',
        new_section: '318 (4)',
        subject: 'Cheating and dishonestly inducing delivery of property.',
        change_type: 'modified',
      },
    ],
  },
  meta: {
    count: 1,
    attribution:
      'Bureau of Police Research and Development (BPR&D) / Central Academy for Police Training (CAPT) Bhopal, Ministry of Home Affairs, Government of India (bprd.mha.gov.in)',
  },
};

export default function DocsPage() {
  const origin = useOrigin();

  const endpoints = [
    {
      method: 'GET',
      path: '/health',
      desc: 'Operational status, dataset counts across all 3 law pairs, and rate-limit summary.',
      example: '/health',
    },
    {
      method: 'GET',
      path: '/v1/codes',
      desc: 'Lists all 6 supported criminal codes (ipc, bns, crpc, bnss, iea, bsa) and 3 pairs with counts and effective dates.',
      example: '/v1/codes',
    },
    {
      method: 'GET',
      path: '/v1/lookup/:code/:section',
      desc: 'Direct bidirectional lookup for any section or sub-section (e.g. /v1/lookup/ipc/420, /v1/lookup/bns/318, /v1/lookup/crpc/438, /v1/lookup/iea/65B).',
      example: '/v1/lookup/ipc/420',
    },
    {
      method: 'GET',
      path: '/v1/crosswalk',
      desc: 'Search and filter mappings using ?pair=, ?from=, ?to=, ?section=, ?change=, ?q=, ?limit= (1..100), and ?offset=.',
      example: '/v1/crosswalk?pair=ipc-bns&change=new&limit=10',
    },
    {
      method: 'GET',
      path: '/v1/crosswalk/:pair',
      desc: 'Scoped listing for a specific law pair: ipc-bns, crpc-bnss, or iea-bsa.',
      example: '/v1/crosswalk/iea-bsa?limit=10',
    },
    {
      method: 'GET',
      path: '/v1/meta',
      desc: 'Provenance metadata: source BPR&D PDF URLs, SHA-256 digests, HTTP Last-Modified dates, and attribution.',
      example: '/v1/meta',
    },
  ];

  return (
    <div className="page-stack">
      <section className="card">
        <p className="eyebrow">REST API v1 Reference</p>
        <h1>API Documentation</h1>
        <p className="lead">
          All endpoints are public, keyless, HTTPS-ready, and return JSON with <code>Access-Control-Allow-Origin: *</code>.
          Rate limit: <code>100 requests / 15 minutes / IP</code>.
        </p>
        <div className="doc-links-bar">
          <a href="/openapi.json" className="btn-secondary">
            OpenAPI 3.1 Spec (/openapi.json)
          </a>
          <a href="/llms.txt" className="btn-secondary">
            AI Index (/llms.txt)
          </a>
        </div>
      </section>

      <section className="card">
        <h2>Endpoints</h2>
        <div className="endpoint-list">
          {endpoints.map((ep) => (
            <article key={ep.path} className="endpoint-item">
              <div className="endpoint-head">
                <span className="method-pill">{ep.method}</span>
                <code className="endpoint-path">{ep.path}</code>
              </div>
              <p>{ep.desc}</p>
              <CodeSnippet label="Example curl" code={`curl -s "${origin}${ep.example}"`} />
            </article>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Response Envelope &amp; Error Codes</h2>
        <p>
          Every <code>/v1/*</code> route returns <code>{`{ success, data, meta }`}</code> on success and{' '}
          <code>{`{ success: false, error: { code, message } }`}</code> on failure. Unknown codes, pairs, or change
          types return <code>404</code> listing valid values; invalid pagination or conflicting parameters return{' '}
          <code>400 INVALID_PARAM</code>.
        </p>
        <JsonViewer data={SAMPLE_RESPONSE} label="Sample response envelope" />
      </section>
    </div>
  );
}
