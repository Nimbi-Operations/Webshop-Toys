// Bedankpagina (vervangt ThankYou in ShopPage.jsx): betaling nakijken, aankoopevent (één keer per
// bestelling) en het aanbod na aankoop (F11): één keer getoond, verloopt; "Voeg toe aan mijn
// bestelling" maakt een vervolgbestelling met een eigen betaling.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { INK, SUB, LINE, btn, ghost, input, eurText, Err } from './ui';
import { keuzeNaamVan, kiesMelding } from '../front/keuze';
import { track, consentForCheckout } from './consent';
import { Purchases } from './ProductTypes'; // downloads en afspraken van deze bestelling

const ss = { get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } } };

function PostPurchaseOffer({ api, checkoutId, root }) {
  const key = `nimbi-ppo:${checkoutId}`;
  const [o, setO] = useState(() => { try { const x = JSON.parse(ss.get(key) || 'null'); return x && new Date(x.expires_at) > new Date() ? x : null; } catch { return null; } });
  const [sku, setSku] = useState('');
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(null);
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (o || ss.get(`${key}:asked`)) return;
    ss.set(`${key}:asked`, '1');
    api(`/checkout-plus/offer?checkout=${encodeURIComponent(checkoutId)}`).then((d) => { if (d?.offer) { ss.set(key, JSON.stringify(d.offer)); setO(d.offer); } }).catch(() => {});
  }, [api, checkoutId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!o) return undefined;
    if (o.product.variants.length === 1) setSku(o.product.variants[0].sku_ref);
    const tick = () => { const ms = new Date(o.expires_at) - Date.now(); setLeft(ms > 0 ? Math.ceil(ms / 60000) : 0); };
    tick(); const t = setInterval(tick, 15000);
    return () => clearInterval(t);
  }, [o]);
  if (!o || left === 0) return null;
  const v = o.product.variants.find((x) => x.sku_ref === sku) || o.product.variants[0];
  const keuze = keuzeNaamVan(o.product.variants.map((x) => x.size));
  const add = async () => {
    setErr(null);
    if (!sku) { setErr(kiesMelding(keuze)); return; }
    setBusy(true);
    try {
      const d = await api('/checkout-plus/offer/accept', { method: 'POST', body: { checkout_id: checkoutId, token: o.token, sku_ref: sku, accept_terms: accept,
        return_url: `${window.location.origin}${root}/bedankt?express=1`, consent: consentForCheckout() } });
      ss.set(key, 'null');
      window.location.assign(d.payment_url);
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <section aria-label={tNL("Aanbod")} style={{ border: `2px solid ${INK}`, padding: 16, marginTop: 24 }}>
      <h2 style={{ fontSize: 18, marginTop: 0 }}>{o.headline}</h2>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {o.product.image && <img src={o.product.image} alt="" style={{ width: 110, height: 140, objectFit: 'cover' }} />}
        <div style={{ flex: '1 1 220px' }}>
          <div style={{ fontSize: 12, color: SUB, textTransform: 'uppercase' }}>{o.product.brand}</div>
          <div style={{ fontWeight: 600 }}>{o.product.title}</div>
          <div style={{ margin: '6px 0' }}>{o.discount_pct > 0 && <s style={{ color: SUB, marginRight: 6 }}>{eurText(v.price)}</s>}<b>{eurText(v.offer_price)}</b>
            {o.discount_pct > 0 && <span style={{ color: '#166534', fontSize: 13 }}> · {tNLt`${o.discount_pct}% korting`}</span>}</div>
          {o.product.variants.length > 1 && (
            <select style={{ ...input, width: 'auto', marginBottom: 8 }} value={sku} onChange={(e) => setSku(e.target.value)} aria-label={keuze}>
              <option value="">{keuze === tNL("Maat") ? tNL("Kies een maat") : tNL("Kies een optie")}</option>{o.product.variants.map((x) => <option key={x.sku_ref} value={x.sku_ref}>{[x.size, x.color].filter(Boolean).join(' · ') || tNL("Standaard")}</option>)}
            </select>
          )}
          {o.terms_required && <label style={{ display: 'flex', gap: 8, fontSize: 13, marginBottom: 8 }}><input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>{tNL("Ik ga akkoord met de")} <a href={o.terms_url} target="_blank" rel="noreferrer" style={{ color: INK }}>{tNL("algemene voorwaarden")}</a>.</span></label>}
          <button type="button" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={add}>{tNL("Voeg toe aan mijn bestelling")}</button>
          <p style={{ fontSize: 12, color: SUB, marginBottom: 0 }}>{tNLt`Nog ${left} minuten geldig. Je betaalt dit artikel apart: we kunnen je betaling niet zonder jouw toestemming opnieuw afschrijven. Het gaat zonder verzendkosten mee met je bestelling.`}</p>
          <Err text={err} />
        </div>
      </div>
    </section>
  );
}

