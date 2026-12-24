// Winkelstijlen per branche, elk in een eigen bestand: een winkel haalt alleen de stijl op die zijn thema gebruikt.
// Op een trage telefoon scheelt dat ruim een seconde tot de eerste foto. De stijl High-end (Pro*) en de basis zitten
// in het hoofdbestand, omdat andere stijlen er onderdelen van gebruiken.
import React, { useEffect, useState } from 'react';

const LADERS = {
  speelgoed: () => import('./stijlSpeelgoed'),
};
export const STIJLEN = Object.keys(LADERS);
const ONDERDELEN = ['header', 'card_style', 'product_page', 'category_header', 'footer'];
const geladen = {};
const bezig = {};

/** Gebruikt deze layout iets van de stijl? */
export const gebruiktStijl = (layout, key) => ONDERDELEN.some((k) => layout?.[k] === key);
/** Stijl van een sectiesoort met een eigen voorvoegsel, of null. */
export const stijlVanSectie = (type) => { const k = String(type || '').split('_'); return k.length > 1 && LADERS[k[0]] ? k[0] : null; };
/** Alle stijlen die een thema nodig heeft: uit de layout en uit de secties van de homepage. */
export function stijlenVan(theme) {
  const uit = new Set(STIJLEN.filter((k) => gebruiktStijl(theme?.layout, k)));
  for (const s of theme?.home?.sections || []) { const k = s?.enabled !== false && stijlVanSectie(s?.type); if (k) uit.add(k); }
  return [...uit];
}

export function laadStijl(key) {
  if (geladen[key] || !LADERS[key]) return Promise.resolve(geladen[key] || null);
  if (!bezig[key]) {
    bezig[key] = LADERS[key]().catch(() => LADERS[key]()).then( // een keer opnieuw: korte hapering op een mobiel netwerk
      (m) => { geladen[key] = m; return m; },
      (e) => { delete bezig[key]; throw e; },
    );
  }
  return bezig[key];
}
export const laadStijlen = (keys) => Promise.all(keys.map(laadStijl));
/** De geladen stijl, of null zolang hij er nog niet is. */
export const stijl = (key) => geladen[key] || null;

/** true zodra alle stijlen geladen zijn. Een laadfout gaat naar de ErrorBoundary (die laadt na een nieuwe versie opnieuw). */
export function useStijlen(keys) {
  const [, teken] = useState(0);
  const [fout, setFout] = useState(null);
  const sleutel = keys.join(',');
  const klaar = keys.every((k) => geladen[k]);
  useEffect(() => {
    if (klaar) return undefined;
    let leeft = true;
    laadStijlen(sleutel.split(',')).then(() => { if (leeft) teken((n) => n + 1); }, (e) => { if (leeft) setFout(e); });
    return () => { leeft = false; };
  }, [sleutel, klaar]);
  if (fout && !klaar) throw fout;
  return klaar;
}

/** Onderdeel uit een stijl. De winkel wacht op de stijl voordat hij tekent; elders verschijnt het zodra de stijl er is. */
export function uitStijl(key, naam) {
  function UitStijl(props) {
    return useStijlen([key]) ? React.createElement(geladen[key][naam], props) : null;
  }
  UitStijl.displayName = naam;
  return UitStijl;
}

/** Sectie uit een stijl die het thema zelf niet gebruikt, bijvoorbeeld op een landingspagina. */
export function StijlSectie({ stijl: key, children }) {
  return useStijlen([key]) ? children(geladen[key]) : null;
}
