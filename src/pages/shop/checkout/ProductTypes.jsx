// Storefront: digitale producten, diensten op afspraak en virtueel passen (producttypes, standaard uit per winkel).
// - ProductTypeBox (productpagina): uitleg bij een download, datum/tijd/medewerker kiezen bij een afspraak, knop
//   Virtueel passen (alleen als de winkel die externe dienst aanzet);
// - ProductConsents (afrekenen): de toestemmingen die de winkelwagen vraagt (afstand herroepingsrecht bij digitale
//   inhoud, uitvoering binnen de bedenktijd bij een afspraak);
// - Purchases (bedankpagina en Mijn account): downloadlinks en afspraken;
// - AppointmentPage (/afspraak/<link uit de mail>): afspraak bekijken, verzetten of annuleren.
// API: /api/store/<slug>/product-types, /downloads, /appointments, /tryon.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker
import { appConfirm } from '../../../components/ui/appDialog';
import { INK, SUB, LINE, OK, btn, ghost, input, label, linkBtn, Err } from './ui';
import { useDialog } from '../legal/a11y';

const TZ = 'Europe/Amsterdam';
const box = { border: `1px solid ${LINE}`, padding: '12px 14px', margin: '0 0 14px', fontSize: 14, lineHeight: 1.5 };
const dayOf = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const timeOf = (iso) => new Intl.DateTimeFormat(shopLocale(), { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const whenOf = (iso) => new Intl.DateTimeFormat(shopLocale(), { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const dateOf = (iso) => new Date(iso).toLocaleDateString(shopLocale());

/** Puur: extra velden voor de winkelwagenregel (alleen bij een afspraak). */
export const productTypeLine = (pt) => (pt?.kind === 'service' && pt.service ? { service: pt.service, quantity: 1 } : pt?.kind === 'digital' ? { quantity: 1 } : {});
/** Puur: foutmelding als er nog iets gekozen moet worden, anders null. */
export const productTypeMissing = (pt) => (pt?.kind === 'service' && !pt.service ? tNL("Kies eerst een datum en tijd.") : pt?.unavailable ? tNL("Dit product is nu niet te bestellen.") : null);

function SlotPicker({ api, path, staffId, minDay, maxDay, value, onPick }) {
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    if (!date) { setSlots(null); return undefined; }
    let stop = false;
    setSlots(null); setErr(null);
    api(`${path}?date=${encodeURIComponent(date)}${staffId ? `&staff_id=${encodeURIComponent(staffId)}` : ''}`)
      .then((d) => { if (!stop) setSlots(d.slots || []); }).catch((e) => { if (!stop) { setSlots([]); setErr(e.message); } });
    return () => { stop = true; };
  }, [api, path, date, staffId]);
  return (
    <div>
      <label style={{ display: 'block', marginBottom: 10 }}><span style={label}>{tNL("Datum")}</span>
        <input type="date" style={{ ...input, maxWidth: 220 }} min={minDay} max={maxDay} value={date} onChange={(e) => { setDate(e.target.value); onPick(null); }} /></label>
      {date && slots === null && <div style={{ color: SUB }}>{tNL("Vrije tijden laden…")}</div>}
      {slots && slots.length === 0 && !err && <div style={{ color: SUB }}>{tNL("Op deze dag is geen tijd meer vrij. Kies een andere dag.")}</div>}
      {slots && slots.length > 0 && (
        <div role="radiogroup" aria-label={tNL("Tijd")} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {slots.map((s) => {
            const on = value?.start === s.start;
            return <button key={`${s.start}-${s.staff_id || ''}`} type="button" role="radio" aria-checked={on} onClick={() => onPick(s)}
              style={{ ...ghost, padding: '7px 12px', borderColor: on ? INK : LINE, fontWeight: on ? 700 : 400 }}>{timeOf(s.start)}</button>;
          })}
        </div>
      )}
      <Err text={err} />
    </div>
  );
}

function TryOn({ api, refId, onClose }) {
  const [consent, setConsent] = useState(false);
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  // Sessie alleen voor de limiet, niet gekoppeld aan een persoon; verdwijnt als de tab sluit.
  const session = () => {
    try {
      let s = window.sessionStorage.getItem('nimbi-tryon');
      if (!s) { s = Array.from(window.crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); window.sessionStorage.setItem('nimbi-tryon', s); }
      return s;
    } catch { return undefined; }
  };
  // Foto in de browser verkleinen (max. 1280 px) en opnieuw als JPEG opslaan: zo gaat er geen locatie of andere
  // metadata mee en blijft het verzoek klein.
  const shrink = (f) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(tNL("Deze foto kunnen we niet lezen. Kies een andere foto."))); };
    img.src = url;
  });
  const run = async () => {
    setErr(null);
    if (!consent) { setErr(tNL("Geef eerst toestemming om je foto hiervoor te gebruiken.")); return; }
    if (!file) { setErr(tNL("Kies een foto.")); return; }
    setBusy(true); setResult(null);
    try {
      const image = await shrink(file);
      const d = await api('/tryon', { method: 'POST', body: { ref: refId, image, consent: true, session: session() } });
      setResult(d.image);
      setConsent(false); // toestemming geldt voor één keer
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const close = () => { setFile(null); setResult(null); onClose(); };
  const dialogRef = useDialog(true, close); // focus vast in het venster, Escape sluit, focus terug naar de knop
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={tNL("Virtueel passen")} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: 'var(--shop-bg, #fff)', color: INK, maxWidth: 520, width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ fontSize: 18, margin: 0, flex: 1 }}>{tNL("Virtueel passen")}</h2>
          <button type="button" style={{ ...ghost, padding: '4px 10px' }} aria-label={tNL("Sluiten")} onClick={close}>×</button>
        </div>
        <p style={{ fontSize: 14, color: SUB, marginTop: 0 }}>{tNL("Upload een foto van jezelf en zie ongeveer hoe dit kledingstuk staat. Het beeld wordt gemaakt door een AI-model van Google in de EU. Je foto en het resultaat worden niet bewaard en niet gebruikt om modellen te trainen. Er vindt geen gezichtsherkenning plaats. Het resultaat is een indruk: kleur en pasvorm kunnen afwijken.")}</p>
        <p style={{ fontSize: 13, color: SUB }}>{tNL("Tip: een foto waarop je recht staat, van top tot teen, met goed licht.")}</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={tNL("Foto")} onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); }} style={{ marginBottom: 10 }} />
        <label style={{ display: 'flex', gap: 8, fontSize: 14, margin: '6px 0 12px' }}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{tNL("Ik geef toestemming om deze foto eenmalig te gebruiken voor virtueel passen.")}</span>
        </label>
        <button type="button" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={run}>{busy ? tNL("Bezig, dit duurt even…") : tNL("Passen")}</button>
        <Err text={err} />
        {result && <div style={{ marginTop: 14 }}><img src={result} alt={tNL("Indruk van het kledingstuk op je foto")} style={{ width: '100%', display: 'block' }} />
          <div style={{ fontSize: 12, color: SUB, marginTop: 6 }}>{tNL("Gemaakt met AI. Sluit je dit venster, dan is het beeld weg.")}</div></div>}
      </div>
    </div>
  );
}

