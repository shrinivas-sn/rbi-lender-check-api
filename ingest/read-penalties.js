'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const PENALTIES_PATH = path.join(DATA_DIR, 'penalties.json');
const META_PATH = path.join(DATA_DIR, 'meta.json');

const BASE = 'https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx';
const UA = { 'User-Agent': 'public-api-research/0.1' };
const MONTHS = {
  Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
  Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12',
};

function hiddenFields(html) {
  const out = {};
  for (const tag of html.match(/<input[^>]+type="hidden"[^>]*>/g) ?? []) {
    const name = tag.match(/name="([^"]+)"/)?.[1];
    if (name) out[name] = tag.match(/value="([^"]*)"/)?.[1] ?? '';
  }
  return out;
}

function penaltyLinks(html) {
  const re = /<a[^>]+href=['"]?BS_PressReleaseDisplay\.aspx\?prid=(\d+)['"]?[^>]*>([^<]+)</g;
  return [...html.matchAll(re)]
    .map(([, prid, title]) => ({
      prid,
      title: title.replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim(),
    }))
    .filter((r) => /monetary penalty/i.test(r.title));
}

function extractEntity(title) {
  const m = String(title || '').match(/monetary penalty on\s+(.+)$/i);
  return m ? m[1].trim().replace(/[.;]+$/, '').trim() : null;
}

function parseReleaseDate(raw) {
  if (!raw) return null;
  const m = raw.match(/([A-Z][a-z]{2})\s+(\d{1,2}),\s+(\d{4})/);
  if (!m) return null;
  const mm = MONTHS[m[1]];
  if (!mm) return null;
  return `${m[3]}-${mm}-${m[2].padStart(2, '0')}`;
}

function parseRelease(html) {
  const text = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ');
  const dateRaw = text.match(/Date\s*:\s*([A-Z][a-z]{2} \d{1,2}, \d{4})/)?.[1] ?? null;
  const amountRaw = text.match(/(?:₹|`|Rs\.?)\s*[\d,.]+\s*(?:lakh|crore)?/i)?.[0] ?? null;
  return {
    release_date: parseReleaseDate(dateRaw),
    amount_text: amountRaw ? amountRaw.replace(/^`/, '₹').trim() : null,
  };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchPage(url, init = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers: { ...UA, ...init.headers }, signal: AbortSignal.timeout(25000) });
      const body = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return body;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await sleep(attempt * 5000);
    }
  }
  throw lastErr;
}

