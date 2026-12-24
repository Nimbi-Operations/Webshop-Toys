// Catalogus in de winkel (puur, getest): Storefront GraphQL aanroepen, catalogusfilters uit het adres lezen en de
// keuzehulp (antwoorden → filters → adres van de zoekresultaten, meten met de bestaande /events).

/** Storefront GraphQL via de api-helper van de winkel (POST /api/store/<slug>/graphql). Gooit bij fouten. */
export async function gql(api, query, variables = {}) {
  const d = await api('/graphql', { method: 'POST', body: { query, variables } });
  if (!d) throw new Error('graphql');
  return d;
}

const SPLIT = (v) => String(v || '').split('|').map((x) => x.trim()).filter(Boolean).slice(0, 20);
/**
 * Filters uit het adres van de catalogus: ?merk=A|B&categorie=..&maat=..&kleur=..&min=..&max=..&kenmerk=sleutel=waarde.
 * → { sel: { brand, category, size, color } (voor de filterknoppen), extra: { min, max, attr } }
 */
export function catalogFromQuery(query) {
  const q = query || new URLSearchParams();
  const sel = { brand: SPLIT(q.get('merk')), category: q.get('categorie') ? [q.get('categorie')] : [], size: SPLIT(q.get('maat')), color: SPLIT(q.get('kleur')) };
  const num = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? String(Number(v)) : '');
  const attr = /^[^=]{1,40}=.{1,100}$/.test(q.get('kenmerk') || '') ? q.get('kenmerk') : '';
  return { sel, extra: { min: num(q.get('min')), max: num(q.get('max')), attr } };
}

const FILTER_KEYS = ['merk', 'categorie', 'maat', 'kleur', 'min', 'max', 'kenmerk', 'sale', 'sort'];
/**
 * Omgekeerde van catalogFromQuery: de gekozen filters terug in het adres (zelfde namen), zodat terug, vernieuwen
 * en een gedeelde link dezelfde selectie geven. Andere parameters (q, keuzehulp, utm_...) blijven staan.
 * omitCategory: categorie die al in het pad staat (/categorie/...), die hoort niet nog eens in de query.
 */
export function catalogToSearch(search, sel, extra = {}, { omitCategory = null } = {}) {
  const p = new URLSearchParams(search || '');
  for (const k of FILTER_KEYS) p.delete(k);
  const join = (list) => (list || []).map((x) => String(x)).filter(Boolean).join('|');
  if (join(sel?.brand)) p.set('merk', join(sel.brand));
  const cat = sel?.category?.[0];
  if (cat && cat !== omitCategory) p.set('categorie', cat);
  if (join(sel?.size)) p.set('maat', join(sel.size));
  if (join(sel?.color)) p.set('kleur', join(sel.color));
  if (extra.min) p.set('min', String(extra.min));
  if (extra.max) p.set('max', String(extra.max));
  if (extra.attr) p.set('kenmerk', extra.attr);
  if (extra.sale) p.set('sale', '1');
  if (extra.sort) p.set('sort', extra.sort);
  const out = p.toString();
  return out ? `?${out}` : '';
}

// ── Keuzehulp ────────────────────────────────────────────────────────────────
/**
 * Filters van de gekozen antwoorden samenvoegen: merken, maten en kleuren bij elkaar; categorie en kenmerk van het
 * laatste antwoord dat er een zet; prijs vanaf = de hoogste, prijs tot = de laagste; sale als één antwoord het zet.
 */
export function combineFilters(answers) {
  const out = { categories: [], brands: [], sizes: [], colors: [], min_price: null, max_price: null, sale: false, attr: null };
  const add = (list, vals) => { for (const v of vals || []) if (v && !list.some((x) => x.toLowerCase() === String(v).toLowerCase())) list.push(String(v)); };
  for (const a of answers || []) {
    const f = a?.filters || {};
    if (f.categories?.length) out.categories = [f.categories[f.categories.length - 1]];
    add(out.brands, f.brands); add(out.sizes, f.sizes); add(out.colors, f.colors);
    if (f.min_price != null) out.min_price = out.min_price == null ? Number(f.min_price) : Math.max(out.min_price, Number(f.min_price));
    if (f.max_price != null) out.max_price = out.max_price == null ? Number(f.max_price) : Math.min(out.max_price, Number(f.max_price));
    if (f.sale) out.sale = true;
    if (f.attr?.key && f.attr?.value) out.attr = { key: f.attr.key, value: f.attr.value };
  }
  if (out.min_price != null && out.max_price != null && out.max_price < out.min_price) out.max_price = out.min_price;
  return out;
}
/** Adres van de zoekresultaten bij de samengevoegde filters (de gewone catalogus op /producten). */
export function keuzehulpUrl(filters, quizId) {
  const p = new URLSearchParams();
  if (filters.categories?.[0]) p.set('categorie', filters.categories[0]);
  if (filters.brands?.length) p.set('merk', filters.brands.join('|'));
  if (filters.sizes?.length) p.set('maat', filters.sizes.join('|'));
  if (filters.colors?.length) p.set('kleur', filters.colors.join('|'));
  if (filters.min_price != null) p.set('min', String(filters.min_price));
  if (filters.max_price != null) p.set('max', String(filters.max_price));
  if (filters.sale) p.set('sale', '1');
  if (filters.attr) p.set('kenmerk', `${filters.attr.key}=${filters.attr.value}`);
  if (quizId) p.set('keuzehulp', quizId);
  return `/producten?${p}`;
}

// Meten: alleen in deze browsersessie onthouden welke keuzehulp is afgemaakt (geen cookies, niets naar buiten).
const KEY = 'nimbi-keuzehulp';
const ORDER_WINDOW_MS = 3 * 3600_000;
const ses = {
  get: () => { try { return JSON.parse(window.sessionStorage.getItem(KEY) || 'null'); } catch { return null; } },
  set: (v) => { try { if (v == null) window.sessionStorage.removeItem(KEY); else window.sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* geen opslag */ } },
};
export const sendKeuzehulpEvents = (api, events) => api('/events', { method: 'POST', body: { events } }).catch(() => null);
/** Gestart: één keer per keuzehulp per bezoek; onthoudt de pagina voor "Opnieuw". */
export function keuzehulpStarted(api, quiz, from) {
  const cur = ses.get() || {};
  ses.set({ ...cur, quiz, from: String(from || '/').slice(0, 300), started: true });
  if (!(cur.quiz === quiz && cur.started)) sendKeuzehulpEvents(api, [{ type: 'kh_start', quiz }]);
}
export function keuzehulpFinished(api, quiz) {
  const cur = ses.get() || {};
  ses.set({ ...cur, quiz, finished_at: Date.now() });
  sendKeuzehulpEvents(api, [{ type: 'kh_finish', quiz }]);
}
/** Waar de keuzehulp stond (voor "Opnieuw"), of null. */
export function keuzehulpOrigin(quiz) {
  const cur = ses.get();
  return cur && cur.quiz === quiz && cur.from ? cur.from : null;
}
/** Na betalen (bedankpagina): bestelling toeschrijven aan de afgemaakte keuzehulp, de server controleert de betaling. */
export function keuzehulpOrder(api, checkout, now = Date.now()) {
  const cur = ses.get();
  if (!cur?.quiz || !cur.finished_at || now - cur.finished_at > ORDER_WINDOW_MS || !/^[0-9a-f-]{36}$/i.test(String(checkout || ''))) return false;
  ses.set(null);
  sendKeuzehulpEvents(api, [{ type: 'kh_order', quiz: cur.quiz, checkout }]);
  return true;
}
