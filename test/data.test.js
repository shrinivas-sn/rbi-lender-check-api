'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.resolve(__dirname, '..', 'data');

function containsAt(obj) {
  if (typeof obj === 'string') return obj.includes('@');
  if (Array.isArray(obj)) return obj.some(containsAt);
  if (obj && typeof obj === 'object') return Object.values(obj).some(containsAt);
  return false;
}

test('alerts.json has real RBI forex alert entries and no email addresses', () => {
  const alerts = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'alerts.json'), 'utf8'));
  assert.ok(alerts.rows.length > 20, `Expected >20 alert rows, got ${alerts.rows.length}`);
  assert.ok(alerts.rows.some((r) => /Alpari/i.test(r.name)));
  assert.equal(containsAt(alerts), false);
});

test('no committed data file contains an @ email address or rbi.org.in link', () => {
  for (const file of fs.readdirSync(DATA_DIR)) {
    if (!file.endsWith('.json')) continue;
    const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
    assert.equal(raw.includes('@'), false, `${file} contains @`);
    assert.doesNotMatch(raw, /https?:\/\/(?:www\.)?rbi\.org\.in/i, `${file} contains an RBI link`);
  }
});

test('registered and cancelled NBFC assertions run when owner XLSX files are loaded', (t) => {
  const reg = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'registered.json'), 'utf8'));
  const can = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'cancelled.json'), 'utf8'));
  if (reg.status === 'awaiting_source_file' || can.status === 'awaiting_source_file') {
    t.skip('Awaiting owner manual XLSX download from BS_NBFCList.aspx into ingest/source/');
    return;
  }
  const hasOneFinance = reg.rows.some((r) =>
    Object.values(r).some((v) => String(v || '').includes('U64990GJ2023PTC146103')),
  );
  assert.equal(hasOneFinance, true, 'Expected 1 Finance P2P Private Limited CIN U64990GJ2023PTC146103');
  const hasAgroha = can.rows.some((r) =>
    Object.values(r).some((v) => /AGROHA SAVINGS LIMITED/i.test(String(v || ''))),
  );
  assert.equal(hasAgroha, true, 'Expected AGROHA SAVINGS LIMITED in cancelled list');
});

test('penalties.json includes release 64213 when loaded', (t) => {
  const pPath = path.join(DATA_DIR, 'penalties.json');
  if (!fs.existsSync(pPath)) {
    t.skip('penalties.json not fetched yet');
    return;
  }
  const penalties = JSON.parse(fs.readFileSync(pPath, 'utf8'));
  const r64213 = penalties.rows.find((r) => String(r.release_id) === '64213');
  assert.ok(r64213, 'Expected release 64213');
  assert.equal(r64213.release_date, '2026-12-17');
  assert.match(r64213.entity || '', /^Sai Sanjivani/);
  assert.match(r64213.amount_text || '', /6\.00 lakh/i);
});
