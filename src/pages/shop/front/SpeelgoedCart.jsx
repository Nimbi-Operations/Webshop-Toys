// Mandje als lade in de stijl Speelgoed en baby (layout.header = 'speelgoed'). De lade schuift van rechts in (op de
// telefoon over de volle breedte) met de artikelen, het aantal, de cadeauverpakking en de tekst op het kaartje (als de
// winkel die aanbiedt: Afrekenen-plus, checkout-plus/config gift) en de knoppen naar afrekenen en de winkelwagen.
// De cadeaukeuze gaat via cartGift mee naar het afrekenen. Op de telefoon staat het mandje als ronde knop rechtsonder.
// Openen kan van overal met openMandje() (de kop); na "In winkelwagen" op de productpagina opent hij vanzelf.

import React, { useContext, useEffect, useId, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ProIcon } from './ProIcons';
import { usePlusConfig, shopSlug } from '../checkout/ui';
import { readCartGift, saveCartGift } from './cartGift';
import { productImg, ShopLook } from './proKit';
import { announcementActive } from './themeKit';
import { sized } from './speelgoedKit';

const EVENT = 'nimbi:sg-mandje';
/**
 * Lade openen; geeft false als er geen lade op de pagina staat (dan naar de winkelwagen).
 * { adding: true }: de productpagina voegt net iets toe (de lade opent meteen en toont dat het bezig is);
 * { done: true }: het toevoegen is klaar (kwam er niets bij, dan gaat de lade dicht en staat de melding bij het product).
 */
export function openMandje(extra = {}) {
  if (typeof window === 'undefined') return false;
  const e = new CustomEvent(EVENT, { detail: { ...extra, handled: false } });
  window.dispatchEvent(e);
  return e.detail.handled === true;
}

// Foto's bij de regels: de winkelwagen geeft geen beeld mee, dus één keer per product ophalen en onthouden.
const photos = new Map();
function useLinePhotos(api, refs, enabled) {
  const [, setTick] = useState(0);
  const key = refs.join('|');
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const missing = refs.filter((r) => !photos.has(r)).slice(0, 8);
    missing.forEach((r) => photos.set(r, null));
    Promise.all(missing.map((r) => api(`/products/${encodeURIComponent(r)}`).then((d) => photos.set(r, productImg(d.images?.[0]) || null)).catch(() => {})))
      .then(() => { if (alive && missing.length) setTick((t) => t + 1); });
    return () => { alive = false; };
  }, [api, key, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return (ref) => photos.get(ref) || null;
}

const asLine = (l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) });

/**
 * Lade en ronde mandjeknop. cart/update: de winkelwagen uit ShopPage; path: huidige pagina (op de winkelwagen en bij
 * het afrekenen geen knop en geen lade). De aankondiging van de winkel (deze stijl heeft geen balk) staat onder in de lade.
 */
