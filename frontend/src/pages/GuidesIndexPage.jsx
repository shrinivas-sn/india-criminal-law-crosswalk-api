import { Link } from 'react-router-dom';
import { GUIDES } from '../content/guidesData';
import { formatShortDate } from '../content/site';

export default function GuidesIndexPage() {
  return (
    <div className="page-stack">
      <section className="card">
        <p className="eyebrow">Technical Reference</p>
        <h1>Criminal Law Crosswalk Guides</h1>
        <p className="lead">
          Implementation notes for migrating IPC, CrPC, and IEA citations to BNS, BNSS, and BSA using BPR&amp;D
          comparison data.
        </p>
      </section>

      <div className="guides-grid">
        {GUIDES.map((g) => (
          <article key={g.id} className="card guide-card">
            <div className="guide-meta">
              <span>{formatShortDate(g.date)}</span>
              <span>{g.readTime}</span>
            </div>
            <h2>
              <Link to={`/guides/${g.id}`}>{g.title}</Link>
            </h2>
            <p>{g.summary}</p>
            <Link to={`/guides/${g.id}`} className="read-more-link">
              Read guide →
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
