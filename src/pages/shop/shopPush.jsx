// Pushmeldingen van de winkel in deze browser (backend widgets/notify.js, service worker public/shop-push-sw.js).
// Aanzetten kan alleen na een klik van de klant: pas dan vraagt de browser om toestemming en registreren we de
// service worker, met de winkel als scope. Het push_token dat de server teruggeeft staat alleen in deze browser
// (localStorage) en is nodig om af te melden of een alarm te koppelen. Uitzetten: abonnement weg, ook op de server.
//  - enablePush / disablePush / pushToken: hulpjes (ook voor het alarmformulier in ShopWidgets.jsx)
//  - PushSettings: in Mijn account, per onderwerp aan/uit (alarmen, bestelling verzonden, winkelwagen)

import React, { useEffect, useState } from 'react';
import { tNL } from '../../i18n/tNL';
import { BASE_PATH } from '../../config.js';
import { Err, ghost, btn, SUB, LINE, OK, shopSlug } from './checkout/ui';

const KEY = (slug) => `nimbi-shop-push:${slug || 'winkel'}`;
const store = {
  get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v) window.localStorage.setItem(k, v); else window.localStorage.removeItem(k); } catch { /* geen opslag */ } },
};
/** Basispad van de winkel: BASE_PATH (src/config.js), leeg op de root van het domein. De worker staat in public/. */
export const shopBase = () => BASE_PATH;
export const pushSupported = () => typeof window !== 'undefined' && window.isSecureContext && 'serviceWorker' in navigator
  && 'PushManager' in window && 'Notification' in window;
export const pushToken = () => store.get(KEY(shopSlug()));
const lang = () => { try { return window.localStorage.getItem('nimbi_language') || 'nl'; } catch { return 'nl'; } };

