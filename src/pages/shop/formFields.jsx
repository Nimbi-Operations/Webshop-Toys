// Formuliervelden van de winkel (afrekenen, winkelwagen, account, retourneren, contact), WCAG 3.3.1 en 3.3.2.
//  - Field: zichtbare naam boven het veld, hulptekst en foutmelding, gekoppeld met label for, aria-describedby en
//    aria-invalid. `after` is een knop naast het veld (kortingscode toepassen).
//  - FormErrors: geef de fout van de API door (het hele Error-object, met e.field). Hoort de fout bij een veld in dit
//    formulier (field="shipping_address.postcode"), dan staat de melding bij dat veld en gaat de focus erheen; Err laat
//    hem dan weg. Een fout zonder bekend veld staat zoals altijd in Err.

import React, { createContext, cloneElement, isValidElement, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';

const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)';
const RED = '#991b1b';
const nameStyle = { display: 'block', fontSize: 13, fontWeight: 600, color: INK, padding: '0 0 6px' };
const errStyle = { display: 'block', fontSize: 13, color: RED, marginTop: 4 };

const FormCtx = createContext(null);

/** Tekst van een fout: een Error-object, { text } of gewoon tekst. */
export const errText = (e) => (e == null || e === '' ? null : typeof e === 'object' ? e.message || e.text || null : String(e));

export function FormErrors({ error = null, children }) {
  const fields = useRef(new Map()); // veldnaam van de API → id van het invoerveld
  const key = error && typeof error === 'object' && error.field ? String(error.field) : null;
  const hit = key != null && fields.current.has(key) ? key : null;
  useEffect(() => { if (hit) document.getElementById(fields.current.get(hit))?.focus?.(); }, [error]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo(() => ({ error, hit, text: errText(error), fields: fields.current }), [error, hit]);
  return <FormCtx.Provider value={value}>{children}</FormCtx.Provider>;
}

/** Meldt een veld aan bij het formulier; geeft de foutmelding als die bij dit veld hoort. field: naam of lijst namen. */
export function useFieldError(field, id) {
  const form = useContext(FormCtx);
  const names = field == null ? '' : [].concat(field).join('|');
  const map = form?.fields;
  useLayoutEffect(() => {
    if (!map || !names) return undefined;
    const list = names.split('|');
    list.forEach((n) => map.set(n, id));
    return () => list.forEach((n) => { if (map.get(n) === id) map.delete(n); });
  }, [map, names, id]);
  return form?.hit && names.split('|').includes(form.hit) ? form.text : null;
}

/** Algemene foutmelding. In een FormErrors blijft hij weg als dezelfde fout al bij een veld staat. */
export function Err({ text }) {
  const form = useContext(FormCtx);
  const t = errText(text);
  if (!t || (form?.hit && form.error === text)) return null;
  return <div role="alert" style={{ background: '#fef2f2', color: RED, border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{t}</div>;
}

/** Veld met zichtbare naam. error: eigen foutmelding (wordt voorgelezen); anders die van FormErrors bij `field`. */
export function Field({ name, hint = null, field = null, error = null, after = null, style = null, children }) {
  const auto = useId();
  const control = isValidElement(children) && ['input', 'select', 'textarea'].includes(children.type) ? children : null;
  const id = control?.props.id || auto;
  const fromForm = useFieldError(field, id);
  const err = error || fromForm;
  const hintEl = hint ? <span id={`${id}-hint`} style={{ display: 'block', fontSize: 12, color: SUB, marginTop: 4 }}>{hint}</span> : null;
  const errEl = err ? <span id={`${id}-err`} role={error ? 'alert' : undefined} style={errStyle}>{err}</span> : null;
  const box = { display: 'block', marginBottom: 12, ...style };
  if (!control) return <label style={box}><span style={nameStyle}>{name}</span>{children}{hintEl}{errEl}</label>;
  const el = cloneElement(control, {
    id,
    'aria-describedby': [control.props['aria-describedby'], hint && `${id}-hint`, err && `${id}-err`].filter(Boolean).join(' ') || undefined,
    'aria-invalid': err ? 'true' : undefined,
  });
  return (
    <div style={box}>
      <label htmlFor={id} style={nameStyle}>{name}</label>
      {after ? <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>{el}{after}</div> : el}
      {hintEl}{errEl}
    </div>
  );
}

/** Vinkje met tekst ernaast en de foutmelding eronder. children: de tekst. */
export function Check({ field = null, checked, onChange, required = false, style = null, children }) {
  const id = useId();
  const err = useFieldError(field, id);
  return (
    <div style={{ marginBottom: 8, ...style }}>
      <label style={{ display: 'flex', gap: 8, fontSize: 14 }}>
        <input id={id} type="checkbox" checked={checked} onChange={onChange} required={required} aria-invalid={err ? 'true' : undefined} aria-describedby={err ? `${id}-err` : undefined} />
        <span>{children}</span>
      </label>
      {err && <span id={`${id}-err`} style={errStyle}>{err}</span>}
    </div>
  );
}
