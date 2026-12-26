import StatusBadge from '../components/StatusBadge';
import snapshot from '../generated/snapshot.json';

export default function StatusPage() {
  const years = Object.entries(snapshot.penalties.by_year || {}).sort((a, b) => b[0].localeCompare(a[0]));
  return (
    <div className="wrap section">
      <h1>Status &amp; List Dates</h1>
      <p className="lede">Snapshot coverage across all four Reserve Bank of India sources.</p>

      <div className="table-wrap" style={{ marginTop: '1.25rem' }}>
        <table>
          <thead>
            <tr>
              <th>List</th>
              <th>Status</th>
              <th>As on / Range</th>
              <th>Rows</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Registered NBFCs</td>
              <td><StatusBadge tone={snapshot.registered.status === 'loaded' ? 'ok' : 'warn'}>{snapshot.registered.status}</StatusBadge></td>
              <td>{snapshot.registered.as_on || 'Awaiting manual XLSX'}</td>
              <td><code>{snapshot.registered.count.toLocaleString('en-IN')}</code></td>
            </tr>
            <tr>
              <td>Cancelled NBFCs</td>
              <td><StatusBadge tone={snapshot.cancelled.status === 'loaded' ? 'ok' : 'warn'}>{snapshot.cancelled.status}</StatusBadge></td>
              <td>{snapshot.cancelled.as_on || 'Awaiting manual XLSX'}</td>
              <td><code>{snapshot.cancelled.count.toLocaleString('en-IN')}</code></td>
            </tr>
            <tr>
              <td>Forex Alert List</td>
              <td><StatusBadge tone="ok">{snapshot.alerts.status}</StatusBadge></td>
              <td>{snapshot.alerts.as_on || '—'}</td>
              <td><code>{snapshot.alerts.count.toLocaleString('en-IN')}</code></td>
            </tr>
            <tr>
              <td>Monetary Penalties</td>
              <td><StatusBadge tone={snapshot.penalties.status === 'loaded' ? 'ok' : 'warn'}>{snapshot.penalties.status}</StatusBadge></td>
              <td>{snapshot.penalties.range ? `${snapshot.penalties.range.from} to ${snapshot.penalties.range.to}` : '—'}</td>
              <td><code>{snapshot.penalties.count.toLocaleString('en-IN')}</code></td>
            </tr>
          </tbody>
        </table>
      </div>

      {years.length > 0 && (
        <section className="section">
          <h2>Penalties by year</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Year</th><th>Releases</th></tr>
              </thead>
              <tbody>
                {years.map(([yr, cnt]) => (
                  <tr key={yr}><td><code>{yr}</code></td><td><code>{cnt}</code></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
