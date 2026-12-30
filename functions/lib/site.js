// Site-wide settings for the Kikar Netanya.
export const BEDROOMS = 3;
// Address used in email links (SITE_URL overrides it, e.g. for a test deployment).
export const SITE_URL = (env, request) => String(env.SITE_URL || 'https://kikarnetanya.com').replace(/\/$/, '');
