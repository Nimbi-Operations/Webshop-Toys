// Markt van de winkel (zonder imports): submap in het adres (/en-gb/...) en de markt-ID die de winkel bij
// leesverzoeken meestuurt (?mk=), zodat de Storefront-API prijzen in de markt geeft.

const S = { prefix: null, id: null };
const SEGMENT = /^[a-z]{2}(-[a-z]{2})?$/;

/** Winkelroot met de submap van een markt als het adres daarmee begint (root: BASE_PATH, bijv. '' of /shop). */
export function marketRoot(root, pathname = (typeof window !== 'undefined' ? window.location.pathname : '')) {
  const rest = String(pathname || '').slice(String(root || '').length);
  const seg = rest.split('/')[1] || '';
  S.prefix = SEGMENT.test(seg) ? seg : null;
  return S.prefix ? `${root}/${S.prefix}` : root;
}
export const marketPrefix = () => S.prefix;
export const setMarketId = (id) => { S.id = id ? String(id) : null; };
export const marketId = () => S.id;

/** Pad voor de Storefront-API met ?mk= bij leesverzoeken (productlijsten, product, widgets, zoeken); de server negeert het elders. */
export function withMarket(path, method = 'GET') {
  if (!S.id || method !== 'GET' || /[?&]mk=/.test(path)) return path;
  return `${path}${path.includes('?') ? '&' : '?'}mk=${encodeURIComponent(S.id)}`;
}
