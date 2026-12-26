import test from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../dist-ssr/entry-server.js';
import { GUIDES } from '../src/content/guidesData.js';

test('SSR renders every portal route and guide without crashing', () => {
  const routes = ['/', '/docs', '/playground', '/guides', '/status', '/about', ...GUIDES.map((g) => `/guides/${g.id}`)];
  for (const route of routes) {
    const html = render(route, 'https://rbi-lender-check-api.vercel.app');
    assert.ok(html.length > 200, `Expected non-empty HTML for ${route}`);
    assert.match(html, /<h1/i, `Expected <h1> in ${route}`);
  }
});