/**
 * Productpagina. value: { kind, service, unavailable }; onChange krijgt die terug. Zonder soort en zonder
 * virtueel passen toont dit niets.
 */
export function ProductTypeBox({ api, refId, value, onChange }) {
  const [info, setInfo] = useState(null);
  const [tryon, setTryon] = useState(false);
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState('');
  useEffect(() => {
    let stop = false;
    setInfo(null); setStaff('');
    api(`/product-types/${encodeURIComponent(refId)}`).then((d) => {
      if (stop) return;
      setInfo(d);
      onChange({ kind: d?.kind || null, service: null, unavailable: !!d?.unavailable });
    }).catch(() => { if (!stop) onChange({ kind: null, service: null }); });
    api(`/tryon/${encodeURIComponent(refId)}`).then((d) => { if (!stop) setTryon(!!d?.available); }).catch(() => {});
    return () => { stop = true; };
  }, [api, refId]); // eslint-disable-line react-hooks/exhaustive-deps
  const tryBtn = tryon && <button type="button" style={{ ...ghost, marginBottom: 14 }} onClick={() => setOpen(true)}>{tNL("Virtueel passen")}</button>;
  const modal = open && <TryOn api={api} refId={refId} onClose={() => setOpen(false)} />;
  if (!info?.kind) return <>{tryBtn}{modal}</>;
  if (info.kind === 'digital') {
    return (
      <>
        <div style={box}>
          <b>{tNL("Digitaal product")}</b>
          <div style={{ color: SUB }}>{tNLt`Na betaling download je het bestand via de link in je bevestigingsmail en in je account. De link werkt ${info.link_days} dagen en je kunt het bestand ${info.max_downloads} keer downloaden. Er zijn geen verzendkosten.`}</div>
        </div>
        {tryBtn}{modal}
      </>
    );
  }
  const now = new Date();
  const minDay = dayOf(new Date(now.getTime() + (info.min_lead_minutes || 0) * 60000));
  const maxDay = dayOf(new Date(now.getTime() + (info.max_days_ahead || 60) * 86400000));
  return (
    <>
      <div style={box}>
        <b>{tNL("Afspraak")}</b>{info.name ? `: ${info.name}` : ''}{info.duration_minutes ? <span style={{ color: SUB }}> ({tNLt`${info.duration_minutes} minuten`})</span> : null}
        {info.location && <div style={{ color: SUB }}>{info.location.name}{info.location.address ? `, ${info.location.address}` : ''}</div>}
        <div style={{ marginTop: 10 }}>
          {info.staff_choice && info.staff?.length > 1 && (
            <label style={{ display: 'block', marginBottom: 10 }}><span style={label}>{tNL("Bij wie")}</span>
              <select style={{ ...input, maxWidth: 260 }} value={staff} onChange={(e) => { setStaff(e.target.value); onChange({ ...value, kind: 'service', service: null }); }}>
                <option value="">{tNL("Geen voorkeur")}</option>
                {info.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select></label>
          )}
          <SlotPicker api={api} path={`/product-types/${encodeURIComponent(refId)}/slots`} staffId={staff} minDay={minDay} maxDay={maxDay} value={value?.service}
            onPick={(s) => onChange({ ...value, kind: 'service', service: s ? { start: s.start, staff_id: s.staff_id || (staff ? Number(staff) : null) } : null })} />
        </div>
        {value?.service && <div style={{ color: OK, marginTop: 8 }}>{tNLt`Gekozen: ${whenOf(value.service.start)}`}</div>}
        <div style={{ color: SUB, fontSize: 13, marginTop: 8 }}>{tNLt`Als je gaat afrekenen houden we deze tijd ${info.hold_minutes || 10} minuten voor je vast. Na betaling staat de afspraak vast en krijg je een bevestiging met agenda-bestand.`}</div>
      </div>
      {tryBtn}{modal}
    </>
  );
}

/** Afrekenen: toestemmingen die de winkelwagen vraagt (uit de offerte). value: { digital: bool, service: bool }. */
export function ProductConsents({ q, value, onChange }) {
  const list = q?.product_consents || [];
  if (!list.length) return null;
  return (
    <>
      {list.map((c) => (
        <label key={c.key} style={{ display: 'flex', gap: 8, fontSize: 14, marginBottom: 8 }}>
          <input type="checkbox" required checked={!!value?.[c.key]} onChange={(e) => onChange({ ...(value || {}), [c.key]: e.target.checked })} />
          <span>{c.text}</span>
        </label>
      ))}
    </>
  );
}

function PurchaseList({ d, go }) {
  if (!d || (!d.downloads?.length && !d.appointments?.length)) return null;
  return (
    <>
      {d.downloads?.length > 0 && (
        <section style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 18 }}>{tNL("Je downloads")}</h2>
          {d.downloads.map((x) => (
            <div key={x.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '8px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
              <span style={{ flex: 1 }}>{x.filename}{x.title ? <span style={{ color: SUB }}> · {x.title}</span> : null}</span>
              {x.url ? <><span style={{ color: SUB }}>{tNLt`nog ${x.downloads_left} keer, tot ${dateOf(x.expires_at)}`}</span><a href={x.url} style={{ ...ghost, textDecoration: 'none' }} download>{tNL("Downloaden")}</a></>
                : <span style={{ color: SUB }}>{tNL("Niet meer beschikbaar. Neem contact op met de winkel.")}</span>}
            </div>
          ))}
        </section>
      )}
      {d.appointments?.length > 0 && (
        <section style={{ marginTop: 20 }}>
          <h2 style={{ fontSize: 18 }}>{tNL("Je afspraken")}</h2>
          {d.appointments.map((a) => (
            <div key={a.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '8px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
              <span style={{ flex: 1 }}>{a.title}: <b>{whenOf(a.start)}</b>{a.staff ? `, ${tNLt`bij ${a.staff}`}` : ''}</span>
              {a.status === 'booked' && a.manage_url && <a href={a.manage_url} onClick={(e) => { const m = a.manage_url.match(/\/afspraak\/([^/?#]+)$/); if (m && go) { e.preventDefault(); go(`/afspraak/${m[1]}`); } }} style={{ color: INK }}>{tNL("Bekijken of wijzigen")}</a>}
              {a.status === 'cancelled' && <span style={{ color: SUB }}>{tNL("Geannuleerd")}</span>}
              {a.status === 'failed' && <span style={{ color: '#991b1b' }}>{tNL("Niet vastgelegd: de winkel neemt contact met je op.")}</span>}
            </div>
          ))}
        </section>
      )}
    </>
  );
}

/** Bedankpagina (checkoutId) of Mijn account (token). */
export function Purchases({ api, checkoutId = null, token = null, go = null }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let stop = false; let n = 0;
    const load = () => api(checkoutId ? `/checkouts/${encodeURIComponent(checkoutId)}/purchases` : '/account/purchases', { token }).then((x) => {
      if (stop) return;
      setD(x);
      // Direct na de betaling kan het boeken nog even duren: nog twee keer kijken.
      if (checkoutId && !x.downloads?.length && !x.appointments?.length && n < 2) { n += 1; setTimeout(load, 3000); }
    }).catch(() => {});
    if (checkoutId || token) load();
    return () => { stop = true; };
  }, [api, checkoutId, token]);
  return <PurchaseList d={d} go={go} />;
}

/** /afspraak/<link>: afspraak bekijken, verzetten of annuleren volgens de regels van de winkel. */
export function AppointmentPage({ api, linkToken }) {
  const [a, setA] = useState(null);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [moving, setMoving] = useState(false);
  const [slot, setSlot] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api(`/appointments/${linkToken}`).then(setA).catch((e) => setErr(e.message)); }, [api, linkToken]);
  if (!a) return err ? <Err text={err} /> : <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  const cancel = async () => {
    if (!(await appConfirm(tNL("Deze afspraak annuleren? Over het terugbetalen neemt de winkel contact met je op."), { danger: true, confirmLabel: tNL("Afspraak annuleren") }))) return;
    setBusy(true); setErr(null);
    try { setA(await api(`/appointments/${linkToken}/cancel`, { method: 'POST', body: {} })); setMsg(tNL("De afspraak is geannuleerd. Je krijgt een bevestiging per mail.")); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const move = async () => {
    if (!slot) { setErr(tNL("Kies eerst een datum en tijd.")); return; }
    setBusy(true); setErr(null);
    try { setA(await api(`/appointments/${linkToken}/reschedule`, { method: 'POST', body: { start: slot.start } })); setMoving(false); setSlot(null); setMsg(tNL("De afspraak is verzet. Je krijgt een bevestiging met het nieuwe agenda-bestand.")); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const now = new Date();
  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Je afspraak")}</h1>
      <div style={box}>
        <div><b>{a.title}</b></div>
        <div>{whenOf(a.start)}{a.staff ? `, ${tNLt`bij ${a.staff}`}` : ''}</div>
        <div style={{ color: SUB }}>{tNLt`Bestelling ${a.order_number}`}</div>
        {a.status === 'cancelled' && <div style={{ color: '#991b1b', marginTop: 6 }}>{tNL("Deze afspraak is geannuleerd.")}</div>}
        {a.status === 'failed' && <div style={{ color: '#991b1b', marginTop: 6 }}>{tNL("Deze afspraak staat niet in de agenda. De winkel neemt contact met je op.")}</div>}
      </div>
      {msg && <div role="status" style={{ color: OK, fontSize: 14, marginBottom: 12 }}>{msg}</div>}
      {a.status === 'booked' && (
        <>
          <div style={{ fontSize: 13, color: SUB, marginBottom: 12 }}>
            {a.reschedule_until && <div>{a.reschedule ? tNLt`Verzetten kan tot ${whenOf(a.reschedule_until)}.` : tNL("Verzetten kan niet meer via de winkel.")}</div>}
            {a.cancel_until && <div>{a.cancel ? tNLt`Annuleren kan tot ${whenOf(a.cancel_until)}.` : tNL("Annuleren kan niet meer via de winkel.")}</div>}
            {!a.reschedule && !a.cancel && <div>{tNL("Wil je toch iets wijzigen, neem dan contact op met de winkel.")}</div>}
          </div>
          {moving ? (
            <div style={box}>
              <SlotPicker api={api} path={`/appointments/${linkToken}/slots`} minDay={dayOf(now)} maxDay={dayOf(new Date(now.getTime() + 365 * 86400000))} value={slot} onPick={setSlot} />
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button type="button" style={btn} disabled={busy} onClick={move}>{tNL("Naar deze tijd verzetten")}</button>
                <button type="button" style={ghost} disabled={busy} onClick={() => { setMoving(false); setSlot(null); }}>{tNL("Terug")}</button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {a.reschedule && <button type="button" style={btn} disabled={busy} onClick={() => { setMoving(true); setMsg(null); }}>{tNL("Verzetten")}</button>}
              {a.cancel && <button type="button" style={{ ...linkBtn, color: '#991b1b' }} disabled={busy} onClick={cancel}>{tNL("Afspraak annuleren")}</button>}
            </div>
          )}
        </>
      )}
      <Err text={err} />
    </div>
  );
}
