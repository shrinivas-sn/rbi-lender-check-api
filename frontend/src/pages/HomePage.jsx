import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';
import { DEFAULT_SITE_URL } from '../content/site';

export default function HomePage({ origin }) {
  const base = origin || DEFAULT_SITE_URL;
  const sampleCurl = `curl -s "${base}/v1/lenders/check?q=Alpari"`;

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <span className="hero-kicker">KEYLESS REST API · CORS * · RBI ACKNOWLEDGED</span>
          <h1>Check lenders against Reserve Bank of India lists</h1>
          <p className="lede">
            Query registered NBFCs, cancelled NBFCs, the forex Alert List, and monetary penalty press releases since January 2023 in one keyless request.
            Every response carries its list date and never labels an unmatched name as fake or safe.
          </p>
          <div className="hero-actions">
            <Link to="/playground" className="button">Try the playground</Link>
            <Link to="/docs" className="button button--secondary">Read API docs</Link>
          </div>

          <div className="stat-grid">
            <div className="stat-card">
              <strong>{snapshot.registered.count.toLocaleString('en-IN')}</strong>
              <span>Registered NBFCs ({snapshot.registered.status === 'loaded' ? snapshot.registered.as_on : 'pending XLSX'})</span>
            </div>
            <div className="stat-card">
              <strong>{snapshot.cancelled.count.toLocaleString('en-IN')}</strong>
              <span>Cancelled NBFCs ({snapshot.cancelled.status === 'loaded' ? snapshot.cancelled.as_on : 'pending XLSX'})</span>
            </div>
            <div className="stat-card">
              <strong>{snapshot.alerts.count.toLocaleString('en-IN')}</strong>
              <span>Forex Alert List ({snapshot.alerts.as_on || '—'})</span>
            </div>
            <div className="stat-card">
              <strong>{snapshot.penalties.count.toLocaleString('en-IN')}</strong>
              <span>Penalty releases stored</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Four sources, clear caveats</h2>
          <div className="card-grid">
            <div className="card">
              <StatusBadge tone="ok">registered &amp; cancelled</StatusBadge>
              <h3 style={{ marginTop: '0.65rem' }}>NBFC spreadsheets</h3>
              <p className="muted">Loaded locally from owner-downloaded official RBI XLSX files with email addresses stripped. Cancelled entries match by name only.</p>
            </div>
            <div className="card">
              <StatusBadge tone="danger">alerts</StatusBadge>
              <h3 style={{ marginTop: '0.65rem' }}>Forex Alert List</h3>
              <p className="muted">Entities not authorised to deal in forex under FEMA. Covers forex platforms, not loan apps.</p>
            </div>
            <div className="card">
              <StatusBadge tone="warn">penalties</StatusBadge>
              <h3 style={{ marginTop: '0.65rem' }}>Monetary penalties</h3>
              <p className="muted">Press releases indexed from the monthly RBI archive. Always labelled with the exact months covered.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap measure">
          <h2>Quick start</h2>
          <CodeSnippet label="curl" text={sampleCurl} />
          <p className="notice">
            Not found never means unregistered, safe, or fraudulent. Data is reproduced accurately from Reserve Bank of India releases without RBI links.
          </p>
        </div>
      </section>
    </>
  );
}
