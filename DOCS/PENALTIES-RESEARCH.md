# India RBI Penalty Lookup API: full check (26/12/2026)

**Question answered:** has RBI fined this bank or lender, how much, when, under which provisions.

**Verdict: caution, one test from go. Rank 14/21** (gap 2x3 + demand 2x2 + data quality 1x2 + scope 1 + cadence 1).

| # | Criterion | Result |
|---|---|---|
| 1 | Source and licence | pass for copying; linking and caching clause needs care |
| 2 | Not well served | pass |
| 3 | Cadence | pass: penalty releases several times a month |
| 4 | Buildable v1 | unconfirmed: scripted month-archive read not tested |
| 5 | Awesome-list fit | pass: can be keyless with CORS |

## Source and licence
- Source: RBI press releases, month archive and one page per release (rbi.org.in, BS_PressReleaseDisplay.aspx).
- RBI Disclaimer and website policies, copyright: material "may be reproduced accurately and without modification, subject to appropriate acknowledgement".
- Same page, hyperlinking: "caching and links to, and the framing of this Web Site or any of the contents are prohibited"; inner-page links need RBI's prior permission. Safe design: return release number and date, not links, or write to RBI first. This also touches RBI Lender Check, whose research quoted only the copyright clause.
- Keep release text unchanged; label any category you add as yours.

## Real records
Read on 26/12/2026 through a fetch tool's stored copies, not through a scripted job:
- Release 64213, 17/12/2026: Sai Sanjivani Co-operative Bank, ₹6.00 lakh (order 09/12/2026).
- Release 64143, 07/12/2026: Himachal Pradesh Grameen Bank, ₹58 lakh (order 02/12/2026).
- Release 64015, 20/11/2026: Fusion Finance, ₹7.50 lakh (order 17/11/2026).

## Existing APIs and data
| Name | Offer | Gap |
|---|---|---|
| Pipeworx in-rbi-penalties | keyless HTTP and MCP; 50 calls/day without account, 200 with one | firms only, about last 3 months |
| LiquiLens | 200/day keyless (RBI Lender Check note, 25/12) | 15 recent releases |
| Zenodo "RBI monetary penalties on banks" v1.1 | CC BY 4.0, 897 records, 02/01/2023 to 16/12/2026 | files; banks only, no release text |
| PolicyCentral, RegOversight | web trackers | no API mentioned |
| s1d-labs/rbi (GitHub) | scraper code, no licence shown | no public API seen; do not reuse its code |

Not called by me: the sandbox blocks the Pipeworx and LiquiLens hosts.
Searched: web, npm, GitHub repositories. Not searched: PyPI, RapidAPI/Postman/Kaggle site search. Dedupe and prescreen gates not run.

## Demand
Builders have made a Pipeworx pack, a scraper, penalty dashboards and a coded research dataset. No developer request for an API found.

## Build notes
- RBI's press release RSS feed held 10 items covering about 1.5 days, so a daily job could miss penalties. Use the month archive (form post).
- A third-party scraper's README says the archive answers scripts without a bot check. Not verified.
- If a bot check appears, stop; do not work around it.
- Backfill: month archive. The Zenodo file can cross-check bank counts (credit its author).
- Add it to RBI Lender Check (one repo), e.g. /v1/penalties?q= and a penalties field on a lender.
- "No penalty found" must never read as a clean record; state the date range covered.

## The one test left
`node check-rbi-read.mjs` in research/rbi-penalty-check/ (Node 20+, 5 requests). Its parser was checked against a saved 2023 archive page. Three parsed releases means criterion 4 passes and this becomes go.
