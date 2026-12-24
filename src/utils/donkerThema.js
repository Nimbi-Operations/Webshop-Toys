// Donker thema: één schakelaar in het accountmenu die de hele app donker maakt.
//
// De app heeft duizenden vaste (lichte) kleuren in losse componenten, dus een
// kleurenpalet per component haalt nooit "overal donker". Daarom keert dit
// thema het werkvlak als geheel om (filter op <html>, zoals Dark Reader):
// licht wordt donker, tinten blijven gelijk (hue-rotate 180 na invert).
// Wat al donker is (zijbalk, menu's, palet, zwarte kopbalk) en beeld (foto,
// video, canvas) wordt teruggedraaid, zodat het er net zo uitziet als altijd.
// Nimbi Command is van zichzelf donker (data-nimbi-focus="dark"): daar doet
// het thema niets.
//
// Een filter op <html> maakt (anders dan op een ander element) geen nieuw
// anker voor position:fixed, dus modals en popovers blijven op hun plek.
// Eén stand per apparaat (localStorage), net als het bedragen-oogje.
// Eigen donker scherm binnen de app? Zet data-nd-behoud op de wortel.

import { useEffect, useSyncExternalStore } from 'react';
import { lsGet, lsSet } from './safeStorage';

const KEY = 'nimbi.donker';
const EVENT = 'nimbi:donker';

export function isDonker() {
  return lsGet(KEY) === '1';
}

