// Express-knoppen (F7). "Direct kopen" op de productpagina: een aparte winkelwagen met alleen dit
// artikel en meteen naar afrekenen (de gewone winkelwagen blijft staan). "Snel afrekenen" in de
// winkelwagen voor ingelogde klanten: één bevestigingsstap met standaardadres en vorige betaalmethode.
// ExpressPayButtons: Apple Pay en Google Pay op de productpagina en in de winkelwagen (alleen als de winkel ze
// aanzet in Externe diensten). Apple Pay: het betaalblad vraagt naam, adres, e-mail en telefoon; de verzendkosten
// rekenen we opnieuw uit zodra de klant een adres kiest. Lukt iets niet, dan gaat de klant naar het gewone
// afrekenen (fallback). Google Pay: naar het afrekenen met Google Pay voorgekozen (betaalpagina van Mollie).

import React, { useEffect, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { ghost, btn, SUB, Err, linkBtn, shopRoot } from './ui';
import { consentForCheckout } from './consent';

export function BuyNowButton({ api, line, go, validate = () => true, onError, className }) {
  const [busy, setBusy] = useState(false);
  const buy = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      const c = await api('/cart', { method: 'POST', body: { lines: [line()] } });
      if (c.unavailable?.length || !c.quote?.parts?.length) throw new Error(tNL("Dit artikel is nu niet leverbaar."));
      go(`/afrekenen?express=${c.id}`);
    } catch (e) { onError?.(e.message); setBusy(false); }
  };
  // className: knopstijl van het thema (High-end: shop-pro-btn), anders de standaard ghost-knop.
  const style = className ? { opacity: busy ? 0.6 : 1 } : { ...ghost, fontWeight: 600, opacity: busy ? 0.6 : 1 };
  return <button type="button" className={className} style={style} disabled={busy} onClick={buy}>{busy ? tNL("Bezig…") : tNL("Direct kopen")}</button>;
}

export function QuickCheckoutButton({ go, disabled }) {
  return <button type="button" style={{ ...btn, width: '100%', marginTop: 8, background: '#fff', color: '#111', border: '1px solid #111' }} disabled={disabled} onClick={() => go('/afrekenen?snel=1')}>{tNL("Snel afrekenen")}</button>;
}

/** Puur: "Dorpsstraat 12 b" → { street, houseNr, houseNrExt } (zelfde regel als de PostNL-koppeling). */
export function splitStreet(line) {
  const t = String(line || '').replace(/\s+/g, ' ').trim();
  const m = t.match(/^(.*?\D)[\s,]*(\d{1,5})(?:\s*[-/ ]?\s*([A-Za-z0-9][A-Za-z0-9 ./-]{0,9}))?$/);
  if (!m || !m[1].trim()) return { street: t, houseNr: '', houseNrExt: '' };
  return { street: m[1].replace(/[\s,]+$/, '').trim(), houseNr: m[2], houseNrExt: (m[3] || '').trim() };
}

/** Puur: contact uit Apple Pay → velden voor het afrekenen. */
export function applePayContact(sc = {}, fallbackCountry = 'NL') {
  const lines = (sc.addressLines || []).filter(Boolean);
  const a = splitStreet(lines[0] || '');
  const country = String(sc.countryCode || fallbackCountry || 'NL').toUpperCase();
  let postcode = String(sc.postalCode || '').trim().toUpperCase();
  if (country === 'NL') postcode = postcode.replace(/\s+/g, '').replace(/^(\d{4})([A-Z]{2})$/, '$1 $2');
  return {
    customer: { email: String(sc.emailAddress || '').trim(), phone: sc.phoneNumber || null, marketing_opt_in: false },
    shipping_address: { firstName: sc.givenName || '', lastName: sc.familyName || '', company: null, street: a.street, houseNr: a.houseNr,
      houseNrExt: [a.houseNrExt, lines[1]].filter(Boolean).join(' ').slice(0, 20) || null, postcode, city: sc.locality || '', country, phone: sc.phoneNumber || null },
  };
}

function useApplePayAvailable(enabled) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    try { setOk(!!window.ApplePaySession && window.ApplePaySession.canMakePayments()); } catch { setOk(false); }
  }, [enabled]);
  return ok;
}

/**
 * Apple Pay en Google Pay als snelle knoppen. getCart: async () => winkelwagen ({ id, country, quote }) die
 * betaald wordt (productpagina: een aparte winkelwagen met alleen dit artikel; winkelwagen: de gewone).
 * estimate: bedrag om het betaalblad mee te openen (wordt bijgewerkt na de adreskeuze). express: true = aparte
 * winkelwagen (dan blijft de gewone staan). validate: () => bool (bv. maat gekozen).
 */
