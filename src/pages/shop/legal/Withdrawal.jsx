// Herroepknop: /herroepen (Consumentenrichtlijn art. 11a, sinds 19 juni 2026). Bereikbaar via de vaste link in de
// footer (zonder inloggen: bestelnummer + e-mailadres, of bestelnummer + postcode + huisnummer) en vanuit de
// bestelling in het klantaccount (?order=, ingelogd). Stap 1: wat je herroept (hele bestelling of artikelen),
// naam en contactgegevens. Stap 2: controleren en de aparte knop "Herroeping bevestigen". Daarna de ontvangst met
// datum en tijd; de bevestiging komt ook per e-mail. Verzonden artikelen worden een retour (retourportaal).
// API: /api/store/<slug>/legal/withdrawal/* (backend legal/withdrawal.js).

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { merchantHidden } from '../merchantVisibility';
import { INK, SUB, LINE, btn, ghost, input, labelStyle, card, page, Err, Note, Field, splitError, dateTime, day } from './legalUi';

const KEY = 'nimbi-withdraw-token';
const session = {
  get: () => { try { return window.sessionStorage.getItem(KEY); } catch { return null; } },
  set: (v) => { try { if (v) window.sessionStorage.setItem(KEY, v); else window.sessionStorage.removeItem(KEY); } catch { /* geen opslag */ } },
};
const newKey = () => {
  try { const a = new Uint8Array(12); window.crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join(''); } catch { return `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`; }
};

function Lookup({ api, initialOrder, onFound }) {
  const [f, setF] = useState({ order_number: initialOrder || '', email: '', postcode: '', house_number: '' });
  const [mode, setMode] = useState('email');
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      const body = mode === 'email' ? { order_number: f.order_number, email: f.email } : { order_number: f.order_number, postcode: f.postcode, house_number: f.house_number };
      onFound(await api('/legal/withdrawal/lookup', { method: 'POST', body }));
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const e = splitError(err);
  const fieldErr = (k) => (e.field === k ? e.text : null);
  return (
    <form onSubmit={submit} style={card} noValidate>
      <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Zoek je bestelling")}</h2>
      <Field id="wd-order" name={tNL("Bestelnummer")} error={fieldErr('order_number')}>
        <input style={input} inputMode="numeric" autoComplete="off" value={f.order_number} onChange={set('order_number')} required />
      </Field>
      <fieldset style={{ border: 0, padding: 0, margin: '0 0 12px' }}>
        <legend style={labelStyle}>{tNL("Controle met")}</legend>
        <label style={{ marginRight: 16, fontSize: 14 }}><input type="radio" name="wd-mode" checked={mode === 'email'} onChange={() => setMode('email')} /> {tNL("E-mailadres")}</label>
        <label style={{ fontSize: 14 }}><input type="radio" name="wd-mode" checked={mode === 'address'} onChange={() => setMode('address')} /> {tNL("Postcode en huisnummer")}</label>
      </fieldset>
      {mode === 'email' ? (
        <Field id="wd-email" name={tNL("E-mailadres van je bestelling")} error={fieldErr('email')}>
          <input style={input} type="email" autoComplete="email" value={f.email} onChange={set('email')} required />
        </Field>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
          <Field id="wd-postcode" name={tNL("Postcode")} error={fieldErr('postcode')}><input style={input} autoComplete="postal-code" value={f.postcode} onChange={set('postcode')} required /></Field>
          <Field id="wd-house" name={tNL("Huisnummer")} error={fieldErr('house_number')}><input style={input} value={f.house_number} onChange={set('house_number')} required /></Field>
        </div>
      )}
      <Err text={e.field && ['order_number', 'email', 'postcode', 'house_number'].includes(e.field) ? null : e.text} />
      <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Bestelling zoeken")}</button>
    </form>
  );
}

