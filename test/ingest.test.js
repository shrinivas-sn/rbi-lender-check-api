'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeRow, parseAlertHtml } = require('../ingest/read-lists');
const { extractEntity, parseReleaseDate, parseRelease } = require('../ingest/read-penalties');

test('sanitizeRow strips email columns and any cell containing @', () => {
  const row = sanitizeRow({
    Name: 'Example NBFC',
    'Email ID': 'person@example.com',
    Contact: 'reach me at hidden@example.org',
    CIN: 'U64990GJ2023PTC146103',
  });
  assert.equal('Email ID' in row, false);
  assert.equal(row.Contact, null);
  assert.equal(row.Name, 'Example NBFC');
  assert.equal(row.CIN, 'U64990GJ2023PTC146103');
});

test('parseAlertHtml extracts alert date and numbered rows', () => {
  const html = `
    <p>Alert List (Updated as on November 19, 2025)</p>
    <table>
      <tr><td>Sr. No.</td><td>Name</td><td>Website</td></tr>
      <tr><td>1</td><td>Alpari</td><td>https://alpari.com</td></tr>
      <tr><td>2</td><td>Anyfx</td><td>https://anyfx.in</td></tr>
    </table>
  `;
  const parsed = parseAlertHtml(html);
  assert.equal(parsed.as_on, 'November 19, 2025');
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].name, 'Alpari');
});

test('penalty release parser extracts date, amount_text, and entity', () => {
  assert.equal(
    extractEntity('RBI imposes monetary penalty on Sai Sanjivani Co-operative Bank Ltd'),
    'Sai Sanjivani Co-operative Bank Ltd',
  );
  assert.equal(extractEntity('RBI issues directions to Example Bank'), null);
  assert.equal(parseReleaseDate('Dec 17, 2026'), '2026-12-17');
  const parsed = parseRelease('<div>Date : Dec 17, 2026</div><p>penalty of ₹6.00 lakh on the bank.</p>');
  assert.equal(parsed.release_date, '2026-12-17');
  assert.equal(parsed.amount_text, '₹6.00 lakh');
});
