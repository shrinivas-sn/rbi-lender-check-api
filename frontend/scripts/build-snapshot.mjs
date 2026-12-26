import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'frontend', 'src', 'generated', 'snapshot.json');
const metaPath = join(ROOT, 'data', 'meta.json');
const meta = JSON.parse(readFileSync(metaPath, 'utf8'));

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify(
    {
      latest_fetched_at: meta.latest_fetched_at,
      registered: meta.registered || { status: 'awaiting_source_file', as_on: null, count: 0 },
      cancelled: meta.cancelled || { status: 'awaiting_source_file', as_on: null, count: 0 },
      alerts: meta.alerts || { status: 'not_loaded', as_on: null, count: 0 },
      penalties: meta.penalties || { status: 'not_loaded', count: 0, by_year: {}, range: null },
    },
    null,
    2,
  ) + '\n',
  'utf8',
);
console.log('Wrote snapshot.json');
