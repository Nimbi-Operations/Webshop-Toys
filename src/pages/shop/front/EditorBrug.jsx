// Brug tussen de winkel en de visuele editor (Nimbi CMS > Webshop > Visuele editor, WebshopEditor.jsx).
// De editor toont de echte winkel in een iframe. Alleen daar, en alleen met een voorbeeldsleutel en een concept uit de
// editor zelf (useShopTheme: live), krijgen secties en vaste delen een merkteken en een kader om op te klikken.
// Voor bezoekers en in een gewoon voorbeeld verandert er niets: EditDeel geeft dan alleen zijn inhoud terug.
//
// Berichten (zelfde origin):
//   editor -> winkel  { type: 'nimbi-editor', aan, kies, gekozen, namen }   kies = klikken selecteert (anders gewoon bladeren)
//                     { type: 'nimbi-editor-ga', pad }                      andere pagina van de winkel tonen
//                     { type: 'nimbi-editor-toon', id }                     naar dit deel scrollen
//   winkel -> editor  { type: 'nimbi-shop-kies', id }                       er is op een deel geklikt
//                     { type: 'nimbi-shop-actie', id, actie }               knop op het kader: omhoog, omlaag, toevoegen
//                     { type: 'nimbi-shop-editor-klaar' }                   de brug luistert
//                     { type: 'nimbi-shop-pad', pad }                       de winkel toont nu deze pagina
// id = de id van een homepage-sectie, of een vast deel: @kop, @aankondiging, @footer.

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { tNL } from '../../../i18n/tNL';

const UIT = Object.freeze({ aan: false, kies: false, gekozen: null, namen: {} });
let stand = UIT;
const luisteraars = new Set();
const zet = (s) => { stand = s; luisteraars.forEach((f) => f()); };
const abonneer = (f) => { luisteraars.add(f); return () => luisteraars.delete(f); };
export const useEditorStand = () => useSyncExternalStore(abonneer, () => stand, () => UIT);

/** Inhoud met een merkteken voor de editor. Buiten de editor: alleen de inhoud, zonder extra element. */
export function EditDeel({ id, children, leeg = null }) {
  const { aan } = useEditorStand();
  if (!aan || !id) return children || null;
  return <Deel id={id} leeg={leeg}>{children}</Deel>;
}

