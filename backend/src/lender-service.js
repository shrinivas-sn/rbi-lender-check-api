'use strict';

const fs = require('node:fs');
const path = require('node:path');

const SOURCE_NAME = 'Reserve Bank of India (NBFC lists, forex Alert List, and monetary penalty press releases)';
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
const MAX_CHECK_CANDIDATES = 20;

class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function normalize(val) {
  return String(val ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function parsePagination(query = {}) {
  let limit = DEFAULT_LIMIT;
  let offset = 0;
  if (query.limit !== undefined && query.limit !== '') {
    const n = Number(query.limit);
    if (!Number.isInteger(n) || n < 1 || n > MAX_LIMIT) {
      throw new ApiError(400, 'INVALID_PARAM', `limit must be an integer between 1 and ${MAX_LIMIT}.`);
    }
    limit = n;
  }
  if (query.offset !== undefined && query.offset !== '') {
    const n = Number(query.offset);
    if (!Number.isInteger(n) || n < 0) {
      throw new ApiError(400, 'INVALID_PARAM', 'offset must be a non-negative integer.');
    }
    offset = n;
  }
  return { limit, offset };
}

function getField(row, candidates) {
  for (const [k, v] of Object.entries(row)) {
    const lk = k.toLowerCase();
    if (candidates.some((c) => lk.includes(c))) {
      return v == null ? '' : String(v).trim();
    }
  }
  return '';
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function createLenderService(options = {}) {
  const dataDir = options.dataDir ?? path.resolve(__dirname, '..', '..', 'data');
  const meta = readJsonSafe(path.join(dataDir, 'meta.json'), {
    name: 'RBI Lender Check API',
    latest_fetched_at: new Date().toISOString(),
    registered: { status: 'awaiting_source_file', as_on: null, count: 0 },
    cancelled: { status: 'awaiting_source_file', as_on: null, count: 0 },
    alerts: { status: 'not_loaded', as_on: null, count: 0 },
    penalties: { status: 'not_loaded', count: 0, covered_months: [], range: null },
    source: { name: SOURCE_NAME, license: 'RBI Disclaimer permits accurate reproduction with acknowledgement.' },
  });

  let registeredCache = null;
  let cancelledCache = null;
  let alertsCache = null;
  let penaltiesCache = null;

  const getRegistered = () => (registeredCache ??= readJsonSafe(path.join(dataDir, 'registered.json'), { as_on: null, status: 'awaiting_source_file', rows: [] }));
  const getCancelled = () => (cancelledCache ??= readJsonSafe(path.join(dataDir, 'cancelled.json'), { as_on: null, status: 'awaiting_source_file', rows: [] }));
  const getAlerts = () => (alertsCache ??= readJsonSafe(path.join(dataDir, 'alerts.json'), { as_on: null, rows: [] }));
  const getPenaltiesData = () => (penaltiesCache ??= readJsonSafe(path.join(dataDir, 'penalties.json'), { covered_months: [], rows: [] }));

  function listDateSummary() {
    const reg = getRegistered();
    const can = getCancelled();
    const al = getAlerts();
    const pen = getPenaltiesData();
    const dates = [];
    if (reg.as_on) dates.push(`registered: ${reg.as_on}`);
    if (can.as_on) dates.push(`cancelled: ${can.as_on}`);
    if (al.as_on) dates.push(`alerts: ${al.as_on}`);
    if (pen.covered_months?.length) {
      dates.push(`penalties: ${pen.covered_months[0]} to ${pen.covered_months[pen.covered_months.length - 1]}`);
    }
    return dates.length ? dates.join('; ') : 'unavailable';
  }

  function matchText(haystack, needle) {
    const h = normalize(haystack);
    const n = normalize(needle);
    if (!h || !n) return null;
    if (h === n) return 'exact';
    if (h.includes(n)) return 'partial';
    return null;
  }

  function checkLender(rawQuery) {
    const q = String(rawQuery ?? '').trim();
    if (!q) {
      throw new ApiError(400, 'MISSING_PARAM', 'Missing required query parameter: q (company name or CIN).');
    }
    const qNorm = normalize(q);
    const reg = getRegistered();
    const can = getCancelled();
    const al = getAlerts();
    const pen = getPenaltiesData();

    const matches = [];

    // 1. Registered (match name or CIN)
    for (const row of reg.rows || []) {
      const name = getField(row, ['name', 'company', 'nbfc']);
      const cin = getField(row, ['cin', 'corporate identification']);
      const mCin = cin ? matchText(cin, qNorm) : null;
      const mName = name ? matchText(name, qNorm) : null;
      const matchType = mCin === 'exact' || mName === 'exact' ? 'exact' : mCin || mName;
      if (matchType) {
        matches.push({ list: 'registered', match: matchType, as_on: reg.as_on, record: row });
      }
    }

    // 2. Cancelled (match by name only)
    for (const row of can.rows || []) {
      const name = getField(row, ['name', 'company', 'nbfc']);
      const matchType = matchText(name, qNorm);
      if (matchType) {
        matches.push({ list: 'cancelled', match: matchType, as_on: can.as_on, record: row });
      }
    }

    // 3. Forex Alert List (match name or website)
    for (const row of al.rows || []) {
      const mName = matchText(row.name, qNorm);
      const mSite = row.website ? matchText(row.website, qNorm) : null;
      const matchType = mName === 'exact' || mSite === 'exact' ? 'exact' : mName || mSite;
      if (matchType) {
        matches.push({ list: 'alerts', match: matchType, as_on: al.as_on, record: row });
      }
    }

    // Sort exact before partial and cap at 20 candidates
    matches.sort((a, b) => (a.match === 'exact' ? -1 : 1) - (b.match === 'exact' ? -1 : 1));
    const candidates = matches.slice(0, MAX_CHECK_CANDIDATES);

    // 4. Penalties (match entity or title)
    const penaltyMatches = [];
    for (const p of pen.rows || []) {
      const mEntity = matchText(p.entity, qNorm);
      const mTitle = matchText(p.title, qNorm);
      const matchType = mEntity === 'exact' ? 'exact' : mEntity || mTitle;
      if (matchType) {
        penaltyMatches.push({ match: matchType, ...p });
      }
    }
    penaltyMatches.sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
    const penaltiesCapped = penaltyMatches.slice(0, MAX_CHECK_CANDIDATES);

    const listsFound = [...new Set(candidates.map((c) => c.list))];
    const penaltyRange = pen.covered_months?.length
      ? { from: pen.covered_months[0], to: pen.covered_months[pen.covered_months.length - 1] }
      : null;

    let status = 'found';
    let note = 'Matches are returned as candidates; verify exact legal entity name and registration status directly with RBI.';
    if (candidates.length === 0 && penaltiesCapped.length === 0) {
      status = 'not_found';
      note = `Not found in lists as on the list date (${listDateSummary()}). This does not show the lender is unregistered or fraudulent.`;
    } else if (penaltiesCapped.length === 0) {
      note = `No penalty found in covered months (${penaltyRange ? `${penaltyRange.from} to ${penaltyRange.to}` : 'none'}). This does not indicate a clean regulatory record.`;
    }

    return {
      data: {
        query: q,
        status,
        lists_found: listsFound,
        candidates,
        total_candidates: matches.length,
        penalties: penaltiesCapped,
        total_penalties: penaltyMatches.length,
        list_dates: {
          registered_as_on: reg.as_on,
          registered_status: reg.status ?? 'loaded',
          cancelled_as_on: can.as_on,
          cancelled_status: can.status ?? 'loaded',
          alerts_as_on: al.as_on,
          penalties_range: penaltyRange,
        },
        note,
      },
      meta: {
        count: candidates.length,
        query: q,
        truncated: matches.length > MAX_CHECK_CANDIDATES,
      },
    };
  }

  function getByCin(rawCin) {
    const cin = String(rawCin ?? '').trim().toUpperCase();
    if (!/^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(cin)) {
      throw new ApiError(400, 'INVALID_CIN', `Invalid CIN format: "${rawCin}". Expected a 21-character corporate identification number.`);
    }
    const reg = getRegistered();
    if (reg.status === 'awaiting_source_file') {
      throw new ApiError(404, 'DATA_PENDING', 'Registered NBFC list is awaiting manual XLSX file download from RBI.');
    }
    const row = (reg.rows || []).find((r) => getField(r, ['cin', 'corporate identification']).toUpperCase() === cin);
    if (!row) {
      throw new ApiError(
        404,
        'NOT_FOUND',
        `CIN ${cin} not found in the registered NBFC list as on ${reg.as_on || 'list date'}. This does not show the lender is unregistered or fraudulent.`,
      );
    }
    const name = getField(row, ['name', 'company', 'nbfc']);
    const pen = getPenaltiesData();
    const penalties = name
      ? (pen.rows || []).filter((p) => matchText(p.entity || p.title, name)).slice(0, MAX_CHECK_CANDIDATES)
      : [];
    return {
      data: {
        cin,
        status: 'registered',
        as_on: reg.as_on,
        record: row,
        penalties,
        penalties_range: pen.covered_months?.length
          ? { from: pen.covered_months[0], to: pen.covered_months[pen.covered_months.length - 1] }
          : null,
      },
      meta: { count: 1, cin },
    };
  }

  function getCancelledList(query) {
    const { limit, offset } = parsePagination(query);
    const can = getCancelled();
    const rows = can.rows || [];
    const slice = rows.slice(offset, offset + limit);
    return {
      data: slice,
      meta: {
        count: slice.length,
        total: rows.length,
        limit,
        offset,
        as_on: can.as_on,
        list_status: can.status ?? 'loaded',
      },
    };
  }

  function getAlertsList(query) {
    const { limit, offset } = parsePagination(query);
    const al = getAlerts();
    const rows = al.rows || [];
    const slice = rows.slice(offset, offset + limit);
    return {
      data: slice,
      meta: {
        count: slice.length,
        total: rows.length,
        limit,
        offset,
        as_on: al.as_on,
        note: 'The Alert List covers entities not authorised to deal in forex under FEMA, not loan apps.',
      },
    };
  }

  function getPenaltiesList(query = {}) {
    const { limit, offset } = parsePagination(query);
    const pen = getPenaltiesData();
    let rows = pen.rows || [];
    const q = query.q ? String(query.q).trim() : '';
    const year = query.year ? String(query.year).trim() : '';

    if (year) {
      if (!/^\d{4}$/.test(year)) {
        throw new ApiError(400, 'INVALID_PARAM', 'year must be a 4-digit year (for example 2026).');
      }
      const validYears = [...new Set(rows.map((r) => (r.release_date || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort();
      if (validYears.length > 0 && !validYears.includes(year)) {
        throw new ApiError(404, 'UNKNOWN_YEAR', `No penalties stored for year ${year}. Valid years: ${validYears.join(', ')}.`);
      }
      rows = rows.filter((r) => (r.release_date || '').startsWith(year));
    }
    if (q) {
      const qNorm = normalize(q);
      rows = rows.filter((r) => normalize(r.entity).includes(qNorm) || normalize(r.title).includes(qNorm));
    }

    const slice = rows.slice(offset, offset + limit);
    const range = pen.covered_months?.length
      ? { from: pen.covered_months[0], to: pen.covered_months[pen.covered_months.length - 1] }
      : null;

    return {
      data: slice,
      meta: {
        count: slice.length,
        total: rows.length,
        limit,
        offset,
        query: q || undefined,
        year: year || undefined,
        covered_range: range,
        note: `No penalty found in covered months (${range ? `${range.from} to ${range.to}` : 'none'}) does not mean a clean record.`,
      },
    };
  }

  function getStats() {
    const reg = getRegistered();
    const can = getCancelled();
    const al = getAlerts();
    const pen = getPenaltiesData();
    const byYear = {};
    for (const r of pen.rows || []) {
      const y = (r.release_date || 'unknown').slice(0, 4);
      byYear[y] = (byYear[y] || 0) + 1;
    }
    return {
      data: {
        registered: { count: (reg.rows || []).length, as_on: reg.as_on, status: reg.status ?? 'loaded' },
        cancelled: { count: (can.rows || []).length, as_on: can.as_on, status: can.status ?? 'loaded' },
        alerts: { count: (al.rows || []).length, as_on: al.as_on },
        penalties: {
          count: (pen.rows || []).length,
          by_year: byYear,
          covered_months: pen.covered_months?.length || 0,
          range: pen.covered_months?.length
            ? { from: pen.covered_months[0], to: pen.covered_months[pen.covered_months.length - 1] }
            : null,
        },
      },
      meta: { count: 1 },
    };
  }

  return {
    meta,
    checkLender,
    getByCin,
    getCancelledList,
    getAlertsList,
    getPenaltiesList,
    getStats,
  };
}

module.exports = {
  ApiError,
  SOURCE_NAME,
  createLenderService,
};