function Closed({ view, go }) {
  const reason = view.closed_reason;
  return (
    <div style={card}>
      {reason === 'canceled' && <p style={{ marginTop: 0 }}>{tNL("Deze bestelling is geannuleerd. Er is niets meer om te herroepen.")}</p>}
      {reason === 'nothing_left' && <p style={{ marginTop: 0 }}>{tNL("Alle artikelen van deze bestelling zijn al herroepen of geretourneerd.")}</p>}
      {reason === 'expired' && (
        <>
          <p style={{ marginTop: 0 }}>{view.until ? tNLt`De herroepingstermijn van deze bestelling liep tot en met ${day(view.until)}. Herroepen via deze pagina kan daarom niet meer.` : tNL("De herroepingstermijn van deze bestelling is voorbij.")}</p>
          {/* Seizoensverlenging of landtermijn: de einddatum staat hierboven, het aantal dagen zou niet kloppen. */}
          <p style={{ fontSize: 14, color: SUB }}>{view.term_extended && view.until ? tNL("Is er iets mis met een artikel, dan kun je een klacht melden of contact opnemen met de klantenservice.")
            : tNLt`De termijn is ${view.days} dagen nadat je de artikelen hebt ontvangen. Is er iets mis met een artikel, dan kun je een klacht melden of contact opnemen met de klantenservice.`}</p>
          <button type="button" style={ghost} onClick={() => go('/contact')}>{tNL("Contact opnemen")}</button>
        </>
      )}
    </div>
  );
}

