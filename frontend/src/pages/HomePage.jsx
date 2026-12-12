import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CustomSelect from '../components/CustomSelect';
import StatusBadge from '../components/StatusBadge';
import JsonViewer from '../components/JsonViewer';
import snapshot from '../generated/snapshot.json';
import { useOrigin } from '../lib/site';

const CODE_OPTIONS = [
  { value: 'ipc', label: 'IPC 1860 (Legacy)' },
  { value: 'bns', label: 'BNS 2023 (New)' },
  { value: 'crpc', label: 'CrPC 1973 (Legacy)' },
  { value: 'bnss', label: 'BNSS 2023 (New)' },
  { value: 'iea', label: 'IEA 1872 (Legacy)' },
  { value: 'bsa', label: 'BSA 2023 (New)' },
];

const PAIR_OPTIONS = [
  { value: 'ipc-bns', label: 'IPC 1860 ↔ BNS 2023' },
  { value: 'crpc-bnss', label: 'CrPC 1973 ↔ BNSS 2023' },
  { value: 'iea-bsa', label: 'IEA 1872 ↔ BSA 2023' },
];

const CHANGE_OPTIONS = [
  { value: 'unchanged', label: 'Unchanged' },
  { value: 'modified', label: 'Modified' },
  { value: 'new', label: 'New in 2023' },
  { value: 'merged', label: 'Merged' },
  { value: 'split', label: 'Split' },
];

const QUICK_EXAMPLES = [
  { code: 'ipc', section: '420', label: 'IPC 420 (Cheating)' },
  { code: 'ipc', section: '302', label: 'IPC 302 (Murder)' },
  { code: 'bns', section: '152', label: 'BNS 152 (New)' },
  { code: 'crpc', section: '438', label: 'CrPC 438 (Anticipatory Bail)' },
  { code: 'iea', section: '65B', label: 'IEA 65B (Electronic Evidence)' },
];

