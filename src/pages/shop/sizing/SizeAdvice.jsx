// Maatadvies en retourpreventie in de winkel. Drie onderdelen:
//  * SizeAdviceNote: bij de maten op de productpagina ("Wij adviseren maat M" voor een ingelogde klant met
//    toestemming of eigen maten; anders alleen de pasvorm van het product, als de reviewregel die niet al toont);
//  * BracketingHint: in de winkelwagen bij hetzelfde artikel in meer maten, met het advies en "alleen maat X houden";
//  * MySizes: Mijn maten in het account (uitleg, toestemming, eigen maten, inzien wat we afleiden, wissen).
// Alles staat standaard uit; de winkel zet het aan in Webshop > Marktplaats > Maatadvies en retouren.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { appConfirm } from '../../../components/ui/appDialog';

const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)'; const LINE = 'var(--shop-border, #e5e7eb)'; const BG = 'var(--shop-surface, #fafafa)';
const box = { border: `1px solid ${LINE}`, background: BG, padding: '10px 12px', fontSize: 14, lineHeight: 1.5, margin: '0 0 16px', color: INK };
const link = { background: 'none', border: 0, padding: 0, color: INK, textDecoration: 'underline', cursor: 'pointer', fontSize: 13 };
const ghost = { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, borderRadius: 'var(--shop-radius, 0)', padding: '7px 12px', fontSize: 14, cursor: 'pointer' };
const input = { width: 110, boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '8px 10px', fontSize: 15, background: 'var(--shop-bg, #fff)', color: INK };

const FIT_GUEST = () => ({ small: tNL("Valt klein, neem een maat groter."), large: tNL("Valt groot, neem een maat kleiner."), true: tNL("Valt normaal, neem je gewone maat.") });
const FIT_MODEL = () => ({ small: tNL("Dit model valt klein."), large: tNL("Dit model valt groot.") });
const HINT = () => ({ small: tNL("Valt klein volgens klanten."), large: tNL("Valt groot volgens klanten.") });
const KIND = () => ({ tops: tNL("Bovenkleding en jurken"), bottoms: tNL("Broeken en rokken"), shoes: tNL("Schoenen") });

// Instellingen van de winkel: één keer per winkel per paginabezoek.
const cfgCache = new Map();
export function useSizeConfig(api) {
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    let on = true;
    if (!cfgCache.has(api)) cfgCache.set(api, api('/size-advice/config').catch(() => ({ enabled: false })));
    cfgCache.get(api).then((c) => { if (on) setCfg(c); });
    return () => { on = false; };
  }, [api]);
  return cfg;
}

function basisText(d, brand) {
  if (d.basis === 'history_brand') return brand ? tNLt`Je hield eerder deze maat van ${brand}.` : tNL("Op basis van de maten die je eerder hield.");
  if (d.basis === 'history') return tNL("Op basis van de maten die je eerder hield.");
  if (d.basis === 'profile') return tNL("Op basis van je eigen maten.");
  return '';
}

