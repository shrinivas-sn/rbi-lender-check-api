'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/app');

function makeFixtureDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rbi-lender-test-'));
  fs.writeFileSync(
    path.join(dir, 'registered.json'),
    JSON.stringify({
      as_on: '2026-09-30',
      rows: [
        { Name: '1 Finance P2P Private Limited', City: 'Ahmedabad', CIN: 'U64990GJ2023PTC146103' },
        { Name: 'Example Finance Ltd', City: 'Mumbai', CIN: 'U65990MH2020PLC123456' },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(dir, 'cancelled.json'),
    JSON.stringify({
      as_on: '2026-09-30',
      rows: [
        { Name: 'AGROHA SAVINGS LIMITED', City: 'New Delhi' },
        { Name: 'Example Holdings Pvt Ltd', City: 'Pune' },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(dir, 'alerts.json'),
    JSON.stringify({
      as_on: 'November 19, 2025',
      rows: [{ sr_no: '1', name: 'Alpari', website: 'https://alpari.com' }],
    }),
  );
  fs.writeFileSync(
    path.join(dir, 'penalties.json'),
    JSON.stringify({
      covered_months: ['2026-12'],
      rows: [
        {
          release_id: '64213',
          release_date: '2026-12-17',
          title: 'RBI imposes monetary penalty on Sai Sanjivani Co-operative Bank Ltd',
          entity: 'Sai Sanjivani Co-operative Bank Ltd',
          amount_text: '₹6.00 lakh',
        },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(dir, 'meta.json'),
    JSON.stringify({
      name: 'RBI Lender Check API',
      latest_fetched_at: '2026-12-26T00:00:00Z',
      registered: { status: 'loaded', as_on: '2026-09-30', count: 2 },
      cancelled: { status: 'loaded', as_on: '2026-09-30', count: 2 },
      alerts: { status: 'loaded', as_on: 'November 19, 2025', count: 1 },
      penalties: { status: 'loaded', count: 1, covered_months: ['2026-12'] },
      source: { name: 'RBI', license: 'RBI Disclaimer' },
    }),
  );
  return dir;
}

function startServer(options = {}) {
  const { app } = createApp({ quiet: true, rateLimit: false, ...options });
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      resolve({
        baseUrl: `http://127.0.0.1:${server.address().port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('check by CIN, cancelled name, partial name, unknown name, and missing q', async () => {
  const dir = makeFixtureDir();
  const srv = await startServer({ dataDir: dir });
  try {
    // Missing q -> 400
    const bad = await fetch(`${srv.baseUrl}/v1/lenders/check`);
    assert.equal(bad.status, 400);
    assert.equal(bad.headers.get('cache-control'), 'no-store');

    // Exact CIN
    const byCin = await fetch(`${srv.baseUrl}/v1/lenders/check?q=U64990GJ2023PTC146103`);
    assert.equal(byCin.status, 200);
    const cinJson = await byCin.json();
    assert.equal(cinJson.data.status, 'found');
    assert.equal(cinJson.data.candidates[0].list, 'registered');
    assert.equal(cinJson.data.candidates[0].match, 'exact');

    // Cancelled name
    const byCan = await fetch(`${srv.baseUrl}/v1/lenders/check?q=AGROHA%20SAVINGS%20LIMITED`);
    assert.equal(byCan.status, 200);
    const canJson = await byCan.json();
    assert.equal(canJson.data.lists_found.includes('cancelled'), true);

    // Partial name returns multiple candidates without picking one
    const partial = await fetch(`${srv.baseUrl}/v1/lenders/check?q=Example`);
    const partJson = await partial.json();
    assert.equal(partJson.data.candidates.length, 2);
    assert.ok(partJson.data.candidates.every((c) => c.match === 'partial'));

    // Unknown name -> not_found with date and caveat
    const unk = await fetch(`${srv.baseUrl}/v1/lenders/check?q=CompletelyUnknownEntity999`);
    const unkJson = await unk.json();
    assert.equal(unkJson.data.status, 'not_found');
    assert.match(unkJson.data.note, /2026-09-30/);
    assert.match(unkJson.data.note, /does not show the lender is unregistered or fraudulent/i);

    // Penalties filter and invalid year
    const pen = await fetch(`${srv.baseUrl}/v1/penalties?q=Sanjivani&year=2026`);
    const penJson = await pen.json();
    assert.equal(penJson.data.length, 1);
    assert.equal(penJson.data[0].release_id, '64213');

    const badYear = await fetch(`${srv.baseUrl}/v1/penalties?year=2099`);
    assert.equal(badYear.status, 404);
    assert.equal(badYear.headers.get('cache-control'), 'no-store');
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('health returns 200 no-store and CORS *, stats and paging work', async () => {
  const dir = makeFixtureDir();
  const srv = await startServer({ dataDir: dir });
  try {
    const h = await fetch(`${srv.baseUrl}/health`);
    assert.equal(h.status, 200);
    assert.equal(h.headers.get('cache-control'), 'no-store');
    assert.equal(h.headers.get('access-control-allow-origin'), '*');

    const a = await fetch(`${srv.baseUrl}/v1/alerts?limit=1&offset=0`);
    assert.equal(a.status, 200);
    const aj = await a.json();
    assert.equal(aj.data.length, 1);
    assert.equal(aj.meta.total, 1);

    const s = await fetch(`${srv.baseUrl}/v1/stats`);
    assert.equal(s.status, 200);
    const sj = await s.json();
    assert.equal(sj.data.registered.count, 2);
    assert.equal(sj.data.cancelled.count, 2);
  } finally {
    await srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
