import { Link, useParams } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import { findGuideById } from '../content/guidesData';
import { formatShortDate } from '../content/site';
import { useOrigin } from '../lib/site';
import NotFoundPage from './NotFoundPage';

export default function GuideDetailPage() {
  const { id } = useParams();
  const origin = useOrigin();
  const guide = findGuideById(id);

  if (!guide) {
    return <NotFoundPage />;
  }

  return (
    <article className="page-stack">
      <section className="card guide-article">
        <div className="guide-breadcrumb">
          <Link to="/guides">← All Guides</Link>
          <span>{`Last updated: ${formatShortDate(guide.date)}`}</span>
        </div>
        <h1>{guide.title}</h1>
        <p className="lead">{guide.summary}</p>

        {guide.sections.map((sec) => (
          <div key={sec.heading} className="guide-section">
            <h2>{sec.heading}</h2>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        ))}

        {guide.apiExample && (
          <CodeSnippet label="Try this endpoint" code={`curl -s "${origin}${guide.apiExample}"`} />
        )}
      </section>
    </article>
  );
}