function keyBytes(b64u) {
  const s = String(b64u).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
async function activeRegistration() {
  const reg = await navigator.serviceWorker.register(`${shopBase()}/shop-push-sw.js`, { scope: `${shopBase()}/` });
  if (reg.active) return reg;
  const sw = reg.installing || reg.waiting;
  await new Promise((resolve) => {
    if (!sw) { resolve(); return; }
    const t = setTimeout(resolve, 8000);
    sw.addEventListener('statechange', () => { if (sw.state === 'activated') { clearTimeout(t); resolve(); } });
  });
  return reg;
}

/**
 * Meldingen aanzetten (alleen aanroepen vanuit een klik). topics: ['alerts'] en/of 'orders', 'carts'.
 * authToken: inlogtoken van de klant (nodig voor bestellingen en winkelwagen). Geeft { push_token, topics }.
 */
export async function enablePush(api, { topics = ['alerts'], authToken = null } = {}) {
  if (!pushSupported()) throw new Error(tNL('Je browser ondersteunt geen meldingen van websites.'));
  const cfg = await api('/push/config');
  if (!cfg?.enabled || !cfg.public_key) throw new Error(tNL('Meldingen zijn nu niet beschikbaar.'));
  const perm = await window.Notification.requestPermission();
  if (perm !== 'granted') throw new Error(tNL('Je browser blokkeert meldingen van deze winkel. Je kunt dit wijzigen in de instellingen van je browser.'));
  const reg = await activeRegistration();
  let sub = await reg.pushManager.getSubscription();
  const key = keyBytes(cfg.public_key);
  if (sub && sub.options?.applicationServerKey) {
    const old = new Uint8Array(sub.options.applicationServerKey);
    if (old.length !== key.length || old.some((b, i) => b !== key[i])) { await sub.unsubscribe().catch(() => {}); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const d = await api('/push/subscribe', { method: 'POST', token: authToken || undefined,
    body: { subscription: sub.toJSON(), topics, push_token: pushToken(), lang: lang(), consent: true } });
  store.set(KEY(shopSlug()), d.push_token);
  return d;
}

/** Meldingen uitzetten: bij de browser en op de server (open pushalarmen vervallen). */
export async function disablePush(api) {
  const token = pushToken();
  try {
    const reg = pushSupported() ? await navigator.serviceWorker.getRegistration(`${shopBase()}/`) : null;
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub) await sub.unsubscribe();
  } catch { /* browser al afgemeld */ }
  if (token) await api('/push/unsubscribe', { method: 'POST', body: { push_token: token } }).catch(() => {});
  store.set(KEY(shopSlug()), null);
}

const TOPIC_LABELS = {
  alerts: ['Voorraad- en prijsalarm', 'Alleen voor producten waarvoor je zelf een alarm zet.'],
  orders: ['Mijn bestelling is verzonden', 'Eén melding per zending.'],
  carts: ['Herinnering aan mijn winkelwagen', 'Hooguit één keer als je winkelwagen blijft liggen.'],
};

/** Mijn account: meldingen in deze browser, per onderwerp. Niets zichtbaar als de winkel geen push aanbiedt. */
export function PushSettings({ api, token }) {
  const [cfg, setCfg] = useState(null); const [cur, setCur] = useState(null); const [want, setWant] = useState([]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null); const [msg, setMsg] = useState(null);
  useEffect(() => {
    if (!pushSupported()) return;
    api('/push/config').then(setCfg).catch(() => setCfg(null));
    const t = pushToken();
    (t ? api('/push/status', { method: 'POST', body: { push_token: t } }) : Promise.resolve({ subscribed: false, topics: [] }))
      .then((s) => { setCur(s); setWant(s.topics || []); }).catch(() => setCur({ subscribed: false, topics: [] }));
  }, [api]);
  if (!cfg?.enabled || !cur) return null;
  const offered = Object.keys(TOPIC_LABELS).filter((t) => cfg.topics?.[t]);
  if (!offered.length) return null;
  const toggle = (t) => setWant((w) => (w.includes(t) ? w.filter((x) => x !== t) : [...w, t]));
  const save = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try {
      if (!want.length) { await disablePush(api); setCur({ subscribed: false, topics: [] }); setMsg(tNL('Meldingen staan uit in deze browser.')); return; }
      const d = await enablePush(api, { topics: want, authToken: token });
      setCur({ subscribed: true, topics: d.topics }); setWant(d.topics);
      setMsg(tNL('Opgeslagen. Je krijgt meldingen in deze browser.'));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const off = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try { await disablePush(api); setWant([]); setCur({ subscribed: false, topics: [] }); setMsg(tNL('Meldingen staan uit in deze browser.')); } finally { setBusy(false); }
  };
  const changed = [...want].sort().join() !== [...(cur.topics || [])].sort().join();
  return (
    <section style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 18 }}>{tNL('Meldingen in deze browser')}</h2>
      {offered.map((t) => (
        <label key={t} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '8px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14, cursor: 'pointer' }}>
          <input type="checkbox" checked={want.includes(t)} onChange={() => toggle(t)} style={{ marginTop: 3 }} />
          <span>{tNL(TOPIC_LABELS[t][0])}<span style={{ display: 'block', fontSize: 12, color: SUB }}>{tNL(TOPIC_LABELS[t][1])}</span></span>
        </label>
      ))}
      <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
        <button type="button" style={changed ? btn : ghost} disabled={busy || !changed} onClick={save}>{busy ? tNL('Bezig…') : tNL('Opslaan')}</button>
        {cur.subscribed && <button type="button" style={ghost} disabled={busy} onClick={off}>{tNL('Alle meldingen uitzetten')}</button>}
      </div>
      <p style={{ fontSize: 12, color: SUB, marginTop: 8 }}>{tNL('Je kunt meldingen altijd weer uitzetten, hier of in de instellingen van je browser.')}</p>
      <Err text={err} />
      {msg && <p role="status" style={{ fontSize: 14, color: OK }}>{msg}</p>}
    </section>
  );
}

export default PushSettings;
