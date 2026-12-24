// Productkaarten in de stijl High-end (layout.card_style = 'pro'): afgeronde kaart, label (Sale/Nieuw/Bestseller),
// merk in kapitalen, naam, kenmerken (kleuren, maten), grote prijs met oude prijs, ronde pijlknop en voorraadstip.
// Bij aanwijzen de tweede foto als de kaart die heeft. Zelfde rooster als de gewone kaarten (--shop-grid), zodat
// de productrij (StoreSections, .shop-carousel-track) er ook mee werkt. Opmaak: front/proCss.js.

import React, { useContext } from 'react';
import { tNL } from '../../../i18n/tNL';
import { MiniRating } from '../ShopWidgets';
import { ShopLook, cardBadges, cardChips, stockState, stockLabel, secondImage, productImg } from './proKit';
import { ProIcon } from './ProIcons';
import { productPath } from '../productPath';
import { productAlt } from '../legal/a11y';

function ProCard({ p, i, go, onPick, root, money }) {
  const img = productImg(p.image);
  const img2 = secondImage(p);
  const badges = cardBadges(p);
  const chips = cardChips(p);
  const st = stockState(p);
  const to = productPath(p);
  const sale = !!(p.list_price && Number(p.list_price) > Number(p.price || 0));
  return (
    <a href={`${root}${to}`} className="shop-pro-card" data-pro-card="1"
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); if (onPick) onPick(p, i); go(to); }}>
      <div className="shop-pro-card-media">
        {img && <img className="shop-pro-card-img1" src={img} alt={productAlt(p)} loading="lazy" />}
        {img2 && <img className="shop-pro-card-img2" src={img2} alt="" loading="lazy" />}
        {badges.length > 0 && (
          <div className="shop-pro-card-badges">
            {badges.map((b) => <span key={b.kind} className={`shop-pro-pill${b.kind === 'sale' ? ' shop-pro-pill--sale' : b.kind === 'new' ? ' shop-pro-pill--light' : ''}`}>{b.label}</span>)}
          </div>
        )}
      </div>
      <div className="shop-pro-card-body">
        {p.brand && <span className="shop-pro-card-brand">{p.brand}</span>}
        <div className="shop-pro-card-title">{p.title}</div>
        {chips.length > 0 && (
          <div className="shop-pro-chips">
            {chips.map((c) => (
              <span key={c.key} className="shop-pro-chip">
                {c.dots?.length > 0 && <span className="shop-pro-dots" aria-hidden="true">{c.dots.map((d, k) => <i key={k} style={{ background: d }} />)}</span>}
                {c.label}
              </span>
            ))}
          </div>
        )}
        <MiniRating rating={p.rating} />
        <div className="shop-pro-card-foot">
          <div style={{ minWidth: 0 }}>
            {/* Prijs en oude prijs altijd op één regel (nooit midden in een bedrag afbreken); op een smalle kaart
                valt "vanaf" weg als er ook een oude prijs staat en wordt de oude prijs kleiner (proCss.js). */}
            <div className={`shop-pro-card-price${sale ? ' shop-pro-price--sale' : ''}`}>
              {Number(p.price_max) > Number(p.price) + 0.004 && <span className={`shop-pro-from${sale ? ' shop-pro-from--sale' : ''}`}>{tNL("vanaf")}</span>}
              <span className="shop-pro-amount">{money(p.price)}</span>
              {sale && <s className="shop-pro-old"><span className="shop-sr-only">{tNL("Oude prijs")} </span>{money(p.list_price)}</s>}
            </div>
            <span className="shop-pro-stock" style={{ marginTop: 8 }}><span className="shop-pro-dot" data-state={st} />{stockLabel(st)}</span>
          </div>
          <span className="shop-pro-card-arrow" aria-hidden="true"><ProIcon name="arrow" size={16} /></span>
        </div>
      </div>
    </a>
  );
}

/** Rooster met pro-kaarten (zelfde props als ProductGrid in ShopPage). */
export function ProProductGrid({ items, go, onPick = null }) {
  const { root = '', money } = useContext(ShopLook);
  return (
    <div className="shop-pro-grid">
      {(items || []).map((p, i) => <ProCard key={p.ref} p={p} i={i} go={go} onPick={onPick} root={root} money={money} />)}
    </div>
  );
}