export default function HomePage() {
  const origin = useOrigin();
  const [lookupCode, setLookupCode] = useState('ipc');
  const [lookupSection, setLookupSection] = useState('420');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const [pairFilter, setPairFilter] = useState('');
  const [changeFilter, setChangeFilter] = useState('');
  const [queryText, setQueryText] = useState('');
  const [rows, setRows] = useState(snapshot.initial_list);
  const [totalMatched, setTotalMatched] = useState(snapshot.meta.total_mappings);
  const [tableLoading, setTableLoading] = useState(false);
  const [tableError, setTableError] = useState('');
  const [selectedRow, setSelectedRow] = useState(snapshot.featured_mappings[1] || snapshot.initial_list[0]);
  const lookupAbortRef = useRef(null);

  async function runLookup(code, section) {
    const clean = section.trim();
    if (!clean) {
      setLookupError('Enter a section number such as 420, 302, 498A, or 103(1).');
      return;
    }
    if (lookupAbortRef.current) lookupAbortRef.current.abort();
    const controller = new AbortController();
    lookupAbortRef.current = controller;
    setLookupLoading(true);
    setLookupError('');
    try {
      const res = await fetch(`/v1/lookup/${encodeURIComponent(code)}/${encodeURIComponent(clean)}`, {
        signal: controller.signal,
      });
      const body = await res.json();
      if (!res.ok || !body.success) {
        setLookupResult(null);
        setLookupError(body?.error?.message || `HTTP ${res.status}`);
        return;
      }
      setLookupResult(body);
      if (body.data?.mappings?.length) {
        setSelectedRow(body.data.mappings[0]);
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setLookupError('Lookup request failed. Verify the API server is reachable.');
      }
    } finally {
      if (lookupAbortRef.current === controller) {
        setLookupLoading(false);
      }
    }
  }

  useEffect(() => {
    runLookup('ipc', '420');
    return () => {
      if (lookupAbortRef.current) lookupAbortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (!pairFilter && !changeFilter && !queryText.trim()) {
      setRows(snapshot.initial_list);
      setTotalMatched(snapshot.meta.total_mappings);
      setTableError('');
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setTableLoading(true);
      setTableError('');
      try {
        const params = new URLSearchParams();
        if (pairFilter) params.set('pair', pairFilter);
        if (changeFilter) params.set('change', changeFilter);
        if (queryText.trim()) params.set('q', queryText.trim());
        params.set('limit', '25');
        const res = await fetch(`/v1/crosswalk?${params.toString()}`, { signal: controller.signal });
        const body = await res.json();
        if (!res.ok || !body.success) {
          setTableError(body?.error?.message || `HTTP ${res.status}`);
          return;
        }
        setRows(body.data);
        setTotalMatched(body.meta?.total_matched ?? body.data.length);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setTableError('Could not load filtered crosswalk rows.');
        }
      } finally {
        setTableLoading(false);
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pairFilter, changeFilter, queryText]);

  function handleLookupSubmit(e) {
    e.preventDefault();
    runLookup(lookupCode, lookupSection);
  }

  function handleResetFilters() {
    setPairFilter('');
    setChangeFilter('');
    setQueryText('');
  }

  return (
    <div className="page-stack">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Keyless Statutory Crosswalk API · Effective 1 July 2024</p>
          <h1>IPC to BNS, CrPC to BNSS and IEA to BSA API</h1>
          <p className="lead">
            Bidirectional lookup across <strong>IPC 1860 ↔ BNS 2023</strong>,{' '}
            <strong>CrPC 1973 ↔ BNSS 2023</strong>, and <strong>IEA 1872 ↔ BSA 2023</strong> — parsed from
            official BPR&amp;D CAPT Bhopal comparison tables with change summaries and zero auth.
          </p>
          <p>
            <Link to="/ipc-to-bns-converter">IPC to BNS converter (and BNS to IPC, CrPC to BNSS, IEA to BSA)</Link>
            {' · '}
            <Link to="/ipc-to-bns-chart">IPC to BNS, CrPC to BNSS and IEA to BSA comparison chart</Link>
          </p>
          <div className="hero-actions">
            <Link to="/docs" className="btn-primary">
              Read API Docs
            </Link>
            <Link to="/playground" className="btn-secondary">
              Open Playground
            </Link>
          </div>
        </div>

        <div className="kpi-grid" aria-label="Dataset coverage summary">
          <div className="kpi-card">
            <span className="kpi-num">{snapshot.meta.total_mappings.toLocaleString('en-IN')}</span>
            <span className="kpi-label">Total Crosswalk Rows</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-num">{snapshot.meta.counts_by_pair['ipc-bns']}</span>
            <span className="kpi-label">IPC ↔ BNS (358 BNS §§)</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-num">{snapshot.meta.counts_by_pair['crpc-bnss']}</span>
            <span className="kpi-label">CrPC ↔ BNSS (531 BNSS §§)</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-num">{snapshot.meta.counts_by_pair['iea-bsa']}</span>
            <span className="kpi-label">IEA ↔ BSA (170 BSA §§)</span>
          </div>
        </div>
      </section>

      <section className="card lookup-card">
        <div className="section-head">
          <h2>Bidirectional Section Converter</h2>
          <p className="muted">
            Query any legacy or 2023 section via <code>GET /v1/lookup/:code/:section</code>
          </p>
        </div>

        <form className="lookup-form" onSubmit={handleLookupSubmit}>
          <CustomSelect
            id="lookup-code"
            label="Criminal Code"
            value={lookupCode}
            onChange={setLookupCode}
            options={CODE_OPTIONS}
            allowEmpty={false}
          />
          <label className="text-field" htmlFor="lookup-section">
            <span className="field-label">Section Number</span>
            <input
              id="lookup-section"
              type="text"
              className="text-control"
              value={lookupSection}
              onChange={(e) => setLookupSection(e.target.value)}
              placeholder="e.g. 420, 302, 498A, 103(1)"
            />
          </label>
          <div className="form-submit-wrap">
            <button type="submit" className="btn-primary" disabled={lookupLoading}>
              {lookupLoading ? 'Looking up…' : 'Resolve Crosswalk'}
            </button>
          </div>
        </form>

        <div className="quick-chips" role="group" aria-label="Example sections">
          {QUICK_EXAMPLES.map((ex) => (
            <button
              key={`${ex.code}-${ex.section}`}
              type="button"
              className="chip-btn"
              onClick={() => {
                setLookupCode(ex.code);
                setLookupSection(ex.section);
                runLookup(ex.code, ex.section);
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {lookupError && (
          <div className="inline-alert" role="alert">
            {lookupError}
          </div>
        )}

        {lookupResult?.data && (
          <div className="lookup-result-grid">
            <div className="lookup-cards">
              <div className="result-meta-line">
                <span>
                  {lookupResult.data.code.toUpperCase()} {lookupResult.data.section} ↔{' '}
                  {lookupResult.data.counterpart_code.toUpperCase()}
                </span>
                <span className="mono-url">
                  {origin}/v1/lookup/{lookupResult.data.code}/{lookupResult.data.section}
                </span>
              </div>
              {lookupResult.data.mappings.map((m) => (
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
            <div className="lookup-json">
              <JsonViewer data={lookupResult} label="Live lookup JSON response" />
            </div>
          </div>
        )}
      </section>

      <section className="card ledger-section">
        <div className="section-head">
          <h2>Browse Comparison Ledger</h2>
          <p className="muted">
            Showing {rows.length} of {totalMatched.toLocaleString('en-IN')} matched rows. Click any row to inspect.
          </p>
        </div>

        <div className="filter-bar">
          <CustomSelect
            id="filter-pair"
            label="Law Pair"
            value={pairFilter}
            onChange={setPairFilter}
            options={PAIR_OPTIONS}
            emptyLabel="All 3 Pairs"
          />
          <CustomSelect
            id="filter-change"
            label="Change Type"
            value={changeFilter}
            onChange={setChangeFilter}
            options={CHANGE_OPTIONS}
            emptyLabel="All Change Types"
          />
          <label className="text-field" htmlFor="filter-q">
            <span className="field-label">Search Subject / Summary</span>
            <input
              id="filter-q"
              type="search"
              className="text-control"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="cheating, bail, electronic, murder…"
            />
          </label>
        </div>

        {tableError && (
          <div className="inline-alert" role="alert">
            {tableError}
          </div>
        )}

        <div className="ledger-layout">
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Legacy (§)</th>
                  <th>2023 Sanhita (§)</th>
                  <th>Subject</th>
                  <th>Change</th>
                </tr>
              </thead>
              <tbody>
                {tableLoading ? (
                  <tr>
                    <td colSpan="4" className="table-empty">
                      Loading matching crosswalk entries…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="table-empty">
                      No matching rows found.{' '}
                      <button type="button" className="link-btn" onClick={handleResetFilters}>
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.id}
                      tabIndex={0}
                      className={selectedRow?.id === r.id ? 'selected-row' : ''}
                      onClick={() => setSelectedRow(r)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedRow(r);
                        }
                      }}
                    >
                      <td className="mono-cell">
                        {r.old_code.toUpperCase()} {r.old_section}
                      </td>
                      <td className="mono-cell">
                        {r.new_code.toUpperCase()} {r.new_section}
                      </td>
                      <td>{r.subject}</td>
                      <td>
                        <StatusBadge status={r.change_type} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {selectedRow && (
            <aside className="detail-drawer" aria-label="Selected section detail">
              <div className="detail-head">
                <span className="mono-cell">{selectedRow.id}</span>
                <StatusBadge status={selectedRow.change_type} />
              </div>
              <h3>
                {selectedRow.old_code.toUpperCase()} {selectedRow.old_section} ↔{' '}
                {selectedRow.new_code.toUpperCase()} {selectedRow.new_section}
              </h3>
              <p className="detail-subject">{selectedRow.subject}</p>
              <p className="detail-summary">{selectedRow.summary}</p>
              <div className="detail-meta">
                <span>Pair: {selectedRow.pair}</span>
                <span>Source PDF page: {selectedRow.page}</span>
              </div>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
}
