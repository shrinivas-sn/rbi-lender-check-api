import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="wrap section measure">
      <h1>Page not found</h1>
      <p className="lede">The page you requested does not exist on this portal.</p>
      <div className="hero-actions">
        <Link to="/" className="button">Back to home</Link>
        <Link to="/docs" className="button button--secondary">API docs</Link>
      </div>
    </div>
  );
}