function buildMonthList(startYear, startMonth, endYear, endMonth) {
  const list = [];
  let y = startYear;
  let m = startMonth;
  while (y < endYear || (y === endYear && m <= endMonth)) {
    list.push({ year: String(y), month: String(m).padStart(2, '0'), key: `${y}-${String(m).padStart(2, '0')}` });
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return list;
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const args = process.argv.slice(2);
  const recentOnly = args.includes('--recent');

  const now = new Date();
  const endY = now.getUTCFullYear();
  const endM = now.getUTCMonth() + 1;

  const existing = fs.existsSync(PENALTIES_PATH)
    ? JSON.parse(fs.readFileSync(PENALTIES_PATH, 'utf8'))
    : { covered_months: [], rows: [] };

  const byId = new Map((existing.rows || []).map((r) => [String(r.release_id), r]));
  const covered = new Set(existing.covered_months || []);

  const months = (recentOnly
    ? buildMonthList(endM === 1 ? endY - 1 : endY, endM === 1 ? 12 : endM - 1, endY, endM)
    : buildMonthList(2023, 1, endY, endM).reverse()
  ).filter((m) => recentOnly || !covered.has(m.key));

  const formHtml = await fetchPage(BASE);
  const fields = hiddenFields(formHtml);
  if (!fields.__VIEWSTATE) {
    throw new Error('No form __VIEWSTATE on RBI press release page: possible bot check or change. Stopping.');
  }

  let fetchedCount = 0;
  let blocked = false;
  for (const { year, month, key } of months) {
    try {
      await sleep(1500);
      const listHtml = await fetchPage(BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ ...fields, hdnYear: year, hdnMonth: month }).toString(),
      });
      if (/captcha|access denied|bot protection|challenge/i.test(listHtml) && !/BS_PressReleaseDisplay\.aspx\?prid=/i.test(listHtml)) {
        console.error(`Possible bot check encountered on ${key}. Stopping safely and keeping collected data.`);
        blocked = true;
        break;
      }
      const links = penaltyLinks(listHtml);
      let newInMonth = 0;
      for (const item of links) {
        if (byId.has(item.prid)) continue;
        await sleep(1500);
        const relHtml = await fetchPage(`${BASE}?prid=${item.prid}`);
        if (/captcha|access denied|challenge/i.test(relHtml) && !/Date\s*:/i.test(relHtml)) {
          console.error(`Possible bot check on release ${item.prid}. Stopping safely.`);
          blocked = true;
          break;
        }
        const parsed = parseRelease(relHtml);
        byId.set(item.prid, {
          release_id: String(item.prid),
          release_date: parsed.release_date,
          title: item.title,
          entity: extractEntity(item.title),
          amount_text: parsed.amount_text,
        });
        fetchedCount++;
        newInMonth++;
        if (newInMonth % 10 === 0) {
          const midRows = [...byId.values()].sort((a, b) =>
            (b.release_date || '').localeCompare(a.release_date || '') || Number(b.release_id) - Number(a.release_id),
          );
          fs.writeFileSync(
            PENALTIES_PATH,
            JSON.stringify({ covered_months: [...covered].sort(), rows: midRows }, null, 2) + '\n',
            'utf8',
          );
        }
      }
      if (blocked) break;
      covered.add(key);
      console.log(`${key}: ${links.length} listed, ${newInMonth} newly fetched (total stored: ${byId.size})`);

      // Checkpoint write each month so progress is never lost
      const snapshotRows = [...byId.values()].sort((a, b) =>
        (b.release_date || '').localeCompare(a.release_date || '') || Number(b.release_id) - Number(a.release_id),
      );
      const sortedMonths = [...covered].sort();
      fs.writeFileSync(
        PENALTIES_PATH,
        JSON.stringify({ covered_months: sortedMonths, rows: snapshotRows }, null, 2) + '\n',
        'utf8',
      );
    } catch (err) {
      console.error(`Error on ${key}: ${err.message}. Stopping safely and keeping collected data.`);
      blocked = true;
      break;
    }
  }

  const finalRows = [...byId.values()].sort((a, b) =>
    (b.release_date || '').localeCompare(a.release_date || '') || Number(b.release_id) - Number(a.release_id),
  );
  const sortedMonths = [...covered].sort();
  const byYear = {};
  for (const r of finalRows) {
    const y = (r.release_date || 'unknown').slice(0, 4);
    byYear[y] = (byYear[y] || 0) + 1;
  }

  const outText = JSON.stringify({ covered_months: sortedMonths, rows: finalRows }, null, 2) + '\n';
  fs.writeFileSync(PENALTIES_PATH, outText, 'utf8');

  const meta = fs.existsSync(META_PATH) ? JSON.parse(fs.readFileSync(META_PATH, 'utf8')) : {};
  meta.penalties = {
    status: blocked ? 'partial' : 'loaded',
    count: finalRows.length,
    by_year: byYear,
    covered_months: sortedMonths,
    range: sortedMonths.length ? { from: sortedMonths[0], to: sortedMonths[sortedMonths.length - 1] } : null,
    sha256: crypto.createHash('sha256').update(outText).digest('hex'),
  };
  meta.latest_fetched_at = new Date().toISOString();
  meta.fetched_date = meta.latest_fetched_at.slice(0, 10);
  fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2) + '\n', 'utf8');

  console.log(`Penalties done: fetched ${fetchedCount} new, total ${finalRows.length}, by_year=${JSON.stringify(byYear)}`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  hiddenFields,
  penaltyLinks,
  extractEntity,
  parseReleaseDate,
  parseRelease,
  buildMonthList,
};
