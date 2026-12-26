// Toegankelijkheid van de storefront (European Accessibility Act, WCAG 2.1 AA): gedeelde hulpjes.
//  - A11Y_CSS: link "Naar de inhoud", zichtbare focus ook op tekstvakken en uitklappers, minder beweging als de
//    bezoeker dat vraagt, en een klasse voor tekst die alleen schermlezers lezen.
//  - useDialog: een venster (maattabel, nieuwsbrief, foto) houdt de focus vast (Tab blijft binnen), sluit met
//    Escape en zet de focus daarna terug waar hij was.
//  - productAlt: beschrijving van een productfoto = productnaam + kleur (kleur niet dubbel als die al in de naam staat).
//  - Tikdoelen en leesbaarheid: kleine links en knoppen (.shop-tap) zijn minstens 24px hoog, op een telefoon of
//    aanraakscherm 44px. Daar zijn keuzelijsten en velden 16px (anders zoomt iOS in) en 44px hoog, en labels minstens 12px.
// De focusrand voor links, knoppen en velden zelf zit in front/themeKit.js (themeCss).

import { useEffect, useRef } from 'react';

export const A11Y_CSS = [
  '.nimbi-shop .shop-skip{position:absolute;left:8px;top:-80px;z-index:1000;background:var(--shop-bg,#fff);color:var(--shop-text,#111);padding:10px 14px;border:2px solid currentColor;font-weight:600;text-decoration:none}',
  '.nimbi-shop .shop-skip:focus{top:8px}',
  '.nimbi-shop textarea:focus-visible,.nimbi-shop summary:focus-visible,.nimbi-shop [tabindex]:focus-visible{outline:2px solid var(--shop-accent,#111);outline-offset:2px}',
  '.nimbi-shop main:focus{outline:none}',
  '.nimbi-shop .shop-tap{display:inline-flex;align-items:center;min-height:24px;box-sizing:border-box}',
  '.nimbi-shop .shop-ann{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;min-height:36px;box-sizing:border-box}',
  '.nimbi-shop .shop-ann--x{min-height:44px}',
  '.nimbi-shop .shop-badge{font-size:11px}',
  '@media (pointer:coarse),(max-width:760px){.nimbi-shop .shop-tap,.nimbi-shop .shop-ann{min-height:44px}'
    + '.nimbi-shop select{font-size:16px!important;min-height:44px}.nimbi-shop .shop-badge{font-size:12px}'
    + '.nimbi-shop input[style*="font-size: 15px"],.nimbi-shop textarea[style*="font-size: 15px"]{font-size:16px!important}'
    + '.nimbi-shop .shop-foot a,.nimbi-shop .shop-foot button,.nimbi-shop .shop-link-arrow{display:inline-flex;align-items:center;min-height:44px}}',
  // Telefoon: het middendeel is altijd minstens een schermhoogte, zodat de voettekst niet in beeld staat en wegspringt als de inhoud binnenkomt.
  '@media (max-width:760px){.nimbi-shop #shop-main{min-height:100vh;box-sizing:border-box}}',
  // Kruimelpad van elk thema op een telefoon: een regel die je opzij veegt. Op meer regels versprong de hele pagina zodra het lettertype binnenkwam.
  '@media (max-width:760px){.nimbi-shop nav[class*="-crumbs"]{flex-wrap:nowrap;align-items:center;overflow-x:auto;white-space:nowrap;scrollbar-width:none;min-width:0;max-width:100%}.nimbi-shop nav[class*="-crumbs"]>*{flex:none}.nimbi-shop nav[class*="-crumbs"]::-webkit-scrollbar{display:none}}',
  '.nimbi-shop .shop-sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}',
  '@media (prefers-reduced-motion: reduce){.nimbi-shop *,.nimbi-shop *::before,.nimbi-shop *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}',
].join('\n');

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Elementen in een venster die de toetsenbordfocus kunnen krijgen (zichtbaar, niet verborgen). */
export function focusablesIn(node) {
  if (!node) return [];
  return [...node.querySelectorAll(FOCUSABLE)].filter((el) => el.getAttribute('aria-hidden') !== 'true' && !el.closest('[hidden]'));
}

/**
 * Venster met focus-trap en Escape. Gebruik: const ref = useDialog(open, close); <div role="dialog" ref={ref}>.
 * Bij openen: focus op het eerste bedienbare element (of het venster zelf); Tab en Shift+Tab blijven binnen het
 * venster; Escape roept close aan; bij sluiten gaat de focus terug naar waar hij was.
 */
export function useDialog(open, close) {
  const ref = useRef(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const node = ref.current;
    if (!node) return undefined;
    const before = typeof document !== 'undefined' ? document.activeElement : null;
    if (!node.contains(document.activeElement)) {
      const first = focusablesIn(node)[0];
      if (first) first.focus();
      else { if (!node.hasAttribute('tabindex')) node.setAttribute('tabindex', '-1'); node.focus(); }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current?.(); return; }
      if (e.key !== 'Tab') return;
      const list = focusablesIn(node);
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0]; const last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !node.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !node.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (before && typeof before.focus === 'function' && document.contains(before)) before.focus();
    };
  }, [open]);
  return ref;
}

/** Beschrijving van een productfoto: naam + kleur. colour: de gekozen kleur, of de enige kleur van een kaart. */
export function productAlt(p, colour = null) {
  const title = String(p?.title || '').trim();
  const c = String(colour ?? (Array.isArray(p?.colors) && p.colors.filter(Boolean).length === 1 ? p.colors.filter(Boolean)[0] : '') ?? '').trim();
  if (!c || title.toLowerCase().includes(c.toLowerCase())) return title;
  return title ? `${title}, ${c}` : c;
}