/** Productpagina: advies bij de maten. sizes = de maten die de pagina toont (gekozen kleur). */
export function SizeAdviceNote({ api, product, sizes = [], token = null, selected = null, onPick = null, hideGuest = false, go = null }) {
  const cfg = useSizeConfig(api);
  const [d, setD] = useState(null);
  const key = sizes.join('|');
  useEffect(() => {
    setD(null);
    if (!cfg?.enabled || !(cfg.product_advice || cfg.fit_hint) || !product?.ref || sizes.length < 2) return undefined;
    let on = true;
    api(`/products/${encodeURIComponent(product.ref)}/size-advice?sizes=${encodeURIComponent(key)}`, { token }).then((x) => { if (on) setD(x); }).catch(() => {});
    return () => { on = false; };
  }, [api, cfg, product?.ref, key, token]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d?.applies) return null;
  const note = selected && d.size_notes?.[selected];
  const lines = [];
  if (d.size) {
    lines.push(<div key="a"><b>{tNLt`Wij adviseren maat ${d.size}.`}</b> {basisText(d, product.brand)} {d.fit && FIT_MODEL()[d.fit] ? FIT_MODEL()[d.fit] : ''}</div>);
  } else if (d.no_size) {
    lines.push(<div key="a">{tNL("Je maat lijkt er bij dit artikel niet bij te zitten.")} {basisText(d, product.brand)}</div>);
  } else if (d.fit && !hideGuest) {
    lines.push(<div key="a">{FIT_GUEST()[d.fit]}</div>);
  } else if (d.hint && !hideGuest) {
    lines.push(<div key="a">{HINT()[d.hint]}</div>);
  }
  if (note) lines.push(<div key="n" style={{ color: SUB }}>{note === 'small' ? tNLt`Klanten vonden maat ${selected} vaak te klein.` : tNLt`Klanten vonden maat ${selected} vaak te groot.`}</div>);
  const pick = d.size && onPick && selected !== d.size;
  const invite = d.can_personalise && go;
  const login = !d.logged_in && !d.personal && go && (cfg.profile || cfg.personal !== 'off');
  if (!lines.length && !invite && !login) return null;
  return (
    <div role="note" style={box}>
      {lines}
      {(pick || invite || login) && (
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: lines.length ? 6 : 0 }}>
          {pick && <button type="button" style={link} onClick={() => onPick(d.size)}>{tNLt`Kies maat ${d.size}`}</button>}
          {invite && <button type="button" style={link} onClick={() => go('/account#maten')}>{tNL("Vul je maten in voor persoonlijk advies")}</button>}
          {login && <button type="button" style={link} onClick={() => go('/account')}>{tNL("Log in voor persoonlijk maatadvies")}</button>}
        </div>
      )}
    </div>
  );
}

