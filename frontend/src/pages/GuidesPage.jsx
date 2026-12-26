import { Link } from 'react-router-dom';
import { GUIDES } from '../content/guidesData';

export default function GuidesPage() {
  return (
    <div className="wrap section">
      <h1>Guides</h1>
      <p className="lede">Guides on interpreting RBI lender lists, forex alerts, and monetary penalty releases.</p>
      <div className="card-grid" style={{ marginTop: '1.5rem' }}>
        {GUIDES.map((g) => (
          <article key={g.id} className="card">
            <p className="muted" style={{ fontSize: '0.82rem', marginBottom: '0.35rem' }}>
              Updated {g.modified || g.date}
            </p>
            <h3>
              <Link to={`/guides/${g.id}`}>{g.title}</Link>
            </h3>
            <p className="muted">{g.summary}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