function Step1({ view, account, initial, onNext, busy, error }) {
  const [scope, setScope] = useState(initial?.scope || 'order');
  const [qty, setQty] = useState(initial?.qty || {});
  const [c, setC] = useState(initial?.contact || { name: view.order.name || [account?.first_name, account?.last_name].filter(Boolean).join(' ') || '', email: account?.email || '', phone: '', comment: '' });
  const set = (k) => (e) => setC((x) => ({ ...x, [k]: e.target.value }));
  const e = splitError(error);
  const fieldErr = (k) => (e.field === k ? e.text : null);
  const open = view.groups.filter((g) => g.open && g.items.some((i) => i.remaining > 0));
  const submit = (ev) => {
    ev.preventDefault();
    const lines = Object.entries(qty).filter(([, q]) => Number(q) > 0).map(([item_id, q]) => ({ item_id, quantity: Number(q) }));
    onNext({ scope, lines, contact: c, qty });
  };
  return (
    <form onSubmit={submit} noValidate>
      <div style={card}>
        <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Stap 1 van 2: wat herroep je?")}</h2>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="shop-sr-only">{tNL("Wat herroep je?")}</legend>
          <label style={{ display: 'block', fontSize: 15, marginBottom: 8 }}><input type="radio" name="wd-scope" checked={scope === 'order'} onChange={() => setScope('order')} /> {tNL("De hele bestelling")}</label>
          <label style={{ display: 'block', fontSize: 15 }}><input type="radio" name="wd-scope" checked={scope === 'items'} onChange={() => setScope('items')} /> {tNL("Alleen bepaalde artikelen")}</label>
        </fieldset>
        {open.map((g) => (
          <div key={g.merchant_id || 'shop'} style={{ borderTop: `1px solid ${LINE}`, marginTop: 14, paddingTop: 10 }}>
            {g.merchant && !merchantHidden() && <div style={{ fontSize: 13, color: SUB, marginBottom: 6 }}>{g.merchant}</div>}
            <div style={{ fontSize: 13, color: SUB, marginBottom: 6 }}>{g.shipped ? (g.until ? tNLt`Herroepen kan tot en met ${day(g.until)}.` : '') : tNL("Nog niet verzonden.")}</div>
            {g.items.filter((i) => i.remaining > 0).map((i) => (
              <div key={i.item_id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '6px 0' }}>
                {i.image && <img src={i.image} alt="" style={{ width: 44, height: 56, objectFit: 'contain' }} />}
                <div style={{ flex: 1, fontSize: 14 }}>{i.title}{i.variant ? <span style={{ color: SUB }}> · {i.variant}</span> : null}</div>
                {scope === 'items' ? (
                  <label style={{ fontSize: 13 }}><span className="shop-sr-only">{tNLt`Aantal ${i.title}`}</span>
                    <select style={{ ...input, width: 72, padding: '6px 8px' }} value={qty[i.item_id] || 0} onChange={(ev) => setQty((x) => ({ ...x, [i.item_id]: Number(ev.target.value) }))}>
                      {Array.from({ length: i.remaining + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
                    </select></label>
                ) : <span style={{ fontSize: 14, color: SUB }}>× {i.remaining}</span>}
              </div>
            ))}
          </div>
        ))}
        {fieldErr('lines') && <div role="alert" style={{ fontSize: 13, color: '#991b1b', marginTop: 8 }}>{fieldErr('lines')}</div>}
      </div>
      <div style={card}>
        <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Je gegevens")}</h2>
        <Field id="wd-name" name={tNL("Naam")} error={fieldErr('name')}><input style={input} autoComplete="name" value={c.name} onChange={set('name')} required /></Field>
        <Field id="wd-mail" name={tNL("E-mailadres")} hint={tNL("Hier sturen we de ontvangstbevestiging naartoe.")} error={fieldErr('email')}>
          <input style={input} type="email" autoComplete="email" value={c.email} onChange={set('email')} required />
        </Field>
        <Field id="wd-phone" name={tNL("Telefoonnummer, optioneel")} error={fieldErr('phone')}><input style={input} type="tel" autoComplete="tel" value={c.phone} onChange={set('phone')} /></Field>
        <Field id="wd-comment" name={tNL("Opmerking, optioneel")} hint={tNL("Je hoeft geen reden te geven.")}><textarea style={{ ...input, minHeight: 80 }} value={c.comment} onChange={set('comment')} maxLength={2000} /></Field>
      </div>
      <Err text={e.field && ['lines', 'name', 'email', 'phone'].includes(e.field) ? null : e.text} />
      <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Verder naar controleren")}</button>
    </form>
  );
}

function Step2({ preview, onConfirm, onBack, busy, error }) {
  const e = splitError(error);
  return (
    <div>
      <div style={card}>
        <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Stap 2 van 2: controleren en bevestigen")}</h2>
        <p style={{ fontSize: 14, marginTop: 0 }}>{tNLt`Bestelling ${preview.order.number}`}</p>
        <p style={{ fontSize: 15, fontWeight: 600, margin: '10px 0 4px' }}>{preview.scope === 'order' ? tNL("Je herroept de hele bestelling:") : tNL("Je herroept deze artikelen:")}</p>
        <ul style={{ fontSize: 14, paddingLeft: 18, margin: '4px 0 12px' }}>
          {preview.lines.map((l) => <li key={l.item_id}>{l.title}{l.variant ? ` · ${l.variant}` : ''} × {l.quantity}{l.shipped ? '' : ` · ${tNL("nog niet verzonden")}`}</li>)}
        </ul>
        <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '4px 14px', fontSize: 14, margin: 0 }}>
          <dt style={{ color: SUB }}>{tNL("Naam")}</dt><dd style={{ margin: 0 }}>{preview.contact.name}</dd>
          <dt style={{ color: SUB }}>{tNL("E-mailadres")}</dt><dd style={{ margin: 0 }}>{preview.contact.email}</dd>
          {preview.contact.phone && <><dt style={{ color: SUB }}>{tNL("Telefoon")}</dt><dd style={{ margin: 0 }}>{preview.contact.phone}</dd></>}
          {preview.contact.comment && <><dt style={{ color: SUB }}>{tNL("Opmerking")}</dt><dd style={{ margin: 0, whiteSpace: 'pre-line' }}>{preview.contact.comment}</dd></>}
        </dl>
      </div>
      <p style={{ fontSize: 14, color: SUB }}>{tNL("Met de knop hieronder herroep je de overeenkomst. Je krijgt direct een ontvangstbevestiging per e-mail.")}</p>
      <Err text={e.text} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={onConfirm}>{busy ? tNL("Bezig…") : tNL("Herroeping bevestigen")}</button>
        <button type="button" style={ghost} onClick={onBack} disabled={busy}>{tNL("Terug en wijzigen")}</button>
      </div>
    </div>
  );
}

function Done({ result, go }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div style={card}>
      <h2 ref={ref} tabIndex={-1} style={{ fontSize: 18, marginTop: 0 }}>{tNL("Je herroeping is ontvangen")}</h2>
      <p style={{ fontSize: 15 }}>{tNLt`We hebben je herroeping ${result.number} ontvangen op ${dateTime(result.received_at)}.`}</p>
      <p style={{ fontSize: 14 }}>{tNLt`Je krijgt een ontvangstbevestiging per e-mail op ${result.email}.`}</p>
      {result.lines.some((l) => l.shipped) && <p style={{ fontSize: 14 }}>{tNL("Stuur de verzonden artikelen binnen 14 dagen terug. Hoe dat gaat, zie je bij je retour en in een aparte e-mail.")}</p>}
      {result.lines.some((l) => !l.shipped) && <p style={{ fontSize: 14 }}>{tNL("Artikelen die nog niet verzonden zijn, annuleert de winkel.")}</p>}
      <p style={{ fontSize: 14, color: SUB }}>{tNL("Je krijgt het betaalde bedrag binnen 14 dagen terug. De winkel mag daarmee wachten tot de artikelen terug zijn of tot je laat zien dat je ze hebt teruggestuurd.")}</p>
      {result.portal_token && <button type="button" style={btn} onClick={() => go(`/retourneren?token=${encodeURIComponent(result.portal_token)}`)}>{result.needs_payment ? tNL("Naar je retour en het retourlabel") : tNL("Naar je retour")}</button>}
    </div>
  );
}

