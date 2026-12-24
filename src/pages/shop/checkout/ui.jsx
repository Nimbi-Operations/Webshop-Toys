// Gedeelde stijl en hulpjes van de afrekenen-onderdelen (zelfde uitstraling als ShopPage.jsx), plus de
// publieke instellingen van "afrekenen extra" (één keer per winkel geladen).
import React, { useEffect, useState } from 'react';
import { applyAb } from '../service/abState';
import { SHOP_SLUG, BASE_PATH } from '../../../config.js';

export const INK = '#111'; export const SUB = '#6b7280'; export const LINE = '#e5e7eb'; export const BG = '#fafafa'; export const OK = '#166534'; export const RED = '#991b1b';
export const btn = { background: INK, color: '#fff', border: 0, padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
export const ghost = { background: '#fff', color: INK, border: `1px solid ${LINE}`, padding: '9px 14px', fontSize: 14, cursor: 'pointer' };
export const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 15, background: '#fff', color: INK };
export const label = { display: 'block', fontSize: 13, fontWeight: 600, color: INK, margin: '0 0 6px' };
export const linkBtn = { background: 'none', border: 0, padding: 0, color: INK, textDecoration: 'underline', cursor: 'pointer', fontSize: 14 };
export const eurText = (v) => (v == null ? '' : `€ ${Number(v).toFixed(2).replace('.', ',')}`);

export function Err({ text }) { return text ? <div role="alert" style={{ background: '#fef2f2', color: RED, border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{text}</div> : null; }
export function Field({ name, children, hint }) {
  return <label style={{ display: 'block', marginBottom: 12 }}><span style={label}>{name}</span>{children}{hint ? <span style={{ display: 'block', fontSize: 12, color: SUB, marginTop: 4 }}>{hint}</span> : null}</label>;
}

const cache = new Map();
/** Publieke instellingen van afrekenen extra (null tot geladen; bij een fout: alles uit). */
export function usePlusConfig(api, slug) {
  const [cfg, setCfg] = useState(() => cache.get(slug)?.value || null);
  useEffect(() => {
    let alive = true;
    if (!cache.has(slug)) cache.set(slug, { promise: api('/checkout-plus/config').catch(() => ({})) });
    const c = cache.get(slug);
    c.promise.then((v) => { c.value = v; if (alive) setCfg(v); });
    return () => { alive = false; };
  }, [api, slug]);
  return applyAb('checkout', cfg); // A/B-test op afrekenopties (service/abState.js)
}
// Slug van de winkel: ShopApp zet hem (setShopSlug); anders die uit de configuratie (src/config.js).
let currentSlug = '';
export const setShopSlug = (slug) => { currentSlug = slug || ''; };
export const shopSlug = () => currentSlug || SHOP_SLUG;
/** Basispad van de winkel (BASE_PATH, eventueel met de submap van een markt), afgeleid van de huidige pagina. */
export const shopRoot = (page) => { const p = window.location.pathname; const i = p.lastIndexOf(`/${page}`); return i >= 0 ? p.slice(0, i) : BASE_PATH; };

/** Regeleigenschappen (personalisatie) en pre-order onder een regel in winkelwagen of bestelling. */
export function LineProps({ line }) {
  const props = line?.properties_display || [];
  if (!props.length && !line?.preorder) return null;
  return (
    <div style={{ fontSize: 13, color: SUB, marginTop: 2 }}>
      {props.map((p) => <div key={p.label}>{p.label}: <span style={{ color: INK }}>{p.value}</span></div>)}
      {line.preorder && <div style={{ color: '#92400e' }}>{line.preorder.text}</div>}
    </div>
  );
}
