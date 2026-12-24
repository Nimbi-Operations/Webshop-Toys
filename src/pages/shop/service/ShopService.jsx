// Winkelkant van service en markten: contact en berichten (inbox), markten (valuta, submap, keuzelijst, melding
// "je betaalt in euro", invoerrechten) en A/B-testen (verdeling met toestemming, thema-variant, meldingen).
// In ShopPage alleen korte inhaakregels: useShopService(...) en de componenten hieronder.
//
// Privacy:
//  - Contact: alleen wat de klant invult; geen captcha van derden (honeypot + ondertekend tijdstip).
//    De sleutel van een gesprek staat in het #-deel van de link (gaat niet naar de server of verwijzers).
//  - Markten: geen IP-geolocatie; de markt volgt uit de submap, de eigen keuze van de bezoeker of (bij
//    afrekenen) het bezorgland. De keuze van de bezoeker in localStorage (functionele voorkeur, zoals de valuta).
//  - A/B: met toestemming voor statistiek een ID per tabblad in sessionStorage; zonder toestemming niets
//    opslaan en de standaardversie tonen (of, als de winkelier dat koos, alleen in het geheugen verdelen).

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker
import { getConsent, onConsentChange } from '../checkout/consent';
import { usePlusConfig, shopSlug } from '../checkout/ui';
import { mergeTheme } from '../front/themeKit';
import { assignVariant, setAssignments, applyAb } from './abState';
import { marketPrefix, setMarketId } from './marketState';

export { applyAb };
const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)'; const LINE = 'var(--shop-border, #e5e7eb)';
const btn = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const ghost = { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, borderRadius: 'var(--shop-radius, 0)', padding: '9px 14px', fontSize: 14, cursor: 'pointer' };
const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 15, background: 'var(--shop-bg, #fff)', color: INK };
const label = { display: 'block', fontSize: 13, fontWeight: 600, color: INK, margin: '0 0 6px' };
const note = { fontSize: 13, color: SUB, background: 'var(--shop-surface, #fafafa)', border: `1px solid ${LINE}`, padding: '8px 12px', margin: '0 0 12px' };
const hidden = { position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' };
const eur = (v) => (v == null ? '' : `€ ${Number(v).toFixed(2).replace('.', ',')}`);
export const SERVICE_PATHS = ['/contact', '/berichten'];

function Err({ text }) { return text ? <div role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{text}</div> : null; }
function Field({ name, children }) { return <label style={{ display: 'block', marginBottom: 12 }}><span style={label}>{name}</span>{children}</label>; }
const ses = { get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } } };
const loc = { get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch { /* geen opslag */ } } };
const randomId = () => { try { const a = new Uint8Array(16); window.crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''); } catch { return null; } };

// ── Formulier-instellingen (één keer per pagina) ─────────────────────────────
const formCache = new Map();
function useContactForm(api, slug) {
  const [cfg, setCfg] = useState(() => formCache.get(slug)?.value || null);
  useEffect(() => {
    let alive = true;
    if (!formCache.has(slug)) formCache.set(slug, { promise: api('/contact/form').catch(() => ({ enabled: false })) });
    const c = formCache.get(slug);
    c.promise.then((v) => { c.value = v; if (alive) setCfg(v); });
    return () => { alive = false; };
  }, [api, slug]);
  return cfg;
}

// ── Toestemming voor statistiek (zelfde keuze als de cookiebanner) ───────────
function analyticsConsent(slug, plus) {
  const c = getConsent();
  if (c.decided) return c.analytics;
  if (!plus) return null; // nog onbekend
  try {
    const stored = JSON.parse(window.localStorage.getItem(`nimbi-consent:${slug}`) || 'null');
    return !!(stored && stored.id && stored.v === plus?.consent?.policy_version && stored.analytics === true);
  } catch { return false; }
}

// ── De hook voor ShopApp ─────────────────────────────────────────────────────
/**
 * useShopService({ api, slug, root, theme, info, cart, update, path, query, setCur }) → { th, market, markets, selector, banner, footerLinks }.
 * th: het thema (met A/B-variant); ready=false tot markt en tests bekend zijn (geen flikkering of verkeerde prijzen).
 */
