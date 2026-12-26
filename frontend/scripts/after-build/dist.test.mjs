import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');

test('build emits prerendered pages, 404.html, SEO and GEO files', () => {
  for (const rel of ['index.html', 'docs/index.html', 'playground/index.html', 'guides/index.html', 'status/index.html', 'about/index.html', '404.html', 'robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'openapi.json', 'og-image.png', 'favicon.svg']) {
    assert.equal(existsSync(join(DIST, rel)), true, `Missing dist/${rel}`);
  }
  const notFound = readFileSync(join(DIST, '404.html'), 'utf8');
  assert.match(notFound, /noindex/i);
  assert.doesNotMatch(notFound, /rel="canonical"/i);
});
