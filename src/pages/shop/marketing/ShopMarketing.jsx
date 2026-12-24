// Webshop-marketing in de storefront:
// - WhatsAppOptIn: twee losse vinkjes bij het afrekenen (bestelberichten, aanbiedingen), nooit vooraf aangevinkt.
// - FollowBrandButton: "Volg merk" op merk- en productpagina (ingelogd meteen, anders e-mail + bevestigingsmail).
// - InterestChoice: voorkeuren bij aanmelden voor de nieuwsbrief (alleen als de winkel ze vraagt).
// - MailPreferences: voorkeuren beheren via de link uit een mail (/voorkeuren?t=) of in het account.
// - GiftProgress: cadeau bij besteding in de winkelwagen ("Nog EUR 12 tot je gratis ...", weghalen, terugzetten).
// Alles staat per winkel standaard uit; de instellingen komen van GET /marketing.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { INK, SUB, LINE, OK, btn, ghost, input, linkBtn, eurText, Err } from '../checkout/ui';

const CACHE = new Map();
/** Instellingen van de winkel (één keer per pagina geladen). */
export function useShopMarketing(api, slug) {
  const [cfg, setCfg] = useState(() => CACHE.get(slug) || null);
  useEffect(() => {
    if (!slug || CACHE.has(slug)) { setCfg(CACHE.get(slug) || null); return; }
    let live = true;
    api('/marketing').then((d) => { CACHE.set(slug, d); if (live) setCfg(d); }).catch(() => { CACHE.set(slug, null); });
    return () => { live = false; };
  }, [api, slug]);
  return cfg;
}

const row = { display: 'flex', gap: 8, fontSize: 14, alignItems: 'flex-start', marginTop: 8 };

export function WhatsAppOptIn({ cfg, value, onChange }) {
  const w = cfg?.whatsapp;
  if (!w?.order_updates && !w?.marketing) return null;
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.checked });
  return (
    <div style={{ marginTop: 8 }}>
      {w.order_updates && <label style={row}><input type="checkbox" checked={!!value.order_updates} onChange={set('order_updates')} />{tNL("Berichten over mijn bestelling via WhatsApp")}</label>}
      {w.marketing && <label style={row}><input type="checkbox" checked={!!value.marketing} onChange={set('marketing')} />{tNL("Aanbiedingen via WhatsApp")}</label>}
      {(value.order_updates || value.marketing) && <div style={{ fontSize: 13, color: SUB, marginTop: 4 }}>{tNL("We gebruiken het telefoonnummer hierboven. Afmelden kan altijd door STOP te sturen.")}</div>}
    </div>
  );
}

export function InterestChoice({ cfg, value, onChange }) {
  const list = cfg?.newsletter?.ask_interests ? cfg.newsletter.interests || [] : [];
  if (!list.length) return null;
  const toggle = (x) => onChange(value.includes(x) ? value.filter((v) => v !== x) : [...value, x]);
  return (
    <fieldset style={{ border: 0, padding: 0, margin: '8px 0' }}>
      <legend style={{ fontSize: 13, marginBottom: 4 }}>{tNL("Waar wil je mails over krijgen?")}</legend>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {list.map((x) => <label key={x} style={{ display: 'flex', gap: 6, fontSize: 14 }}><input type="checkbox" checked={value.includes(x)} onChange={() => toggle(x)} />{x}</label>)}
      </div>
    </fieldset>
  );
}

