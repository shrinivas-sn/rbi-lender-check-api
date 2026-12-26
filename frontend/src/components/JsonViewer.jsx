export default function JsonViewer({ label = 'JSON Response', data }) {
  const formatted = JSON.stringify(data, null, 2);
  return (
    <div className="code-box json-viewer">
      <div className="code-box__bar">
        <span>{label}</span>
      </div>
      <pre>
        <code>{formatted}</code>
      </pre>
    </div>
  );
}
