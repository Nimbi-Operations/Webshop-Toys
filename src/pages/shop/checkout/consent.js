// Cookietoestemming, pixels en de interne eventbus van de storefront (F5).
//
// - Keuze per winkel in localStorage (nimbi-consent:<slug>): { id, v, analytics, marketing, at }.
//   Geen token, alleen de keuze; de server krijgt een hash van de willekeurige id als bewijs.
// - Pixels (GA4, Google Ads, Meta, TikTok, Pinterest, Microsoft UET) laden pas na de passende toestemming en alleen
//   van de vaste adressen hieronder (zet ze in de CSP-allow-list van je webserver).
//   Geen inline scripts: de wachtrij-functies maken we hier in de bundel aan.
// - Google Consent Mode v2: standaard alles 'denied', na de keuze een 'update'. Microsoft UET idem (ad_storage).
// - Debugweergave voor de winkelier: ?nimbi_pixels=debug achter het winkeladres (blijft deze sessie aan):
//   elk geladen script en elk event komt in een lijst (getPixelDebug) en in de console. Laadt niets extra's.
// - Intrekken: toestemming 'denied', cookies van de pixels weg en de pagina opnieuw laden
//   (een eenmaal geladen script is anders niet uit te zetten).
// - Eventbus: track('view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase', data). Gaat naar de
//   pixels waarvoor toestemming is, en als 'nimbi:shop-event' naar andere luisteraars.
// - Footer: openCookieSettings() (of window.dispatchEvent(new Event('nimbi:cookie-settings'))) opent
//   de voorkeuren; CookieSettingsLink in ConsentBanner.jsx is de kant-en-klare link.

export const SCRIPT = {
  gtag: (id) => `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`,
  meta: () => 'https://connect.facebook.net/en_US/fbevents.js',
  tiktok: (id) => `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`,
  pinterest: () => 'https://s.pinimg.com/ct/core.js',
  uet: () => 'https://bat.bing.com/bat.js',
};
const PIXEL_COOKIES = /^(_ga|_gid|_gat|_gcl_|_gac_|_fbp|_fbc|_ttp|_tt_|_pin_unauth|_pinterest_|_epik|_derived_epik|_uetsid|_uetvid|_uetmsclkid)/;

const S = { slug: null, cfg: null, choice: null, loaded: new Set(), injected: new Set(), listeners: new Set(), debug: null, log: [], debugListeners: new Set() };

// ── Debugweergave (alleen voor de winkelier, via ?nimbi_pixels=debug) ─────────
const DEBUG_KEY = 'nimbi-pixel-debug';
export function isPixelDebug() {
  if (S.debug !== null) return S.debug;
  try {
    const q = new URLSearchParams(window.location.search).get('nimbi_pixels');
    if (q === 'debug') window.sessionStorage.setItem(DEBUG_KEY, '1');
    if (q === 'uit') window.sessionStorage.removeItem(DEBUG_KEY);
    S.debug = window.sessionStorage.getItem(DEBUG_KEY) === '1';
  } catch { S.debug = false; }
  return S.debug;
}
function dlog(kind, name, detail) {
  if (!isPixelDebug()) return;
  const row = { at: new Date().toISOString(), kind, name, detail: detail || null };
  S.log = [...S.log.slice(-99), row];
  try { console.info('[nimbi-pixels]', kind, name, detail || ''); } catch { /* */ }
  S.debugListeners.forEach((fn) => { try { fn(S.log); } catch { /* */ } });
}
export function getPixelDebug() { return { on: isPixelDebug(), log: S.log, loaded: [...S.loaded], scripts: [...S.injected], consent: getConsent(), pixels: Object.keys(S.cfg?.pixels || {}) }; }
export function onPixelDebug(fn) { S.debugListeners.add(fn); return () => S.debugListeners.delete(fn); }
const storageKey = () => `nimbi-consent:${S.slug}`;
const readStore = () => { try { return JSON.parse(window.localStorage.getItem(storageKey()) || 'null'); } catch { return null; } };
const writeStore = (v) => { try { window.localStorage.setItem(storageKey(), JSON.stringify(v)); } catch { /* geen opslag: keuze geldt alleen deze pagina */ } };

function randomId() {
  try { const a = new Uint8Array(16); window.crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''); } catch { return null; }
}

