// Klantfoto's en social (front/UgcGallery.jsx), puur deel (getest in ugcGate.test.js):
//  - canEmbed: een Instagram- of TikTok-bericht zelf tonen (iframe) mag alleen als de winkel het aanzette (embeds,
//    de server geeft dan embed_url mee) én de bezoeker toestemming gaf voor marketingcookies (checkout/consent.js).
//    Alleen iframes van de vaste origins; nooit een script van de dienst. Anders: linkkaart met de foto van de winkel.
//  - hotspotPos: plek van een getagd product op de foto (x/y als deel van breedte/hoogte, geklemd op 0..1).

export const EMBED_ORIGINS = Object.freeze(['https://www.instagram.com/', 'https://www.tiktok.com/']);

/** Mag dit bericht als iframe? post: { embed_url }, embeds: instelling van de winkel, consent: getConsent(). */
export function canEmbed(post, { embeds = false, consent = null } = {}) {
  const url = typeof post?.embed_url === 'string' ? post.embed_url : '';
  if (!embeds || !consent?.marketing || !url) return false;
  return EMBED_ORIGINS.some((o) => url.startsWith(o)) && !/[\s"'<>`\\]/.test(url);
}

/** Wat de bezoeker ziet: 'embed' (bericht zelf), 'ask' (winkel toont berichten, maar nog geen toestemming) of 'card'. */
export function embedState(post, { embeds = false, consent = null } = {}) {
  if (canEmbed(post, { embeds, consent })) return 'embed';
  return embeds && post?.embed_url ? 'ask' : 'card';
}

export const clamp01 = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5; };
/** CSS-plek van een hotspot in procenten (de stip staat met zijn midden op het punt). */
export function hotspotPos(h) {
  return { left: `${Math.round(clamp01(h?.x) * 1000) / 10}%`, top: `${Math.round(clamp01(h?.y) * 1000) / 10}%` };
}

/** Link naar het bericht bij de dienst (alleen https op de vaste hosts, anders null). */
export function postLink(post) {
  const u = typeof post?.post_url === 'string' ? post.post_url : '';
  return /^https:\/\/(www\.)?(instagram|tiktok)\.com\/[^\s"'<>`\\]*$/.test(u) ? u : null;
}

export const NETWORK_LABEL = Object.freeze({ instagram: 'Instagram', tiktok: 'TikTok' });