export function zetDonker(aan) {
  lsSet(KEY, aan ? '1' : '0');
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

export function wisselDonker() {
  zetDonker(!isDonker());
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
export function useDonker() {
  return useSyncExternalStore(abonneer, isDonker, () => false);
}

/** Business-root (MainApp): zet de klasse op <html> zolang er iemand ingelogd is. */
export function useDonkerThemaActief(actief = true) {
  const aan = useDonker();
  useEffect(() => {
    const root = document.documentElement;
    const op = !!(actief && aan);
    root.classList.toggle('nimbi-donker', op);
    const stop = op ? startDonkerVlakken() : null;
    return () => { root.classList.remove('nimbi-donker'); if (stop) stop(); };
  }, [actief, aan]);
}

// ── Donkere vlakken ────────────────────────────────────────────────────────
// Grote zwarte vlakken in een pagina (hero's, KPI-tegels, "Vooruitontvangen")
// zouden door het omkeren lichtgrijs worden. De scanner zoekt ze op (groot,
// achtergrond bijna zwart, niet doorzichtig) en zet data-nd-donker; de CSS legt
// er een laag overheen die alles daaronder precies terugdraait (backdrop-filter,
// kleuren blijven kloppen). Kleine zwarte knoppen en tabs blijven licht: op een
// donker scherm is dat juist de markering.
//
// Een ::after-laag vraagt een positie: is het vlak static, dan wordt het
// relative, maar alleen als geen absoluut gepositioneerd kind zich nu aan een
// voorouder buiten het vlak ophangt (dan blijft het vlak licht). Heeft het vlak
// al een eigen ::after, dan gebruiken we ::before; zijn beide bezet, overslaan.

const VLAK = 'data-nd-donker';
const NIET_SCANNEN = `${'.nzb-side,.nzb-pbar,.nzb-phone,.nzb-scrim,.nzb-pan[data-overlay],[data-zijbalk-menu],[data-zijbalk-palet],.nzm,.nzp-root,[data-nd-behoud]'},[data-blacktopbar]`;
const MIN_BREED = 160;
const MIN_HOOG = 56;

/** Bijna zwart en (bijna) dekkend: rgb(a) uit getComputedStyle. */
export function isDonkerVlakKleur(kleur) {
  const m = /rgba?\(([^)]+)\)/.exec(kleur || '');
  if (!m) return false;
  const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return a >= 0.85 && (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.2;
}

const leeg = (c) => c === 'none' || c === 'normal' || c === '';

function hangtAbsBuiten(el) {
  for (const d of el.querySelectorAll('*')) {
    if (getComputedStyle(d).position === 'absolute' && d.offsetParent && !el.contains(d.offsetParent)) return true;
  }
  return false;
}

function bekijk(el) {
  if (el.closest(NIET_SCANNEN) || (el.parentElement && el.parentElement.closest(`[${VLAK}]`))) return;
  const had = el.hasAttribute(VLAK);
  if (el.offsetWidth < MIN_BREED || el.offsetHeight < MIN_HOOG) { if (had) el.removeAttribute(VLAK); return; }
  const cs = getComputedStyle(el);
  if (!isDonkerVlakKleur(cs.backgroundColor)) { if (had) el.removeAttribute(VLAK); return; }
  if (had) return;
  const laag = leeg(getComputedStyle(el, '::after').content) ? 'a' : leeg(getComputedStyle(el, '::before').content) ? 'b' : '';
  if (!laag) return;
  if (!cs.position || cs.position === 'static') {
    if (hangtAbsBuiten(el)) return;
    el.setAttribute(VLAK, `${laag}r`);
  } else {
    el.setAttribute(VLAK, laag);
  }
  // Binnen een teruggedraaid vlak nooit nog eens terugdraaien.
  el.querySelectorAll(`[${VLAK}]`).forEach((d) => d.removeAttribute(VLAK));
}

function scan(root) {
  if (!root || root.nodeType !== 1 || !root.isConnected) return;
  if (document.documentElement.getAttribute('data-nimbi-focus') === 'dark') return;
  bekijk(root);
  root.querySelectorAll('*').forEach(bekijk);
}

/** Start de scanner; geeft een stopfunctie terug (die ook alle markeringen weghaalt). */
export function startDonkerVlakken() {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
  const wacht = new Set();
  let timer = null;
  const verwerk = () => {
    timer = null;
    const lijst = [...wacht];
    wacht.clear();
    // Alleen de bovenste wortels: een kind van een andere wortel komt vanzelf mee.
    lijst.filter((n) => !lijst.some((m) => m !== n && m.contains(n))).forEach(scan);
  };
  const plan = (n) => {
    wacht.add(n);
    if (!timer) timer = setTimeout(verwerk, 150); // throttle: animaties wijzigen elke frame een style
  };
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => { if (n.nodeType === 1) plan(n); });
      else if (m.target === document.documentElement) plan(document.body);
      else if (m.target.nodeType === 1) plan(m.target);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-nimbi-focus'] });
  const opResize = () => plan(document.body);
  window.addEventListener('resize', opResize);
  plan(document.body);
  return () => {
    mo.disconnect();
    window.removeEventListener('resize', opResize);
    if (timer) clearTimeout(timer);
    document.querySelectorAll(`[${VLAK}]`).forEach((d) => d.removeAttribute(VLAK));
  };
}

// Geen overgangen in het donker thema: tussen Command (eigen donker, geen
// filter) en een andere tab wisselt de omkering in één frame; een vloeiende
// overgang van de filter of de schilkleur gaf daar juist een grijze flits.
//
// Omkeren: invert + hue-rotate, iets gedimd (brightness .9) zodat wit 's nachts
// niet fel wordt. Eilanden draaien precies terug: eerst de dimming opheffen,
// dan omkeren. Beeld draait alleen om (blijft dus 10% gedimd, prettig 's nachts).
const ROOT = 'html.nimbi-donker:not([data-nimbi-focus="dark"])';
const OM = 'invert(1) hue-rotate(180deg) brightness(.9)';
const TERUG = 'brightness(1.1112) hue-rotate(180deg) invert(1)';
const EILAND = '.nzb-side,.nzb-pbar,.nzb-phone,.nzb-scrim,.nzb-pan[data-overlay],[data-zijbalk-menu],[data-zijbalk-palet],.nzm,.nzp-root,[data-nd-behoud]';
const BEELD = 'img,video,canvas,picture,iframe,[style*="background-image: url"]';

export const DONKER_CSS = `
${ROOT}{filter:${OM};background:#fff}
${ROOT} :is(${EILAND}){filter:${TERUG}}
${ROOT} :is(${BEELD}):not(:is(${EILAND},[data-nd-donker],[data-blacktopbar]) *):not(picture *){filter:invert(1) hue-rotate(180deg)}
${ROOT} [data-nd-donker$="r"]{position:relative}
${ROOT} [data-nd-donker^="a"]::after,${ROOT} [data-nd-donker^="b"]::before{content:"";position:absolute;inset:0;pointer-events:none;-webkit-backdrop-filter:${TERUG};backdrop-filter:${TERUG}}
${ROOT} [data-blacktopbar]{position:relative}
${ROOT} [data-blacktopbar]::after{content:"";position:absolute;inset:0;background:#fff;mix-blend-mode:difference;pointer-events:none;z-index:3}
html.nimbi-donker .nimbi-shell,html.nimbi-donker .nimbi-shell>div>div{transition:none!important}
`;
