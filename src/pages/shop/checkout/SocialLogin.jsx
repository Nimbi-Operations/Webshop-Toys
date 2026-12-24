// Inloggen en registreren met Google, Facebook en Apple in de winkel (alleen knoppen voor diensten die de winkel aan
// heeft staan en volledig heeft ingericht; GET /account/social). Geen scripts of SDK's van de providers: een knop
// vraagt de server om een inlogadres (POST /account/social/start) en gaat daarheen. Terug in de winkel staat
// #nimbi-login=<code> in het fragment; die code + de bindsleutel uit sessionStorage worden één keer ingewisseld voor
// het gewone klanttoken (POST /account/social/exchange). Logo's inline en volgens de huisstijlregels van elke provider.
//
//  - default SocialLogin: knoppen boven het e-mailformulier (inloggen, account aanmaken, afrekenen), met "of" eronder.
//    Zonder setToken (afrekenen) slaan we het token op onder dezelfde sleutel als ShopPage.jsx en laden we opnieuw.
//  - LinkedLogins: in Mijn account de gekoppelde inlogmethoden, ontkoppelen en koppelen.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { SUB, LINE, OK, ghost, Err, shopSlug } from './ui';

const NAMES = { google: 'Google', facebook: 'Facebook', apple: 'Apple' };
const bindKey = (slug) => `nimbi-social:${slug}`;
const tokenKey = (slug) => `nimbi-shop-token:${slug}`; // zelfde sleutel als ShopPage.jsx
const session = {
  get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v == null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } },
};
const RETURN_ERRORS = {
  cancelled: () => tNL("Inloggen is geannuleerd."),
  disabled: () => tNL("Deze inlogmethode staat uit in deze winkel."),
  failed: () => tNL("Inloggen lukte niet. Probeer het opnieuw of log in met je e-mailadres."),
};

// ── Logo's ──────────────────────────────────────────────────────────────────
const GoogleLogo = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
const FacebookLogo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path fill="#fff" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.264h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
  </svg>
);
const AppleLogo = () => (
  <svg width="16" height="18" viewBox="0 0 814 1000" aria-hidden="true" focusable="false">
    <path fill="#fff" d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
  </svg>
);
const base = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', boxSizing: 'border-box', minHeight: 44, padding: '10px 16px',
  borderRadius: 4, fontSize: 15, fontWeight: 500, cursor: 'pointer', fontFamily: 'Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif' };
// Google: wit met grijze rand en het gekleurde G-logo; Facebook: #1877F2 met wit f-logo; Apple: zwart met wit logo.
export const BUTTONS = {
  google: { Logo: GoogleLogo, style: { ...base, background: '#fff', color: '#1f1f1f', border: '1px solid #747775' } },
  facebook: { Logo: FacebookLogo, style: { ...base, background: '#1877F2', color: '#fff', border: '1px solid #1877F2' } },
  apple: { Logo: AppleLogo, style: { ...base, background: '#000', color: '#fff', border: '1px solid #000' } },
};
const label = (p) => ({ google: tNL("Doorgaan met Google"), facebook: tNL("Doorgaan met Facebook"), apple: tNL("Doorgaan met Apple") }[p]);

// ── Welke knoppen (één keer per winkel ophalen) ────────────────────────────
const providerCache = new Map();
function useProviders(api) {
  const slug = shopSlug();
  const [list, setList] = useState(() => providerCache.get(slug) || null);
  useEffect(() => {
    if (providerCache.has(slug)) { setList(providerCache.get(slug)); return undefined; }
    let live = true;
    api('/account/social').then((d) => { const l = (d?.providers || []).filter((p) => BUTTONS[p]); providerCache.set(slug, l); if (live) setList(l); }).catch(() => { if (live) setList([]); });
    return () => { live = false; };
  }, [api, slug]);
  return list || [];
}

