import { withMoreApis } from './more-apis.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { API_ENDPOINTS } from '../src/content/apiReference.js';
import { ATTRIBUTION, SITE_NAME } from '../src/content/site.js';

const CONTENT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');
const IDENTITY = JSON.parse(readFileSync(join(CONTENT_DIR, 'identity.json'), 'utf8'));
const MANIFEST = JSON.parse(readFileSync(join(CONTENT_DIR, '..', '..', '..', 'api.json'), 'utf8'));
const DATA_DATE = JSON.parse(readFileSync(join(CONTENT_DIR, '..', '..', '..', 'data', 'meta.json'), 'utf8')).latest_fetched_at.slice(0, 10);

export function buildLlmsTxt(...args) {
  return withMoreApis(baseLlmsTxt(...args));
}

function baseLlmsTxt(siteUrl) {
  return [
    `# ${SITE_NAME}`,
    '',
    `> Free, keyless JSON REST API checking lenders against Reserve Bank of India NBFC lists, the forex Alert List, and monetary penalty releases since 2023.`,
    '',
    `Base URL: ${siteUrl}`,
    `Attribution: ${ATTRIBUTION}`,
    '',
    '## Endpoints',
    ...API_ENDPOINTS.map((ep) => `- \`${ep.method} ${ep.path}\` — ${ep.summary}`),
    '',
    '## Example requests',
    ...MANIFEST.routes.filter((r) => r.kind === 'api').map((r) => `- ${siteUrl}${r.path}`),
    '',
    '## About',
    `- About and contact: ${siteUrl}/about`,
    `- Maintainer: ${IDENTITY.person.name} (${IDENTITY.person.url})`,
    `- Source code: ${IDENTITY.project.repo}`,
    '',
  ].join('\n');
}

export function buildLlmsFullTxt(siteUrl) {
  const sections = API_ENDPOINTS.map(
    (ep) => `### ${ep.method} ${ep.path}\n${ep.summary}\n${ep.query}\n\n\`\`\`bash\ncurl -s "${siteUrl}${ep.example}"\n\`\`\``,
  );
  return [buildLlmsTxt(siteUrl), '## Detailed Reference', ...sections, ''].join('\n\n');
}

export function buildOpenApiSpec(siteUrl) {
  const paths = {};
  for (const ep of API_ENDPOINTS) {
    paths[ep.path] = {
      get: {
        summary: ep.summary,
        responses: {
          200: { description: 'Successful JSON envelope `{ success: true, data, meta }`' },
          400: { description: 'Validation error' },
          404: { description: 'Not found or awaiting manual XLSX download' },
          429: { description: 'Rate limit exceeded' },
        },
      },
    };
  }
  return {
    openapi: '3.1.0',
    info: {
      title: SITE_NAME,
      version: '1.0.0',
      description: 'Keyless REST API checking lenders against Reserve Bank of India NBFC lists, Alert List, and penalty releases.',
      contact: {
        name: IDENTITY.person.name,
        url: `${siteUrl}/about#contact`,
        email: IDENTITY.contact.primaryEmail,
      },
    },
    servers: [{ url: siteUrl }],
    paths,
  };
}

export function buildSitemapXml(siteUrl, routes) {
  const urls = routes
    .map(
      (r) =>
        `  <url>\n    <loc>${siteUrl}${r === '/' ? '/' : r}</loc>\n    <lastmod>${DATA_DATE}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${r === '/' ? '1.0' : '0.8'}</priority>\n  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function writeSeoAndGeoFiles(distDir, siteUrl, routes) {
  writeFileSync(join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8');
  writeFileSync(join(distDir, 'sitemap.xml'), buildSitemapXml(siteUrl, routes), 'utf8');
  writeFileSync(join(distDir, 'llms.txt'), buildLlmsTxt(siteUrl), 'utf8');
  writeFileSync(join(distDir, 'llms-full.txt'), buildLlmsFullTxt(siteUrl), 'utf8');
  writeFileSync(join(distDir, 'openapi.json'), `${JSON.stringify(buildOpenApiSpec(siteUrl), null, 2)}\n`, 'utf8');
}
