// Cadeaukeuze uit het mandje (inpakken en de tekst op het kaartje) meenemen naar het afrekenen. Een stijl die dat al
// in het mandje vraagt (Speelgoed en baby, SpeelgoedCart) bewaart de keuze per winkel in de sessie; CheckoutPlus vult
// er zijn cadeauvelden mee. Alleen deze twee velden, alleen in deze browsersessie.

const KEY = (slug) => `nimbi-shop-gift:${slug || ''}`;

/** Bewaarde keuze { wrap, message } of null. */
export function readCartGift(slug) {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(KEY(slug)) || 'null');
    if (!v || typeof v !== 'object') return null;
    return { wrap: v.wrap === true, message: typeof v.message === 'string' ? v.message.slice(0, 500) : '' };
  } catch { return null; }
}

/** Keuze bewaren; niets gekozen = weghalen. */
export function saveCartGift(slug, gift) {
  try {
    const wrap = gift?.wrap === true;
    const message = String(gift?.message || '').slice(0, 500);
    if (!wrap && !message.trim()) window.sessionStorage.removeItem(KEY(slug));
    else window.sessionStorage.setItem(KEY(slug), JSON.stringify({ wrap, message }));
  } catch { /* geen opslag: dan vraagt het afrekenen het opnieuw */ }
}
