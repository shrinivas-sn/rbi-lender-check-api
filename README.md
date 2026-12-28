# RBI Lender Check API

Free, keyless REST API checking lenders against Reserve Bank of India NBFC lists, the forex Alert List, and monetary penalty press releases since January 2023.

- **Portal & API:** https://rbi-lender-check-api.vercel.app
- **Auth:** None (keyless)
- **CORS:** `*`
- **Rate limit:** 100 requests per 15 minutes per IP address on each server instance

## Endpoints

- `GET /health` — operational check without loading list files
- `GET /v1/lenders/check?q=` — search registered NBFCs, cancelled NBFCs, forex Alert List, and monetary penalties (returns up to 20 candidates marked `exact` or `partial`)
- `GET /v1/lenders/{cin}` — look up a registered NBFC by 21-character CIN
- `GET /v1/cancelled?limit=&offset=` — paged list of cancelled NBFCs (default 50, max 200)
- `GET /v1/alerts?limit=&offset=` — paged RBI forex Alert List (covers forex platforms, not loan apps)
- `GET /v1/penalties?q=&year=&limit=&offset=` — monetary penalty press releases with covered months
- `GET /v1/stats` — counts, list dates, and penalty coverage by year
- `GET /v1/meta` — dataset metadata and checksums

## Quarterly XLSX refresh (owner steps)

RBI serves the registered and cancelled NBFC spreadsheets behind bot protection, so scripts do not download them automatically. Each quarter:

1. Open the RBI NBFC lists page in a normal browser (`BS_NBFCList.aspx`).
2. Download both the **Registered NBFCs** XLSX and **Cancelled NBFCs** XLSX into `ingest/source/` (git-ignored).
3. Run:
   ```bash
   npm run ingest:lists
   npm test
   ```
   Personal email columns and any cell containing `@` are automatically stripped.
4. Commit the updated `data/registered.json`, `data/cancelled.json`, and `data/meta.json` and redeploy.

## Source & attribution

Data is reproduced accurately without modification from Reserve Bank of India publications, with acknowledgement of RBI as the source. In accordance with RBI website hyperlinking guidance, API responses and portal pages omit hyperlinks to RBI pages and return release numbers and dates instead.

<!-- identity:start -->
## Built by

Built and maintained by [Shrinivas Nemagoudar](https://www.shrinivasn.com/) ([GitHub](https://github.com/shrinivas-sn)). Why this API exists, and how to report a bug, a data error or a feature request: [About page](https://rbi-lender-check-api.vercel.app/about).
More free India data APIs by Shrinivas Nemagoudar: [37 more on the About page](https://rbi-lender-check-api.vercel.app/about#more-apis).
<!-- identity:end -->