export default function Withdrawal({ api, token = null, account = null, query = null, go }) {
  const [view, setView] = useState(null);
  const [portal, setPortal] = useState(() => (query?.get?.('token') || session.get()));
  const [step, setStep] = useState('lookup');
  const [draft, setDraft] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const requestKey = useRef(null);
  const orderParam = query?.get?.('order') || '';

  const found = useCallback((d) => {
    setView(d); setErr(null);
    if (d.token) { setPortal(d.token); session.set(d.token); }
    setStep('form');
  }, []);
  useEffect(() => {
    let alive = true;
    if (portal) {
      api('/legal/withdrawal/status', { method: 'POST', body: { token: portal } })
        .then((d) => { if (alive) { setView(d); setStep('form'); } })
        .catch(() => { if (alive) { session.set(null); setPortal(null); } });
    } else if (token && orderParam) {
      api('/legal/withdrawal/lookup', { method: 'POST', token, body: { order_number: orderParam } }).then((d) => { if (alive) found(d); }).catch(() => {});
    }
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = async (d) => {
    setDraft(d); setErr(null); setBusy(true);
    try {
      const p = await api('/legal/withdrawal/preview', { method: 'POST', body: { token: portal, scope: d.scope, lines: d.lines, ...d.contact } });
      setPreview(p); requestKey.current = newKey(); setStep('review');
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const confirm = async () => {
    setErr(null); setBusy(true);
    try {
      const r = await api('/legal/withdrawal', { method: 'POST', body: { token: portal, scope: draft.scope, lines: draft.lines, ...draft.contact, confirmed: true,
        request_key: requestKey.current, source: token ? 'account' : 'link' } });
      setResult(r); setStep('done');
    } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const restart = () => { session.set(null); setPortal(null); setView(null); setPreview(null); setDraft(null); setStep('lookup'); setErr(null); };

  return (
    <div style={page}>
      <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>{tNL("Overeenkomst herroepen")}</h1>
      <p style={{ fontSize: 15, color: INK, marginTop: 0 }}>{view?.intro || (view?.open && view.term_extended && view.until ? tNLt`Je kunt herroepen tot en met ${day(view.until)}, zonder een reden te geven. Dat doe je op deze pagina.`
        : tNLt`Je kunt je bestelling binnen ${view?.days || 14} dagen na ontvangst herroepen, zonder een reden te geven. Dat doe je op deze pagina.`)}</p>
      {step === 'lookup' && <Lookup api={api} initialOrder={orderParam} onFound={found} />}
      {view && step !== 'lookup' && step !== 'done' && (
        <Note>{tNLt`Bestelling ${view.order.number} van ${day(view.order.placed_at)}`}{' '}<button type="button" onClick={restart} style={{ background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, color: INK }}>{tNL("Andere bestelling")}</button></Note>
      )}
      {view && step === 'form' && (view.open ? <Step1 view={view} account={account} initial={draft} onNext={next} busy={busy} error={err} /> : <Closed view={view} go={go} />)}
      {step === 'review' && preview && <Step2 preview={preview} onConfirm={confirm} onBack={() => { setStep('form'); setErr(null); }} busy={busy} error={err} />}
      {step === 'done' && result && <Done result={result} go={go} />}
      {view?.withdrawals?.length > 0 && step !== 'done' && (
        <div style={{ ...card, background: 'transparent' }}>
          <h2 style={{ fontSize: 15, marginTop: 0 }}>{tNL("Eerdere herroepingen voor deze bestelling")}</h2>
          <ul style={{ fontSize: 14, paddingLeft: 18, margin: 0 }}>{view.withdrawals.map((w) => <li key={w.number}>{w.number} · {dateTime(w.received_at)}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
