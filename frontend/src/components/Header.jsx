import { NavLink } from 'react-router-dom';
import { SITE_NAME } from '../content/site';

const LINKS = [
  { to: '/docs', label: 'Docs' },
  { to: '/playground', label: 'Playground' },
  { to: '/guides', label: 'Guides' },
  { to: '/status', label: 'Status' },
  { to: '/about', label: 'About' },
];

export default function Header() {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <NavLink to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">RBI</span>
          <span className="brand-name">{SITE_NAME}</span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => (isActive ? 'nav-link is-active' : 'nav-link')}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
