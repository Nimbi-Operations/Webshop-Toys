// Omnichannel in de winkel : "op voorraad in winkel X" op de productpagina, sparen in
// "Mijn account" (saldo, niveau, mutaties van winkel en webshop, aanmelden, kaart koppelen,
// uitnodigingslink), punten inwisselen bij het afrekenen en de uitnodigingscode uit een link.
// Geen cookies of opslag op het apparaat: de uitnodigingscode staat alleen in het geheugen van de pagina.
// API: /api/store/:slug/omni/*, /loyalty/*, /account/loyalty/*.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker
import { INK, SUB, LINE, OK, btn, ghost, input, linkBtn, eurText, Err, Field } from '../checkout/ui';

// ── Uitnodigingscode (alleen in het geheugen) ───────────────────────────────
let inviteCode = null;
/** Leest ?uitnodiging=CODE eenmalig uit de adresbalk; daarna alleen in het geheugen van deze pagina. */
export function useInviteCode() {
  const [code, setCode] = useState(inviteCode);
  useEffect(() => {
    try {
      const v = new URLSearchParams(window.location.search).get('uitnodiging');
      if (v && /^[A-Za-z0-9]{4,24}$/.test(v)) { inviteCode = v.toUpperCase(); setCode(inviteCode); }
    } catch { /* geen adres: niets */ }
  }, []);
  return code;
}
export const currentInviteCode = () => inviteCode;
export const setInviteCode = (v) => { inviteCode = v && /^[A-Za-z0-9]{4,24}$/.test(v) ? v.toUpperCase() : null; };

/** Balk bovenaan als iemand via een uitnodigingslink binnenkomt (alleen als de code geldt). */
export function InviteBanner({ api }) {
  const code = useInviteCode();
  const [info, setInfo] = useState(null);
  useEffect(() => {
    if (!code) return;
    api(`/loyalty/referral/${encodeURIComponent(code)}`).then((d) => setInfo(d?.valid ? d : null)).catch(() => setInfo(null));
  }, [api, code]);
  if (!info) return null;
  const r = info.reward || {};
  const gift = r.voucher_eur > 0 ? tNLt`Na je eerste bestelling krijg je ${eurText(r.voucher_eur)} korting op je volgende.` : r.points > 0 ? tNLt`Na je eerste bestelling krijg je ${r.points} spaarpunten.` : '';
  return <div role="status" style={{ background: '#f0fdf4', color: OK, fontSize: 14, textAlign: 'center', padding: 8 }}>{tNL("Je bent uitgenodigd door een vriend.")} {gift}</div>;
}

