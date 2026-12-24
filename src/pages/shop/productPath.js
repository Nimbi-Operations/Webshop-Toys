// Productadres in de winkel: /p/<naam>--<ref> (zelfde regels als de server).
// De naam (p.slug, van de API) is alleen beschrijving; het product wordt gevonden op de ref erachter.
// Zonder slug (oude gegevens, winkelwagenregel) gewoon /p/<ref>: dat blijft werken.

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Pad van een product (object met ref/slug, of alleen een ref). */
export function productPath(p) {
  const ref = typeof p === 'object' && p ? p.ref : p;
  const slug = typeof p === 'object' && p ? String(p.slug || '') : '';
  return `/p/${SLUG.test(slug) ? `${slug}--` : ''}${encodeURIComponent(String(ref ?? ''))}`;
}

/** Ref uit het (al gedecodeerde) padstuk na /p/, met of zonder naam ervoor. */
export function refFromSegment(segment) {
  const s = String(segment ?? '');
  const m = s.match(/^[a-z0-9]+(?:-[a-z0-9]+)*--(\d+~.+)$/);
  return m ? m[1] : s;
}

/** Ref uit een pad /p/<…> (gecodeerd zoals in de adresbalk); null als het geen productpad is. */
export function refFromPath(path) {
  const m = String(path || '').match(/^\/p\/(.+)$/);
  if (!m) return null;
  let seg = m[1];
  try { seg = decodeURIComponent(seg); } catch { /* laten zoals het is */ }
  return refFromSegment(seg);
}