// ── Terugkomst van de provider: één keer inwisselen, ook als twee onderdelen tegelijk kijken ──
let returnPromise = null;
let returnResult = null;
function readReturn() {
  const h = window.location.hash || '';
  const ok = h.match(/^#nimbi-login=([A-Za-z0-9_-]{20,100})$/);
  const bad = h.match(/^#nimbi-login-error=([a-z_]{1,30})$/);
  if (!ok && !bad) return null;
  try { window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`); } catch { /* oude browser */ }
  return ok ? { code: ok[1] } : { error: bad[1] };
}
function consumeReturn(api, token, setToken) {
  if (returnPromise) return returnPromise;
  const r = readReturn();
  if (!r) return null;
  const slug = shopSlug();
  returnPromise = (async () => {
    if (r.error) return { error: (RETURN_ERRORS[r.error] || RETURN_ERRORS.failed)() };
    const binding = session.get(bindKey(slug));
    session.set(bindKey(slug), null);
    try {
      const d = await api('/account/social/exchange', { method: 'POST', body: { code: r.code, binding: binding || '' }, token: token || undefined });
      if (setToken) setToken(d.token);
      else { try { window.localStorage.setItem(tokenKey(slug), d.token); } catch { /* geen opslag */ } window.location.reload(); }
      return { data: d };
    } catch (x) { return { error: x.message, code: x.code }; }
  })().then((x) => { returnResult = x; return x; });
  return returnPromise;
}
function useReturn(api, token, setToken) {
  const [res, setRes] = useState(returnResult);
  useEffect(() => {
    const p = consumeReturn(api, token, setToken);
    if (!p) return undefined;
    let live = true;
    p.then((x) => { if (live) setRes(x); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return res;
}

/** Alleen voor tests: geheugen van deze module leeg. */
export function _resetSocialLogin() { providerCache.clear(); returnPromise = null; returnResult = null; }

/** Naar de provider. link: koppelen aan het ingelogde account (token). */
async function startLogin(api, provider, { token, link = false }) {
  const d = await api('/account/social/start', { method: 'POST', token: link ? token : undefined,
    body: { provider, return_url: `${window.location.origin}${window.location.pathname}${window.location.search}`, link } });
  session.set(bindKey(shopSlug()), d.binding);
  window.location.assign(d.url);
}

export function ProviderButton({ provider, onClick, busy, text }) {
  const b = BUTTONS[provider];
  if (!b) return null;
  const { Logo } = b;
  return (
    <button type="button" style={{ ...b.style, opacity: busy ? 0.7 : 1 }} onClick={onClick} disabled={busy} aria-busy={busy || undefined}>
      <Logo /><span>{text || label(provider)}</span>
    </button>
  );
}

/** Knoppen boven het e-mailformulier. mode: 'login' | 'register' (niet bij 'reset' of 'code'). */
export default function SocialLogin({ api, token = null, setToken = null, mode = 'login' }) {
  const providers = useProviders(api);
  const back = useReturn(api, token, setToken);
  const [busy, setBusy] = useState(null); const [err, setErr] = useState(null);
  if (mode === 'reset' || mode === 'code') return null;
  const shownErr = err || back?.error || null;
  if (!providers.length) return shownErr ? <Err text={shownErr} /> : null;
  const go = async (p) => {
    setBusy(p); setErr(null);
    try { await startLogin(api, p, { token }); } catch (x) { setErr(x.message); setBusy(null); }
  };
  return (
    <div style={{ margin: '0 0 16px' }}>
      <div style={{ display: 'grid', gap: 10 }}>
        {providers.map((p) => <ProviderButton key={p} provider={p} busy={busy === p} onClick={() => go(p)} />)}
      </div>
      <Err text={shownErr} />
      <div role="separator" style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0 4px', color: SUB, fontSize: 13 }}>
        <span style={{ flex: 1, height: 1, background: LINE }} />{tNL("of")}<span style={{ flex: 1, height: 1, background: LINE }} />
      </div>
    </div>
  );
}

/** Mijn account: gekoppelde inlogmethoden. */
export function LinkedLogins({ api, token, setToken = null }) {
  const back = useReturn(api, token, setToken);
  const [d, setD] = useState(null); const [err, setErr] = useState(null); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(null);
  const load = () => api('/account/social/identities', { token }).then(setD).catch(() => setD(null));
  useEffect(() => { if (token) load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!back) return;
    if (back.error) setErr(back.error);
    else if (back.data?.linked) { setMsg(tNLt`${NAMES[back.data.provider] || ''} is gekoppeld aan je account.`); load(); }
  }, [back]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || (!d.items.length && !d.available.length)) return back?.error ? <Err text={back.error} /> : null;
  const linked = new Set(d.items.map((i) => i.provider));
  const unlink = async (p) => {
    setErr(null); setMsg(null); setBusy(p);
    try { await api('/account/social/unlink', { method: 'POST', token, body: { provider: p } }); setMsg(tNLt`${NAMES[p]} is ontkoppeld.`); await load(); } catch (x) { setErr(x.message); } finally { setBusy(null); }
  };
  const link = async (p) => {
    setErr(null); setMsg(null); setBusy(p);
    try { await startLogin(api, p, { token, link: true }); } catch (x) { setErr(x.message); setBusy(null); }
  };
  return (
    <section style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 18 }}>{tNL("Inloggen met")}</h2>
      {d.items.map((i) => (
        <div key={i.provider} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
          <span><b>{NAMES[i.provider]}</b>{i.email ? <span style={{ color: SUB }}> · {i.email}</span> : null}</span>
          <button type="button" style={ghost} disabled={busy === i.provider} onClick={() => unlink(i.provider)}>{tNL("Ontkoppelen")}</button>
        </div>
      ))}
      {!d.has_password && d.items.length > 0 && <p style={{ fontSize: 13, color: SUB }}>{tNL("Je hebt nog geen wachtwoord. Wil je ook met je e-mailadres inloggen? Stel dan een wachtwoord in via Wachtwoord vergeten.")}</p>}
      {d.available.filter((p) => !linked.has(p)).length > 0 && (
        <div style={{ display: 'grid', gap: 10, marginTop: 12, maxWidth: 360 }}>
          {d.available.filter((p) => !linked.has(p)).map((p) => (
            <ProviderButton key={p} provider={p} busy={busy === p} onClick={() => link(p)}
              text={{ google: tNL("Koppelen met Google"), facebook: tNL("Koppelen met Facebook"), apple: tNL("Koppelen met Apple") }[p]} />
          ))}
        </div>
      )}
      {msg && <p role="status" style={{ fontSize: 14, color: OK }}>{msg}</p>}
      <Err text={err} />
    </section>
  );
}
