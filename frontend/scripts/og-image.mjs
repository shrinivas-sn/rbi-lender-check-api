import { execFileSync } from 'node:child_process';
import { existsSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(FRONTEND, 'public', 'og-image.png');
const TMP_HTML = join(FRONTEND, '.og-image-render.html');

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const html = `<!doctype html>
<html><head><meta charset="utf-8" /><style>
body { margin:0; width:1200px; height:630px; background:#f4f6f9; color:#182230; font-family:system-ui,sans-serif; display:flex; flex-direction:column; justify-content:space-between; padding:58px 66px; box-sizing:border-box; border-top:12px solid #1d4ed8; }
.tag { display:inline-block; padding:8px 16px; border-radius:4px; background:#dbeafe; color:#1d4ed8; font-family:ui-monospace,monospace; font-size:20px; font-weight:700; }
h1 { font-size:60px; line-height:1.08; margin:26px 0 18px; }
p { font-size:27px; color:#4b5c72; margin:0; max-width:960px; line-height:1.35; }
.footer { display:flex; justify-content:space-between; font-family:ui-monospace,monospace; font-size:21px; color:#4b5c72; border-top:1px solid #cfd8e3; padding-top:22px; }
</style></head><body>
<div>
  <span class="tag">KEYLESS REST API · CORS * · RBI ACKNOWLEDGED</span>
  <h1>RBI Lender Check API</h1>
  <p>Check lenders against Reserve Bank of India NBFC lists, the forex Alert List, and monetary penalty releases since January 2023.</p>
</div>
<div class="footer">
  <span>GET /v1/lenders/check · /v1/alerts · /v1/penalties</span>
  <span>rbi-lender-check-api.vercel.app</span>
</div>
</body></html>`;

const browser = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!browser) throw new Error('No headless browser found.');
writeFileSync(TMP_HTML, html, 'utf8');
try {
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--window-size=1200,630', `--screenshot=${OUT}`, `file://${TMP_HTML.replace(/\\/g, '/')}`], { stdio: 'pipe' });
  console.log(`Saved ${OUT} (${statSync(OUT).size} bytes)`);
} finally {
  if (existsSync(TMP_HTML)) unlinkSync(TMP_HTML);
}
