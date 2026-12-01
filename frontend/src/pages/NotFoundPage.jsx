import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="card not-found-card">
      <p className="eyebrow">HTTP 404</p>
      <h1>Page not found</h1>
      <p>The page you requested does not exist on this portal.</p>
      <div className="hero-actions">
        <Link to="/" className="btn-primary">
          Back to Crosswalk
        </Link>
        <Link to="/docs" className="btn-secondary">
          API Docs
        </Link>
      </div>
    </section>
  );
}
