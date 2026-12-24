// Melden van illegale producten of inhoud: /melden (Digital Services Act art. 16). Link op de productpagina
// (?ref=&url=), en in de footer. Reden, toelichting, exacte plek (webadres), naam en e-mail (niet verplicht bij
// seksueel misbruik van kinderen) en een verklaring te goeder trouw. Daarna het nummer van de melding; met
// e-mailadres ook een ontvangstbevestiging per mail. Het besluit met motivering volgt per mail (beheer: Webshop >
// Meldingen). API: /api/store/<slug>/legal/notices (backend legal/notices.js).

import React, { useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { SUB, btn, input, card, page, Err, Field, splitError } from './legalUi';

/** Soorten meldingen (codes van de backend) met vertaalbare namen. */
export const CATEGORY_LABELS = {
  illegal_product: () => tNL("Verboden of illegaal product"),
  unsafe_product: () => tNL("Onveilig of teruggeroepen product"),
  counterfeit: () => tNL("Namaak of inbreuk op een merk"),
  copyright: () => tNL("Inbreuk op auteursrecht, zoals foto of tekst"),
  misleading: () => tNL("Misleidende informatie of prijs"),
  privacy: () => tNL("Persoonsgegevens of privacy"),
  hate: () => tNL("Haat, discriminatie of geweld"),
  child_abuse: () => tNL("Seksueel misbruik van kinderen"),
  other: () => tNL("Iets anders"),
};
const FALLBACK = Object.keys(CATEGORY_LABELS).map((code) => ({ code, anonymous: code === 'child_abuse' }));

/** Webadres om te melden: ?url= (alleen http/https), anders de vorige pagina in deze winkel. */
export function initialUrl(query) {
  const q = query?.get?.('url');
  if (q && /^https?:\/\/\S+$/i.test(q)) return q;
  try { const r = document.referrer; if (r && new URL(r).origin === window.location.origin) return r; } catch { /* geen vorige pagina */ }
  return '';
}

export default function NoticeForm({ api, query = null }) {
  const [form, setForm] = useState(null);
  const [f, setF] = useState(() => ({ category: '', url: initialUrl(query), explanation: '', name: '', email: '', good_faith: false }));
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false); const [done, setDone] = useState(null);
  const doneRef = useRef(null);
  useEffect(() => { api('/legal/notices').then(setForm).catch(() => setForm({ categories: FALLBACK, intro: null })); }, [api]);
  useEffect(() => { if (done) doneRef.current?.focus(); }, [done]);
  const cats = form?.categories || FALLBACK;
  const anonymous = !!cats.find((c) => c.code === f.category)?.anonymous;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try { setDone(await api('/legal/notices', { method: 'POST', body: { ...f, product_ref: query?.get?.('ref') || null } })); }
    catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const se = splitError(err);
  const fieldErr = (k) => (se.field === k ? se.text : null);
  if (done) {
    return (
      <div style={page}>
        <h1 ref={doneRef} tabIndex={-1} style={{ fontSize: 26 }}>{tNL("Je melding is ontvangen")}</h1>
        <div style={card}>
          <p style={{ marginTop: 0 }}>{tNLt`Het nummer van je melding is ${done.number}.`}</p>
          <p style={{ fontSize: 14 }}>{done.confirmation ? tNL("Je krijgt een ontvangstbevestiging per e-mail. Ons besluit en de reden daarvan sturen we ook per e-mail.") : tNL("Je hebt geen e-mailadres opgegeven, dus we kunnen je niet laten weten wat we besluiten.")}</p>
        </div>
      </div>
    );
  }
  return (
    <div style={page}>
      <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>{tNL("Illegale inhoud melden")}</h1>
      <p style={{ fontSize: 15, marginTop: 0 }}>{form?.intro || tNL("Zie je in deze winkel een product of inhoud die volgens jou in strijd is met de wet? Meld het hier. We bekijken elke melding en laten je weten wat we besluiten.")}</p>
      <form onSubmit={submit} style={card} noValidate>
        <Field id="nt-cat" name={tNL("Waar gaat je melding over?")} error={fieldErr('category')}>
          <select style={input} value={f.category} onChange={set('category')} required>
            <option value="">{tNL("Kies een reden")}</option>
            {cats.map((c) => <option key={c.code} value={c.code}>{CATEGORY_LABELS[c.code] ? CATEGORY_LABELS[c.code]() : c.code}</option>)}
          </select>
        </Field>
        <Field id="nt-url" name={tNL("Exacte webadres van het product of de pagina")} hint={tNL("Kopieer het adres uit de adresbalk van je browser.")} error={fieldErr('url')}>
          <input style={input} type="url" inputMode="url" placeholder="https://" value={f.url} onChange={set('url')} required />
        </Field>
        <Field id="nt-expl" name={tNL("Waarom is dit volgens jou illegaal?")} hint={tNL("Leg zo precies mogelijk uit wat er mis is, bijvoorbeeld welke wet of welk recht wordt geschonden.")} error={fieldErr('explanation')}>
          <textarea style={{ ...input, minHeight: 120 }} value={f.explanation} onChange={set('explanation')} maxLength={4000} required />
        </Field>
        <Field id="nt-name" name={anonymous ? tNL("Naam, optioneel") : tNL("Naam")} error={fieldErr('name')}>
          <input style={input} autoComplete="name" value={f.name} onChange={set('name')} required={!anonymous} />
        </Field>
        <Field id="nt-email" name={anonymous ? tNL("E-mailadres, optioneel") : tNL("E-mailadres")} hint={anonymous ? tNL("Bij deze soort melding mag je anoniem blijven. Zonder e-mailadres krijg je geen bericht over ons besluit.") : null} error={fieldErr('email')}>
          <input style={input} type="email" autoComplete="email" value={f.email} onChange={set('email')} required={!anonymous} />
        </Field>
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14 }}>
            <input type="checkbox" checked={f.good_faith} onChange={set('good_faith')} aria-describedby={fieldErr('good_faith') ? 'nt-gf-err' : undefined} aria-invalid={fieldErr('good_faith') ? 'true' : undefined} />
            <span>{tNL("Ik verklaar dat de informatie in deze melding juist en volledig is en dat ik deze melding te goeder trouw doe.")}</span>
          </label>
          {fieldErr('good_faith') && <div id="nt-gf-err" style={{ fontSize: 13, color: '#991b1b', marginTop: 4 }}>{fieldErr('good_faith')}</div>}
        </div>
        <Err text={se.field ? null : se.text} />
        <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Melding versturen")}</button>
        <p style={{ fontSize: 12, color: SUB, marginBottom: 0 }}>{tNL("We gebruiken je naam en e-mailadres alleen om deze melding af te handelen. De winkelier krijgt je gegevens niet.")}</p>
      </form>
    </div>
  );
}
