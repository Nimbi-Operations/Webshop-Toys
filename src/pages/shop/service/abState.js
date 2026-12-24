// A/B-testen in de winkel: verdeling en het toepassen van varianten (zonder imports, zodat checkout/ui.jsx en
// ShopPage dit kunnen gebruiken zonder kringverwijzing). Zelfde hash en paden als de server
// (zelfde toewijzing als de server: fnv1a, assignVariant).

/** FNV-1a 32-bit. */
export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
export function assignVariant(experimentId, vid, variants) {
  const list = (variants || []).filter((v) => Number(v.weight) > 0);
  if (!list.length) return null;
  const total = list.reduce((a, v) => a + Number(v.weight), 0);
  const x = (fnv1a(`${experimentId}:${vid}`) / 0x100000000) * total;
  let acc = 0;
  for (const v of list) { acc += Number(v.weight); if (x < acc) return v.key; }
  return list[list.length - 1].key;
}

const PATHS = {
  checkout: { express_buy_now: ['express', 'buy_now'], express_one_step: ['express', 'one_step'], apple_pay: ['express', 'apple_pay'], google_pay: ['express', 'google_pay'], gift_wrap: ['gift', 'wrap'] },
  widgets: { free_shipping_bar: ['free_shipping_bar', 'enabled'], badges: ['badges', 'enabled'], ratings_in_lists: ['ratings_in_lists'], newsletter_popup: ['newsletter', 'enabled'],
    assistant: ['assistant', 'enabled'], recent_purchases: ['social_proof', 'recent_purchases', 'enabled'], viewers_now: ['social_proof', 'viewers_now', 'enabled'],
    sold_recently: ['social_proof', 'sold_recently', 'enabled'], low_stock: ['social_proof', 'low_stock', 'enabled'], delivery_promise: ['delivery', 'enabled'],
    lowest_price: ['lowest_price', 'enabled'], review_questions: ['reviews', 'questions'] },
};
function setPath(obj, path, val) {
  if (!obj || typeof obj !== 'object') return obj;
  const [k, ...rest] = path;
  if (!Object.prototype.hasOwnProperty.call(obj, k)) return obj;
  if (!rest.length) return { ...obj, [k]: val };
  return { ...obj, [k]: setPath(obj[k], rest, val) };
}

// Toewijzing van deze bezoeker (door ShopService gezet): { kind: { id, key, options } }.
const AB = { byKind: {}, version: 0 };
export function setAssignments(list) { AB.byKind = {}; for (const a of list || []) AB.byKind[a.kind] = a; AB.version += 1; }
export const abVersion = () => AB.version;
export const assignmentFor = (kind) => AB.byKind[kind] || null;

/** Config van de winkel (widgets of afrekenen) met de opties van de toegewezen variant. */
export function applyAb(kind, cfg) {
  const a = AB.byKind[kind];
  if (!cfg || !a || a.key === 'A' || !a.options) return cfg;
  let out = cfg;
  for (const [k, val] of Object.entries(a.options)) {
    const p = PATHS[kind]?.[k];
    if (p && typeof val === 'boolean') out = setPath(out, p, val);
  }
  return out;
}
