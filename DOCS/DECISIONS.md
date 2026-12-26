# Design Decisions — RBI Lender Check API

## 2026-12-26 — Source attribution and RBI hyperlinking policy
- RBI's Disclaimer permits accurate reproduction without modification subject to acknowledging RBI as the source.
- The same page prohibits caching and links to RBI pages; therefore the API and portal attribute RBI in plain words and store `release_id` + `release_date` instead of hyperlinks to `rbi.org.in`.
- Personal email addresses are excluded from `registered.json` (both email-named columns and any cell containing `@`).

## 2026-12-26 — Registered and cancelled NBFC XLSX files
- RBI serves the registered and cancelled NBFC spreadsheets behind bot protection. Scripts never bypass or work around it.
- `ingest/read-lists.js` reads the two owner-downloaded `.xlsx` files from git-ignored `ingest/source/` and emits `data/registered.json` and `data/cancelled.json`.
- When those files are absent, the API transparently reports `registered_status: "awaiting_source_file"` and `cancelled_status: "awaiting_source_file"` rather than fabricating or copying third-party data.

## 2026-12-26 — Portal visual identity
- Derived from Reserve Bank compliance registers and archival stamp books, distinct from both `india-major-ports-cargo-api` (maritime navy/teal) and `india-ifsc-status-api` (ivory ledger/emerald/brass):
  - Cool slate paper (`#f4f6f9`), crisp white cards (`#ffffff`), deep indigo-charcoal ink (`#182230`), cobalt regulatory blue (`#1d4ed8`), muted vermilion (`#b91c1c`) for alerts/cancellations, slate-amber (`#92400e`) for penalties.
  - Typography: `Plus Jakarta Sans` (display), `IBM Plex Sans` (body), `IBM Plex Mono` (CINs, release IDs, JSON).