export default function ThankYouPlus({ api, query, onPaid, go, root }) {
  const id = query.get('checkout');
  const express = query.get('express') === '1';
  const [s, setS] = useState(null);
  useEffect(() => {
    let n = 0; let stop = false;
    const tick = async () => {
      try {
        const d = await api(`/checkouts/${id}`); setS(d);
        if (d.status === 'paid') { if (!query.get('abonnement') && !express) onPaid(); return; }
        if (d.status !== 'pending') return;
      } catch { /* nog eens */ }
      n += 1; if (!stop && n < 20) setTimeout(tick, 2000);
    };
    if (id) tick();
    return () => { stop = true; };
  }, [api, id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Aankoopevent: één keer per bestelling (ook na verversen niet opnieuw).
  useEffect(() => {
    if (s?.status !== 'paid' || ss.get(`nimbi-purchase:${id}`)) return;
    ss.set(`nimbi-purchase:${id}`, '1');
    api(`/checkout-plus/purchase/${id}`).then((p) => { if (p) track('purchase', p); }).catch(() => {});
  }, [api, id, s?.status]);
  if (!s) return <div style={{ color: SUB }}>{tNL("Je betaling wordt gecontroleerd…")}</div>;
  if (s.status === 'paid') return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 24 }}>{tNL("Bedankt voor je bestelling")}</h1>
      <p>{tNLt`Je bestelnummer is ${s.order_number}. We hebben een bevestiging gestuurd naar ${s.email}.`}</p>
      {s.payment_status === 'invoice' && <p>{tNL("Je betaalt op rekening. De factuur zit bij de bevestiging.")}</p>}
      {query.get('abonnement') && <p>{tNL("Je abonnement loopt. In de mail staat de link om het te beheren.")}</p>}
      <Purchases api={api} checkoutId={id} go={go} />
      <button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
      {!query.get('abonnement') && <PostPurchaseOffer api={api} checkoutId={id} root={root} />}
    </div>
  );
  if (s.duplicate) return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 24 }}>{tNL("Je had deze bestelling al betaald")}</h1>
      <p>{tNLt`Je bestelnummer is ${s.order_number}. De tweede betaling storten we terug. Het kan een paar werkdagen duren voor het geld op je rekening staat.`}</p>
      <button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
    </div>
  );
  if (s.status === 'pending') return <div style={{ color: SUB }}>{tNL("We wachten nog op de bevestiging van je betaling. Je krijgt een mail zodra die binnen is.")}</div>;
  return (
    <div style={{ maxWidth: 560, borderTop: `1px solid ${LINE}` }}>
      <h1 style={{ fontSize: 22 }}>{tNL("De betaling is niet gelukt")}</h1>
      <p>{tNL("Er is niets afgeschreven. Je winkelwagen staat nog klaar.")}</p>
      <button type="button" style={btn} onClick={() => go('/afrekenen')}>{tNL("Opnieuw proberen")}</button>
    </div>
  );
}
