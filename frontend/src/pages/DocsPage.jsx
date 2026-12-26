import CodeSnippet from '../components/CodeSnippet';
import { API_ENDPOINTS } from '../content/apiReference';
import { DEFAULT_SITE_URL } from '../content/site';

export default function DocsPage({ origin }) {
  const base = origin || DEFAULT_SITE_URL;
  return (
    <div className="wrap section measure">
      <h1>API Documentation</h1>
      <p className="lede">
        Free, keyless JSON API with CORS <code>*</code> and a limit of 100 requests per 15 minutes per IP address on each server instance.
      </p>

      <section className="section">
        <h2>Base URL</h2>
        <CodeSnippet label="Base URL" text={base} />
      </section>

      <section className="section">
        <h2>Endpoints</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Route</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {API_ENDPOINTS.map((ep) => (
                <tr key={ep.path}>
                  <td><code>{ep.method} {ep.path}</code></td>
                  <td>
                    {ep.summary}
                    <div className="muted" style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>{ep.query}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <h2>Error codes</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>HTTP</th>
                <th>Code</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>400</td>
                <td><code>MISSING_PARAM</code> / <code>INVALID_PARAM</code> / <code>INVALID_CIN</code></td>
                <td>Missing <code>q</code>, invalid pagination/year, or malformed CIN.</td>
              </tr>
              <tr>
                <td>404</td>
                <td><code>NOT_FOUND</code> / <code>UNKNOWN_YEAR</code> / <code>DATA_PENDING</code></td>
                <td>No matching record or year, or pending manual XLSX upload.</td>
              </tr>
              <tr>
                <td>429</td>
                <td><code>RATE_LIMITED</code></td>
                <td>Rate limit exceeded on this server instance.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