// ── Productpagina ───────────────────────────────────────────────────────────
const STATUS = { in_stock: [tNL("Op voorraad"), OK], low: [tNL("Bijna op"), '#92400e'], out: [tNL("Niet op voorraad"), SUB] };
export function StoreAvailability({ api, refId, variant }) {
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); api(`/omni/availability/${encodeURIComponent(refId)}`).then(setD).catch(() => setD(null)); }, [api, refId]);
  if (!d?.enabled || !d.locations?.length) return null;
  return (
    <div style={{ border: `1px solid ${LINE}`, padding: '10px 12px', marginBottom: 12, fontSize: 14 }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{tNL("In de winkel")}</div>
      {!variant && <div style={{ color: SUB, marginBottom: 6 }}>{tNL("Kies een maat om de voorraad per winkel te zien.")}</div>}
      {d.locations.map((l) => {
        const v = variant ? l.variants.find((x) => x.sku_ref === variant.sku_ref) : null;
        const [txt, color] = STATUS[v?.status || 'out'];
        return (
          <div key={`${l.name}-${l.city}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '3px 0' }}>
            <span>{l.name}{l.city ? `, ${l.city}` : ''}{l.pickup ? <span style={{ color: SUB }}> · {tNL("afhalen mogelijk")}</span> : null}</span>
            {variant && <span style={{ color, fontWeight: 600 }}>{txt}{v?.count != null && v.count > 0 ? ` · ${v.count}` : ''}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ── Mijn account: sparen ────────────────────────────────────────────────────
export function LoyaltyAccount({ api, token }) {
  const [prog, setProg] = useState(null);
  const [st, setSt] = useState(null);
  const [err, setErr] = useState(null);
  const [form, setForm] = useState({ phone: '', accept: false, card: '' });
  const [mode, setMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => { api('/loyalty/program').then(setProg).catch(() => setProg({ enabled: false })); }, [api]);
  useEffect(() => { if (prog?.enabled && token) api('/account/loyalty', { token }).then(setSt).catch((e) => setErr(e.message)); }, [api, token, prog]);
  if (!prog?.enabled || !token) return null;
  const post = async (path, body) => {
    setBusy(true); setErr(null);
    try { setSt(await api(path, { method: 'POST', token, body })); setMode(null); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const box = { border: `1px solid ${LINE}`, padding: 16, margin: '16px 0' };
  if (!st) return <div style={box}>{err ? <Err text={err} /> : tNL("Laden…")}</div>;
  if (!st.member) {
    return (
      <section style={box} aria-label={tNL("Sparen")}>
        <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>{prog.name || tNL("Spaarprogramma")}</h2>
        <p style={{ fontSize: 14, color: SUB, margin: '0 0 10px' }}>{tNLt`Spaar ${prog.points_per_euro} punt per euro, in de winkel en online. Elk punt is ${eurText(prog.point_value)} waard.`}</p>
        <Err text={err} />
        {mode === 'join' && (
          <form onSubmit={(e) => { e.preventDefault(); post('/account/loyalty/join', { phone: form.phone || undefined, accept: form.accept }); }}>
            <Field name={tNL("Telefoonnummer, alleen nodig als je nog geen klantenkaart hebt")}><input style={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></Field>
            <label style={{ display: 'flex', gap: 8, fontSize: 14, marginBottom: 10 }}><input type="checkbox" checked={form.accept} onChange={(e) => setForm({ ...form, accept: e.target.checked })} />
              {tNL("Ik doe mee met het spaarprogramma. Mijn aankopen in de winkel en online tellen mee voor mijn punten. Ik kan altijd stoppen.")}</label>
            <button type="submit" style={btn} disabled={busy || !form.accept}>{tNL("Aanmelden")}</button>{' '}
            <button type="button" style={linkBtn} onClick={() => setMode(null)}>{tNL("Annuleren")}</button>
          </form>
        )}
        {mode === 'card' && (
          <form onSubmit={(e) => { e.preventDefault(); post('/account/loyalty/card', { card: form.card }); }}>
            <Field name={tNL("Kaartnummer")} hint={tNL("Het e-mailadres van je klantenkaart moet hetzelfde zijn als dat van dit account.")}>
              <input style={input} value={form.card} onChange={(e) => setForm({ ...form, card: e.target.value })} autoComplete="off" /></Field>
            <button type="submit" style={btn} disabled={busy || form.card.trim().length < 4}>{tNL("Kaart koppelen")}</button>{' '}
            <button type="button" style={linkBtn} onClick={() => setMode(null)}>{tNL("Annuleren")}</button>
          </form>
        )}
        {!mode && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {prog.join && <button type="button" style={btn} onClick={() => setMode('join')}>{tNL("Doe mee")}</button>}
            {prog.card_link && <button type="button" style={ghost} onClick={() => setMode('card')}>{tNL("Ik heb al een klantenkaart")}</button>}
          </div>
        )}
      </section>
    );
  }
  const copy = async () => { try { await navigator.clipboard.writeText(st.referral.link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); } };
  return (
    <section style={box} aria-label={tNL("Sparen")}>
      <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>{st.program?.name || tNL("Spaarprogramma")}</h2>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', margin: '8px 0 12px' }}>
        <div><div style={{ fontSize: 26, fontWeight: 700 }}>{st.balance}</div><div style={{ fontSize: 13, color: SUB }}>{tNLt`punten, ${eurText(st.value_eur)} waard`}</div></div>
        {st.tier?.name && <div><div style={{ fontSize: 18, fontWeight: 700 }}>{st.tier.name}</div><div style={{ fontSize: 13, color: SUB }}>
          {st.tier.next ? tNLt`Nog ${st.tier.to_next} punten tot ${st.tier.next}` : tNL("Hoogste niveau")}{st.tier.discount_pct > 0 ? ` · ${tNLt`${st.tier.discount_pct}% korting`}` : ''}</div></div>}
        <div><div style={{ fontSize: 13, color: SUB }}>{tNL("Kaartnummer")}</div><div style={{ fontWeight: 600 }}>{st.member_number}</div></div>
      </div>
      {st.pending?.length > 0 && <p style={{ fontSize: 14, margin: '0 0 8px' }}>{tNL("Nog te ontvangen")}: {st.pending.map((p) => tNLt`${p.points} punten voor bestelling ${p.order}`).join(', ')}</p>}
      {st.expiring?.length > 0 && <p style={{ fontSize: 14, color: '#92400e', margin: '0 0 8px' }}>{st.expiring.map((x) => tNLt`${x.points} punten vervallen op ${new Date(x.expires_at).toLocaleDateString(shopLocale())}`).join(', ')}</p>}
      {st.referral && (
        <div style={{ background: 'var(--shop-surface, #fafafa)', border: `1px solid ${LINE}`, padding: 12, margin: '8px 0 12px' }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{tNL("Nodig een vriend uit")}</div>
          <div style={{ fontSize: 14, color: SUB, marginBottom: 8 }}>{tNL("Deel je persoonlijke link. Na de eerste bestelling van je vriend krijgen jullie allebei een beloning.")}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input style={{ ...input, flex: 1, minWidth: 220 }} readOnly value={st.referral.link} onFocus={(e) => e.target.select()} aria-label={tNL("Jouw uitnodigingslink")} />
            <button type="button" style={ghost} onClick={copy}>{copied ? tNL("Gekopieerd") : tNL("Kopieer link")}</button>
          </div>
          <div style={{ fontSize: 13, color: SUB, marginTop: 6 }}>{tNLt`Uitgenodigd: ${st.referral.invited} · beloond: ${st.referral.rewarded}`}</div>
        </div>
      )}
      {st.ledger?.length > 0 && (
        <details>
          <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>{tNL("Puntenoverzicht")}</summary>
          <table style={{ width: '100%', fontSize: 14, borderCollapse: 'collapse', marginTop: 8 }}>
            <tbody>{st.ledger.map((x, i) => (
              <tr key={i} style={{ borderTop: `1px solid ${LINE}` }}>
                <td style={{ padding: '6px 4px', color: SUB, whiteSpace: 'nowrap' }}>{new Date(x.at).toLocaleDateString(shopLocale())}</td>
                <td style={{ padding: '6px 4px' }}>{x.text}<span style={{ color: SUB }}> · {x.channel === 'webshop' ? tNL("online") : tNL("winkel")}</span></td>
                <td style={{ padding: '6px 4px', textAlign: 'right', fontWeight: 600, color: x.points < 0 ? INK : OK }}>{x.points > 0 ? `+${x.points}` : x.points}</td>
              </tr>))}</tbody>
          </table>
        </details>
      )}
      <Err text={err} />
      <button type="button" style={{ ...linkBtn, fontSize: 13, color: SUB, marginTop: 10 }} disabled={busy}
        onClick={() => post('/account/loyalty/leave', {}).then(() => setSt({ member: false, program: st.program }))}>{tNL("Niet meer online sparen")}</button>
    </section>
  );
}

// ── Afrekenen: punten inwisselen ────────────────────────────────────────────
/**
 * Spaarpunten bij het afrekenen. q = de offerte die het afrekenscherm toont. onChange({ points, eur, tier_eur })
 * geeft door wat er bij het betalen meegaat (loyalty_points). De korting staat pas na het betalen op de factuur.
 */
export function LoyaltyCheckout({ api, token, q, onChange }) {
  const [d, setD] = useState(null);
  const [want, setWant] = useState(0);
  const goods = (q?.parts || []).flatMap((p) => p.lines || []).filter((l) => !l.extra).reduce((a, l) => a + Number(l.total || 0) - Number(l.discount || 0), 0);
  useEffect(() => {
    if (!token) { setD(null); return undefined; }
    const t = setTimeout(() => {
      api('/account/loyalty/checkout', { method: 'POST', token, body: { goods_eur: Math.round(goods * 100) / 100, points: want } })
        .then((x) => { setD(x); onChange?.(x?.member ? { points: x.points, eur: x.eur, tier_eur: x.tier_eur } : null); }).catch(() => { setD(null); onChange?.(null); });
    }, 250);
    return () => clearTimeout(t);
  }, [api, token, goods, want]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d?.member) return null;
  const saving = (d.eur || 0) + (d.tier_eur || 0);
  return (
    <fieldset style={{ border: `1px solid ${LINE}`, padding: 12, marginTop: 12 }}>
      <legend style={{ fontSize: 13, fontWeight: 600 }}>{tNL("Spaarpunten")}</legend>
      <div style={{ fontSize: 14, marginBottom: 6 }}>{tNLt`Je hebt ${d.available} punten beschikbaar.`}{d.tier_eur > 0 ? ` ${tNLt`${d.tier}: ${eurText(d.tier_eur)} korting.`}` : ''}</div>
      {d.max_points > 0 ? (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, flexWrap: 'wrap' }}>
          {tNL("Punten gebruiken")}
          <input type="number" min={0} max={d.max_points} step={1} style={{ ...input, width: 120 }} value={want} onChange={(e) => setWant(Math.max(0, Math.min(d.max_points, Number.parseInt(e.target.value, 10) || 0)))} />
          <button type="button" style={linkBtn} onClick={() => setWant(d.max_points)}>{tNLt`Maximaal ${d.max_points}`}</button>
        </label>
      ) : <div style={{ fontSize: 13, color: SUB }}>{d.reason === 'below_min' ? tNLt`Inwisselen kan vanaf ${d.min_redeem} punten.` : tNL("Voor deze bestelling kun je geen punten inwisselen.")}</div>}
      {saving > 0 && <div style={{ fontSize: 14, color: OK, fontWeight: 600, marginTop: 6 }}>{tNLt`Korting: ${eurText(saving)}. Je betaalt ${eurText(Math.max(0.01, Number(q?.amount_due ?? q?.total ?? 0) - saving))}.`}</div>}
    </fieldset>
  );
}

/** Uitnodigingscode bij het afrekenen (uit de link, of zelf invullen). */
export function InviteCodeField({ value, onChange }) {
  return (
    <Field name={tNL("Uitnodigingscode, optioneel")}>
      <input style={input} value={value || ''} maxLength={24} onChange={(e) => onChange(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())} autoComplete="off" />
    </Field>
  );
}

export default { useInviteCode, currentInviteCode, setInviteCode, InviteBanner, StoreAvailability, LoyaltyAccount, LoyaltyCheckout, InviteCodeField };