export function SpeelgoedCart({ api, cart, update, go, root = '', path = '/' }) {
  const { money = (n) => String(n), theme } = useContext(ShopLook);
  const note = announcementActive(theme?.announcement) ? theme.announcement.text : null;
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(null);
  const [adding, setAdding] = useState(false);
  const countNow = useRef(cart?.item_count || 0);
  const countAtAdd = useRef(null);
  const slug = shopSlug();
  const plus = usePlusConfig(api, slug) || {};
  const [gift, setGift] = useState(() => readCartGift(slug) || { wrap: false, message: '' });
  const id = useId();
  const panel = useRef(null);
  const opener = useRef(null);
  const hidden = path === '/winkelwagen' || path === '/afrekenen' || path === '/bedankt';
  useEffect(() => {
    const on = (e) => {
      const d = e.detail || {};
      d.handled = !hidden;
      if (hidden) return;
      if (d.done) {
        // Even wachten tot het nieuwe aantal binnen is; kwam er niets bij, dan lade dicht (de melding staat bij het product).
        setTimeout(() => { if (countAtAdd.current != null && countNow.current <= countAtAdd.current) setOpen(false); countAtAdd.current = null; setAdding(false); }, 400);
        return;
      }
      if (d.adding) { countAtAdd.current = countNow.current; setAdding(true); }
      opener.current = document.activeElement; setOpen(true);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [hidden]);
  useEffect(() => { if (hidden) setOpen(false); }, [hidden]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = prev; opener.current?.focus?.(); };
  }, [open]);
  // Het aantal bijhouden: stijgt het tijdens het toevoegen, dan is het artikel binnen.
  useEffect(() => {
    countNow.current = cart?.item_count || 0;
    if (countAtAdd.current != null && countNow.current > countAtAdd.current) { countAtAdd.current = null; setAdding(false); }
  }, [cart?.item_count]);
  const lines = (cart?.quote?.parts || []).flatMap((p) => p.lines).filter((l) => !l.free_gift && !l.extra);
  const photo = useLinePhotos(api, [...new Set(lines.map((l) => l.ref))], open);
  const count = cart?.item_count || 0;
  if (hidden) return null;
  const setLines = (fn) => { setErr(null); update({ lines: fn(lines.map(asLine)) }).catch((e) => setErr(e.message)); };
  const pick = (next) => { setGift(next); saveCartGift(slug, next); };
  const offer = plus.gift || {};
  const max = Number(offer.message_max) || 200;
  const to = (p) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); setOpen(false); go(p); };
  return (
    <>
      <a href={`${root}/winkelwagen`} className="shop-sg-fab" aria-label={tNLt`Mandje, ${count} artikelen`}
        onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); opener.current = e.currentTarget; setOpen(true); }}>
        <ProIcon name="bag" size={24} stroke={1.9} />
        {count > 0 && <span className="shop-sg-teller" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
      </a>
      {open && <div className="shop-sg-lade-achter" onClick={() => setOpen(false)} aria-hidden="true" />}
      {open && (
        <div className="shop-sg-lade" role="dialog" aria-modal="true" aria-labelledby={`${id}-h`} ref={panel} tabIndex={-1}>
          <div className="shop-sg-lade-kop">
            <h2 id={`${id}-h`}>{tNL("Je mandje")}{count > 0 && <small>{count === 1 ? tNL("1 artikel") : tNLt`${count} artikelen`}</small>}</h2>
            <button type="button" className="shop-sg-rond" onClick={() => setOpen(false)} aria-label={tNL("Mandje sluiten")}><ProIcon name="close" size={20} /></button>
          </div>
          {adding && <p className="shop-sg-lade-bezig" role="status">{tNL("Bezig met toevoegen")}</p>}
          {lines.length === 0 ? (adding ? null : (
            <div className="shop-sg-lade-leeg">
              <p>{tNL("Je mandje is nog leeg.")}</p>
              <button type="button" className="shop-sg-add" onClick={() => setOpen(false)}>{tNL("Verder winkelen")}</button>
            </div>
          )) : (
            <>
              <ul className="shop-sg-lade-regels">
                {lines.map((l, i) => (
                  <li key={`${l.sku_ref}-${i}`}>
                    <span className="shop-sg-lade-foto">{photo(l.ref) && <img {...sized(photo(l.ref), '64px', 320, 160)} alt="" width="64" height="64" />}</span>
                    <div className="shop-sg-lade-tekst">
                      <b>{l.title}</b>
                      {(l.size || l.color) && <small>{[l.size, l.color].filter(Boolean).join(', ')}</small>}
                      <div className="shop-sg-aantal" role="group" aria-label={tNLt`Aantal van ${l.title}`}>
                        <button type="button" aria-label={tNL("Eén minder")} disabled={l.quantity <= 1}
                          onClick={() => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, x.quantity - 1) } : x)))}>-</button>
                        <span aria-live="polite">{l.quantity}</span>
                        <button type="button" aria-label={tNL("Eén meer")} disabled={l.quantity >= 20}
                          onClick={() => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, quantity: Math.min(20, x.quantity + 1) } : x)))}>+</button>
                      </div>
                    </div>
                    <div className="shop-sg-lade-prijs">
                      <span>{money(l.total)}</span>
                      <button type="button" className="shop-sg-lade-weg" aria-label={tNLt`${l.title} uit je mandje halen`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                        <ProIcon name="trash" size={18} /></button>
                    </div>
                  </li>
                ))}
              </ul>
              {(offer.wrap || offer.message) && (
                <fieldset className="shop-sg-cadeau">
                  <legend><ProIcon name="gift" size={18} />{tNL("Is het een cadeau?")}</legend>
                  {offer.wrap && (
                    <label className="shop-sg-cadeau-optie">
                      <input type="checkbox" checked={gift.wrap} onChange={(e) => pick({ ...gift, wrap: e.target.checked })} />
                      <span>{offer.wrap_label || tNL("Cadeauverpakking")}{Number(offer.wrap_price) > 0 && <small>{tNLt`plus ${money(offer.wrap_price)}`}</small>}</span>
                    </label>
                  )}
                  {offer.message && (
                    <label className="shop-sg-kaartje">
                      <span>{tNL("Tekst op het kaartje")}</span>
                      <textarea rows={3} maxLength={max} value={gift.message} onChange={(e) => pick({ ...gift, message: e.target.value })} />
                      <small>{tNLt`${gift.message.length} van ${max} tekens. We sturen het mee met de bestelling.`}</small>
                    </label>
                  )}
                </fieldset>
              )}
              <div className="shop-sg-lade-voet">
                <p className="shop-sg-lade-totaal"><span>{tNL("Subtotaal")}</span><b>{money(cart.quote.subtotal)}</b></p>
                {cart.quote.discount > 0 && <p className="shop-sg-lade-totaal"><span>{tNL("Korting")}</span><span>-{money(cart.quote.discount)}</span></p>}
                <p className="shop-sg-muted shop-sg-lade-klein">{tNL("Verzendkosten en de cadeauverpakking zie je bij het afrekenen.")}</p>
                {note && <p className="shop-sg-lade-klein">{note}</p>}
                {err && <p role="alert" className="shop-sg-lade-fout">{err}</p>}
                <a href={`${root}/afrekenen`} className="shop-sg-add" onClick={to('/afrekenen')}>{tNL("Afrekenen")}</a>
                <a href={`${root}/winkelwagen`} className="shop-sg-ghost" onClick={to('/winkelwagen')}>{tNL("Naar de winkelwagen")}</a>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