/** Een sectie zonder inhoud (nog geen beeld, een lege collectie) is onzichtbaar in de winkel; in de editor komt er een vlak om op te klikken. */
function Deel({ id, children, leeg }) {
  const ref = useRef(null);
  const [isLeeg, setLeeg] = useState(!children);
  useEffect(() => {
    const kijk = () => setLeeg(!vlakVan(ref.current, true));
    // Even wachten: productrijen en tegels halen eerst hun gegevens op.
    const t = window.setInterval(kijk, 1500);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div ref={ref} data-nimbi-deel={id} style={{ display: 'contents' }}>
      {children}
      {isLeeg && (
        <div data-nimbi-leeg="1" style={{ margin: '12px auto', maxWidth: 'var(--shop-max, 1180px)', padding: '22px 16px', border: '1px dashed #9ca3af', color: '#4b5563', background: '#fff', textAlign: 'center', fontSize: 14 }}>
          {leeg || tNL("Hier is nog niets te zien. Klik om deze sectie in te vullen.")}
        </div>
      )}
    </div>
  );
}

/** Omhullend vlak van een deel (het merkteken zelf heeft geen maat: display contents). null = niets te zien. inhoud = zonder het vlak voor een lege sectie. */
export function vlakVan(el, inhoud = false) {
  if (!el) return null;
  let v = null;
  const neem = (r) => {
    if (!r || r.width < 1 || r.height < 1) return;
    v = v ? { left: Math.min(v.left, r.left), top: Math.min(v.top, r.top), right: Math.max(v.right, r.right), bottom: Math.max(v.bottom, r.bottom) }
      : { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  };
  const loop = (n) => { for (const k of n.children) { if (inhoud && k.hasAttribute('data-nimbi-leeg')) continue; if (k.hasAttribute('data-nimbi-deel')) loop(k); else neem(k.getBoundingClientRect()); } };
  loop(el);
  return v;
}

const deelVan = (t) => (t?.closest ? t.closest('[data-nimbi-deel]') : null);
const zoekDeel = (id) => [...document.querySelectorAll('[data-nimbi-deel]')].find((n) => n.getAttribute('data-nimbi-deel') === id) || null;
const zelfde = (a, b) => (!a && !b) || (!!a && !!b && ['left', 'top', 'right', 'bottom'].every((k) => Math.abs(a[k] - b[k]) < 0.5));

function Kader({ id, sterk, naam, onActie }) {
  const [v, setV] = useState(null);
  useEffect(() => {
    let raf = 0; let laatst = 0;
    const meet = (t) => {
      // Tien keer per seconde is genoeg om mee te lopen met scrollen, laden van beelden en typen.
      if (t - laatst > 100) { laatst = t; const n = vlakVan(zoekDeel(id)); setV((o) => (zelfde(o, n) ? o : n)); }
      raf = window.requestAnimationFrame(meet);
    };
    raf = window.requestAnimationFrame(meet);
    const nu = () => { const n = vlakVan(zoekDeel(id)); setV((o) => (zelfde(o, n) ? o : n)); };
    window.addEventListener('scroll', nu, true);
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('scroll', nu, true); };
  }, [id]);
  if (!v) return null;
  const kleur = '#2563eb';
  const vast = String(id).startsWith('@');
  const knop = { width: 32, height: 28, border: 0, background: 'transparent', color: '#fff', cursor: 'pointer', fontSize: 15, lineHeight: 1 };
  const boven = v.top >= 30 ? v.top - 28 : Math.max(0, v.top);
  return (
    <>
      <div style={{ position: 'fixed', left: v.left, top: v.top, width: v.right - v.left, height: v.bottom - v.top, boxSizing: 'border-box', pointerEvents: 'none', zIndex: 2147483000,
        border: `${sterk ? 2 : 1}px solid ${kleur}`, background: sterk ? 'transparent' : 'rgba(37,99,235,.06)' }} />
      <div data-nimbi-editor="1" style={{ position: 'fixed', left: Math.max(0, v.left), top: boven, zIndex: 2147483001, display: 'flex', alignItems: 'center', height: 28, background: kleur, color: '#fff',
        fontFamily: 'system-ui, sans-serif', fontSize: 13, fontWeight: 600, pointerEvents: sterk ? 'auto' : 'none', whiteSpace: 'nowrap' }}>
        <span style={{ padding: '0 10px', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>{naam}</span>
        {sterk && !vast && (
          <>
            <button type="button" style={knop} aria-label={tNL("Omhoog")} title={tNL("Omhoog")} onClick={() => onActie('omhoog')}>↑</button>
            <button type="button" style={knop} aria-label={tNL("Omlaag")} title={tNL("Omlaag")} onClick={() => onActie('omlaag')}>↓</button>
            <button type="button" style={{ ...knop, fontSize: 18 }} aria-label={tNL("Sectie hieronder toevoegen")} title={tNL("Sectie hieronder toevoegen")} onClick={() => onActie('toevoegen')}>+</button>
          </>
        )}
      </div>
    </>
  );
}

/** Eén keer in de winkel. actief = de live preview van de editor (useShopTheme().live). */
export default function EditorBrug({ actief, path, go }) {
  const s = useEditorStand();
  const [zweef, setZweef] = useState(null);
  const goRef = useRef(go);
  goRef.current = go;
  const stuur = (m) => { try { window.parent.postMessage(m, window.location.origin); } catch { /* geen editor */ } };

  useEffect(() => {
    if (!actief || window.parent === window) return undefined;
    const on = (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent || !e.data) return;
      const d = e.data;
      if (d.type === 'nimbi-editor') {
        zet(d.aan ? { aan: true, kies: d.kies !== false, gekozen: typeof d.gekozen === 'string' ? d.gekozen : null, namen: d.namen && typeof d.namen === 'object' ? d.namen : {} } : UIT);
      } else if (d.type === 'nimbi-editor-ga' && /^\/(?!\/)/.test(String(d.pad || ''))) goRef.current(d.pad);
      else if (d.type === 'nimbi-editor-toon' && typeof d.id === 'string') {
        const v = vlakVan(zoekDeel(d.id));
        // Alleen scrollen als het deel niet al goed in beeld staat.
        if (v && (v.top < 0 || v.top > window.innerHeight * 0.6)) window.scrollBy({ top: v.top - 80, behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    };
    window.addEventListener('message', on);
    stuur({ type: 'nimbi-shop-editor-klaar' });
    return () => { window.removeEventListener('message', on); zet(UIT); };
  }, [actief]);
  useEffect(() => { if (actief && s.aan) stuur({ type: 'nimbi-shop-pad', pad: path }); }, [actief, s.aan, path]);

  const kiezen = actief && s.aan && s.kies;
  useEffect(() => {
    if (!kiezen) { setZweef(null); return undefined; }
    const eigen = (t) => !!t?.closest?.('[data-nimbi-editor]');
    const klik = (e) => {
      if (eigen(e.target)) return;
      e.preventDefault(); e.stopPropagation();
      const el = deelVan(e.target);
      if (el && e.type === 'click') stuur({ type: 'nimbi-shop-kies', id: el.getAttribute('data-nimbi-deel') });
    };
    const over = (e) => { if (!eigen(e.target)) setZweef(deelVan(e.target)?.getAttribute('data-nimbi-deel') || null); };
    const weg = () => setZweef(null);
    document.addEventListener('click', klik, true);
    document.addEventListener('submit', klik, true);
    document.addEventListener('mouseover', over, true);
    document.documentElement.addEventListener('mouseleave', weg);
    return () => {
      document.removeEventListener('click', klik, true); document.removeEventListener('submit', klik, true);
      document.removeEventListener('mouseover', over, true); document.documentElement.removeEventListener('mouseleave', weg);
    };
  }, [kiezen]);

  if (!kiezen) return null;
  const naam = (id) => s.namen[id] || tNL("Sectie");
  return createPortal(
    <>
      {zweef && zweef !== s.gekozen && <Kader key={`z-${zweef}`} id={zweef} naam={naam(zweef)} />}
      {s.gekozen && <Kader key={`g-${s.gekozen}`} id={s.gekozen} sterk naam={naam(s.gekozen)} onActie={(actie) => stuur({ type: 'nimbi-shop-actie', id: s.gekozen, actie })} />}
    </>, document.body);
}
