'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const SOURCE_DIR = path.join(ROOT_DIR, 'ingest', 'source');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const ALERT_URL = 'https://rbi.org.in/Scripts/bs_viewcontent.aspx?Id=4235';

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function stripTags(html) {
  return String(html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeRow(obj) {
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/e-?mail/i.test(k)) continue;
    if (v == null) {
      clean[k] = null;
      continue;
    }
    const str = String(v).trim();
    if (!str) {
      clean[k] = null;
    } else if (str.includes('@')) {
      // Remove personal email addresses even if placed inside another column
      clean[k] = null;
    } else {
      clean[k] = str;
    }
  }
  return clean;
}

function parseAlertHtml(html) {
  const asOnMatch = html.match(/Updated as on\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i);
  const asOn = asOnMatch ? asOnMatch[1].trim() : null;
  const rows = [];
  const trs = html.match(/<tr[\s\S]*?<\/tr>/gi) || [];
  for (const tr of trs) {
    const tds = [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripTags(m[1]));
    if (tds.length < 2) continue;
    // Expected columns: [Sr. No., Name of the Entity, Website(s)]
    const serial = tds[0];
    if (!/^\d+$/.test(serial)) continue;
    const name = tds[1] || null;
    const website = tds[2] || null;
    if (!name) continue;
    rows.push(
      sanitizeRow({
        sr_no: serial,
        name,
        website,
      }),
    );
  }
  return { as_on: asOn, rows };
}

function cellText(val) {
  if (val == null) return '';
  if (typeof val === 'object') {
    if (val.text) return String(val.text).trim();
    if (Array.isArray(val.richText)) return val.richText.map((r) => r.text).join('').trim();
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    if (val.result != null) return String(val.result).trim();
  }
  return String(val).trim();
}

async function readWorkbookRows(filePath, requiredHints = []) {
  const ExcelJS = require('exceljs');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(filePath);
  // RBI puts a merged title row above the real header, and the registered file
  // keeps ARCs on a second sheet. Read every sheet named for a current list.
  const sheets = wb.worksheets.filter((s, i) => i === 0 || /^arcs$/i.test(s.name.trim()));
  if (!sheets.length) throw new Error(`No worksheet found in ${filePath}`);

  let asOn = null;
  const allHeaders = new Set();
  const rows = [];

  for (const sheet of sheets) {
    let headers = null;
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values = Array.from(row.values.slice(1), cellText);
      const joined = values.join(' ');
      if (!asOn) {
        const m = joined.match(/as on\s+(\d{2}[./-]\d{2}[./-]\d{4}|[A-Za-z]+\s+\d{1,2},\s+\d{4})/i);
        if (m) asOn = m[1].trim();
      }
      if (!headers) {
        const distinct = new Set(values.filter(Boolean));
        const lower = joined.toLowerCase();
        if (distinct.size >= 2 && (!requiredHints.length || requiredHints.some((h) => lower.includes(h)))) {
          headers = values.map((v, i) => v || `col_${i + 1}`);
          headers.forEach((h) => allHeaders.add(h));
        }
        return;
      }
      // Data rows start with a serial number; this drops footnotes.
      if (!/^\d+$/.test(values[0] || '')) return;
      const rec = {};
      headers.forEach((h, i) => {
        rec[h] = values[i] ?? null;
      });
      rows.push(sanitizeRow(rec));
    });
    if (!headers) throw new Error(`Could not locate header row in ${filePath} (${sheet.name})`);
  }

  return { as_on: asOn, headers: [...allHeaders].filter((h) => !/e-?mail/i.test(h)), rows };
}

