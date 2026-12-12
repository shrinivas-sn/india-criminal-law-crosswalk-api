import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import StatusBadge from '../components/StatusBadge';
import converterData from '../generated/ipc-to-bns-converter.json';
import { useOrigin } from '../lib/site';

const CODE_OPTIONS = [
  { value: 'ipc', label: 'IPC 1860' },
  { value: 'bns', label: 'BNS 2023' },
  { value: 'crpc', label: 'CrPC 1973' },
  { value: 'bnss', label: 'BNSS 2023' },
  { value: 'iea', label: 'IEA 1872' },
  { value: 'bsa', label: 'BSA 2023' },
];

export default function ConverterPage() {
  const origin = useOrigin();
  const [code, setCode] = useState('ipc');
  const [section, setSection] = useState('420');
  const [result, setResult] = useState(converterData.common_lookups[0] || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const snapshotDate = String(converterData.meta?.latest_fetched_at || converterData.meta?.effective_date || '').slice(0, 10);

  async function handleSubmit(e) {
    e.preventDefault();
    const clean = section.trim();
    if (!clean) {
      setError('Enter a section number such as 420, 302, 498A, or 103(1).');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/v1/lookup/${encodeURIComponent(code)}/${encodeURIComponent(clean)}`, {
        signal: controller.signal,
      });
      const body = await res.json();
      if (!res.ok || !body.success) {
        setResult(null);
        setError(
          res.status === 404
            ? `No mapping in BPR&D tables for ${code.toUpperCase()} ${clean}.`
            : body?.error?.message || `HTTP ${res.status}`,
        );
        return;
      }
      setResult(body.data);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError('Lookup request failed. Verify the API server is reachable.');
      }
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <p className="eyebrow">Section Crosswalk Converter</p>
        <h1>IPC to BNS converter (and BNS to IPC, CrPC to BNSS, IEA to BSA)</h1>
        <p className="lead">
          Source: {converterData.meta.attribution} (snapshot {snapshotDate}). Reference only, not legal advice; sections
          without a counterpart show no mapping in BPR&amp;D tables.
        </p>

        <form className="lookup-form" onSubmit={handleSubmit}>
          <CustomSelect
            id="converter-code"
            label="Criminal Code"
            value={code}
            onChange={setCode}
            options={CODE_OPTIONS}
            allowEmpty={false}
          />
          <label className="text-field" htmlFor="converter-section">
            <span className="field-label">Section Number</span>
            <input
              id="converter-section"
              type="text"
              className="text-control"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="e.g. 420, 302, 498A"
            />
          </label>
          <div className="form-submit-wrap">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Converting…' : 'Convert Section'}
            </button>
          </div>
        </form>

        {error && (
          <div className="inline-alert" role="alert">
            {error}
          </div>
        )}

        {result && (
          <div className="lookup-cards">
            <div className="result-meta-line">
              <span>
                {result.code.toUpperCase()} {result.section} ↔ {result.counterpart_code.toUpperCase()}
              </span>
              <span className="mono-url">
                /v1/lookup/{result.code}/{result.section}
              </span>
            </div>
            {result.mappings.map((m) => (
              <article key={m.id} className="mapping-card">
                <div className="mapping-card-head">
                  <div className="section-pair-pill">
                    <span className="code-tag old">
                      {m.old_code.toUpperCase()} {m.old_section}
                    </span>
                    <span aria-hidden="true">→</span>
                    <span className="code-tag new">
                      {m.new_code.toUpperCase()} {m.new_section}
                    </span>
                  </div>
                  <StatusBadge status={m.change_type} />
                </div>
                <h3>{m.subject}</h3>
                <p>{m.summary}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <div className="section-head">
          <h2>Common lookups</h2>
          <p className="muted">Fetched from BPR&amp;D comparison tables at build time.</p>
        </div>
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Query</th>
                <th>Counterpart (§)</th>
                <th>Heading</th>
                <th>BPR&amp;D Note</th>
              </tr>
            </thead>
            <tbody>
              {converterData.common_lookups.map((item) => {
                const first = item.mappings[0];
                const counterpart = item.mappings
                  .map((m) => `${m.new_code.toUpperCase()} ${m.new_section}`)
                  .join('; ');
                return (
                  <tr key={`${item.code}-${item.section}`}>
                    <td>
                      {item.code.toUpperCase()} {item.section}
                    </td>
                    <td>{counterpart}</td>
                    <td>{first?.subject || ''}</td>
                    <td>{first?.summary || ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Use this as an API</h2>
        <p>Query any section programmatically over keyless JSON, or read the full reference on the docs page.</p>
        <CodeSnippet label="Example curl" code={`curl -s "${origin}/v1/lookup/ipc/420"`} />
        <p>
          <Link to="/docs">Read full /v1/lookup documentation</Link>
        </p>
      </section>
    </div>
  );
}