/** Huidige keuze. decided=false: nog niets gekozen voor deze beleidsversie. */
export function getConsent() {
  const c = S.choice;
  return { decided: !!c, analytics: !!c?.analytics, marketing: !!c?.marketing, id: c?.id || null, version: S.cfg?.consent?.policy_version || null };
}
export function onConsentChange(fn) { S.listeners.add(fn); return () => S.listeners.delete(fn); }
export function openCookieSettings() { window.dispatchEvent(new Event('nimbi:cookie-settings')); }

/** Start (één keer per pagina): instellingen van de winkel + eerdere keuze; laadt toegestane pixels. */
export function initConsent(slug, cfg) {
  S.slug = slug; S.cfg = cfg;
  const stored = readStore();
  S.choice = stored && stored.v === cfg?.consent?.policy_version && stored.id ? stored : null;
  applyPixels();
}

/** Keuze opslaan (en als bewijs naar de server). action: accept_all | reject_all | custom | withdraw. */
export async function saveConsent(api, action, { analytics = false, marketing = false } = {}) {
  const prev = S.choice;
  const id = prev?.id || randomId();
  const all = action === 'accept_all'; const none = action === 'reject_all' || action === 'withdraw';
  const next = { id, v: S.cfg?.consent?.policy_version || '1', analytics: all || (!none && analytics), marketing: all || (!none && marketing), at: new Date().toISOString() };
  S.choice = next;
  writeStore(next);
  dlog('consent', action, { analytics: next.analytics, marketing: next.marketing });
  if (id) await api('/consent', { method: 'POST', body: { consent_id: id, action, analytics: next.analytics, marketing: next.marketing, policy_version: next.v } }).catch(() => {});
  const revoked = (prev?.analytics && !next.analytics) || (prev?.marketing && !next.marketing);
  if (revoked) { withdraw(); return next; }
  applyPixels();
  S.listeners.forEach((fn) => { try { fn(getConsent()); } catch { /* luisteraar */ } });
  return next;
}

/** GA-client-ID uit de _ga-cookie (alleen met toestemming voor statistiek; voor server-side events). */
export function gaClientId() {
  if (!S.choice?.analytics) return null;
  const m = String(document.cookie || '').match(/(?:^|;\s*)_ga=GA\d\.\d\.(\d+\.\d+)/);
  return m ? m[1] : null;
}
/** Wat het afrekenen meestuurt (de server controleert het tegen het logboek). */
export function consentForCheckout() {
  const c = getConsent();
  return c.id ? { consent_id: c.id, analytics: c.analytics, marketing: c.marketing, ga_client_id: gaClientId() } : null;
}

