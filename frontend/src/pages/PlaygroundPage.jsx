import { useEffect, useState } from 'react';
import CodeSnippet from '../components/CodeSnippet';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import StatusBadge from '../components/StatusBadge';
import { DEFAULT_SITE_URL } from '../content/site';

export default function PlaygroundPage({ origin }) {
  const [endpoint, setEndpoint] = useState('check');
  const [query, setQuery] = useState('Alpari');
  const [year, setYear] = useState('2026');
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [displayBase, setDisplayBase] = useState(origin || DEFAULT_SITE_URL);

  useEffect(() => {
    if (!origin && typeof window !== 'undefined') setDisplayBase(window.location.origin);
  }, [origin]);

  let path = '/v1/stats';
  if (endpoint === 'check') path = `/v1/lenders/check?q=${encodeURIComponent(query.trim())}`;
  else if (endpoint === 'alerts') path = '/v1/alerts?limit=10';
  else if (endpoint === 'cancelled') path = '/v1/cancelled?limit=10';
  else if (endpoint === 'penalties') path = `/v1/penalties?year=${encodeURIComponent(year.trim())}&limit=10`;
  else if (endpoint === 'meta') path = '/v1/meta';

  async function runRequest(e) {
    if (e) e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(path);
      setStatus(res.status);
      setResult(await res.json());
    } catch (err) {
      setStatus(0);
      setResult({ error: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="wrap section">
      <h1>Playground</h1>
      <p className="lede">Run live requests against the RBI Lender Check API.</p>
      <form className="playground-form" onSubmit={runRequest}>
        <CustomSelect
          id="endpoint-select"
          label="Endpoint"
          value={endpoint}
          onChange={setEndpoint}
          options={[
            { value: 'check', label: 'GET /v1/lenders/check?q=' },
            { value: 'alerts', label: 'GET /v1/alerts' },
            { value: 'cancelled', label: 'GET /v1/cancelled' },
            { value: 'penalties', label: 'GET /v1/penalties' },
            { value: 'stats', label: 'GET /v1/stats' },
            { value: 'meta', label: 'GET /v1/meta' },
          ]}
        />
        {endpoint === 'check' && (
          <label className="field" htmlFor="q-input">
            <span>Name or CIN</span>
            <input id="q-input" type="text" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        )}
        {endpoint === 'penalties' && (
          <label className="field" htmlFor="year-input">
            <span>Year</span>
            <input id="year-input" type="text" value={year} onChange={(e) => setYear(e.target.value)} />
          </label>
        )}
        <button type="submit" className="button" disabled={loading}>
          {loading ? 'Loading...' : 'Send request'}
        </button>
      </form>

      <CodeSnippet label="curl" text={`curl -s "${displayBase}${path}"`} />

      {result && (
        <section className="section--tight">
          <div style={{ marginBottom: '0.5rem' }}>
            <StatusBadge tone={status >= 200 && status < 300 ? 'ok' : status === 400 ? 'warn' : 'danger'}>
              HTTP {status}
            </StatusBadge>
          </div>
          <JsonViewer label="Response body" data={result} />
        </section>
      )}
    </div>
  );
}
