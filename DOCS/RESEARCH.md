# RBI Lender Check API

Researched 19/12/2026. Area: payments and fintech. **Question answered:** is this lender registered with RBI, was its registration cancelled, or is it on RBI's forex alert list?

**Verdict: go, rank 16/21** (gap 2x3 + demand 3x2 + data quality 1x2 + scope 1 + cadence 1).

| # | Criterion | Result |
|---|---|---|
| 1 | Source and licence | pass |
| 2 | Not well served | pass (differentiator: cancelled and alert lists, higher daily limit) |
| 3 | Cadence | unconfirmed: one quarter-end snapshot seen |
| 4 | Buildable v1 | pass, with a manual file download each quarter |
| 5 | Awesome-list fit | pass: can be keyless with CORS |

## Source and licence
- List page: https://rbi.org.in/Scripts/BS_NBFCList.aspx (page updated 15/10/2026; lists as on 30/09/2026; XLSX and PDF).
- Licence: https://rbi.org.in/Scripts/Disclaimer.aspx: "The material featured on this website may be reproduced accurately and without modification, subject to appropriate acknowledgement of the RBI as the source". Publish RBI's fields unchanged.
- Alert list: https://rbi.org.in/Scripts/bs_viewcontent.aspx?Id=4235 (HTML table, updated 19/11/2025). It covers forex trading platforms, not loan apps.

## Real records
Read in a normal Chrome window on 19/12/2026.
- Registered list, PDF page 3 of 295: row 1 `1 Finance P2P Private Limited | Ahmedabad | No | P2P | U64990GJ2023PTC146103 | Base`.
- Registered list, page 3: row 6 `5Paisa P2P Limited | Mumbai | No | P2P | U67120MH2017PLC302564 | Base`.
- Cancelled list, PDF page 1 of 136: row 1 `AGROHA SAVINGS LIMITED | New Delhi`. This list has no CIN column.
- Page 1 of the registered list counts 8,033 investment and credit companies, 150 Type-I, 93 micro finance, 91 housing finance and 60 core investment companies (table continues).

## Limits that shape the build
- **No scripted download.** RBI's file host returns a bot-protection page to scripts. The files open in a normal browser, so a person downloads both each quarter. Do not work around the protection.
- **Snapshots go stale.** RBI cancelled 36 registrations on 11/12/2026, after the 30/09/2026 list. Every answer must carry the list date, and "not found" must never be worded as "fake".
- **Name matching is the risk.** Cancelled lenders can only be matched by name. Return candidates; do not guess.
- Leave out the email column: many are personal addresses.

## v1 endpoints
`/v1/lenders/check?q=` (name or CIN: registered, cancelled, alert or not found, with list date), `/v1/lenders/{cin}`, `/v1/cancelled`, `/v1/alerts`, `/v1/stats`.

## Competitors
| Name | Free or paid | Key and limit | Updated | Covers v1 | Checked by |
|---|---|---|---|---|---|
| [LiquiLens](https://liquilens.in/developers/) | free tier | keyless 60/min, 200/day; free key 2,000/day | live 19/12/2026 | registered list only | called: `1 Finance P2P` found; `AGROHA SAVINGS` gave 0 results |
| RBI's own page | free | none | 30/09/2026 | files, no lookup | opened |
| GoCredit loan app checker | free website | not checked | not checked | website for people | search result only |
| @pipeworx RBI packages | free | keyless | 02/12/2026 | rates and penalties, not the register | read the npm pages |

LiquiLens misses the competitor bar on quota (200/day keyless, below 1,000) and on coverage (no cancelled or alert list). It does list cancellation press releases by title.

## Differentiator
One keyless call that also recognises cancelled lenders. If LiquiLens adds the cancelled list and lifts its limit, this idea loses its gap: check again before building.

## Demand
- RBI cancelled 150 NBFC registrations: [Business Today, 14/05/2026](https://www.businesstoday.in/industry/banks/story/major-crackdown-on-nbfcs-rbi-cancels-registration-of-150-firms-check-full-list-531566-2026-05-14).
- RBI cancelled 36 more on 11/12/2026 (read through LiquiLens's supervisory feed).
- Many lender and finance sites publish "how to check if a loan app is RBI registered" guides, and GoCredit built a checker ([press item](https://m.thewire.in/article/ptiprnews/gocredit-launches-free-loan-app-checker-to-verify-if-a-lending-app-is-real-fake-or-rbi-registered), date not checked).
- No developer request was found on GitHub issues or Stack Overflow.

Competitor search log: `scout-2026-12-19-round2.md`.

## Re-check 25/12/2026
- `https://api.liquilens.in/api/economic/rbi-actions?q=AGROHA` returned HTTP 200 with `X-RateLimit: 200` (still 200/day keyless; 2,000/day with a free key), no `Access-Control-Allow-Origin` header, and 15 recent penalty/direction press releases.
- `liquilens.in/developers/` now documents a `registration_ended` field for cancellations occurring *after* `register_as_on` (not the full historical 136-page cancelled list or forex alert list). Gap narrows slightly on post-snapshot cancellations, but full historical cancelled + alert lists and higher keyless CORS quota remain open.

## Penalties module (26/12/2026)
Full note: `rbi-penalty-lookup.md`. `node research/rbi-penalty-check/check-rbi-read.mjs` on the owner's PC: 2026-12 had 7 penalty releases, 3 parsed (64213, 64181, 64183). RBI scripted reading works for press releases, so penalties go from caution to go, as part of this API. The NBFC list files still need a manual download (above). RBI's Disclaimer also prohibits caching and links: return release number and date, not links.