export function useShopService({ api, slug, root, theme, info, cart, update, path, query, setCur }) {
  const plus = usePlusConfig(api, slug);
  const [mk, setMk] = useState({ loaded: false, list: [], market: null, selector: false });
  const [ab, setAb] = useState({ loaded: false, list: [], noConsent: 'control' });
  const [consent, setConsent] = useState(() => analyticsConsent(slug, null));
  const [vTheme, setVTheme] = useState({ key: null, theme: null, failed: false });

  // Markten
  useEffect(() => {
    let alive = true;
    api('/markets').then(async (d) => {
      if (!alive) return;
      if (!d?.enabled) { setMarketId(null); setMk({ loaded: true, list: [], market: null, selector: false }); return; }
      const prefix = marketPrefix();
      const chosen = loc.get(`nimbi-shop-market:${slug}`);
      let market = null;
      if (prefix) {
        market = d.markets.find((m) => m.handle === prefix) || null;
        if (!market) { // onbekende submap: naar dezelfde pagina zonder submap
          const base = root.slice(0, -(prefix.length + 1));
          window.location.replace(`${base}${window.location.pathname.slice(root.length) || '/'}${window.location.search}`);
          return;
        }
      } else if (chosen) market = d.markets.find((m) => m.id === chosen) || null;
      if (!market) market = d.markets.find((m) => m.primary) || null;
      setMarketId(market?.id || null);
      setMk({ loaded: true, list: d.markets, market, selector: d.show_selector });
    }).catch(() => { if (alive) setMk({ loaded: true, list: [], market: null, selector: false }); });
    return () => { alive = false; };
  }, [api, slug, root]);
  // Valuta van de markt (ook nadat checkout-info de eigen valutakeuze zette).
  useEffect(() => { if (mk.market) setCur({ code: mk.market.currency, rate: mk.market.currency === 'EUR' ? 1 : Number(mk.market.fx_rate) }); }, [mk.market, info]); // eslint-disable-line react-hooks/exhaustive-deps

  // A/B-testen
  useEffect(() => {
    let alive = true;
    api('/experiments').then((d) => { if (alive) setAb({ loaded: true, list: d?.experiments || [], noConsent: d?.no_consent || 'control' }); })
      .catch(() => { if (alive) setAb({ loaded: true, list: [], noConsent: 'control' }); });
    return () => { alive = false; };
  }, [api, slug]);
  useEffect(() => { setConsent(analyticsConsent(slug, plus)); }, [slug, plus]);
  useEffect(() => onConsentChange((c) => setConsent(!!c.analytics)), []);
  const vid = useMemo(() => {
    if (!ab.list.length || consent == null) return null;
    const key = `nimbi-ab:${slug}`;
    if (consent) {
      const have = ses.get(key) || window.__nimbiAbVid || randomId();
      ses.set(key, have); window.__nimbiAbVid = have;
      return have;
    }
    ses.set(key, null);
    if (ab.noConsent !== 'random') return null;
    window.__nimbiAbVid = window.__nimbiAbVid || randomId(); // alleen in het geheugen
    return window.__nimbiAbVid;
  }, [ab.list, ab.noConsent, consent, slug]);
  const assignments = useMemo(() => ab.list.map((x) => {
    const key = vid ? assignVariant(x.id, vid, x.variants) || 'A' : 'A';
    return { id: x.id, kind: x.kind, key, options: x.variants.find((v) => v.key === key)?.options || null };
  }), [ab.list, vid]);
  setAssignments(assignments);
  // Melden welke tests deze bezoeker zag (alleen met toestemming; eens per tabblad per test).
  useEffect(() => {
    if (!consent || !vid || !assignments.length) return;
    const sentKey = `nimbi-ab-x:${slug}`;
    const sent = new Set(String(ses.get(sentKey) || '').split(',').filter(Boolean));
    const ids = assignments.map((a) => a.id).filter((id) => !sent.has(id));
    if (!ids.length) return;
    api('/experiments/expose', { method: 'POST', body: { v: vid, consent: true, ids } }).then(() => ses.set(sentKey, [...sent, ...ids].join(','))).catch(() => {});
  }, [api, slug, consent, vid, assignments]);
  // Bestelling na een variant: koppelen op de bedankpagina (telt pas als de server de betaling ziet).
  const checkoutId = path === '/bedankt' ? query?.get('checkout') : null;
  useEffect(() => {
    if (!consent || !vid || !checkoutId || !/^[0-9a-f-]{36}$/i.test(checkoutId) || !ab.list.length) return;
    const k = `nimbi-ab-c:${checkoutId}`;
    if (ses.get(k)) return;
    api('/experiments/convert', { method: 'POST', body: { v: vid, consent: true, checkout: checkoutId } }).then(() => ses.set(k, '1')).catch(() => {});
  }, [api, consent, vid, checkoutId, ab.list.length]);
  // Thema van een variant
  const themeA = assignments.find((a) => a.kind === 'theme');
  const themeKey = themeA && themeA.key !== 'A' && !theme.preview ? `${themeA.id}/${themeA.key}` : null;
  useEffect(() => {
    if (!themeKey) return;
    let alive = true;
    api(`/experiments/${themeKey.split('/')[0]}/theme/${themeKey.split('/')[1]}`)
      .then((d) => { if (alive) setVTheme({ key: themeKey, theme: mergeTheme(d.theme), failed: false }); })
      .catch(() => { if (alive) setVTheme({ key: themeKey, theme: null, failed: true }); });
    return () => { alive = false; };
  }, [api, themeKey]);
  const waitingTheme = !!themeKey && vTheme.key !== themeKey;
  const waitingConsent = ab.list.some((x) => x.kind === 'theme') && consent == null;
  const ready = theme.ready && mk.loaded && ab.loaded && !waitingTheme && !waitingConsent;
  const th = useMemo(() => ({ ...theme, ready, theme: themeKey && vTheme.key === themeKey && vTheme.theme && !theme.live ? vTheme.theme : theme.theme }),
    [theme, ready, themeKey, vTheme]);

  const choose = useCallback(async (id) => {
    const m = mk.list.find((x) => x.id === id);
    if (!m) return;
    loc.set(`nimbi-shop-market:${slug}`, m.id);
    if (cart && update && !m.countries.includes(cart.country)) { try { await update({ country: m.countries[0] }); } catch { /* land niet beschikbaar: laten staan */ } }
    const prefix = marketPrefix();
    const base = prefix ? root.slice(0, -(prefix.length + 1)) : root;
    const rest = window.location.pathname.slice(root.length) || '/';
    window.location.assign(`${base}${m.handle ? `/${m.handle}` : ''}${rest === '/' && m.handle ? '' : rest}${window.location.search}`);
  }, [mk.list, slug, cart, update, root]);
  const selector = mk.market && mk.selector && mk.list.length > 1 ? (
    <select aria-label={tNL("Bezorgen naar")} style={{ border: `1px solid ${LINE}`, padding: '4px 6px', fontSize: 13, background: 'var(--shop-bg, #fff)', color: INK }} value={mk.market.id} onChange={(e) => choose(e.target.value)}>
      {mk.list.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.currency}</option>)}
    </select>
  ) : null;
  const banner = (p) => <MarketBanner api={api} market={mk.market} cart={cart} path={p} />;
  const cfg = useContactForm(api, slug);
  const footerLinks = cfg?.enabled ? [{ id: 'contact', label: tNL("Contact"), link: { type: 'url', value: '/contact' } }] : [];
  return { th, market: mk.market, markets: mk.list, selector, banner, footerLinks };
}

