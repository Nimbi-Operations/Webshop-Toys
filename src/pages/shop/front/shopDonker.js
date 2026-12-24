// Donkere modus voor de webshop: een knopje in de footer naast taal en valuta.
//
// Zelfde aanpak als het donker thema van de app (utils/donkerThema): de winkel
// heeft honderden vaste kleuren naast de themavariabelen, dus we keren de pagina
// als geheel om (filter op <html>; dat maakt geen nieuw anker voor
// position:fixed). Beeld (foto's, video, achtergrondfoto's) draait terug en
// blijft dus echt; het logo draait juist mee (donkere letters worden licht).
// Grote donkere vlakken (aankondigingsbalk, donkere nieuwsbrief, categoriekop)
// blijven donker via de scanner uit donkerThema (data-nd-donker).
// Eén stand per apparaat (localStorage); standaard uit = de winkel zoals altijd.

import { useEffect, useSyncExternalStore } from 'react';
import { lsGet, lsSet } from '../../../utils/safeStorage';
import { startDonkerVlakken } from '../../../utils/donkerThema';

const KEY = 'nimbi.shop.donker';
const EVENT = 'nimbi:shop-donker';
export const SHOP_DONKER_KLASSE = 'shop-donker';

export function isShopDonker() {
  return lsGet(KEY) === '1';
}

export function zetShopDonker(aan) {
  lsSet(KEY, aan ? '1' : '0');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

function abonneer(fn) {
  const opOpslag = (e) => { if (!e.key || e.key === KEY) fn(); };
  window.addEventListener(EVENT, fn);
  window.addEventListener('storage', opOpslag);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener('storage', opOpslag);
  };
}

/** Herrendert bij elke wissel (ook vanuit een ander tabblad). */
export function useShopDonker() {
  return useSyncExternalStore(abonneer, isShopDonker, () => false);
}

/** Winkel-root (ShopPage): klasse op <html> en de vlakkenscanner zolang de winkel open is. */
export function useShopDonkerActief() {
  const aan = useShopDonker();
  useEffect(() => {
    if (!aan) return undefined;
    const root = document.documentElement;
    root.classList.add(SHOP_DONKER_KLASSE);
    const stop = startDonkerVlakken();
    return () => { root.classList.remove(SHOP_DONKER_KLASSE); stop(); };
  }, [aan]);
  return aan;
}

const ROOT = `html.${SHOP_DONKER_KLASSE}`;
const OM = 'invert(1) hue-rotate(180deg) brightness(.92)';
const TERUG = 'brightness(1.087) hue-rotate(180deg) invert(1)';
const BEELD = 'img,video,canvas,picture,iframe,[style*="background-image: url"]';

export const SHOP_DONKER_CSS = `
${ROOT}{filter:${OM};background:#fff}
${ROOT} :is(${BEELD}):not([data-shop-logo]):not(:is([data-nd-donker],picture) *){filter:invert(1) hue-rotate(180deg)}
${ROOT} [data-nd-donker$="r"]{position:relative}
${ROOT} [data-nd-donker^="a"]::after,${ROOT} [data-nd-donker^="b"]::before{content:"";position:absolute;inset:0;pointer-events:none;-webkit-backdrop-filter:${TERUG};backdrop-filter:${TERUG}}
`;
