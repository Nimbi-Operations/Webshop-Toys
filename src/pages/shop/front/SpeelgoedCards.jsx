// Productkaarten in de stijl Speelgoed en baby (layout.card_style = 'speelgoed'): een polaroid. Witte lijst om de
// foto met een brede rand onder, licht gekanteld (om en om een andere kant, rechtgezet bij aanwijzen), de leeftijd als
// stukje plakband over de bovenrand (uit de filterbare kenmerken van de kaart, card.attrs), daaronder merk, naam en
// prijs. Eén label op de foto (aanbieding gaat voor nieuw). Zelfde rooster als de gewone kaarten (--shop-grid), zodat
// de productrij (StoreSections, .shop-carousel-track) er ook mee werkt. Opmaak: front/speelgoedCss.js.

import React, { useContext } from 'react';
import { tNL } from '../../../i18n/tNL';
import { MiniRating } from '../ShopWidgets';
import { ShopLook, cardBadges, stockState, productImg } from './proKit';
import { productPath } from '../productPath';
import { productAlt } from '../legal/a11y';
import { ageValue, parseAge, tintAt, sized } from './speelgoedKit';

// Kanteling per positie in graden: nooit twee keer dezelfde kant naast elkaar.
const TILT = [-1.6, 1.1, -0.7, 1.5, -1.2, 0.8];
export const tiltAt = (i) => TILT[((Number(i) || 0) % TILT.length + TILT.length) % TILT.length];

/** Tint van een leeftijdslabel: jonger is lichter beuken, ouder warmer (zelfde volgorde als de leeftijdsblokken). */
export function ageTint(value) {
  const a = parseAge(value);
  if (!a) return tintAt(0);
  const steps = [1, 3, 5, 8];
  const i = steps.findIndex((s) => a.from < s);
  return tintAt(i < 0 ? steps.length : i);
}

function SpeelgoedCard({ p, i, go, onPick, root, money }) {
  const img = productImg(p.image);
  // Eén label op de foto: aanbieding gaat voor nieuw (een nieuwe winkel is anders overal "Nieuw").
  const badges = cardBadges(p).filter((b) => b.kind !== 'bestseller').sort((a, b) => (b.kind === 'sale') - (a.kind === 'sale')).slice(0, 1);
  const age = ageValue(p.attrs);
  const out = stockState(p) === 'out';
  const to = productPath(p);
  const sale = !!(p.list_price && Number(p.list_price) > Number(p.price || 0));
  return (
    <a href={`${root}${to}`} className="shop-sg-card" data-out={out ? '1' : '0'} style={{ '--tilt': `${tiltAt(i)}deg` }}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); if (onPick) onPick(p, i); go(to); }}>
      {age && <span className="shop-sg-age" style={{ background: ageTint(age) }}>{age}</span>}
      <div className="shop-sg-card-media">
        {img && <img {...sized(img, '(max-width:640px) 46vw, 300px', 640, 480)} alt={productAlt(p)} loading="lazy" width="400" height="400" />}
        {badges.length > 0 && (
          <div className="shop-sg-card-tags">
            {badges.map((b) => <span key={b.kind} className="shop-sg-tag" data-kind={b.kind}>{b.label}</span>)}
          </div>
        )}
      </div>
      <div className="shop-sg-card-body">
        {p.brand && <span className="shop-sg-card-brand">{p.brand}</span>}
        <span className="shop-sg-card-title">{p.title}</span>
        <MiniRating rating={p.rating} />
        <span className={`shop-sg-card-price${sale ? ' shop-sg-price--sale' : ''}`}>
          {Number(p.price_max) > Number(p.price) + 0.004 && !sale && <span className="shop-sg-from">{tNL("vanaf")} </span>}
          <span>{money(p.price)}</span>
          {sale && <s className="shop-sg-old"><span className="shop-sr-only">{tNL("Oude prijs")} </span>{money(p.list_price)}</s>}
        </span>
        {out && <span className="shop-sg-card-stock">{tNL("Uitverkocht")}</span>}
      </div>
    </a>
  );
}

/** Rooster met speelgoedkaarten (zelfde props als ProductGrid in ShopPage). */
export function SpeelgoedGrid({ items, go, onPick = null }) {
  const { root = '', money } = useContext(ShopLook);
  return (
    <div className="shop-sg-grid">
      {(items || []).map((p, i) => <SpeelgoedCard key={p.ref} p={p} i={i} go={go} onPick={onPick} root={root} money={money} />)}
    </div>
  );
}