/** Winkelwagen: hetzelfde artikel in meer maten. lines = regels uit de offerte (ref, size, color, title). */
export function BracketingHint({ api, lines = [], token = null, onKeepOnly = null }) {
  const cfg = useSizeConfig(api);
  const [list, setList] = useState([]);
  const key = lines.map((l) => `${l.ref}|${l.size || ''}|${l.color || ''}`).join(',');
  useEffect(() => {
    if (!cfg?.enabled || !cfg.bracketing_hint || lines.length < 2) { setList([]); return undefined; }
    let on = true;
    api('/size-advice/cart', { method: 'POST', token, body: { lines: lines.map((l) => ({ ref: l.ref, size: l.size || null, color: l.color || null, title: l.title || null })) } })
      .then((x) => { if (on) setList(x?.bracketing || []); }).catch(() => {});
    return () => { on = false; };
  }, [api, cfg, key, token]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return null;
  return (
    <div role="note" style={{ ...box, marginTop: 12 }}>
      {list.map((g) => (
        <div key={`${g.ref}|${g.color || ''}`} style={{ marginBottom: 6 }}>
          <div>{tNLt`Je hebt ${g.title || tNL("dit artikel")} in ${g.sizes.length} maten: ${g.sizes.join(', ')}.`} {g.advice?.size ? tNLt`Wij adviseren maat ${g.advice.size}.` : g.advice?.fit && FIT_GUEST()[g.advice.fit] ? FIT_GUEST()[g.advice.fit] : tNL("Twijfel je? Kijk bij de maattabel, dan hoef je minder terug te sturen.")}</div>
          {g.advice?.size && onKeepOnly && g.sizes.includes(g.advice.size) && (
            <button type="button" style={{ ...link, marginTop: 4 }} onClick={() => onKeepOnly(g.ref, g.color, g.advice.size)}>{tNLt`Alleen maat ${g.advice.size} houden`}</button>
          )}
        </div>
      ))}
    </div>
  );
}

/** Account: Mijn maten. */
export function MySizes({ api, token }) {
  const [d, setD] = useState(null);
  const [form, setForm] = useState({});
  const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const load = () => api('/account/sizes', { token }).then((x) => { setD(x); setForm(x?.profile || {}); }).catch(() => setD(null));
  useEffect(() => { if (token) load(); }, [api, token]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d?.enabled) return null;
  const save = async (body) => {
    setMsg(null); setErr(null);
    try { const x = await api('/account/sizes', { method: 'PUT', token, body }); setD(x); setForm(x.profile || {}); setMsg(tNL("Opgeslagen.")); } catch (e) { setErr(e.message); }
  };
  const wipe = async () => {
    if (!(await appConfirm(tNL("Je eigen maten wissen en je bestellingen niet meer gebruiken voor maatadvies?"), { danger: true, confirmLabel: tNL("Wissen") }))) return;
    setMsg(null); setErr(null);
    try { const x = await api('/account/sizes/delete', { method: 'POST', token }); setMsg(x.message); load(); } catch (e) { setErr(e.message); }
  };
  const kinds = KIND();
  return (
    <section id="maten" style={{ marginTop: 28 }}>
      <h2 style={{ fontSize: 18 }}>{tNL("Mijn maten")}</h2>
      <p style={{ fontSize: 14, color: SUB, lineHeight: 1.5 }}>{tNL("Met je maten en eerdere bestellingen geven we een persoonlijk maatadvies op de productpagina. We gebruiken alleen de maat, het merk en of je een artikel hield of terugstuurde omdat het te klein of te groot was. Je kunt dit altijd uitzetten en wissen. We nemen hiermee geen beslissingen over jou, het is alleen een advies.")}</p>
      {d.personal !== 'off' && (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, marginBottom: 12 }}>
          <input type="checkbox" checked={!!d.use_history} onChange={(e) => save({ use_history: e.target.checked })} />
          {tNL("Gebruik mijn bestellingen voor maatadvies")}
        </label>
      )}
      {d.profile_enabled && (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 12 }}>
          {['tops', 'bottoms', 'shoes'].map((k) => (
            <label key={k} style={{ fontSize: 13 }}><span style={{ display: 'block', fontWeight: 600, marginBottom: 4 }}>{kinds[k]}</span>
              <input style={input} value={form[k] || ''} placeholder={k === 'shoes' ? '42' : k === 'bottoms' ? '38' : 'M'} maxLength={12} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} /></label>
          ))}
          <button type="button" style={ghost} onClick={() => save({ profile: form })}>{tNL("Maten opslaan")}</button>
        </div>
      )}
      {d.use_history && (d.history || []).length > 0 && (
        <div style={{ fontSize: 14, marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{tNL("Wat we uit je bestellingen halen")}</div>
          {d.history.map((h, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '4px 0', borderTop: `1px solid ${LINE}` }}>
              <span style={{ minWidth: 140 }}>{h.brand || tNL("Onbekend merk")}{h.kind ? ` · ${kinds[h.kind]}` : ''}</span>
              <span style={{ minWidth: 60 }}>{tNLt`Maat ${h.size}`}</span>
              <span style={{ color: SUB }}>{[h.kept ? tNLt`${h.kept} gehouden` : null, h.too_small ? tNLt`${h.too_small} te klein` : null, h.too_large ? tNLt`${h.too_large} te groot` : null].filter(Boolean).join(', ')}</span>
            </div>
          ))}
        </div>
      )}
      <button type="button" style={link} onClick={wipe}>{tNL("Mijn maten wissen")}</button>
      {msg && <div role="status" style={{ fontSize: 14, color: '#166534', marginTop: 8 }}>{msg}</div>}
      {err && <div role="alert" style={{ fontSize: 14, color: '#991b1b', marginTop: 8 }}>{err}</div>}
    </section>
  );
}

export default SizeAdviceNote;
