// Kleurvarianten op de productpagina: een product (model) met meerdere kleuren krijgt van de Storefront-API
// colorways [{ key, color, label, image, images, in_stock }] en per variant colorway = key. Pure hulpjes
// (geen React, geen API): welke kleur eerst, welke maten en foto's bij een kleur, en welke variant na het
// wisselen van kleur. Zonder colorways (of met één kleur) blijft alles zoals het was: alle varianten, alle foto's.

/** Kleuren van een product; [] als er minder dan twee zijn (dan geen kleurkeuze). */
export function colorwaysOf(p) {
  const list = Array.isArray(p?.colorways) ? p.colorways.filter((c) => c && c.key != null) : [];
  return list.length >= 2 ? list : [];
}

const has = (p, key) => colorwaysOf(p).some((c) => c.key === key);

/** Varianten bij een kleur; zonder kleurkeuze (of onbekende kleur) alle varianten. */
export function variantsFor(p, key) {
  const all = Array.isArray(p?.variants) ? p.variants : [];
  if (!colorwaysOf(p).length || key == null || !has(p, key)) return all;
  return all.filter((v) => v.colorway === key);
}

/** Kleur om mee te beginnen: die van de enige variant op voorraad, anders de eerste kleur op voorraad, anders de eerste. */
export function initialColorway(p) {
  const cws = colorwaysOf(p);
  if (!cws.length) return null;
  const inStock = (p.variants || []).filter((v) => v.in_stock);
  if (inStock.length === 1 && has(p, inStock[0].colorway)) return inStock[0].colorway;
  const withStock = cws.find((c) => (c.in_stock ?? (p.variants || []).some((v) => v.colorway === c.key && v.in_stock)));
  return (withStock || cws[0]).key;
}

/** Foto's bij een kleur (eigen lijst, anders de eigen hoofdfoto); zonder kleurkeuze alle foto's van het product. */
export function imagesFor(p, key) {
  const all = Array.isArray(p?.images) ? p.images : [];
  const cw = colorwaysOf(p).find((c) => c.key === key);
  if (!cw) return all;
  const own = (Array.isArray(cw.images) ? cw.images : []).filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u));
  if (own.length) return own;
  return typeof cw.image === 'string' && /^https?:\/\//i.test(cw.image) ? [cw.image] : all;
}

/**
 * Variant die bij het openen van een product al gekozen is: de enige maat op voorraad binnen de startkleur
 * (bij een product zonder kleurkeuze: binnen alle varianten). Zo hoeft de klant bij "One size" niets aan te klikken.
 */
export function firstVariant(p, key) {
  const ok = variantsFor(p, key).filter((v) => v && v.in_stock);
  return ok.length === 1 ? ok[0] : null;
}

/**
 * Variant na het wisselen van kleur: dezelfde maat in de nieuwe kleur als die te bestellen is (op voorraad, of
 * voorbestellen mag), anders de enige te bestellen variant van die kleur, anders geen (klant kiest zelf een maat).
 */
export function switchColorway(p, key, current, { preorder = false } = {}) {
  const list = variantsFor(p, key);
  const orderable = (v) => !!v && (v.in_stock || preorder);
  if (current && current.size != null && current.size !== '') {
    const same = list.find((v) => v.size === current.size);
    if (orderable(same)) return same;
  }
  const ok = list.filter(orderable);
  return ok.length === 1 ? ok[0] : null;
}

/**
 * Variant voor prijs en voorraad zolang er nog geen maat gekozen is: met kleurkeuze de goedkoopste van die
 * kleur (liefst op voorraad), zonder kleurkeuze de eerste variant (zoals voorheen).
 */
export function shownVariant(p, key) {
  const all = Array.isArray(p?.variants) ? p.variants : [];
  if (!colorwaysOf(p).length) return all[0] || null;
  const list = variantsFor(p, key);
  const price = (v) => (v?.price == null ? Infinity : Number(v.price));
  const pool = list.some((v) => v.in_stock) ? list.filter((v) => v.in_stock) : list;
  return pool.reduce((best, v) => (price(v) < price(best) ? v : best), pool[0] || null);
}
