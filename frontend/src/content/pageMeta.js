import { GUIDES } from './guidesData.js';
import { SITE_NAME } from './site.js';

const PAGES = {
  '/': {
    title: 'RBI Lender Check API — NBFC, Alert & Penalty Lookup',
    description: 'Free, keyless REST API checking lenders against Reserve Bank of India NBFC lists, the forex Alert List, and monetary penalty releases since 2023.',
  },
  '/docs': {
    title: 'API Docs — RBI Lender Check API',
    description: 'Endpoint reference, pagination rules, response envelopes, and error codes for the RBI Lender Check API.',
  },
  '/playground': {
    title: 'Playground — RBI Lender Check API',
    description: 'Query lender checks, the forex Alert List, monetary penalties, and dataset statistics live in your browser.',
  },
  '/guides': {
    title: 'Guides — RBI Lender Check API',
    description: 'Practical guides on checking lenders against RBI lists, interpreting alert entries, and reviewing penalty release coverage.',
  },
  '/status': {
    title: 'Status — RBI Lender Check API',
    description: 'Dataset snapshot dates, list status, and penalty release coverage by year.',
  },
  '/about': {
    title: 'About — RBI Lender Check API',
    description: 'Why the RBI Lender Check API exists, how data is sourced without links to RBI, who built it, and how to report issues.',
  },
  '/404': {
    title: `Page Not Found — ${SITE_NAME}`,
    description: 'The requested page does not exist on the RBI Lender Check API portal.',
  },
};

export function metaForPath(pathname) {
  if (PAGES[pathname]) return PAGES[pathname];
  const match = pathname.match(/^\/guides\/([a-z0-9-]+)$/);
  if (match) {
    const guide = GUIDES.find((g) => g.id === match[1]);
    if (guide) {
      return {
        title: `${guide.title} — ${SITE_NAME}`,
        description: guide.summary,
        guide,
      };
    }
  }
  return PAGES['/404'];
}