// ── Markt: melding bij winkelwagen en afrekenen ──────────────────────────────
function MarketBanner({ api, market, cart, path }) {
  const [duty, setDuty] = useState(null);
  const onCart = path === '/winkelwagen' || path === '/afrekenen';
  const q = cart?.quote;
  useEffect(() => {
    if (!onCart || !market || market.duties_mode === 'none' || !q || !cart?.country) { setDuty(null); return; }
    api('/markets/duties', { method: 'POST', body: { country: cart.country, goods: q.subtotal, shipping: q.shipping } }).then(setDuty).catch(() => setDuty(null));
  }, [api, onCart, market, q, cart?.country]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!onCart || !market) return null;
  return (
    <>
      {market.currency !== 'EUR' && (
        <div role="note" style={note}>
          {tNL("Prijzen in")} {market.currency} {tNL("zijn omgerekend. Je betaalt in euro")}{q ? `: ${eur(q.amount_due ?? q.total)}` : ''}. {tNL("Je bank of kaartuitgever rekent het bedrag om.")}
        </div>
      )}
      {duty && (
        <div role="note" style={note}>
          {duty.mode === 'ddp' ? tNL("Invoerrechten en btw zitten in je totaal, geschat:") : tNL("Bij levering betaal je waarschijnlijk invoerrechten en btw aan de vervoerder, geschat:")} {eur(duty.total)}
        </div>
      )}
    </>
  );
}