export function FollowBrandButton({ api, slug, brand, token }) {
  const cfg = useShopMarketing(api, slug);
  const [following, setFollowing] = useState(false);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(''); const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState(null); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const on = !!cfg?.newsletter?.brand_follow && !!brand;
  useEffect(() => {
    if (!on || !token) { setFollowing(false); return; }
    api(`/brands/follow-status?brand=${encodeURIComponent(brand)}`, { token }).then((d) => setFollowing(!!d.following)).catch(() => {});
  }, [api, on, brand, token]);
  if (!on) return null;
  const follow = async (e) => {
    if (e) e.preventDefault();
    setErr(null); setBusy(true);
    try {
      const d = await api('/brands/follow', { method: 'POST', token, body: token ? { brand, source: 'merkknop' } : { brand, email, consent, source: 'merkknop' } });
      if (d.status === 'confirmed') setFollowing(true);
      setMsg(d.message); setOpen(false);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const unfollow = async () => {
    setBusy(true);
    try { await api('/brands/unfollow', { method: 'POST', token, body: { brand } }); setFollowing(false); setMsg(tNLt`Je volgt ${brand} niet meer.`); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div style={{ marginTop: 8 }}>
      {following
        ? <button type="button" style={ghost} disabled={busy} onClick={unfollow} aria-pressed="true">{tNLt`Je volgt ${brand}`} · {tNL("Niet meer volgen")}</button>
        : <button type="button" style={ghost} disabled={busy} onClick={() => (token ? follow() : setOpen((o) => !o))} aria-expanded={token ? undefined : open}>{tNLt`Volg ${brand}`}</button>}
      {open && !token && (
        <form onSubmit={follow} style={{ marginTop: 8, maxWidth: 380 }}>
          <input style={input} type="email" required placeholder={tNL("E-mailadres")} aria-label={tNL("E-mailadres")} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <label style={row}><input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />{tNLt`Ik wil een mail als er iets nieuws van ${brand} binnenkomt of in de sale gaat. Afmelden kan altijd.`}</label>
          <button type="submit" style={{ ...btn, marginTop: 8 }} disabled={busy}>{tNL("Volgen")}</button>
        </form>
      )}
      {msg && <div role="status" style={{ fontSize: 13, color: OK, marginTop: 6 }}>{msg}</div>}
      <Err text={err} />
    </div>
  );
}

/** Voorkeuren: via de link uit een mail (t) of in het account (token). */
export function MailPreferences({ api, t = null, token = null, title = true }) {
  const [p, setP] = useState(null); const [err, setErr] = useState(null); const [saved, setSaved] = useState(null); const [busy, setBusy] = useState(false);
  const path = t ? `/voorkeuren?t=${encodeURIComponent(t)}` : '/account/mail-preferences';
  useEffect(() => { api(path, { token }).then(setP).catch((e) => setErr(e.message)); }, [api, path, token]);
  const save = async (body, text) => {
    setBusy(true); setErr(null); setSaved(null);
    try { setP(await api(path, { method: 'PUT', token, body })); setSaved(text || tNL("Opgeslagen.")); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  if (!p) return <div style={{ color: SUB }}>{err || tNL("Laden…")}</div>;
  const subscribed = p.newsletter === 'confirmed';
  return (
    <section style={{ maxWidth: 560 }}>
      {title && <h1 style={{ fontSize: 22 }}>{tNL("Mailvoorkeuren")}</h1>}
      <p style={{ fontSize: 14, color: SUB }}>{p.email}</p>
      <div style={{ border: `1px solid ${LINE}`, padding: 14, marginBottom: 12 }}>
        <b style={{ fontSize: 15 }}>{tNL("Nieuwsbrief")}</b>
        <div style={{ fontSize: 14, margin: '6px 0' }}>{subscribed ? tNL("Je bent ingeschreven.") : p.newsletter === 'pending' ? tNL("Bevestig je inschrijving via de mail die we je stuurden.") : tNL("Je bent niet ingeschreven.")}</div>
        {subscribed && <InterestChoice cfg={{ newsletter: { ask_interests: p.available_interests.length > 0, interests: p.available_interests } }} value={p.interests}
          onChange={(interests) => save({ interests })} />}
        {subscribed
          ? <button type="button" style={linkBtn} disabled={busy} onClick={() => save({ newsletter: 'unsubscribed' }, tNL("Je bent uitgeschreven voor de nieuwsbrief."))}>{tNL("Uitschrijven voor de nieuwsbrief")}</button>
          : p.newsletter !== 'pending' && <button type="button" style={ghost} disabled={busy} onClick={() => save({ newsletter: 'subscribed' }, t ? tNL("Je bent ingeschreven.") : tNL("Bevestig je inschrijving via de mail die we je stuurden."))}>{tNL("Inschrijven voor de nieuwsbrief")}</button>}
      </div>
      <div style={{ border: `1px solid ${LINE}`, padding: 14, marginBottom: 12 }}>
        <b style={{ fontSize: 15 }}>{tNL("Merken die je volgt")}</b>
        {p.brands.length === 0 && <div style={{ fontSize: 14, color: SUB, marginTop: 6 }}>{tNL("Je volgt nog geen merken.")}</div>}
        {p.brands.map((b) => (
          <div key={b.brand} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14, padding: '6px 0', borderTop: `1px solid ${LINE}` }}>
            <span>{b.brand}{b.status === 'pending' ? ` · ${tNL("nog niet bevestigd")}` : ''}</span>
            <button type="button" style={linkBtn} disabled={busy} onClick={() => save({ unfollow: [b.brand] })}>{tNL("Niet meer volgen")}</button>
          </div>
        ))}
      </div>
      {(subscribed || p.brands.length > 0) && <button type="button" style={ghost} disabled={busy} onClick={() => save({ all_off: true }, tNL("Je krijgt geen mails meer van ons, behalve over je bestellingen."))}>{tNL("Alles uitzetten")}</button>}
      {saved && <div role="status" style={{ fontSize: 14, color: OK, marginTop: 10 }}>{saved}</div>}
      <Err text={err} />
    </section>
  );
}

/** Cadeau bij besteding in de winkelwagen. gift = cart.gift van de backend. */
export function GiftProgress({ gift, cfg, onDecline, onRestore }) {
  if (!gift || cfg?.gift?.progress_bar === false) return null;
  const { reached, next, declined = [] } = gift;
  const box = { border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 14, margin: '8px 0' };
  return (
    <>
      {reached && (
        <div style={box}>
          <div>{tNLt`Gratis bij je bestelling: ${reached.gift_title || reached.name}`}</div>
          <button type="button" style={{ ...linkBtn, fontSize: 13, marginTop: 4 }} onClick={() => onDecline(reached.promotion_id)}>{tNL("Cadeau weghalen")}</button>
        </div>
      )}
      {next && next.remaining > 0 && (
        <div style={box}>
          <div>{tNLt`Nog ${eurText(next.remaining)} tot je gratis ${next.name}`}</div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100, next.subtotal / next.min_order * 100))}
            style={{ height: 6, background: LINE, marginTop: 6 }}>
            <div style={{ height: 6, width: `${Math.min(100, next.subtotal / next.min_order * 100)}%`, background: INK }} />
          </div>
        </div>
      )}
      {!reached && declined.length > 0 && <button type="button" style={{ ...linkBtn, fontSize: 13 }} onClick={() => onRestore(declined[declined.length - 1])}>{tNL("Cadeau toch toevoegen")}</button>}
    </>
  );
}