function findSourceFile(patterns) {
  if (!fs.existsSync(SOURCE_DIR)) return null;
  const files = fs.readdirSync(SOURCE_DIR);
  for (const f of files) {
    const lower = f.toLowerCase();
    if (patterns.some((p) => p.test(lower))) {
      return path.join(SOURCE_DIR, f);
    }
  }
  return null;
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const fetchedAt = new Date().toISOString();
  const metaPath = path.join(DATA_DIR, 'meta.json');
  const prevMeta = readJsonSafe(metaPath, {});

  // 1. Alert list (live fetch, fallback to saved HTML in ingest/source/)
  let alertBuf;
  let alertSource = 'live_fetch';
  try {
    const res = await fetch(ALERT_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!/Alert List/i.test(text)) throw new Error('Unexpected response (possible bot check)');
    alertBuf = Buffer.from(text, 'utf8');
  } catch (err) {
    const localHtml = findSourceFile([/alert.*\.html?$/i, /4235.*\.html?$/i]);
    if (!localHtml) {
      throw new Error(`Alert list fetch failed (${err.message}) and no saved HTML found in ingest/source/`);
    }
    alertBuf = fs.readFileSync(localHtml);
    alertSource = path.basename(localHtml);
  }
  const alertsParsed = parseAlertHtml(alertBuf.toString('utf8'));
  const alertsOut = {
    as_on: alertsParsed.as_on,
    fetched_at: fetchedAt,
    rows: alertsParsed.rows,
  };
  fs.writeFileSync(path.join(DATA_DIR, 'alerts.json'), JSON.stringify(alertsOut, null, 2) + '\n', 'utf8');
  console.log(`Alerts: ${alertsParsed.rows.length} rows (as on ${alertsParsed.as_on || 'unknown'})`);

  // 2. Registered NBFC XLSX (owner manual download only)
  const regFile = findSourceFile([/registered.*\.xlsx$/i, /nbfc.*reg.*\.xlsx$/i]);
  let regMeta = prevMeta.registered || { status: 'awaiting_source_file', as_on: null, count: 0, sha256: null };
  if (regFile) {
    const buf = fs.readFileSync(regFile);
    const parsed = await readWorkbookRows(regFile, ['cin', 'nbfc', 'company', 'name']);
    fs.writeFileSync(
      path.join(DATA_DIR, 'registered.json'),
      JSON.stringify({ as_on: parsed.as_on, headers: parsed.headers, rows: parsed.rows }, null, 2) + '\n',
      'utf8',
    );
    regMeta = {
      status: 'loaded',
      file: path.basename(regFile),
      as_on: parsed.as_on,
      count: parsed.rows.length,
      sha256: sha256(buf),
    };
    console.log(`Registered: ${parsed.rows.length} rows (as on ${parsed.as_on || 'unknown'})`);
  } else if (!fs.existsSync(path.join(DATA_DIR, 'registered.json'))) {
    fs.writeFileSync(
      path.join(DATA_DIR, 'registered.json'),
      JSON.stringify({ as_on: null, status: 'awaiting_source_file', headers: [], rows: [] }, null, 2) + '\n',
      'utf8',
    );
    console.log('Registered: awaiting manual XLSX download in ingest/source/');
  }

  // 3. Cancelled NBFC XLSX (owner manual download only)
  const canFile = findSourceFile([/cancel.*\.xlsx$/i]);
  let canMeta = prevMeta.cancelled || { status: 'awaiting_source_file', as_on: null, count: 0, sha256: null };
  if (canFile) {
    const buf = fs.readFileSync(canFile);
    const parsed = await readWorkbookRows(canFile, ['name', 'company', 'nbfc']);
    fs.writeFileSync(
      path.join(DATA_DIR, 'cancelled.json'),
      JSON.stringify({ as_on: parsed.as_on, headers: parsed.headers, rows: parsed.rows }, null, 2) + '\n',
      'utf8',
    );
    canMeta = {
      status: 'loaded',
      file: path.basename(canFile),
      as_on: parsed.as_on,
      count: parsed.rows.length,
      sha256: sha256(buf),
    };
    console.log(`Cancelled: ${parsed.rows.length} rows (as on ${parsed.as_on || 'unknown'})`);
  } else if (!fs.existsSync(path.join(DATA_DIR, 'cancelled.json'))) {
    fs.writeFileSync(
      path.join(DATA_DIR, 'cancelled.json'),
      JSON.stringify({ as_on: null, status: 'awaiting_source_file', headers: [], rows: [] }, null, 2) + '\n',
      'utf8',
    );
    console.log('Cancelled: awaiting manual XLSX download in ingest/source/');
  }

  const penaltiesData = readJsonSafe(path.join(DATA_DIR, 'penalties.json'), { covered_months: [], rows: [] });
  const meta = {
    ...prevMeta,
    name: 'RBI Lender Check API',
    latest_fetched_at: fetchedAt,
    fetched_date: fetchedAt.slice(0, 10),
    registered: regMeta,
    cancelled: canMeta,
    alerts: {
      status: 'loaded',
      source: alertSource,
      as_on: alertsParsed.as_on,
      count: alertsParsed.rows.length,
      sha256: sha256(alertBuf),
    },
    penalties: prevMeta.penalties || {
      status: penaltiesData.rows.length > 0 ? 'loaded' : 'not_yet_fetched',
      count: penaltiesData.rows.length,
      covered_months: penaltiesData.covered_months || [],
    },
    source: {
      name: 'Reserve Bank of India (NBFC lists, forex Alert List, and monetary penalty press releases)',
      license: 'RBI Disclaimer permits accurate reproduction without modification with appropriate acknowledgement of RBI as the source. Links to RBI pages and caching of RBI pages are omitted.',
    },
  };

  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  sanitizeRow,
  parseAlertHtml,
  readWorkbookRows,
};
