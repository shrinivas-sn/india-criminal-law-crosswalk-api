import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import StatusBadge from '../components/StatusBadge';
import chartData from '../generated/ipc-to-bns-chart.json';
import { useOrigin } from '../lib/site';

export default function ChartPage() {
  const origin = useOrigin();
  const [activePair, setActivePair] = useState(chartData.pairs[0]?.id || 'ipc-bns');
  const [query, setQuery] = useState('');

  const snapshotDate = String(chartData.meta?.latest_fetched_at || chartData.meta?.effective_date || '').slice(0, 10);
  const currentPair = chartData.pairs.find((p) => p.id === activePair) || chartData.pairs[0];
  const allRows = chartData.records_by_pair[activePair] || [];

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allRows;
    return allRows.filter(
      (r) =>
        r.old_section.toLowerCase().includes(q) ||
        r.new_section.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q),
    );
  }, [allRows, query]);

  return (
    <div className="page-stack">
      <section className="card">
        <p className="eyebrow">Full Comparison Chart</p>
        <h1>IPC to BNS, CrPC to BNSS and IEA to BSA comparison chart</h1>
        <p className="lead">
          Source: {chartData.meta.attribution} (snapshot {snapshotDate}). Reference only, not legal advice; filter by
          section number or heading.
        </p>

        <div className="lookup-form">
          <div className="hero-actions" role="tablist" aria-label="Code comparison pairs">
            {chartData.pairs.map((pair) => (
              <button
                key={pair.id}
                type="button"
                role="tab"
                aria-selected={activePair === pair.id}
                className={activePair === pair.id ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setActivePair(pair.id)}
              >
                {pair.old_code.toUpperCase()} → {pair.new_code.toUpperCase()} ({pair.mapping_count})
              </button>
            ))}
          </div>

          <label className="text-field" htmlFor="chart-filter">
            <span className="field-label">Filter Section or Heading</span>
            <input
              id="chart-filter"
              type="search"
              className="text-control"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. 420, 318, cheating"
            />
          </label>
        </div>

        <p className="muted">
          Showing {filteredRows.length} of {allRows.length} mappings for {currentPair?.old_code.toUpperCase()} to{' '}
          {currentPair?.new_code.toUpperCase()}.{' '}
          <Link to="/ipc-to-bns-converter">Open the single-section converter</Link>.
        </p>

        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>{currentPair?.old_code.toUpperCase() || 'Old'} Section</th>
                <th>{currentPair?.new_code.toUpperCase() || 'New'} Section</th>
                <th>Heading</th>
                <th>Change Type</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.id}>
                  <td>
                    {row.old_code.toUpperCase()} {row.old_section}
                  </td>
                  <td>
                    {row.new_code.toUpperCase()} {row.new_section}
                  </td>
                  <td>{row.subject}</td>
                  <td>
                    <StatusBadge status={row.change_type} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Use this as an API</h2>
        <p>Fetch paginated comparison tables as JSON without an API key.</p>
        <CodeSnippet label="Example curl" code={`curl -s "${origin}/v1/crosswalk?pair=ipc-bns&limit=25"`} />
        <p>
          <Link to="/docs">Read full /v1/crosswalk documentation</Link>
        </p>
      </section>
    </div>
  );
}
