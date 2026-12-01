export const SITE_NAME = 'India Criminal Law Crosswalk API';
export const DEFAULT_SITE_URL = 'https://india-criminal-law-crosswalk-api.vercel.app';

export function formatShortDate(iso) {
  if (!iso) return '01 Dec 2026';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '01 Dec 2026';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
