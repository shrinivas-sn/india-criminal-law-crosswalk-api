import { Link, NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Crosswalk', end: true },
  { to: '/playground', label: 'Playground' },
  { to: '/docs', label: 'Docs' },
  { to: '/guides', label: 'Guides' },
  { to: '/status', label: 'Status' },
];

export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">§</span>
            <span className="brand-text">
              <strong>India Criminal Law Crosswalk</strong>
              <small>IPC↔BNS · CrPC↔BNSS · IEA↔BSA</small>
            </span>
          </Link>
          <nav className="primary-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="container main-content">{children}</main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <p className="footer-title">India Criminal Law Section Crosswalk API</p>
            <p className="footer-note">
              Data sourced from official comparison tables by the Bureau of Police Research and Development (BPR&amp;D) /
              Central Academy for Police Training (CAPT) Bhopal, Ministry of Home Affairs, Government of India (
              <a href="https://bprd.mha.gov.in/page/new_criminal_laws" target="_blank" rel="noreferrer">
                bprd.mha.gov.in
              </a>
              ). Code licensed under MIT.
            </p>
          </div>
          <div className="footer-links">
            <Link to="/docs">API Docs</Link>
            <Link to="/guides">Guides</Link>
            <Link to="/status">Status</Link>
            <a href="/openapi.json">OpenAPI 3.1</a>
            <a href="/llms.txt">llms.txt</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
