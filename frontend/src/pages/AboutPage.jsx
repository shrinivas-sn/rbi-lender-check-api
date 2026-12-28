import { useState } from 'react';
import about from '../content/about.json';
import identity from '../content/identity.json';

export default function AboutPage() {
  const { person, contact, project, portfolio = [] } = identity;
  const [selectedId, setSelectedId] = useState(contact.categories[0]?.id || 'bug');
  const selected = contact.categories.find((c) => c.id === selectedId) || contact.categories[0];

  const subject = encodeURIComponent(`[${project.slug}] ${selected.label}`);
  const body = encodeURIComponent(selected.fields.map((f) => `${f}:\n\n`).join(''));
  const mailHref = `mailto:${contact.primaryEmail}?subject=${subject}&body=${body}`;

  return (
    <div className="wrap section">
      <article className="about-article measure">
        <header>
          <h1>{`About ${project.name}`}</h1>
          <p className="lede">{about.summary}</p>
        </header>

        <section className="section">
          <h2>Why this API exists</h2>
          <p>{about.problem}</p>
          <p>{about.whyBuilt}</p>
        </section>

        <section className="section">
          <h2>Who it is for</h2>
          <ul className="plain">
            {about.audiences.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>

        <section className="section">
          <h2>How the data is made</h2>
          <p>{about.howMade}</p>
          <p>{`Source: ${project.sourceName}${project.sourceLicense ? ` — ${project.sourceLicense}` : ''}`}</p>
          {Array.isArray(project.notProvided) && project.notProvided.length > 0 && (
            <>
              <h3>What is not provided</h3>
              <ul className="plain">
                {project.notProvided.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </>
          )}
        </section>

        <section className="section">
          <h2>Creator &amp; source code</h2>
          <dl className="about-dl">
            <div><dt>Built by</dt><dd>{person.name}</dd></div>
            <div><dt>Website</dt><dd><a href={person.url} target="_blank" rel="noopener noreferrer">{person.url}</a></dd></div>
            <div><dt>Source code</dt><dd><a href={project.repo} target="_blank" rel="noopener noreferrer">{project.repo}</a></dd></div>
          </dl>
        </section>

        <section id="contact" className="section">
          <h2>Contact</h2>
          <div className="about-tabs" role="tablist" aria-label="Contact topic">
            {contact.categories.map((cat) => {
              const active = cat.id === selected.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(cat.id)}
                  className={active ? 'button' : 'button button--secondary'}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
          <div className="about-panel">
            <h3>{selected.label}</h3>
            <p className="muted">{selected.when}</p>
            <ul className="plain">
              {selected.fields.map((f) => <li key={f}>{f}</li>)}
            </ul>
            <div className="about-actions">
              <a href={mailHref} className="button">{`Compose email — ${contact.primaryEmail}`}</a>
              <a href={`${project.repo}/issues/new`} target="_blank" rel="noopener noreferrer" className="button button--secondary">
                Open GitHub issue
              </a>
            </div>
            <p className="muted" style={{ marginTop: '0.75rem', marginBottom: 0, fontSize: '0.875rem' }}>
              {'Backup email: '}
              <a href={`mailto:${contact.secondaryEmail}`}>{contact.secondaryEmail}</a>
            </p>
          </div>
        </section>

        {portfolio.length > 0 && (
          <section id="more-apis" className="section">
            <h2>{`More free India data APIs by ${person.name}`}</h2>
            <ul className="plain">
              {portfolio.map((p) => (
                <li key={p.portal}><a href={p.portal}>{p.name}</a> — {p.oneLiner}{p.category ? ` (${p.category})` : ''}</li>
              ))}
            </ul>
          </section>
        )}

        <p className="about-updated muted">{`Last updated: ${about.updated}`}</p>
      </article>
    </div>
  );
}