export function ExpressPayButtons({ api, go, plus, token = null, getCart, estimate = 0, express = false, validate = () => true, disabled = false, label = null, root = null }) {
  const apple = useApplePayAvailable(!!plus?.express?.apple_pay);
  const google = !!plus?.express?.google_pay;
  const [err, setErr] = useState(null);
  const [fallback, setFallback] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!apple && !google) return null;
  const title = label || document.title || 'Webshop';
  const toCheckout = (cartId, extra = '') => go(express && cartId ? `/afrekenen?express=${cartId}${extra ? `&${extra}` : ''}` : `/afrekenen${extra ? `?${extra}` : ''}`);

  const googlePay = async () => {
    if (!validate()) return;
    setBusy(true); setErr(null);
    try { const c = await getCart(); toCheckout(c?.id, 'betaal=googlepay'); } catch (e) { setErr(e.message); setBusy(false); }
  };

  const applePay = () => {
    if (!validate()) return;
    setErr(null); setFallback(null);
    const S = window.ApplePaySession;
    // Het betaalblad moet direct in de klik openen (eis van Safari); de winkelwagen maken we tegelijk klaar.
    const session = new S(3, { countryCode: 'NL', currencyCode: 'EUR', supportedNetworks: ['visa', 'masterCard', 'amex', 'maestro', 'vPay'], merchantCapabilities: ['supports3DS'],
      requiredShippingContactFields: ['postalAddress', 'name', 'email', 'phone'], total: { label: title, amount: Number(estimate || 0).toFixed(2), type: 'pending' } });
    let cart = null;
    const cartP = Promise.resolve().then(() => getCart()).then((c) => { cart = c; return c; });
    const fail = (msg) => { setErr(msg); cartP.then((c) => setFallback(c?.id || 'main')).catch(() => setFallback('main')); };
    const totalOf = (c) => ({ label: title, amount: Number(c.quote.amount_due ?? c.quote.total).toFixed(2), type: 'final' });
    session.onvalidatemerchant = async (ev) => {
      try {
        await cartP;
        session.completeMerchantValidation(await api('/checkout-plus/applepay/session', { method: 'POST', body: { validation_url: ev.validationURL, domain: window.location.hostname } }));
      } catch (x) { try { session.abort(); } catch { /* */ } fail(x.message || tNL("Apple Pay lukt nu niet. Reken gewoon af.")); }
    };
    session.onshippingcontactselected = async (ev) => {
      try {
        const c0 = await cartP;
        const country = String(ev.shippingContact?.countryCode || c0.country || 'NL').toUpperCase();
        if (country !== c0.country) cart = await api(`/cart/${c0.id}`, { method: 'PUT', token, body: { country } });
        const undeliverable = cart.quote?.undeliverable?.length > 0 || !cart.quote?.parts?.length;
        const errors = undeliverable && window.ApplePayError ? [new window.ApplePayError('shippingContactInvalid', 'country', tNL("Naar dit land bezorgen we dit niet."))] : [];
        session.completeShippingContactSelection({ newTotal: totalOf(cart), errors });
      } catch (x) {
        session.completeShippingContactSelection({ newTotal: { label: title, amount: Number(estimate || 0).toFixed(2), type: 'pending' }, errors: [] });
      }
    };
    session.onpaymentauthorized = async (ev) => {
      try {
        const c = cart || await cartP;
        const contact = applePayContact(ev.payment.shippingContact || {}, c.country);
        const base = root ?? shopRoot('winkelwagen');
        const d = await api(`/cart/${c.id}/checkout`, { method: 'POST', token, body: { ...contact, accept_terms: true, notes: null,
          return_url: `${window.location.origin}${base}/bedankt${express ? '?express=1' : ''}`, consent: consentForCheckout(), apple_pay_token: ev.payment.token } });
        session.completePayment(S.STATUS_SUCCESS);
        window.location.assign(d.payment_url);
      } catch (x) {
        session.completePayment(S.STATUS_FAILURE);
        fail(x.message || tNL("De betaling met Apple Pay lukte niet. Reken gewoon af."));
      }
    };
    session.oncancel = () => setBusy(false);
    setBusy(true);
    session.begin();
  };

  return (
    <div style={{ width: '100%', marginTop: 8 }}>
      {apple && <button type="button" onClick={applePay} disabled={disabled || busy} aria-label={tNL("Betalen met Apple Pay")} lang="nl"
        style={{ WebkitAppearance: '-apple-pay-button', ApplePayButtonType: 'buy', ApplePayButtonStyle: 'black', display: 'block', width: '100%', height: 44, border: 0, cursor: 'pointer', background: '#000', color: '#fff' }} />}
      {google && <button type="button" style={{ ...ghost, width: '100%', marginTop: apple ? 8 : 0, fontWeight: 600 }} disabled={disabled || busy} onClick={googlePay}>{tNL("Betalen met Google Pay")}</button>}
      {apple && <div style={{ fontSize: 12, color: SUB, marginTop: 6 }}>{tNL("Met Apple Pay ga je akkoord met de algemene voorwaarden van de winkel.")}</div>}
      <Err text={err} />
      {fallback && <button type="button" style={linkBtn} onClick={() => toCheckout(fallback === 'main' ? null : fallback)}>{tNL("Gewoon afrekenen")}</button>}
    </div>
  );
}
