export const GUIDES = [
  {
    id: 'checking-lenders-safely',
    title: 'Check lenders without false certainty',
    summary: 'How to read candidate matches, list dates, and not_found responses from /v1/lenders/check.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'Candidate matching across all lists',
        paragraphs: [
          'The /v1/lenders/check endpoint searches registered NBFCs (by name or CIN), cancelled NBFCs (by name only), the forex Alert List (by name or website), and monetary penalty press releases in one call. It returns up to 20 candidates labeled exact or partial and never guesses one answer for a partial match.',
          'When no match appears, status is not_found along with every list date. That does not prove a lender is unregistered or fraudulent — snapshots can lag behind recent cancellations.',
        ],
        code: {
          label: 'Check a name against all lists',
          text: 'curl -s "{{BASE_URL}}/v1/lenders/check?q=Alpari"',
        },
      },
      {
        heading: 'Inspecting snapshot dates and pending spreadsheets',
        paragraphs: [
          'Because RBI protects the NBFC spreadsheet downloads from scripts, registered and cancelled XLSX files are loaded locally after manual download. Call /v1/stats to inspect each list status and snapshot date before displaying results.',
        ],
        code: {
          label: 'Check list counts and dates',
          text: 'curl -s "{{BASE_URL}}/v1/stats"',
        },
      },
    ],
  },
  {
    id: 'forex-alert-list-limits',
    title: 'The RBI forex Alert List',
    summary: 'Query the Reserve Bank of India Alert List and understand why it covers forex platforms rather than loan apps.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'What the Alert List covers',
        paragraphs: [
          'The Alert List contains names of entities that are neither authorised to deal in forex under the Foreign Exchange Management Act nor authorised to operate electronic trading platforms for forex transactions. It does not cover loan apps or retail lending ownership.',
          'Use /v1/alerts with limit and offset to page through the published snapshot.',
        ],
        code: {
          label: 'List forex Alert List entries',
          text: 'curl -s "{{BASE_URL}}/v1/alerts?limit=10"',
        },
      },
      {
        heading: 'Checking metadata without RBI links',
        paragraphs: [
          'In line with RBI hyperlinking guidance, responses acknowledge Reserve Bank of India as the source without embedding links to RBI website pages.',
        ],
        code: {
          label: 'Read source metadata',
          text: 'curl -s "{{BASE_URL}}/v1/meta"',
        },
      },
    ],
  },
  {
    id: 'rbi-monetary-penalties',
    title: 'RBI monetary penalty releases',
    summary: 'Filter Reserve Bank of India penalty releases by entity name or year while tracking covered months.',
    date: '2026-12-26',
    modified: '2026-12-26',
    sections: [
      {
        heading: 'Filtering by year and entity name',
        paragraphs: [
          'Penalty press releases are indexed from the monthly Reserve Bank of India press release archive starting January 2023. Each record preserves release_id, release_date, title, extracted entity, and amount_text exactly as printed.',
          'If no penalty is returned, display the covered month range from meta.covered_range. A missing match never proves a clean regulatory record.',
        ],
        code: {
          label: 'Filter penalties for 2026',
          text: 'curl -s "{{BASE_URL}}/v1/penalties?year=2026&limit=10"',
        },
      },
      {
        heading: 'Checking cancelled list pagination',
        paragraphs: [
          'The /v1/cancelled endpoint supports limit (default 50, max 200) and offset pagination once the official cancelled NBFC XLSX file has been loaded.',
        ],
        code: {
          label: 'Query cancelled NBFC page',
          text: 'curl -s "{{BASE_URL}}/v1/cancelled?limit=10"',
        },
      },
    ],
  },
];
