// Meten welke banner omzet oplevert (webshop/marketing/promotions.js in de backend).
//
// - Elke sectie of banner op de homepage en in CMS-pagina's heeft een stabiele id (<scope>:<sectie-id>).
// - view_promotion: één keer per sessie per banner zodra hij voor de helft in beeld is; select_promotion: elke
//   klik op een link of knop erin. Beide in porties naar /api/store/<slug>/events (veld promotions, alleen
//   tellers) en naar GA4 als die pixel geladen is (alleen na toestemming, checkout/consent.js).
// - De laatste klik gaat mee met het afrekenen (toerekening, venster instelbaar, standaard 7 dagen). Zonder
//   toestemming voor statistiek alleen in deze sessie (sessionStorage); met toestemming ook in localStorage zodat
//   een aankoop een paar dagen later nog telt.

import { API_BASE_URL } from '../../../config.js';
import { getConsent, trackPromotion } from '../checkout/consent';

const S = { url: null, slug: null, on: true, days: 7, queue: [], timer: null, seen: null };
const SEEN_KEY = 'nimbi-promo-seen';
const lastKey = () => `nimbi-promo-last:${S.slug}`;
const ID = /^[A-Za-z0-9_.:-]{1,80}$/;

/** Stabiele id voor een sectie. Puur; getest. */
export function promoId(scope, sec, i) {
  const raw = `${scope || 'home'}:${sec?.id || `${sec?.type || 'sectie'}-${Number(i || 0) + 1}`}`;
  const id = raw.replace(/[^A-Za-z0-9_.:-]+/g, '-').slice(0, 80);
  return ID.test(id) ? id : null;
}
/** Leesbare naam voor het rapport. Puur; getest. */
export function promoName(sec) {
  const s = sec?.settings || {};
  return String(s.title || s.heading || s.label || s.text || sec?.type || '').replace(/\s+/g, ' ').trim().slice(0, 120) || null;
}

export function initPromoTracking(slug, cfg = {}) {
  if (S.slug !== slug) { S.seen = null; }
  S.slug = slug;
  S.url = `${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/events`;
  if (cfg && typeof cfg === 'object') { S.on = cfg.tracking !== false; S.days = Number(cfg.attribution_days) || 7; }
}

function seen() {
  if (S.seen) return S.seen;
  try { S.seen = new Set(JSON.parse(window.sessionStorage.getItem(SEEN_KEY) || '[]')); } catch { S.seen = new Set(); }
  return S.seen;
}
function flush() {
  S.timer = null;
  if (!S.url || !S.queue.length) return;
  const promotions = S.queue.splice(0, 50);
  try { fetch(S.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ promotions }), keepalive: true }).catch(() => {}); } catch { /* */ }
}
function push(ev, now = false) {
  S.queue.push(ev);
  if (now || S.queue.length >= 20) { if (S.timer) clearTimeout(S.timer); flush(); return; }
  if (!S.timer) S.timer = setTimeout(flush, 3000);
}

export function promoView(id, name) {
  if (!S.on || !id) return;
  const set = seen();
  if (set.has(id)) return;
  set.add(id);
  try { window.sessionStorage.setItem(SEEN_KEY, JSON.stringify([...set].slice(-300))); } catch { /* */ }
  push({ type: 'view_promotion', id, name });
  trackPromotion('view_promotion', { id, name });
}

export function promoClick(id, name) {
  if (!S.on || !id) return;
  push({ type: 'select_promotion', id, name }, true);
  trackPromotion('select_promotion', { id, name });
  const last = JSON.stringify({ id, name, clicked_at: Date.now() });
  try { window.sessionStorage.setItem(lastKey(), last); } catch { /* */ }
  try { if (getConsent().analytics) window.localStorage.setItem(lastKey(), last); else window.localStorage.removeItem(lastKey()); } catch { /* */ }
}

/** Laatste klik binnen het venster, voor het afrekenen (of undefined). */
export function lastPromotion(now = Date.now()) {
  if (!S.on || !S.slug) return undefined;
  const read = (store) => { try { return JSON.parse(store.getItem(lastKey()) || 'null'); } catch { return null; } };
  const a = read(window.sessionStorage); const b = getConsent().analytics ? read(window.localStorage) : null;
  const x = [a, b].filter((v) => v && ID.test(String(v.id)) && Number(v.clicked_at) > 0).sort((p, q) => q.clicked_at - p.clicked_at)[0];
  if (!x || now - x.clicked_at > S.days * 86400e3) return undefined;
  return { id: x.id, name: x.name || null, clicked_at: x.clicked_at };
}

export const _test = { S, flush, reset: () => { S.url = null; S.slug = null; S.on = true; S.days = 7; S.queue = []; S.seen = null; if (S.timer) clearTimeout(S.timer); S.timer = null; } };