// ── Contact ──────────────────────────────────────────────────────────────────
export function ContactPage({ api, query, go, info }) {
  const slug = shopSlug();
  const cfg = useContactForm(api, slug);
  const product = query?.get('product') || '';
  const [f, setF] = useState({ name: '', email: '', subject: '', message: '', website: '', privacy_ok: false });
  const [done, setDone] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!cfg) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  const enabled = product ? cfg.product_questions : cfg.enabled;
  const send = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const r = await api('/contact', { method: 'POST', body: { ...f, form: cfg.form, product_ref: product || undefined } });
      setDone(r);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const privacyUrl = info?.terms?.privacyUrl || null;
  return (
    <div style={{ maxWidth: 620 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{product ? tNL("Vraag over dit product") : tNL("Contact")}</h1>
      {cfg.intro && <p style={{ fontSize: 15, color: INK, whiteSpace: 'pre-line' }}>{cfg.intro}</p>}
      {!enabled && <p style={{ fontSize: 15 }}>{tNL("Mail ons via")} {cfg.support_email ? <a href={`mailto:${cfg.support_email}`} style={{ color: INK }}>{cfg.support_email}</a> : tNL("het adres onderaan de pagina")}.</p>}
      {enabled && done && (
        <div role="status" style={{ fontSize: 15 }}>
          <p style={{ color: '#166534' }}>{done.message}</p>
          {done.token && <button type="button" style={ghost} onClick={() => go(`/berichten#t=${done.token}`)}>{tNL("Bekijk je bericht")}</button>}
        </div>
      )}
      {enabled && !done && (
        <form onSubmit={send} style={{ position: 'relative' }}>
          <Field name={tNL("Naam")}><input style={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} autoComplete="name" /></Field>
          <Field name={tNL("E-mailadres")}><input style={input} type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={200} autoComplete="email" /></Field>
          {!product && <Field name={tNL("Onderwerp")}><input style={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={150} /></Field>}
          <Field name={tNL("Je vraag")}><textarea style={{ ...input, minHeight: 140 }} required value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={5000} /></Field>
          <div style={hidden} aria-hidden="true"><label>{tNL("Laat dit veld leeg")}<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} name="website" /></label></div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14, margin: '4px 0 14px' }}>
            <input type="checkbox" checked={f.privacy_ok} onChange={(e) => setF({ ...f, privacy_ok: e.target.checked })} required style={{ marginTop: 3 }} />
            <span>{tNL("We gebruiken je gegevens alleen om je vraag te beantwoorden.")} {privacyUrl ? <a href={privacyUrl} target="_blank" rel="noreferrer noopener" style={{ color: INK }}>{tNL("Privacyverklaring")}</a> : null}</span>
          </label>
          <button type="submit" style={btn} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Versturen")}</button>
          <Err text={err} />
        </form>
      )}
    </div>
  );
}

/** Link op de productpagina naar het contactformulier met het product erbij. */
export function ProductQuestionLink({ api, go, refId }) {
  const slug = shopSlug();
  const cfg = useContactForm(api, slug);
  if (!cfg?.product_questions) return null;
  return <div style={{ margin: '0 0 12px' }}><a href={`../contact?product=${encodeURIComponent(refId)}`} onClick={(e) => { e.preventDefault(); go(`/contact?product=${encodeURIComponent(refId)}`); }} className="shop-tap" style={{ color: INK, fontSize: 14 }}>{tNL("Vraag over dit product?")}</a></div>;
}

