// Bezorgkeuze bij het afrekenen (F9): verzenden, bezorgen door de eigen bezorger (binnen het
// bezorggebied, met tarief en minimumbedrag) of afhalen op een locatie (adres, openingstijden), met
// een moment (tijdvak) als de winkel dat gebruikt. value: { method, location_id?, slot? }.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { INK, SUB, LINE, BG, input, eurText } from './ui';

const DAY = ['', 'ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const REASON = {
  mixed_sellers: () => tNL("Kan alleen als alles van één verkoper komt."),
  outside_area: () => tNL("Je adres ligt buiten het bezorggebied."),
  below_minimum: (o) => tNLt`Vanaf ${eurText(o.min_order)} aan artikelen.`,
  no_location: () => tNL("Geen afhaallocatie voor deze bestelling."),
};

function Slots({ slots, value, onPick }) {
  const days = [...new Set(slots.map((s) => s.date))];
  const [day, setDay] = useState(value?.date && days.includes(value.date) ? value.date : days[0]);
  useEffect(() => { if (!days.includes(day)) setDay(days[0]); }, [slots]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!slots.length) return <p style={{ fontSize: 13, color: SUB, margin: '6px 0 0 26px' }}>{tNL("Er is de komende dagen geen moment meer vrij.")}</p>;
  return (
    <div style={{ margin: '8px 0 0 26px' }}>
      <label style={{ fontSize: 13, fontWeight: 600 }}>{tNL("Dag")}{' '}
        <select style={{ ...input, width: 'auto', padding: '6px 8px', fontSize: 14 }} value={day || ''} onChange={(e) => setDay(e.target.value)}>
          {days.map((d) => { const s = slots.find((x) => x.date === d); return <option key={d} value={d}>{s.label.split(' ').slice(0, 3).join(' ')}</option>; })}
        </select>
      </label>
      <div role="radiogroup" aria-label={tNL("Tijdvak")} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
        {slots.filter((s) => s.date === day).map((s) => {
          const on = value?.date === s.date && value?.window_id === s.window_id;
          return (
            <button key={s.window_id} type="button" role="radio" aria-checked={on} disabled={s.full} onClick={() => onPick({ date: s.date, window_id: s.window_id })}
              style={{ border: `1px solid ${on ? INK : LINE}`, background: on ? INK : 'var(--shop-bg, #fff)', color: on ? 'var(--shop-bg, #fff)' : INK, padding: '6px 10px', fontSize: 14, cursor: s.full ? 'not-allowed' : 'pointer', opacity: s.full ? 0.45 : 1 }}>
              {s.from}–{s.to}{s.full ? ` · ${tNL("vol")}` : s.remaining <= 2 ? ` · ${tNLt`nog ${s.remaining}`}` : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Hours({ hours }) {
  const rows = Object.entries(hours || {}).filter(([, v]) => v?.length);
  if (!rows.length) return null;
  return <div style={{ fontSize: 12, color: SUB, marginTop: 4 }}>{rows.map(([d, v]) => `${DAY[d]} ${v.map(([a, b]) => `${a}–${b}`).join(', ')}`).join(' · ')}</div>;
}

export default function DeliveryPicker({ api, token, cartId, address, value, onChange, cartKey }) {
  const [opts, setOpts] = useState(null);
  const [err, setErr] = useState(null);
  const ready = address?.country && (address.country !== 'NL' || /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/.test(String(address.postcode || '').trim()));
  useEffect(() => {
    if (!cartId || !ready) { setOpts(null); return undefined; }
    const t = setTimeout(() => {
      api('/checkout-plus/delivery-options', { method: 'POST', token, body: { cart_id: cartId, address } })
        .then((d) => { setOpts(d); setErr(null); }).catch((e) => setErr(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [api, token, cartId, ready, address?.country, address?.postcode, address?.houseNr, cartKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Ongeldige keuze na een adreswijziging: terug naar verzenden (als dat kan).
  useEffect(() => {
    if (!opts) return;
    const m = value?.method || 'ship';
    const bad = (m === 'local' && !opts.local?.available) || (m === 'pickup' && !opts.pickup?.available) || (m === 'ship' && !opts.ship);
    if (bad) {
      if (opts.ship) onChange({ method: 'ship' });
      else if (opts.local?.available) onChange({ method: 'local' });
      else if (opts.pickup?.available) onChange({ method: 'pickup', location_id: opts.pickup.locations[0]?.id });
    }
  }, [opts]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!opts || (!opts.local && !opts.pickup)) return err ? <p style={{ fontSize: 13, color: SUB }}>{err}</p> : null;
  const m = value?.method || 'ship';
  const row = (on) => ({ display: 'block', border: `1px solid ${on ? INK : LINE}`, background: on ? BG : 'var(--shop-bg, #fff)', padding: '10px 12px', marginBottom: 8, cursor: 'pointer' });
  return (
    <fieldset style={{ border: 0, padding: 0, margin: '8px 0 16px' }}>
      <legend style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>{tNL("Bezorgen of afhalen")}</legend>
      {opts.ship && (
        <label style={row(m === 'ship')}><input type="radio" name="delivery" checked={m === 'ship'} disabled={!opts.ship.available} onChange={() => onChange({ method: 'ship' })} />{' '}
          <b>{tNL("Verzenden")}</b> <span style={{ color: SUB }}>· {opts.ship.price > 0 ? eurText(opts.ship.price) : tNL("gratis")}</span></label>
      )}
      {opts.local && (
        <div style={{ ...row(m === 'local'), opacity: opts.local.available ? 1 : 0.6, cursor: 'default' }}>
          <label style={{ cursor: 'pointer' }}><input type="radio" name="delivery" checked={m === 'local'} disabled={!opts.local.available} onChange={() => onChange({ method: 'local' })} />{' '}
            <b>{opts.local.label}</b> {opts.local.available ? <span style={{ color: SUB }}>· {opts.local.fee > 0 ? eurText(opts.local.fee) : tNL("gratis")}</span> : null}</label>
          {!opts.local.available && <div style={{ fontSize: 13, color: SUB, marginLeft: 26 }}>{(REASON[opts.local.reason] || REASON.outside_area)(opts.local)}</div>}
          {m === 'local' && opts.local.available && (opts.local.slots.length > 0 || opts.slots_required)
            && <Slots slots={opts.local.slots} value={value?.slot} onPick={(slot) => onChange({ method: 'local', slot })} />}
        </div>
      )}
      {opts.pickup && (
        <div style={{ ...row(m === 'pickup'), opacity: opts.pickup.available ? 1 : 0.6, cursor: 'default' }}>
          <label style={{ cursor: 'pointer' }}><input type="radio" name="delivery" checked={m === 'pickup'} disabled={!opts.pickup.available}
            onChange={() => onChange({ method: 'pickup', location_id: opts.pickup.locations[0]?.id })} />{' '}<b>{opts.pickup.label}</b></label>
          {!opts.pickup.available && <div style={{ fontSize: 13, color: SUB, marginLeft: 26 }}>{(REASON[opts.pickup.reason] || REASON.no_location)(opts.pickup)}</div>}
          {m === 'pickup' && opts.pickup.locations.map((l) => (
            <div key={l.id} style={{ margin: '8px 0 0 26px' }}>
              <label style={{ cursor: 'pointer', fontSize: 14 }}><input type="radio" name="pickup-location" checked={String(value?.location_id) === l.id} onChange={() => onChange({ method: 'pickup', location_id: l.id })} />{' '}
                <b>{l.name}</b> <span style={{ color: SUB }}>· {l.address}{l.fee > 0 ? ` · ${eurText(l.fee)}` : ''}</span></label>
              <Hours hours={l.opening_hours} />
              {String(value?.location_id) === l.id && l.instructions && <div style={{ fontSize: 13, color: SUB, marginTop: 4 }}>{l.instructions}</div>}
              {String(value?.location_id) === l.id && (l.slots.length > 0 || opts.slots_required) && <Slots slots={l.slots} value={value?.slot} onPick={(slot) => onChange({ method: 'pickup', location_id: l.id, slot })} />}
            </div>
          ))}
        </div>
      )}
      {err && <p style={{ fontSize: 13, color: SUB }}>{err}</p>}
    </fieldset>
  );
}
