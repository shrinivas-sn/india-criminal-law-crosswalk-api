import { useEffect, useState } from 'react';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { formatShortDate } from '../content/site';

export default function StatusPage() {
  const [liveHealth, setLiveHealth] = useState(null);
  const [liveError, setLiveError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/health', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((body) => setLiveHealth(body))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setLiveError(err.message || 'Could not reach /health');
        }
      });
    return () => controller.abort();
  }, []);

  const meta = snapshot.meta;
  const statusValue = liveHealth?.data?.status || 'operational';

  return (
    <div className="page-stack">
      <section className="card">
        <div className="section-head">
          <div>
            <p className="eyebrow">Operational Provenance</p>
            <h1>Dataset Status &amp; Sources</h1>
          </div>
          <StatusBadge status={statusValue} />
        </div>
        <p className="muted">{`Last updated: ${formatShortDate(meta.latest_fetched_at)}`}</p>
        {liveError && (
          <p className="inline-alert" role="alert">
            Live health probe error: {liveError}
          </p>
        )}
        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-num">{meta.total_mappings}</span>
            <span className="kpi-label">Crosswalk Records</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-num">{meta.counts_by_pair['ipc-bns']}</span>
            <span className="kpi-label">IPC ↔ BNS</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-num">{meta.counts_by_pair['crpc-bnss']}</span>
            <span className="kpi-label">CrPC ↔ BNSS</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-num">{meta.counts_by_pair['iea-bsa']}</span>
            <span className="kpi-label">IEA ↔ BSA</span>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>BPR&amp;D Source PDF Checksums</h2>
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Pair</th>
                <th>Document</th>
                <th>Last Modified</th>
                <th>Bytes</th>
                <th>SHA-256</th>
              </tr>
            </thead>
            <tbody>
              {meta.sources.map((src) => (
                <tr key={src.pair}>
                  <td className="mono-cell">{src.pair}</td>
                  <td>
                    <a href={src.url} target="_blank" rel="noreferrer">
                      {src.title}
                    </a>
                  </td>
                  <td>{src.last_modified || '—'}</td>
                  <td className="mono-cell">{src.bytes.toLocaleString('en-IN')}</td>
                  <td className="mono-cell sha-cell">{src.sha256}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Licence &amp; Attribution</h2>
        <p>{meta.attribution}</p>
        <p className="muted">{meta.license}</p>
      </section>
    </div>
  );
}
