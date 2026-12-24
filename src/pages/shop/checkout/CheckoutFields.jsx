// Eigen velden bij het afrekenen (Afrekenen en conversie > Eigen velden): tekst, tekstvak, keuzelijst, datum of
// vinkje, per land of altijd, eventueel alleen bij cadeauverpakking. De server controleert alles opnieuw.

import React from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { input, Field } from './ui';

/** Velden die nu gelden (land van bezorging, cadeauverpakking aan of uit). */
export function visibleFields(defs, { country = 'NL', giftwrap = false } = {}) {
  return (Array.isArray(defs) ? defs : []).filter((f) => (!f.countries?.length || f.countries.includes(country)) && (!f.with_giftwrap || giftwrap));
}
/** Waarden om mee te sturen: alleen van zichtbare velden. */
export function fieldValues(defs, values, ctx) {
  const out = {};
  for (const f of visibleFields(defs, ctx)) if (values?.[f.id] !== undefined && values[f.id] !== '') out[f.id] = values[f.id];
  return out;
}

export default function CheckoutFields({ defs, values, onChange, country, giftwrap }) {
  const list = visibleFields(defs, { country, giftwrap });
  if (!list.length) return null;
  const set = (id, v) => onChange({ ...(values || {}), [id]: v });
  const name = (f) => (f.required ? f.label : tNLt`${f.label}, optioneel`);
  return (
    <div className="shop-checkout-fields">
      {list.map((f) => {
        const v = values?.[f.id] ?? '';
        const hint = f.type === 'textarea' || f.type === 'text'
          ? [f.help, f.max_length ? tNLt`${String(v).length} van ${f.max_length} tekens.` : null].filter(Boolean).join(' ') : f.help || null;
        if (f.type === 'checkbox') {
          return (
            <label key={f.id} style={{ display: 'flex', gap: 8, fontSize: 14, marginBottom: 12 }}>
              <input type="checkbox" required={f.required} checked={v === true} onChange={(e) => set(f.id, e.target.checked)} />
              <span>{f.label}{f.help ? <span style={{ display: 'block', fontSize: 12, opacity: 0.75 }}>{f.help}</span> : null}</span>
            </label>
          );
        }
        let el;
        if (f.type === 'textarea') el = <textarea style={{ ...input, minHeight: 64 }} required={f.required} maxLength={f.max_length || undefined} value={v} onChange={(e) => set(f.id, e.target.value)} />;
        else if (f.type === 'select') {
          el = (
            <select style={input} required={f.required} value={v} onChange={(e) => set(f.id, e.target.value)}>
              <option value="">{tNL("Kies")}</option>
              {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          );
        } else if (f.type === 'date') el = <input type="date" style={input} required={f.required} value={v} onChange={(e) => set(f.id, e.target.value)} />;
        else el = <input style={input} required={f.required} maxLength={f.max_length || undefined} value={v} onChange={(e) => set(f.id, e.target.value)} />;
        return <Field key={f.id} name={name(f)} hint={hint}>{el}</Field>;
      })}
    </div>
  );
}
