// Bezoek- en funnelmeting van de winkel (Webshop > Groei), zonder cookies.
//
// Per paginabezoek een willekeurige ID in het GEHEUGEN (geen cookie, geen localStorage of
// sessionStorage): niets op het apparaat van de bezoeker. De server hasht hem met een dagzout en
// bewaart het bezoek 48 uur. Alleen de host van de verwijzer en de UTM-labels van de eerste pagina.
// Met toestemming voor marketing (cookiebanner) en een ingelogde klant sturen we
// het klant-token mee, zodat "bekeken maar niet gekocht" kan; dat staat bij de winkel standaard uit.
//
// Toestemming lezen: de cookiebanner van de winkel (checkout/consent.js, getConsent). Zonder keuze
// of zonder toestemming: alleen de anonieme telling.

import { useEffect, useRef } from 'react';
import { API_BASE_URL } from '../../../config.js';
import { getConsent } from '../checkout/consent';
import { refFromPath } from '../productPath';

let VISIT = null;
function visitId() {
  if (VISIT) return VISIT;
  try {
    const b = new Uint8Array(16);
    window.crypto.getRandomValues(b);
    VISIT = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  } catch { VISIT = null; }
  return VISIT;
}

export function readConsent() {
  try { const c = getConsent(); return { analytics: c.analytics === true, marketing: c.marketing === true }; } catch { return { analytics: false, marketing: false }; }
}

function send(slug, events, { token = null, first = false } = {}) {
  const v = visitId();
  if (!v || !slug) return;
  const consent = readConsent(slug);
  const body = { v, e: events, consent };
  if (first) {
    const u = new URLSearchParams(window.location.search);
    body.src = {
      referrer: document.referrer || '', landing_host: window.location.hostname,
      utm_source: u.get('utm_source') || '', utm_medium: u.get('utm_medium') || '', utm_campaign: u.get('utm_campaign') || '',
    };
  }
  const headers = { 'Content-Type': 'application/json' };
  if (token && consent.marketing) headers.Authorization = `Bearer ${token}`;
  fetch(`${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/t`, { method: 'POST', headers, body: JSON.stringify(body), keepalive: true, credentials: 'omit' }).catch(() => {});
}

/** In ShopPage: useGrowthTracking({ slug, path, query, cartCount, token }). */
export default function useGrowthTracking({ slug, path, query, cartCount = 0, token = null }) {
  const started = useRef(false);
  const lastPath = useRef(null);
  const lastCart = useRef(null);
  const mountedAt = useRef(Date.now());
  useEffect(() => {
    if (!slug) return;
    const events = [];
    if (!started.current) { started.current = true; events.push({ t: 'visit' }); }
    if (path !== lastPath.current) {
      lastPath.current = path;
      const ref = refFromPath(path);
      if (ref) events.push({ t: 'view', ref });
      if (path === '/afrekenen') events.push({ t: 'checkout' });
      const co = query?.get ? query.get('checkout') : null;
      if (path === '/bedankt' && co) events.push({ t: 'order', checkout: co });
    }
    if (events.length) send(slug, events, { token, first: events[0].t === 'visit' });
  }, [slug, path, query, token]);
  useEffect(() => {
    if (!slug) return;
    // De eerste seconden laadt de bewaarde winkelwagen: dat is geen nieuw artikel.
    if (lastCart.current != null && cartCount > lastCart.current && Date.now() - mountedAt.current > 2500) send(slug, [{ t: 'cart' }], { token });
    lastCart.current = cartCount;
  }, [slug, cartCount, token]);
}
