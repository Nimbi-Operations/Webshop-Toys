// Retourportaal van de winkel: /retourneren. De klant zoekt de bestelling op met
// bestelnummer + postcode + huisnummer (of ingelogd met ?order=), kiest per winkel artikelen, aantal en reden,
// kiest PostNL-retourlabel of zelf versturen, betaalt eventueel het label en volgt daarna zijn retouren.
// API (publiek, /api/store/<slug>/returns...). De portaal-token staat in
// sessionStorage, zodat verversen of terugkomen van de betaalpagina de sessie houdt.
// Ingangen: ?token= (link uit de mail), ?retourbetaling= (terug van betalen), ?order= (vanuit de bestelling).

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API_BASE_URL } from '../../../config.js';
import { tNL, tNLt } from '../../../i18n/tNL';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker
import { appConfirm } from '../../../components/ui/appDialog';
import { shopSlug } from '../checkout/ui';
import { Err, Field, FormErrors, useFieldError } from '../formFields';
import { merchantHidden } from '../merchantVisibility';
import { returnPolicyLines } from '../levering';

// Zelfde huisstijl als ShopPage.jsx (CSS-variabelen uit front/themeKit.js).
const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)'; const LINE = 'var(--shop-border, #e5e7eb)'; const BG = 'var(--shop-surface, #fafafa)';
const btn = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const ghost = { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, borderRadius: 'var(--shop-radius, 0)', padding: '9px 14px', fontSize: 14, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' };
const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 15, background: 'var(--shop-bg, #fff)', color: INK };
const label = { display: 'block', fontSize: 13, fontWeight: 600, color: INK, margin: '0 0 6px' };
const card = { border: `1px solid ${LINE}`, padding: 16, marginBottom: 16, background: 'var(--shop-bg, #fff)' };
const OK = '#166534';
// Retourbedragen zijn altijd in euro.
const eur = (v) => (v == null ? '' : `€ ${Number(v).toFixed(2).replace('.', ',')}`);
const day = (v) => (v ? new Date(v).toLocaleDateString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const gName = (g) => (merchantHidden() ? null : g.merchant); // winkelier verborgen: "de winkel"
const mkey = (g) => (g.merchant_id == null ? '0' : String(g.merchant_id));
const session = {
  get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { if (v == null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } },
};

function Note({ children, tone = 'info' }) {
  const c = tone === 'ok' ? { background: '#f0fdf4', color: OK, border: '1px solid #bbf7d0' } : tone === 'warn' ? { background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' } : { background: BG, color: INK, border: `1px solid ${LINE}` };
  return <div role="status" style={{ ...c, padding: '10px 12px', margin: '10px 0', fontSize: 14, lineHeight: 1.5 }}>{children}</div>;
}

const STATUS = {
  requested: () => tNL("Wacht op goedkeuring van de winkel"),
  awaiting_payment: () => tNL("Betaal het retourlabel"),
  approved: () => tNL("Klaar om te versturen"),
  shipped: () => tNL("Onderweg"),
  received: () => tNL("Ontvangen door de winkel"),
  refunded: (r) => (r.refund != null ? tNLt`Terugbetaald ${eur(r.refund)}` : tNL("Terugbetaald")),
  rejected: (r) => (r.reject_reason ? tNLt`Afgewezen: ${r.reject_reason}` : tNL("Afgewezen")),
  canceled: () => tNL("Ingetrokken"),
};
const statusText = (r) => (STATUS[r.status] ? STATUS[r.status](r) : r.status);
const statusColor = (s) => (s === 'refunded' || s === 'received' ? OK : s === 'rejected' ? '#991b1b' : s === 'canceled' ? SUB : s === 'awaiting_payment' ? '#92400e' : INK);
const STEPS = [['requested', () => tNL("Aangemeld")], ['approved', () => tNL("Goedgekeurd")], ['shipped', () => tNL("Onderweg")], ['received', () => tNL("Ontvangen")], ['refunded', () => tNL("Terugbetaald")]];
const stepOf = (s) => (s === 'awaiting_payment' ? 0 : STEPS.findIndex(([k]) => k === s));
const CANCELABLE = ['requested', 'awaiting_payment', 'approved'];

/** Prijs van het PostNL-label in gewone taal. */
function labelPrice(m) {
  if (!m || !(Number(m.price) > 0) || m.fee_mode === 'free') return tNL("Gratis");
  return m.fee_mode === 'deduct' ? tNLt`${eur(m.price)} gaat af van je terugbetaling` : tNLt`${eur(m.price)} vooraf betalen`;
}
const methodName = (m) => (m === 'label' ? tNL("PostNL-retourlabel") : m === 'self' ? tNL("Zelf versturen") : tNL("Retour"));

function Address({ a }) {
  const [copied, setCopied] = useState(false);
  if (!a) return null;
  const lines = [a.company, a.contactPerson, [a.street, [a.houseNr, a.houseNrExt].filter(Boolean).join(' ')].filter(Boolean).join(' '), [a.postcode, a.city].filter(Boolean).join(' '), a.country && a.country !== 'NL' ? a.country : null].filter(Boolean);
  const copy = async () => { try { await navigator.clipboard.writeText(lines.join('\n')); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* geen klembord */ } };
  return (
    <div style={{ background: BG, border: `1px solid ${LINE}`, padding: 12, margin: '10px 0', fontSize: 14 }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{tNL("Stuur je pakket naar")}</div>
      <address style={{ fontStyle: 'normal', whiteSpace: 'pre-line', lineHeight: 1.5 }}>{lines.join('\n')}</address>
      <button type="button" style={{ ...ghost, marginTop: 8, padding: '6px 10px', fontSize: 13 }} onClick={copy}>{copied ? tNL("Gekopieerd") : tNL("Adres kopiëren")}</button>
    </div>
  );
}

function Progress({ status }) {
  if (status === 'rejected' || status === 'canceled') return null;
  const at = stepOf(status);
  return (
    <ol aria-label={tNL("Voortgang")} style={{ display: 'flex', listStyle: 'none', padding: 0, margin: '10px 0', gap: 4 }}>
      {STEPS.map(([k, name], i) => (
        <li key={k} aria-current={i === at ? 'step' : undefined} style={{ flex: 1, minWidth: 0 }}>
          <div style={{ height: 4, background: i <= at ? 'var(--shop-primary, #111)' : LINE }} />
          <div style={{ fontSize: 11, color: i <= at ? INK : SUB, marginTop: 4, fontWeight: i === at ? 700 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name()}</div>
        </li>
      ))}
    </ol>
  );
}

function ShippedForm({ onSend, busy }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ carrier: '', tracking_code: '', tracking_url: '' });
  if (!open) return <button type="button" style={ghost} onClick={() => setOpen(true)}>{tNL("Ik heb het pakket verstuurd")}</button>;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = (e) => { e.preventDefault(); onSend(f).then((ok) => { if (ok) setOpen(false); }); };
  return (
    <form onSubmit={submit} style={{ border: `1px solid ${LINE}`, padding: 12, marginTop: 10, width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <Field name={tNL("Vervoerder")}>
          <input style={input} list="nimbi-return-carriers" value={f.carrier} onChange={set('carrier')} maxLength={40} required />
        </Field>
        <Field name={tNL("Track & trace-code")}><input style={input} value={f.tracking_code} onChange={set('tracking_code')} maxLength={60} required /></Field>
      </div>
      <Field name={tNL("Track & trace-link (optioneel)")} field="tracking_url"><input style={input} type="url" inputMode="url" placeholder="https://" value={f.tracking_url} onChange={set('tracking_url')} maxLength={300} /></Field>
      <datalist id="nimbi-return-carriers">{['PostNL', 'DHL', 'DPD', 'UPS', 'GLS', 'bpost'].map((c) => <option key={c} value={c} />)}</datalist>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Verzending melden")}</button>
        <button type="button" style={ghost} onClick={() => setOpen(false)}>{tNL("Annuleren")}</button>
      </div>
    </form>
  );
}

function ReturnCard({ r, fileUrl, act, busy }) {
  const tracking = r.tracking;
  const trackUrl = r.label?.track_url || tracking?.url || null;
  // Label en retourbon zijn nodig zolang het pakket nog verstuurd moet worden of onderweg is.
  const canFiles = ['approved', 'shipped'].includes(r.status);
  const showLabel = canFiles && r.method === 'label';
  const mustPay = r.status === 'awaiting_payment' && r.fee_mode === 'pay' && !r.fee_paid;
  const doing = (what) => busy === `${what}:${r.number}`;
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <div><b>{r.number}</b>{r.merchant && !merchantHidden() ? <span style={{ color: SUB }}> · {r.merchant}</span> : null}{r.method ? <span style={{ color: SUB }}> · {methodName(r.method)}</span> : null}</div>
        <div style={{ fontWeight: 700, color: statusColor(r.status), fontSize: 14 }}>{statusText(r)}</div>
      </div>
      {r.created_at && <div style={{ fontSize: 13, color: SUB }}>{tNLt`Aangemeld op ${day(r.created_at)}`}</div>}
      <Progress status={r.status} />
      <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0', fontSize: 14 }}>
        {r.lines.map((l, i) => (
          <li key={i} style={{ padding: '3px 0' }}>
            {l.quantity} × {l.title}{l.reason ? <span style={{ color: SUB }}> · {l.reason}</span> : null}
            {l.accepted != null && Number(l.accepted) !== Number(l.quantity) && <span style={{ color: '#92400e' }}> · {tNLt`${l.accepted} goedgekeurd`}</span>}
          </li>
        ))}
      </ul>
      {r.status === 'requested' && <Note>{tNL("De winkel bekijkt je aanvraag. Je krijgt een mail zodra je het pakket kunt versturen.")}</Note>}
      {r.fee > 0 && (
        <div style={{ fontSize: 14, margin: '4px 0' }}>
          {r.fee_mode === 'deduct' ? tNLt`Retourlabel ${eur(r.fee)}: gaat af van je terugbetaling` : r.fee_paid ? tNLt`Retourlabel ${eur(r.fee)}: betaald` : tNLt`Retourlabel ${eur(r.fee)}: nog te betalen`}
        </div>
      )}
      {r.deduction > 0 && <div style={{ fontSize: 14, margin: '4px 0', color: '#92400e' }}>{tNLt`Ingehouden: ${eur(r.deduction)}`}{r.deduction_reason ? ` (${r.deduction_reason})` : ''}</div>}
      {r.refund != null && !['refunded', 'rejected', 'canceled'].includes(r.status) && <div style={{ fontSize: 14, margin: '4px 0' }}>{tNLt`Verwachte terugbetaling: ${eur(r.refund)}`}</div>}
      {r.status === 'refunded' && r.refunded_at && <div style={{ fontSize: 14, margin: '4px 0', color: OK }}>{tNLt`Teruggestort op ${day(r.refunded_at)}. Het kan een paar dagen duren voordat je het op je rekening ziet.`}</div>}
      {r.method === 'label' && r.status === 'approved' && <Note>{tNL("Print het label, plak het op je pakket en lever het in bij een PostNL-punt.")}{r.label?.smart ? ` ${tNL("Geen printer? Laat de code scannen bij het PostNL-punt, daar printen ze het label.")}` : ''}</Note>}
      {r.label?.test && showLabel && <Note tone="warn">{tNL("Dit is een testlabel: je kunt het niet echt gebruiken.")}</Note>}
      {r.method === 'self' && ['approved', 'shipped'].includes(r.status) && (
        <>
          {r.status === 'approved' && <Note>{tNL("Verpak de artikelen goed, stop de retourbon in het pakket en stuur het met een vervoerder naar keuze. De verzendkosten betaal je zelf. Bewaar je verzendbewijs.")}</Note>}
          <Address a={r.address} />
        </>
      )}
      {tracking && (tracking.code || tracking.carrier) && <div style={{ fontSize: 14, margin: '4px 0' }}>{tNL("Verzonden met")} {[tracking.carrier, tracking.code].filter(Boolean).join(' · ')}</div>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        {mustPay && <button type="button" style={{ ...btn, opacity: doing('pay') ? 0.6 : 1 }} disabled={!!busy} onClick={() => act('pay', r)}>{doing('pay') ? tNL("Bezig…") : tNLt`Retourlabel betalen (${eur(r.fee)})`}</button>}
        {showLabel && <a style={btn} href={fileUrl(r.number, 'label')} target="_blank" rel="noreferrer">{tNL("Retourlabel downloaden")}</a>}
        {canFiles && <a style={ghost} href={fileUrl(r.number, 'slip')} target="_blank" rel="noreferrer">{tNL("Retourbon downloaden")}</a>}
        {trackUrl && <a style={ghost} href={trackUrl} target="_blank" rel="noreferrer">{tNL("Volg je pakket")}</a>}
        {CANCELABLE.includes(r.status) && <button type="button" style={{ ...ghost, opacity: doing('cancel') ? 0.6 : 1 }} disabled={!!busy} onClick={() => act('cancel', r)}>{doing('cancel') ? tNL("Bezig…") : tNL("Retour intrekken")}</button>}
        {r.method === 'self' && r.status === 'approved' && <ShippedForm busy={doing('shipped')} onSend={(f) => act('shipped', r, f)} />}
      </div>
    </div>
  );
}

// ── Stap 1: opzoeken ─────────────────────────────────────────────────────────
function LookupForm({ initial, loggedIn, onFind, busy }) {
  const [f, setF] = useState(initial);
  useEffect(() => { setF((x) => ({ order_number: x.order_number || initial.order_number, postcode: x.postcode || initial.postcode, house_number: x.house_number || initial.house_number })); }, [initial.order_number, initial.postcode, initial.house_number]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const short = loggedIn && !f.postcode.trim() && !f.house_number.trim();
  return (
    <form onSubmit={(e) => { e.preventDefault(); onFind(f); }} style={{ maxWidth: 520 }}>
      <h2 style={{ fontSize: 18 }}>{tNL("Bestelling opzoeken")}</h2>
      <p style={{ fontSize: 14, color: SUB, lineHeight: 1.5 }}>{tNL("Vul je bestelnummer in en de postcode en het huisnummer van het bezorg- of factuuradres. Je bestelnummer staat in de bevestigingsmail.")}</p>
      {loggedIn && <p style={{ fontSize: 14, color: SUB }}>{tNL("Je bent ingelogd: voor je eigen bestellingen is het bestelnummer genoeg.")}</p>}
      <Field name={tNL("Bestelnummer")} field="order_number"><input style={input} value={f.order_number} onChange={set('order_number')} inputMode="numeric" autoComplete="off" required /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
        <Field name={tNL("Postcode")} field="postcode"><input style={input} value={f.postcode} onChange={set('postcode')} autoComplete="postal-code" required={!loggedIn} placeholder="1234 AB" /></Field>
        <Field name={tNL("Huisnummer")} field="house_number"><input style={input} value={f.house_number} onChange={set('house_number')} required={!loggedIn} /></Field>
      </div>
      <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : short ? tNL("Bestelling openen") : tNL("Opzoeken")}</button>
    </form>
  );
}

// ── Stap 2: kiezen ───────────────────────────────────────────────────────────
function ItemRow({ it, disabled, line, reasons, onChange }) {
  const qty = line?.qty || 0;
  const reason = reasons.find((x) => x.code === line?.reason);
  const why = it.returnable > 0 ? null : disabled === 'late' ? tNL("Termijn verlopen") : it.already > 0 ? tNL("Al retour aangemeld") : tNL("Kan niet meer retour");
  return (
    <div style={{ borderTop: `1px solid ${LINE}`, padding: '12px 0' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ width: 64, height: 84, flex: '0 0 64px', background: '#f3f4f6', overflow: 'hidden' }}>{it.image && <img src={it.image} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15 }}>{it.title}</div>
          <div style={{ fontSize: 13, color: SUB }}>{[it.variant, it.quantity > 1 ? tNLt`${it.quantity} besteld` : null, eur(it.unit_price)].filter(Boolean).join(' · ')}</div>
          {it.already > 0 && it.returnable > 0 && <div style={{ fontSize: 13, color: SUB }}>{tNLt`${it.already} al retour aangemeld`}</div>}
          {why && <div style={{ fontSize: 13, color: SUB, marginTop: 2 }}>{why}</div>}
        </div>
        {it.returnable > 0 && !disabled && (
          <label style={{ flex: '0 0 auto' }}>
            <span style={{ ...label, fontWeight: 400, color: SUB, fontSize: 12 }}>{tNL("Aantal terug")}</span>
            <select style={{ ...input, width: 76, padding: '6px 8px' }} value={qty} onChange={(e) => onChange({ qty: Number(e.target.value) })}>
              {Array.from({ length: it.returnable + 1 }, (_, n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
      </div>
      {qty > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginTop: 10, paddingLeft: 76 }}>
          <Field name={tNL("Reden")} field={`reason.${it.item_id}`}>
            <select style={input} value={line?.reason || ''} onChange={(e) => onChange({ reason: e.target.value })} required>
              <option value="">{tNL("Kies een reden")}</option>
              {reasons.map((r) => <option key={r.code} value={r.code}>{r.label}</option>)}
            </select>
          </Field>
          <Field name={reason?.comment_required ? tNL("Toelichting (verplicht)") : tNL("Toelichting (optioneel)")} field={`comment.${it.item_id}`}>
            <input style={input} value={line?.comment || ''} onChange={(e) => onChange({ comment: e.target.value })} maxLength={1000} required={!!reason?.comment_required} />
          </Field>
        </div>
      )}
    </div>
  );
}

function MethodChoice({ g, value, onChange, goContact }) {
  const errId = `nimbi-return-method-${mkey(g)}-err`;
  const err = useFieldError(`methods.${mkey(g)}`, `nimbi-return-method-${mkey(g)}`);
  if (g.no_address || !g.methods.length) {
    return <Note tone="warn">{tNL("Deze winkel heeft nog geen retouradres. Neem contact op met de klantenservice.")} {goContact}</Note>;
  }
  const name = `nimbi-return-method-${mkey(g)}`;
  return (
    <fieldset id={name} tabIndex={-1} aria-describedby={err ? errId : undefined} style={{ border: `1px solid ${err ? '#991b1b' : LINE}`, padding: 12, margin: '12px 0 0' }}>
      <legend style={{ fontSize: 14, fontWeight: 600, padding: '0 4px' }}>{tNL("Hoe stuur je het terug?")}</legend>
      {g.methods.map((m) => (
        <label key={m.method} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', cursor: 'pointer', fontSize: 14 }}>
          <input type="radio" name={name} value={m.method} checked={value === m.method} onChange={() => onChange(m.method)} style={{ marginTop: 3 }} />
          <span>
            <b>{methodName(m.method)}</b>
            {m.method === 'label' ? (
              <span style={{ display: 'block', color: SUB }}>
                {labelPrice(m)}{m.free_when_seller_fault && Number(m.price) > 0 && m.fee_mode !== 'free' ? ` · ${tNL("gratis bij beschadigd of verkeerd artikel")}` : ''}
                <br />{tNL("Je krijgt een label om te printen en levert het pakket in bij een PostNL-punt.")}
              </span>
            ) : (
              <span style={{ display: 'block', color: SUB }}>{tNL("Je betaalt de verzendkosten zelf en kiest zelf de vervoerder. Je krijgt het retouradres.")}</span>
            )}
          </span>
        </label>
      ))}
      {err && <div id={errId} style={{ fontSize: 13, color: '#991b1b' }}>{err}</div>}
    </fieldset>
  );
}

// ── Pagina ───────────────────────────────────────────────────────────────────
export default function ReturnPortal({ api, token, account, root, query, go, info = null }) {
  const slug = shopSlug();
  const KEY = `nimbi-shop-returns:${slug}`;
  const base = `${API_BASE_URL}/api/store/${encodeURIComponent(slug)}`;
  const [ptoken, setPtoken] = useState(() => session.get(KEY));
  const [view, setView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [sel, setSel] = useState({}); // item_id → { qty, reason, comment }
  const [methods, setMethods] = useState({}); // merchant-sleutel → label | self
  const [step, setStep] = useState('choose'); // choose | summary
  const [done, setDone] = useState(null); // { group, needs_payment, numbers }
  const statusRef = useRef(null);
  const topRef = useRef(null);
  const qs = query.toString();

  const keep = useCallback((t) => { session.set(KEY, t || null); setPtoken(t || null); }, [KEY]);
  const reset = useCallback((text = null) => { keep(null); setView(null); setSel({}); setMethods({}); setStep('choose'); setDone(null); setErr(text); }, [keep]);
  const fail = useCallback((e) => {
    if (e.code === 'session_expired' || e.status === 401) { reset(e.message || tNL("Je sessie is verlopen. Zoek je bestelling opnieuw op.")); return; }
    setErr(e);
  }, [reset]);
  const show = useCallback((v) => { setView(v); setErr(null); }, []);

  // Binnenkomen: link uit de mail, terug van betalen, vanuit de (ingelogde) bestelling of een bewaarde sessie.
  useEffect(() => {
    const q = new URLSearchParams(qs);
    const fromMail = q.get('token');
    const paid = q.get('retourbetaling');
    const order = q.get('order');
    const stored = session.get(KEY);
    let alive = true;
    const run = async () => {
      setLoading(true); setErr(null);
      try {
        if (paid && (fromMail || stored)) {
          // Terug van betalen: de terugkeerlink bevat een vers token (de sessie kan intussen verlopen zijn).
          const t = fromMail || stored;
          const v = await api('/returns/check-payment', { method: 'POST', body: { token: t } });
          if (!alive) return; keep(t); show(v);
          if (v.returns.some((r) => r.status === 'awaiting_payment' && r.fee_mode === 'pay' && !r.fee_paid)) setErr(tNL("We hebben je betaling nog niet ontvangen. Probeer het opnieuw, of klik over een minuut op Vernieuwen."));
          else setMsg(tNL("Bedankt, je betaling is ontvangen. Je kunt je retourlabel nu downloaden."));
          // Niet nog eens nakijken bij verversen.
          window.history.replaceState(null, '', `${root}/retourneren`);
        } else if (fromMail) {
          const v = await api('/returns/status', { method: 'POST', body: { token: fromMail } });
          if (!alive) return; keep(fromMail); show(v);
        } else if (order && token) {
          const d = await api('/returns/lookup', { method: 'POST', token, body: { order_number: order } });
          if (!alive) return; const { token: t, ...v } = d; keep(t); show(v);
        } else if (stored) {
          const v = await api('/returns/status', { method: 'POST', body: { token: stored } });
          if (!alive) return;
          // Een andere bestelling gevraagd (?order=) dan die van de bewaarde sessie: opnieuw opzoeken.
          if (order && String(v.order?.number) !== String(order)) keep(null); else show(v);
        } else if (paid) {
          setErr(tNL("Zoek je bestelling opnieuw op om je betaling en je retour te zien."));
        }
      } catch (e) { if (alive) fail(e); } finally { if (alive) setLoading(false); }
    };
    run();
    return () => { alive = false; };
  }, [api, qs, token]); // eslint-disable-line react-hooks/exhaustive-deps

  const a0 = account?.addresses?.[0] || {};
  const initial = useMemo(() => ({ order_number: new URLSearchParams(qs).get('order') || '', postcode: a0.postcode || '', house_number: [a0.houseNr, a0.houseNrExt].filter(Boolean).join(' ') || '' }), [qs, a0.postcode, a0.houseNr, a0.houseNrExt]);

  const find = async (f) => {
    setBusy('lookup'); setErr(null); setMsg(null);
    try {
      const short = token && !f.postcode.trim() && !f.house_number.trim();
      const d = await api('/returns/lookup', { method: 'POST', ...(short ? { token } : {}), body: short ? { order_number: f.order_number.trim() } : { order_number: f.order_number.trim(), postcode: f.postcode, house_number: f.house_number } });
      const { token: t, ...v } = d; keep(t); show(v); setSel({}); setMethods({}); setStep('choose'); setDone(null);
    } catch (e) { setErr(e); } finally { setBusy(null); }
  };

  const fileUrl = useCallback((number, kind) => `${base}/returns/${encodeURIComponent(number)}/${kind}?token=${encodeURIComponent(ptoken || '')}&inline=1`, [base, ptoken]);
  const returnUrl = `${window.location.origin}${root}/retourneren`;

  // Labelkosten betalen (per aanvraag/groep); terug komt de klant op /retourneren?retourbetaling=...
  const pay = async (group, tag = `pay:${group}`) => {
    setBusy(tag); setErr(null); setMsg(null);
    try { const d = await api('/returns/pay', { method: 'POST', body: { token: ptoken, group, return_url: returnUrl } }); window.location.assign(d.payment_url); }
    catch (e) { fail(e); setBusy(null); }
  };
  const act = async (what, r, extra = {}) => {
    if (what === 'pay') { await pay(r.group, `pay:${r.number}`); return false; }
    if (what === 'cancel' && !(await appConfirm(tNLt`Weet je zeker dat je retour ${r.number} wilt intrekken?`, { danger: true, confirmLabel: tNL("Retour intrekken"), cancelLabel: tNL("Terug") }))) return false;
    setBusy(`${what}:${r.number}`); setErr(null); setMsg(null);
    try {
      const body = what === 'shipped' ? { token: ptoken, number: r.number, carrier: extra.carrier, tracking_code: extra.tracking_code, tracking_url: extra.tracking_url || null } : { token: ptoken, number: r.number };
      show(await api(`/returns/${what}`, { method: 'POST', body }));
      setMsg(what === 'cancel' ? tNLt`Retour ${r.number} is ingetrokken.` : tNL("Bedankt, de winkel ziet nu dat je pakket onderweg is."));
      return true;
    } catch (e) { fail(e); return false; } finally { setBusy(null); }
  };
  const refresh = async () => { setBusy('refresh'); try { show(await api('/returns/status', { method: 'POST', body: { token: ptoken } })); } catch (e) { fail(e); } finally { setBusy(null); } };

  // Keuzes per winkel.
  const groups = view?.merchants || [];
  const chosen = groups.map((g) => ({ g, lines: g.items.filter((it) => (sel[it.item_id]?.qty || 0) > 0).map((it) => ({ it, ...sel[it.item_id] })) })).filter((x) => x.lines.length > 0);
  const methodFor = (g) => methods[mkey(g)] || (g.methods.length === 1 ? g.methods[0].method : null);
  const setLine = (id, patch) => setSel((s) => ({ ...s, [id]: { qty: 0, reason: '', comment: '', ...s[id], ...patch } }));
  const anyReturnable = groups.some((g) => !g.late && !g.no_address && g.items.some((it) => it.returnable > 0));
  const shops = groups.filter((g) => g.items.length > 0).length;

  const problems = () => {
    if (!chosen.length) return { text: tNL("Kies wat je terugstuurt.") };
    for (const { g, lines } of chosen) {
      for (const l of lines) {
        const r = view.reasons.find((x) => x.code === l.reason);
        if (!r) return { field: `reason.${l.it.item_id}`, text: tNLt`Kies een reden voor ${l.it.title}.` };
        if (r.comment_required && !String(l.comment || '').trim()) return { field: `comment.${l.it.item_id}`, text: tNLt`Licht de reden toe voor ${l.it.title}.` };
      }
      if (g.no_address || !g.methods.length) return { text: tNLt`${gName(g) || tNL("Deze winkel")} heeft nog geen retouradres. Neem contact op met de klantenservice.` };
      if (!methodFor(g)) return { field: `methods.${mkey(g)}`, text: gName(g) ? tNLt`Kies hoe je de artikelen van ${gName(g)} terugstuurt.` : tNL("Kies hoe je de artikelen terugstuurt.") };
    }
    return null;
  };
  const toSummary = () => { const p = problems(); if (p) { setErr(p); return; } setErr(null); setStep('summary'); topRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); };
  const submit = async () => {
    const p = problems(); if (p) { setErr(p); setStep('choose'); return; }
    setBusy('create'); setErr(null); setMsg(null);
    try {
      const lines = chosen.flatMap(({ lines: ls }) => ls.map((l) => ({ item_id: l.it.item_id, quantity: l.qty, reason: l.reason, comment: String(l.comment || '').trim() || null })));
      const m = Object.fromEntries(chosen.map(({ g }) => [mkey(g), methodFor(g)]));
      const d = await api('/returns', { method: 'POST', body: { token: ptoken, lines, methods: m } });
      const { group, needs_payment: needsPayment, numbers, ...v } = d;
      show(v); setSel({}); setMethods({}); setStep('choose'); setDone({ group, needsPayment, numbers: numbers || [] });
      setTimeout(() => statusRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }), 50);
    } catch (e) { fail(e); } finally { setBusy(null); }
  };

  const contactLink = <a href={`${root}/contact`} onClick={(e) => { e.preventDefault(); go('/contact'); }} style={{ color: INK }}>{tNL("Naar de klantenservice")}</a>;
  const open = (view?.returns || []).slice().sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
  const payGroups = done?.needsPayment && open.some((r) => r.group === done.group && r.status === 'awaiting_payment' && !r.fee_paid) ? [done.group] : [];

  if (loading && !view) return <div style={{ color: SUB }} role="status">{tNL("Laden…")}</div>;

  return (
    <FormErrors error={err}><div style={{ maxWidth: 780 }} ref={topRef}>
      <h1 style={{ fontSize: 24, marginTop: 0 }}>{tNL("Retourneren")}</h1>
      {!view && (
        <>
          <Err text={err} />
          <LookupForm initial={initial} loggedIn={!!token} onFind={find} busy={busy === 'lookup'} />
          {returnPolicyLines(info).length > 0 && <p className="shop-return-policy" style={{ marginTop: 20, fontSize: 14, color: SUB, lineHeight: 1.6 }}>{returnPolicyLines(info).join(' ')}</p>}
          <div style={{ marginTop: 28, fontSize: 14, color: SUB, lineHeight: 1.6 }}>
            <b style={{ color: INK }}>{tNL("Zo werkt retourneren")}</b>
            <ol style={{ paddingLeft: 18, margin: '6px 0' }}>
              <li>{tNL("Zoek je bestelling op en kies wat je terugstuurt, met een reden.")}</li>
              <li>{tNL("Kies per winkel: een PostNL-retourlabel of zelf versturen.")}</li>
              <li>{tNL("Stuur het pakket terug. Na ontvangst betaalt de winkel je terug.")}</li>
            </ol>
          </div>
        </>
      )}

      {view && (
        <>
          <div style={{ ...card, background: BG, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ fontSize: 14, lineHeight: 1.5 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{tNLt`Bestelling ${view.order.number}`}</div>
              <div style={{ color: SUB }}>{[day(view.order.placed_at), view.order.name, view.order.total != null ? eur(view.order.total) : null].filter(Boolean).join(' · ')}</div>
            </div>
            <button type="button" style={ghost} onClick={() => { reset(); setMsg(null); if (new URLSearchParams(qs).toString()) go('/retourneren'); }}>{tNL("Andere bestelling")}</button>
          </div>
          <Err text={err} />
          {msg && <Note tone="ok">{msg}</Note>}

          {done && (
            <Note tone="ok">
              <b>{done.numbers.length > 1 ? tNLt`Je retouren ${done.numbers.join(', ')} zijn aangemeld.` : tNLt`Je retour ${done.numbers[0] || ''} is aangemeld.`}</b>{' '}
              {tNL("Je krijgt een bevestiging per mail. Hieronder zie je per retour wat je nu moet doen.")}
              {payGroups.length > 0 && <div style={{ marginTop: 8 }}>{payGroups.map((gr) => (
                <button key={gr} type="button" style={{ ...btn, opacity: busy === `pay:${gr}` ? 0.6 : 1 }} disabled={!!busy} onClick={() => pay(gr)}>{busy === `pay:${gr}` ? tNL("Bezig…") : tNL("Retourlabel betalen")}</button>
              ))}</div>}
            </Note>
          )}

          {view.order.canceled && <Note tone="warn">{tNL("Deze bestelling is geannuleerd. Er valt niets terug te sturen.")}</Note>}
          {!view.order.canceled && !view.enabled && <Note tone="warn">{tNL("Retourneren via de website staat uit voor deze winkel. Neem contact op met de klantenservice.")} {contactLink}</Note>}

          {!view.order.canceled && view.enabled && step === 'choose' && (
            <section aria-label={tNL("Artikelen kiezen")}>
              <h2 style={{ fontSize: 18 }}>{tNL("Wat stuur je terug?")}</h2>
              {shops > 1 && <Note>{tNLt`Je bestelling komt van ${shops} winkels: je stuurt ${shops} pakketten terug, elk naar een eigen adres.`}</Note>}
              {!anyReturnable && <p style={{ fontSize: 14, color: SUB }}>{tNL("Er is niets meer dat je via de website kunt terugsturen.")}</p>}
              {groups.map((g) => {
                const k = mkey(g);
                const has = chosen.some((x) => mkey(x.g) === k);
                const blocked = g.late ? 'late' : g.no_address ? 'no_address' : null;
                return (
                  <div key={k} style={card}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
                      <h3 style={{ fontSize: 16, margin: 0 }}>{gName(g) ? tNLt`Van ${gName(g)}` : tNL("Van de winkel")}</h3>
                      <span style={{ fontSize: 13, color: g.late ? '#991b1b' : SUB }}>{g.late ? tNL("Retourtermijn verlopen") : tNLt`Retourneren kan tot ${day(g.deadline)}`}</span>
                    </div>
                    {g.approval === 'merchant' && !g.late && <div style={{ fontSize: 13, color: SUB, marginTop: 4 }}>{tNL("De winkel keurt je retour eerst goed. Daarna kun je het pakket versturen.")}</div>}
                    {g.instructions && <div style={{ fontSize: 13, color: SUB, marginTop: 4, whiteSpace: 'pre-line' }}>{g.instructions}</div>}
                    {g.late && <div style={{ fontSize: 13, color: SUB, marginTop: 4 }}>{tNLt`De retourtermijn van ${g.return_days} dagen is voorbij.`} {contactLink}</div>}
                    {g.no_address && !g.late && <MethodChoice g={g} goContact={contactLink} />}
                    <div style={{ marginTop: 8 }}>
                      {g.items.map((it) => <ItemRow key={it.item_id} it={it} disabled={blocked} line={sel[it.item_id]} reasons={view.reasons} onChange={(p) => setLine(it.item_id, p)} />)}
                    </div>
                    {has && !blocked && <MethodChoice g={g} value={methodFor(g)} onChange={(m) => setMethods((x) => ({ ...x, [k]: m }))} goContact={contactLink} />}
                  </div>
                );
              })}
              {anyReturnable && (
                <div style={{ position: 'sticky', bottom: 0, background: 'var(--shop-bg, #fff)', borderTop: `1px solid ${LINE}`, padding: '12px 0', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 14, color: SUB, flex: 1 }}>{chosen.length ? tNLt`${chosen.reduce((a, x) => a + x.lines.reduce((b, l) => b + l.qty, 0), 0)} artikelen gekozen` : tNL("Kies hierboven het aantal dat je terugstuurt.")}</span>
                  <button type="button" style={{ ...btn, opacity: chosen.length ? 1 : 0.5 }} disabled={!chosen.length} onClick={toSummary}>{tNL("Verder naar overzicht")}</button>
                </div>
              )}
            </section>
          )}

          {!view.order.canceled && view.enabled && step === 'summary' && (
            <section aria-label={tNL("Overzicht")}>
              <h2 style={{ fontSize: 18 }}>{tNL("Controleer je retour")}</h2>
              {chosen.length > 1 && <Note>{tNLt`Je stuurt ${chosen.length} pakketten terug, elk naar een eigen adres. Je krijgt per pakket een retournummer.`}</Note>}
              {chosen.map(({ g, lines }) => {
                const m = g.methods.find((x) => x.method === methodFor(g));
                return (
                  <div key={mkey(g)} style={card}>
                    <h3 style={{ fontSize: 16, margin: '0 0 8px' }}>{gName(g) ? tNLt`Pakket naar ${gName(g)}` : tNL("Pakket naar de winkel")}</h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 14 }}>
                      {lines.map((l) => (
                        <li key={l.it.item_id} style={{ padding: '4px 0', borderBottom: `1px solid ${LINE}`, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <span>{l.qty} × {l.it.title}{l.it.variant ? ` (${l.it.variant})` : ''}<span style={{ display: 'block', color: SUB, fontSize: 13 }}>{view.reasons.find((r) => r.code === l.reason)?.label}{l.comment ? `: ${l.comment}` : ''}</span></span>
                          <span>{eur(l.it.unit_price * l.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    <div style={{ fontSize: 14, marginTop: 8 }}>
                      <b>{methodName(m?.method)}</b>{m?.method === 'label' ? ` · ${labelPrice(m)}` : m?.method === 'self' ? ` · ${tNL("je betaalt de verzendkosten zelf")}` : ''}
                      {m?.method === 'label' && m.free_when_seller_fault && Number(m.price) > 0 && m.fee_mode !== 'free' && <div style={{ color: SUB, fontSize: 13 }}>{tNL("gratis bij beschadigd of verkeerd artikel")}</div>}
                    </div>
                    {g.approval === 'merchant' && <div style={{ fontSize: 13, color: SUB, marginTop: 4 }}>{tNL("De winkel keurt je retour eerst goed. Daarna kun je het pakket versturen.")}</div>}
                  </div>
                );
              })}
              <div style={{ fontSize: 15, margin: '8px 0 14px' }}>{tNLt`Waarde van de artikelen: ${eur(chosen.reduce((a, x) => a + x.lines.reduce((b, l) => b + Number(l.it.unit_price) * l.qty, 0), 0))}`}
                <div style={{ fontSize: 13, color: SUB }}>{tNL("Je krijgt het geld terug zodra de winkel je pakket heeft ontvangen en gecontroleerd.")}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" style={{ ...btn, opacity: busy === 'create' ? 0.6 : 1 }} disabled={!!busy} onClick={submit}>{busy === 'create' ? tNL("Bezig…") : tNL("Retour aanmelden")}</button>
                <button type="button" style={ghost} disabled={!!busy} onClick={() => setStep('choose')}>{tNL("Terug")}</button>
              </div>
            </section>
          )}

          <section ref={statusRef} aria-label={tNL("Je retouren")} style={{ marginTop: 32 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 18 }}>{tNL("Je retouren")}</h2>
              {open.length > 0 && <button type="button" style={{ ...ghost, padding: '6px 10px', fontSize: 13 }} disabled={!!busy} onClick={refresh}>{busy === 'refresh' ? tNL("Bezig…") : tNL("Vernieuwen")}</button>}
            </div>
            {open.length === 0 && <p style={{ fontSize: 14, color: SUB }}>{tNL("Je hebt voor deze bestelling nog geen retouren aangemeld.")}</p>}
            {open.map((r) => <ReturnCard key={r.number} r={r} fileUrl={fileUrl} act={act} busy={busy} />)}
          </section>
        </>
      )}
    </div></FormErrors>
  );
}