// ── Berichten (link uit de mail) ─────────────────────────────────────────────
function Thread({ t, onReply }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const send = async () => {
    if (!text.trim()) return;
    setBusy(true); setErr(null);
    try { await onReply(text); setText(''); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0' }}>
      <div style={{ fontWeight: 600, fontSize: 15 }}>{t.subject}{t.order_number ? ` · ${tNL("bestelling")} ${t.order_number}` : ''}</div>
      <div style={{ fontSize: 12, color: SUB }}>{t.status === 'closed' ? tNL("Afgerond") : t.status === 'waiting' ? tNL("Beantwoord") : tNL("We kijken ernaar")}</div>
      {t.messages.map((m, i) => (
        <div key={i} style={{ borderLeft: `3px solid ${m.author === 'customer' ? LINE : INK}`, padding: '4px 10px', margin: '8px 0' }}>
          <div style={{ color: SUB, fontSize: 12 }}>{m.author === 'customer' ? tNL("Jij") : (t.shop || tNL("Winkel"))} · {new Date(m.created_at).toLocaleString(shopLocale())}</div>
          <div style={{ whiteSpace: 'pre-line', fontSize: 14 }}>{m.body}</div>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        <textarea aria-label={tNL("Reageer")} style={{ ...input, minHeight: 60 }} value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} placeholder={tNL("Reageer")} />
        <button type="button" style={ghost} disabled={busy || !text.trim()} onClick={send}>{tNL("Versturen")}</button>
      </div>
      <Err text={err} />
    </div>
  );
}

export function MessagesPage({ api }) {
  const token = (window.location.hash.match(/[#&]t=([0-9]+\.[A-Za-z0-9_-]{32})/) || [])[1] || null;
  const [t, setT] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (!token) { setErr(tNL("Open deze pagina via de link in je mail.")); return; }
    api('/inbox/thread', { method: 'POST', body: { token } }).then(setT).catch((x) => setErr(x.message));
  }, [api, token]);
  const reply = async (message) => { const r = await api('/inbox/thread/reply', { method: 'POST', body: { token, message } }); if (r.thread) setT(r.thread); };
  return (
    <div style={{ maxWidth: 680 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Je bericht")}</h1>
      <Err text={err} />
      {t && <Thread t={t} onReply={reply} />}
    </div>
  );
}

// ── Vraag bij een bestelling ─────────────────────────────────────────────────
export function OrderQuestion({ o, api, creds, token }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [threads, setThreads] = useState([]);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const body = useMemo(() => (creds?.email ? { order_number: creds.order_number || o.number, email: creds.email } : { order_number: o.number }), [creds, o.number]);
  const load = useCallback(() => api('/inbox/order/list', { method: 'POST', body, token }).then(setThreads).catch(() => setThreads([])), [api, body, token]);
  useEffect(() => { load(); }, [load]);
  const send = async () => {
    setErr(null);
    try { const r = await api('/inbox/order', { method: 'POST', body: { ...body, message: text }, token }); setMsg(r.message); setText(''); setOpen(false); load(); } catch (x) { setErr(x.message); }
  };
  const reply = (tk) => async (message) => { await api('/inbox/thread/reply', { method: 'POST', body: { token: tk, message } }); load(); };
  return (
    <div style={{ marginTop: 12 }}>
      <button type="button" style={ghost} onClick={() => setOpen(!open)}>{tNL("Vraag over deze bestelling")}</button>
      {open && (
        <div style={{ border: `1px solid ${LINE}`, padding: 14, marginTop: 10 }}>
          <Field name={tNL("Je vraag")}><textarea style={{ ...input, minHeight: 100 }} value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} /></Field>
          <button type="button" style={btn} disabled={!text.trim()} onClick={send}>{tNL("Versturen")}</button>
        </div>
      )}
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      <Err text={err} />
      {threads.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <h3 style={{ fontSize: 16 }}>{tNL("Je vragen over deze bestelling")}</h3>
          {threads.map((t) => <Thread key={t.token} t={t} onReply={reply(t.token)} />)}
        </div>
      )}
    </div>
  );
}