// ── Pixels ──────────────────────────────────────────────────────────────────
function inject(src, onload) {
  if (S.injected.has(src)) return;
  S.injected.add(src);
  const s = document.createElement('script');
  s.async = true; s.src = src; s.referrerPolicy = 'strict-origin-when-cross-origin';
  if (onload) s.onload = onload;
  document.head.appendChild(s);
  dlog('script', src);
}
function gtagStub() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    // eslint-disable-next-line prefer-rest-params
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
    window.gtag('js', new Date());
  }
}
function consentModeUpdate() {
  if (!window.gtag) return;
  const c = getConsent();
  const ads = c.marketing ? 'granted' : 'denied';
  window.gtag('consent', 'update', { ad_storage: ads, ad_user_data: ads, ad_personalization: ads, analytics_storage: c.analytics ? 'granted' : 'denied' });
}
function applyPixels() {
  const px = S.cfg?.pixels || {};
  const c = getConsent();
  if (!c.decided) return;
  const ok = (k) => px[k]?.id && ((px[k].category === 'analytics' && c.analytics) || (px[k].category === 'marketing' && c.marketing));
  if (ok('ga4') || ok('google_ads')) {
    gtagStub(); consentModeUpdate();
    const first = ok('ga4') ? px.ga4.id : px.google_ads.id;
    inject(SCRIPT.gtag(first));
    if (ok('ga4') && !S.loaded.has('ga4')) { window.gtag('config', px.ga4.id, { send_page_view: true }); S.loaded.add('ga4'); }
    if (ok('google_ads') && !S.loaded.has('google_ads')) { window.gtag('config', px.google_ads.id); S.loaded.add('google_ads'); }
  }
  if (ok('meta') && !S.loaded.has('meta')) {
    if (!window.fbq) {
      const n = function fbq() { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; // eslint-disable-line prefer-rest-params
      window.fbq = n; if (!window._fbq) window._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    }
    window.fbq('consent', 'grant'); window.fbq('init', px.meta.id); window.fbq('track', 'PageView');
    inject(SCRIPT.meta()); S.loaded.add('meta');
  }
  if (ok('tiktok') && !S.loaded.has('tiktok')) {
    window.TiktokAnalyticsObject = 'ttq';
    const ttq = window.ttq = window.ttq || [];
    ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
    ttq.setAndDefer = (t, e) => { t[e] = (...args) => { t.push([e, ...args]); }; };
    ttq.methods.forEach((m) => ttq.setAndDefer(ttq, m));
    ttq.instance = (t) => { const e = ttq._i[t] || []; ttq.methods.forEach((m) => ttq.setAndDefer(e, m)); return e; };
    ttq.load = (e, n) => { ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = 'https://analytics.tiktok.com/i18n/pixel/events.js'; ttq._t = ttq._t || {}; ttq._t[e] = Date.now(); ttq._o = ttq._o || {}; ttq._o[e] = n || {}; inject(SCRIPT.tiktok(e)); };
    ttq.load(px.tiktok.id); ttq.page(); S.loaded.add('tiktok');
  }
  if (ok('pinterest') && !S.loaded.has('pinterest')) {
    if (!window.pintrk) { const p = function pintrk(...args) { p.queue.push(args); }; p.queue = []; p.version = '3.0'; window.pintrk = p; }
    inject(SCRIPT.pinterest()); window.pintrk('load', px.pinterest.id); window.pintrk('page'); S.loaded.add('pinterest');
  }
  if (ok('microsoft_uet') && !S.loaded.has('microsoft_uet')) {
    // UET-wachtrij met Consent Mode: standaard geweigerd, en meteen bijgewerkt (we laden alleen na toestemming).
    window.uetq = window.uetq || [];
    window.uetq.push('consent', 'default', { ad_storage: 'denied' });
    window.uetq.push('consent', 'update', { ad_storage: 'granted' });
    const id = px.microsoft_uet.id;
    inject(SCRIPT.uet(), () => {
      try { if (window.UET && !(window.uetq instanceof window.UET)) { window.uetq = new window.UET({ ti: id, enableAutoSpaTracking: true, q: window.uetq }); window.uetq.push('pageLoad'); } } catch { /* script geblokkeerd */ }
    });
    S.loaded.add('microsoft_uet');
  }
  if (S.loaded.size) dlog('loaded', [...S.loaded].join(', '), { analytics: c.analytics, marketing: c.marketing });
}
function withdraw() {
  consentModeUpdate();
  if (window.fbq) try { window.fbq('consent', 'revoke'); } catch { /* */ }
  if (window.ttq?.revokeConsent) try { window.ttq.revokeConsent(); } catch { /* */ }
  if (window.uetq?.push) try { window.uetq.push('consent', 'update', { ad_storage: 'denied' }); } catch { /* */ }
  dlog('consent', 'withdraw');
  const host = window.location.hostname; const parts = host.split('.');
  const domains = ['', host, `.${host}`, parts.length > 2 ? `.${parts.slice(-2).join('.')}` : null].filter((d) => d !== null);
  for (const pair of String(document.cookie || '').split(';')) {
    const name = pair.split('=')[0].trim();
    if (!PIXEL_COOKIES.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
  }
  // Een geladen pixelscript blijft draaien tot de pagina ververst.
  if (S.loaded.size) window.location.reload();
  else S.listeners.forEach((fn) => { try { fn(getConsent()); } catch { /* */ } });
}

// ── Eventbus ────────────────────────────────────────────────────────────────
const num = (v) => Math.round(Number(v || 0) * 100) / 100;
const gaItems = (items = []) => items.map((i) => ({ item_id: i.ref, item_name: i.title, item_brand: i.brand || undefined, item_variant: i.variant || undefined, price: num(i.price), quantity: Number(i.quantity || 1) }));
/** Pagina gewisseld (SPA). */
export function trackPage(path) {
  if (S.loaded.has('ga4') && window.gtag) window.gtag('event', 'page_view', { page_location: window.location.href, page_path: path });
  if (S.loaded.has('meta') && window.fbq) window.fbq('track', 'PageView');
  if (S.loaded.has('tiktok') && window.ttq) window.ttq.page();
  if (S.loaded.has('pinterest') && window.pintrk) window.pintrk('page');
}
/**
 * Standaard e-commerce-events. data: { items: [{ ref, title, brand, price, quantity }], value, order_number?, tax?, shipping?, coupon? }.
 */
export function track(name, data = {}) {
  try { window.dispatchEvent(new CustomEvent('nimbi:shop-event', { detail: { name, ...data } })); } catch { /* */ }
  dlog('event', name, { value: data.value ?? null, items: (data.items || []).length, sent_to: [...S.loaded] });
  const px = S.cfg?.pixels || {};
  const value = num(data.value ?? (data.items || []).reduce((a, i) => a + Number(i.price || 0) * Number(i.quantity || 1), 0));
  const ids = (data.items || []).map((i) => i.ref);
  const contents = (data.items || []).map((i) => ({ id: i.ref, quantity: Number(i.quantity || 1), item_price: num(i.price) }));
  if (window.gtag && (S.loaded.has('ga4') || S.loaded.has('google_ads'))) {
    const params = { currency: 'EUR', value, items: gaItems(data.items) };
    if (name === 'purchase') Object.assign(params, { transaction_id: String(data.order_number), tax: num(data.tax), shipping: num(data.shipping), coupon: data.coupon || undefined });
    if (S.loaded.has('ga4')) window.gtag('event', name, { ...params, send_to: px.ga4?.id });
    if (name === 'purchase' && S.loaded.has('google_ads') && px.google_ads?.label) {
      window.gtag('event', 'conversion', { send_to: `${px.google_ads.id}/${px.google_ads.label}`, value, currency: 'EUR', transaction_id: String(data.order_number) });
    }
  }
  if (S.loaded.has('meta') && window.fbq) {
    const ev = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase' }[name];
    if (ev) window.fbq('track', ev, { content_ids: ids, content_type: 'product', contents, value, currency: 'EUR' }, name === 'purchase' ? { eventID: `order-${data.order_number}` } : undefined);
  }
  if (S.loaded.has('tiktok') && window.ttq) {
    const ev = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'CompletePayment' }[name];
    if (ev) window.ttq.track(ev, { contents: contents.map((x) => ({ content_id: x.id, quantity: x.quantity, price: x.item_price })), content_type: 'product', value, currency: 'EUR' });
  }
  if (S.loaded.has('pinterest') && window.pintrk) {
    const ev = { view_item: 'pagevisit', add_to_cart: 'addtocart', purchase: 'checkout' }[name];
    if (ev) window.pintrk('track', ev, { value, currency: 'EUR', order_quantity: (data.items || []).reduce((a, i) => a + Number(i.quantity || 1), 0),
      line_items: (data.items || []).map((i) => ({ product_id: i.ref, product_name: i.title, product_price: num(i.price), product_quantity: Number(i.quantity || 1) })),
      ...(name === 'purchase' ? { order_id: String(data.order_number), event_id: `order-${data.order_number}` } : {}) });
  }
  if (S.loaded.has('microsoft_uet') && window.uetq?.push) {
    const ev = { view_item: 'view_item', add_to_cart: 'add_to_cart', begin_checkout: 'begin_checkout', purchase: 'purchase' }[name];
    // Zelfde naam en event_id als de UET Conversions API op de server (extern/serverEvents.js), dan telt Microsoft het één keer.
    if (ev) window.uetq.push('event', ev, { ecomm_prodid: ids, ecomm_pagetype: name === 'purchase' ? 'purchase' : name === 'view_item' ? 'product' : 'cart',
      revenue_value: value, currency: 'EUR', ...(name === 'purchase' ? { transaction_id: String(data.order_number), event_id: `order-${data.order_number}` } : {}) });
  }
}
/** Banner/sectie gezien of aangeklikt (GA4 view_promotion / select_promotion), alleen als GA4 geladen is (toestemming). */
export function trackPromotion(name, promo = {}) {
  if (!['view_promotion', 'select_promotion'].includes(name)) return;
  dlog('event', name, { id: promo.id || null });
  if (S.loaded.has('ga4') && window.gtag) {
    window.gtag('event', name, { promotion_id: promo.id, promotion_name: promo.name || undefined, creative_slot: promo.slot || undefined, send_to: S.cfg?.pixels?.ga4?.id });
  }
}
export const _test = { S, reset: () => { S.slug = null; S.cfg = null; S.choice = null; S.loaded.clear(); S.injected.clear(); S.listeners.clear(); S.debug = null; S.log = []; } };
