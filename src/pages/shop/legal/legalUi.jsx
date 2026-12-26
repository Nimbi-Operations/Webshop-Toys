// Gedeelde opmaak van de wettelijke pagina's (herroepen, melden, sortering, toegankelijkheid): dezelfde
// huisstijlvariabelen als ShopPage.jsx en het retourportaal. Field koppelt naam, hulptekst en foutmelding aan het
// veld (label for, aria-describedby, aria-invalid), zodat schermlezers de fout bij het veld voorlezen.

import React from 'react';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker

export const INK = 'var(--shop-text, #111)';
export const SUB = 'var(--shop-muted, #6b7280)';
export const LINE = 'var(--shop-border, #e5e7eb)';
export const BG = 'var(--shop-surface, #fafafa)';
export const OK = '#166534';
export const btn = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
export const ghost = { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, borderRadius: 'var(--shop-radius, 0)', padding: '9px 14px', fontSize: 14, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' };
export const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 15, background: 'var(--shop-bg, #fff)', color: INK };
export const labelStyle = { display: 'block', fontSize: 13, fontWeight: 600, color: INK, margin: '0 0 6px' };
export const card = { border: `1px solid ${LINE}`, padding: 16, marginBottom: 16, background: 'var(--shop-bg, #fff)' };
export const page = { maxWidth: 760, margin: '0 auto' };
export const linkBtn = { background: 'none', border: 0, padding: 0, color: INK, textDecoration: 'underline', cursor: 'pointer', fontSize: 'inherit', fontFamily: 'inherit' };

export function Err({ text, id }) {
  return text ? <div id={id} role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{text}</div> : null;
}
export function Note({ children, tone = 'info' }) {
  const c = tone === 'ok' ? { background: '#f0fdf4', color: OK, border: '1px solid #bbf7d0' } : tone === 'warn' ? { background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' } : { background: BG, color: INK, border: `1px solid ${LINE}` };
  return <div role="status" style={{ ...c, padding: '10px 12px', margin: '10px 0', fontSize: 14, lineHeight: 1.5 }}>{children}</div>;
}

/** Veld met naam, optionele hulptekst en foutmelding die aan het invoerveld gekoppeld zijn. */
export function Field({ id, name, hint = null, error = null, children }) {
  const hintId = hint ? `${id}-hint` : null;
  const errId = error ? `${id}-err` : null;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  const child = React.Children.only(children);
  return (
    <div style={{ marginBottom: 14 }}>
      <label htmlFor={id} style={labelStyle}>{name}</label>
      {React.cloneElement(child, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? 'true' : undefined })}
      {hint && <div id={hintId} style={{ fontSize: 12, color: SUB, marginTop: 4 }}>{hint}</div>}
      {error && <div id={errId} role="alert" style={{ fontSize: 13, color: '#991b1b', marginTop: 4 }}>{error}</div>}
    </div>
  );
}

/** Fout van de API: bij een veld (e.field) onder dat veld, anders bovenaan. */
export function splitError(e) {
  if (!e) return { field: null, text: null };
  return { field: e.field || null, text: e.message || null };
}

export const dateTime = (v) => (v ? new Date(v).toLocaleString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
export const day = (v) => (v ? new Date(v).toLocaleDateString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '');
