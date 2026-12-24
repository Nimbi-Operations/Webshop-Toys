// Kleurkeuze op de productpagina (gewoon en High-end): één knop per kleur van het model, met een fotootje van
// die kleur (anders een kleurbolletje) en de naam. De keuze zelf (welke maten, foto's en prijs erbij horen)
// staat in colorways.js; Product in ShopPage houdt de gekozen kleur bij. Twee kleuren met dezelfde naam (bruin en
// "bruin 2") zie je aan het fotootje; een klein bolletje op de foto toont de kleur (zoals de eerdere ColorwayPicker).
// Wisselen van kleur houdt de gekozen maat vast als die in de nieuwe kleur te bestellen is (colorways.switchColorway).

import React from 'react';
import { tNL } from '../../../i18n/tNL';
import { productImg, thumbImg } from './proKit';

const LINE = 'var(--shop-border, #e5e7eb)'; const INK = 'var(--shop-text, #111)';

/**
 * colorways: [{ key, color, label, image, in_stock }] (al gefilterd: minstens twee), value: gekozen key,
 * onPick(key), dotOf(naam) → CSS-kleur of null, pro: opmaak High-end (klassen uit proCss.js).
 */
export function ColorwayChoice({ colorways, value, onPick, dotOf = () => null, pro = false, labelStyle = null }) {
  if (!Array.isArray(colorways) || colorways.length < 2) return null;
  const cur = colorways.find((c) => c.key === value) || null;
  const nameOf = (c) => String(c.label || c.color || '').trim() || tNL("Standaard");
  return (
    <div className={pro ? 'shop-pro-colorblock' : undefined} style={pro ? undefined : { marginBottom: 16 }}>
      <div className={pro ? 'shop-pro-label' : undefined} style={pro ? undefined : (labelStyle || undefined)}>
        <span>{tNL("Kleur")}{cur ? <span className={pro ? 'shop-pro-colorway-current' : undefined} style={pro ? undefined : { fontWeight: 400 }}>: {nameOf(cur)}</span> : null}</span>
      </div>
      <div role="group" aria-label={tNL("Kleur")} className={pro ? 'shop-pro-colorways' : undefined} style={pro ? undefined : { display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {colorways.map((c) => {
          const name = nameOf(c);
          const on = c.key === value;
          const out = c.in_stock === false;
          const img = productImg(c.image);
          const dot = dotOf(c.color || c.label);
          return (
            <button key={c.key} type="button" aria-pressed={on} aria-label={out ? `${name} · ${tNL("Uitverkocht")}` : name} title={name}
              data-colorway={c.key} data-out={out ? '1' : '0'} className={pro ? 'shop-pro-colorway' : undefined} onClick={() => onPick(c.key)}
              style={pro ? undefined : { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 72, padding: 4, background: 'var(--shop-bg, #fff)', color: INK,
                border: `${on ? 2 : 1}px solid ${on ? INK : LINE}`, borderRadius: 'var(--shop-radius, 0)', cursor: 'pointer', font: 'inherit' }}>
              {img
                ? <span style={{ position: 'relative', display: 'block', width: pro ? '100%' : 62, ...(out && !pro ? { opacity: 0.55 } : {}) }}>
                  <img loading="lazy" decoding="async" width={pro ? 68 : 62} height={pro ? 85 : 76} alt=""
                    style={pro ? undefined : { width: 62, height: 76, objectFit: 'contain', display: 'block' }} {...thumbImg(img, pro ? 68 : 62)} />
                  {dot && <span aria-hidden="true" data-colorway-dot="1" style={{ position: 'absolute', right: 4, bottom: 4, width: 12, height: 12, borderRadius: 999, background: dot, border: '1px solid rgba(0,0,0,.2)' }} />}
                </span>
                : <span aria-hidden="true" className={pro ? 'shop-pro-colorway-dot' : undefined}
                  style={pro ? { background: dot || 'var(--shop-surface)' } : { width: 28, height: 28, margin: '8px 0', borderRadius: 999, background: dot || '#f3f4f6', border: '1px solid #d1d5db', opacity: out ? 0.55 : 1 }} />}
              <span className={pro ? 'shop-pro-colorway-name' : undefined} style={pro ? undefined : { fontSize: 12, lineHeight: 1.2, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ColorwayChoice;
