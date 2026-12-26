import { Link, useParams } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import { GUIDES } from '../content/guidesData';
import { DEFAULT_SITE_URL } from '../content/site';
import NotFoundPage from './NotFoundPage';

export default function GuideDetailPage({ origin }) {
  const { slug } = useParams();
  const guide = GUIDES.find((g) => g.id === slug);
  if (!guide) return <NotFoundPage />;
  const base = origin || DEFAULT_SITE_URL;

  return (
    <div className="wrap section measure">
      <p className="muted" style={{ fontSize: '0.86rem' }}>
        <Link to="/guides">Guides</Link> · Last updated {guide.modified || guide.date}
      </p>
      <h1>{guide.title}</h1>
      <p className="lede">{guide.summary}</p>

      {guide.sections.map((section) => (
        <section key={section.heading} className="section--tight">
          <h2>{section.heading}</h2>
          {section.paragraphs.map((p, idx) => <p key={idx}>{p}</p>)}
          {section.code && (
            <CodeSnippet
              label={section.code.label}
              text={section.code.text.replaceAll('{{BASE_URL}}', base)}
            />
          )}
        </section>
      ))}
    </div>
  );
}
