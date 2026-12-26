// Winkelinrichting in de storefront: standaardthema, links en CSS-variabelen. De server controleert alles bij
// opslaan; hier alleen veilig tonen, ook van een concept in de live preview.
// Stijl High-end (layout 'pro', categoriekop 'hero'): de CSS staat in front/proCss.js.

import { proCss, proRefineCss } from './proCss';
import { BASE_PATH } from '../../../config.js';
import { shopLanguageCode } from './shopTexts';
import { gebruiktStijl, stijl } from './stijlen'; // stijlen per branche, los geladen

export const DEFAULT_THEME = {
  brand: { logo: null, logo_alt: null, logo_height: 36, favicon: null, show_name: true },
  colors: { primary: '#111111', button_text: '#ffffff', accent: '#b91c1c', text: '#111111', muted: '#4b5563', background: '#ffffff', surface: '#fafafa', border: '#e5e7eb', sale: '#b91c1c' },
  typography: { heading: 'system', body: 'system', base_size: 16, heading_uppercase: false },
  buttons: { radius: 0, style: 'solid', uppercase: false },
  layout: { max_width: 1180, header: 'classic', sticky_header: true, product_columns: 0, card_style: 'standard', product_page: 'standard', category_header: 'standard', footer: 'standard' },
  announcement: { enabled: false, text: null, link: null, background: '#111111', color: '#ffffff', starts_at: null, ends_at: null, dismissible: true, more: [] },
  home: { sections: [{ id: 'catalog-1', type: 'catalog', enabled: true, settings: {} }] },
  menus: { header: [], show_pages: true, show_blog: true, mega_categories: false },
  footer: { about: null, columns: [], auto: { brands: 'off', brand_list: [], categories: false, blog: false, social_column: false }, contact: {}, social: [], payment_icons: [],
    legal: { terms: true, privacy: true, returns: true, cookies: false, extra: [] }, copyright: null },
};
// Zelfde lijst als FONTS in de backend: systeemletters of letters via onze eigen server (/api/fonts), nooit Google.
export const FONT_STACKS = {
  system: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  humanist: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  serif: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, Georgia, serif",
  rounded: "ui-rounded, 'Hiragino Maru Gothic ProN', Quicksand, Comfortaa, Manjari, 'Arial Rounded MT', Calibri, sans-serif",
  mono: "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, monospace",
  inter: "'Inter', system-ui, sans-serif", montserrat: "'Montserrat', system-ui, sans-serif", archivo: "'Archivo', system-ui, sans-serif",
  dmsans: "'DM Sans', system-ui, sans-serif", lora: "'Lora', Georgia, serif", playfair: "'Playfair Display', Georgia, serif", nunito: "'Nunito', system-ui, sans-serif",
  opensans: "'Open Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
  cormorant: "'Cormorant Garamond', Garamond, 'Times New Roman', Georgia, serif", fraunces: "'Fraunces', Georgia, serif",
  instrumentsans: "'Instrument Sans', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
  bricolage: "'Bricolage Grotesque', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif", hanken: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
  newsreader: "'Newsreader Variable', 'Newsreader', Georgia, 'Times New Roman', serif",
  hankengrotesk: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif",
  gloock: "'Gloock', Georgia, serif",
};
// Zelf gehoste letters (public/fonts, SIL OFL, licentie per map): geen proxy, geen verzoek naar Google.
const LOCAL_FONT = Object.fromEntries(Object.entries({
  opensans: 'open-sans/open-sans.css',
  archivo: 'archivo/archivo.css',
  cormorant: 'cormorant-garamond/cormorant-garamond.css',
  fraunces: 'fraunces/fraunces.css',
  instrumentsans: 'instrument-sans/instrument-sans.css',
  bricolage: 'bricolage-grotesque/bricolage-grotesque.css',
  hanken: 'hanken-grotesk/hanken-grotesk.css',
  hankengrotesk: 'hanken-grotesk/hanken-grotesk.css',
  newsreader: 'newsreader/newsreader.css',
  gloock: 'gloock/gloock.css',
  tenorsans: 'tenor-sans/tenor-sans.css',
}).map(([k, v]) => [k, `${BASE_PATH}/fonts/${v}`]));
const FONT_FAMILY = { inter: 'Inter:wght@400;600;700', montserrat: 'Montserrat:wght@400;600;700', dmsans: 'DM+Sans:wght@400;600;700',
  lora: 'Lora:wght@400;600;700', playfair: 'Playfair+Display:wght@400;600;700', nunito: 'Nunito:wght@400;600;700' };
export function fontCss(t = {}) {
  const fams = [...new Set([t.heading, t.body].map((k) => FONT_FAMILY[k]).filter(Boolean))];
  return fams.length ? `/api/fonts/css2?${fams.map((f) => `family=${f}`).join('&')}&display=swap` : null;
}
/** Alle stylesheets voor de gekozen letters: de proxy (/api/fonts) en zelf gehoste bestanden (/fonts/…). */
export function fontCssList(t = {}) {
  const proxy = fontCss(t);
  return [...(proxy ? [proxy] : []), ...new Set([t.heading, t.body].map((k) => LOCAL_FONT[k]).filter(Boolean))];
}

Object.assign(FONT_STACKS, { tenorsans: "'Tenor Sans', 'Gill Sans', 'Helvetica Neue', Arial, sans-serif", hanken: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif" });

const HEX = /^#[0-9a-f]{6}$/i;
/** Gebruikt het thema iets van de stijl High-end (kop, kaart, productpagina, categoriekop of footer)? */
export const usesPro = (layout = {}) => layout.header === 'pro' || layout.card_style === 'pro' || layout.product_page === 'pro' || layout.category_header === 'hero' || layout.footer === 'pro';
const hex = (v, d) => (HEX.test(String(v || '')) ? String(v) : d);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** Thema samenvoegen met de standaard (ook een half concept uit de editor geeft een bruikbaar thema). */
export function mergeTheme(t) {
  const x = isObj(t) ? t : {};
  const m = (k) => ({ ...DEFAULT_THEME[k], ...(isObj(x[k]) ? x[k] : {}) });
  const colors = Object.fromEntries(Object.entries(DEFAULT_THEME.colors).map(([k, d]) => [k, hex(x.colors?.[k], d)]));
  return { ...DEFAULT_THEME, brand: m('brand'), colors, typography: m('typography'), buttons: m('buttons'), layout: m('layout'), announcement: m('announcement'),
    home: { sections: Array.isArray(x.home?.sections) ? x.home.sections.filter((s) => isObj(s) && s.type) : DEFAULT_THEME.home.sections },
    translations: isObj(x.translations) ? x.translations : {}, // woordenlijsten per taal (shopTexts.js)
    menus: { ...DEFAULT_THEME.menus, ...(isObj(x.menus) ? x.menus : {}), header: Array.isArray(x.menus?.header) ? x.menus.header : [] },
    footer: { ...DEFAULT_THEME.footer, ...(isObj(x.footer) ? x.footer : {}), legal: { ...DEFAULT_THEME.footer.legal, ...(x.footer?.legal || {}) },
      auto: { ...DEFAULT_THEME.footer.auto, ...(isObj(x.footer?.auto) ? x.footer.auto : {}) } } };
}

/** Categoriepad "Dames > Jassen" → "dames/jassen" (zelfde als de backend). */
export function categorySlug(path) {
  return String(path || '').split('>').map((p) => p.trim().toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' en ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean).join('/');
}
/** Adres van een categorie uit de boom: eigen webadres (eigen categorieboom) of afgeleid van het pad. */
export const nodeSlug = (n) => n?.slug || categorySlug(n?.path);
/** Categorie bij een net pad zoeken in de boom (uit /categories). */
export function findCategory(tree, slugPath) {
  const want = String(slugPath || '').replace(/^\/+|\/+$/g, '');
  const walk = (nodes) => { for (const n of nodes || []) { if (nodeSlug(n) === want) return n; const f = walk(n.children); if (f) return f; } return null; };
  return walk(tree);
}
/**
 * Link → pad in de winkel (zonder root) of extern adres. Alleen /…, https://, mailto: en tel:; al het andere
 * (javascript:, data:) wordt null. Ook voor ongecontroleerde concepten in de live preview.
 */
export function linkHref(link) {
  if (!link || typeof link !== 'object') return null;
  const v = String(link.value || '');
  switch (link.type) {
    case 'home': return '/';
    case 'all': return '/producten';
    case 'collection': return v ? `/c/${encodeURIComponent(v)}` : null;
    case 'category': return v ? `/categorie/${/^[a-z0-9/-]+$/.test(String(link.slug || '')) ? link.slug : categorySlug(v)}` : null;
    case 'page': return v ? `/pagina/${encodeURIComponent(v)}` : null;
    case 'blog': return '/blog';
    case 'brands': return '/merken'; // merkenoverzicht (catalogus)
    case 'search': return v ? `/?q=${encodeURIComponent(v)}` : null;
    case 'url':
      if (/^\/(?!\/)/.test(v)) return v;
      if (/^https:\/\/[^\s<>"'`]+$/i.test(v) || /^mailto:[^\s<>"'`]+$/i.test(v) || /^tel:[0-9+ ()-]+$/i.test(v)) return v;
      return null;
    default: return null;
  }
}
export const isExternal = (href) => /^(https:|mailto:|tel:)/i.test(String(href || ''));
/** Afbeeldingen: alleen https of onze eigen /api/files/. */
// Productfoto's in de standaardstijl: hele foto zichtbaar (contain) met vaste marge, wit van de foto valt weg
// op een witte achtergrond (multiply). Zelfde aanpak als de pro-kaart, zodat elk product even groot en gecentreerd staat.
export const PRODUCT_MEDIA = Object.freeze({ position: 'relative', aspectRatio: '4 / 5', overflow: 'hidden', background: '#fff' });
export const PRODUCT_IMG = Object.freeze({ position: 'absolute', inset: 0, width: '100%', height: '100%', boxSizing: 'border-box', padding: '6%', objectFit: 'contain', mixBlendMode: 'multiply', display: 'block' });
/** Kleine productfoto (duim, suggestie, vergelijken): hele foto, witte achtergrond. */
export const productThumb = (extra = {}) => ({ boxSizing: 'border-box', padding: '4%', objectFit: 'contain', background: '#fff', display: 'block', ...extra });
export const safeImg = (u) => (typeof u === 'string' && (/^https:\/\/[^\s<>"'`]+$/i.test(u) || /^\/api\/files\/[A-Za-z0-9/_.-]+$/.test(u)) ? u : null);

// ── CMS-inhoud (Webshop > CMS) ───────────────────────────────────────────────
const escAttr = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/**
 * Interne links in de veilige HTML van de server (body_html): een href met een winkelpad krijgt de root ervoor
 * (nieuw tabblad, crawlers) plus data-shop-path met het pad voor de klik via go(). Niet: //host, /api/ (bestanden) en externe links.
 * De server zet links altijd als <a href="…"> (ge-escaped); andere HTML blijft ongemoeid.
 */
export function rewriteInternalLinks(html, root = '') {
  const r = escAttr(root || '');
  return String(html || '').replace(/<a href="(\/(?!\/|api\/)[^"]*)"/g, (_m, p) => `<a href="${r}${p}" data-shop-path="${p}"`);
}
/** Seconden → { d, h, m, s } (voor de aftelklok). */
export function splitDuration(seconds) {
  const t = Math.max(0, Math.floor(Number(seconds) || 0));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

export function announcementActive(an, now = Date.now()) {
  if (!an?.enabled || !an.text) return false;
  if (an.starts_at && new Date(an.starts_at).getTime() > now) return false;
  if (an.ends_at && new Date(an.ends_at).getTime() <= now) return false;
  return true;
}

/** CSS van een branchestijl als het thema die gebruikt; de winkel wacht tot de stijl geladen is. */
const stijlCss = (key, scope, layout) => (gebruiktStijl(layout, key) ? stijl(key)?.css(scope, layout) || '' : '');

/** CSS-variabelen en basisregels van het thema (alleen hexkleuren en getallen: niets uit vrije tekst). */
export function themeCss(theme, scope = '.nimbi-shop') {
  const t = mergeTheme(theme);
  const c = t.colors;
  const r = Math.max(0, Math.min(32, Number(t.buttons.radius) || 0));
  const size = Math.max(14, Math.min(20, Number(t.typography.base_size) || 16));
  const body = FONT_STACKS[t.typography.body] || FONT_STACKS.system;
  const heading = FONT_STACKS[t.typography.heading] || body;
  const cols = [3, 4, 5, 6].includes(Number(t.layout.product_columns)) ? Number(t.layout.product_columns) : 0;
  return `${scope}{--shop-primary:${c.primary};--shop-button-text:${c.button_text};--shop-accent:${c.accent};--shop-text:${c.text};--shop-muted:${c.muted};`
    + `--shop-bg:${c.background};--shop-surface:${c.surface};--shop-border:${c.border};--shop-sale:${c.sale};--shop-radius:${r}px;--shop-font-body:${body};--shop-font-heading:${heading};`
    + `--shop-max:${Math.max(960, Math.min(1600, Number(t.layout.max_width) || 1180))}px;font-size:${size}px;`
    // Vast aantal productkolommen (warenhuis: 5); tablet 3, telefoon 2. Zonder: ProductGrid vult zelf (auto-fill).
    + `${cols ? `--shop-grid:repeat(${cols},minmax(0,1fr));--shop-cols:${cols};` : '--shop-cols:5;'}}`
    + (cols ? `@media (max-width:1000px){${scope}{--shop-grid:repeat(${Math.min(cols, 3)},minmax(0,1fr));--shop-cols:3}}@media (max-width:640px){${scope}{--shop-grid:repeat(2,minmax(0,1fr));--shop-cols:2}}` : '')
    // Browsers geven knoppen en velden een eigen letter (Arial); hier die van de winkel. Vóór de stijlen: die mogen afwijken.
    + `${scope} :is(button,input,select,textarea){font-family:inherit}${scope} ::placeholder{color:var(--shop-muted);opacity:1}`
    + `${scope} h1,${scope} h2,${scope} h3{font-family:var(--shop-font-heading);}`
    // Sectiekoppen (homepage, footer): in hoofdletters met wat letterafstand als het thema dat zegt.
    + `${scope} .shop-title{font-family:var(--shop-font-heading);font-weight:700;${t.typography.heading_uppercase ? 'text-transform:uppercase;letter-spacing:.06em;' : ''}}`
    + storeCss(scope)
    + proCss(scope) + (usesPro(t.layout) ? proRefineCss(scope) : '')
    + ['speelgoed'].map((k) => stijlCss(k, scope, t.layout)).join('')
    + `${scope} a:focus-visible,${scope} button:focus-visible,${scope} input:focus-visible,${scope} select:focus-visible{outline:2px solid var(--shop-accent);outline-offset:2px;}`
    + `@media (pointer:coarse){${scope} .shop-donker-knop{min-width:44px;min-height:44px}}`
    + `${scope} .shop-btn{background:${t.buttons.style === 'outline' ? 'transparent' : 'var(--shop-primary)'};color:${t.buttons.style === 'outline' ? 'var(--shop-primary)' : 'var(--shop-button-text)'};`
    + `border:1px solid var(--shop-primary);border-radius:var(--shop-radius);padding:11px 20px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;text-align:center;box-sizing:border-box;`
    + `${t.buttons.uppercase ? 'text-transform:uppercase;letter-spacing:.04em;' : ''}}`
    // Het menu opent en sluit via ShopHeader (data-open): nooit ook via :hover/:focus-within, anders staan er twee panelen open.
    + `${scope} .shop-mega{display:none}${scope} .shop-mega[data-open="1"]{display:block}`
    + `@media (max-width:800px){${scope} .shop-desktop-only{display:none!important}}@media (min-width:801px){${scope} .shop-mobile-only{display:none!important}}`
    // CMS-inhoud (body_html van pagina's en blokken) en tekst alleen voor schermlezers.
    + `${scope} .shop-cms{line-height:1.7;overflow-wrap:break-word}${scope} .shop-cms img{max-width:100%;height:auto}`
    + `${scope} .shop-cms a{color:var(--shop-accent)}${scope} .shop-cms h2{font-size:1.4em}${scope} .shop-cms h3{font-size:1.15em}`
    + `${scope} .shop-cms blockquote{margin:0 0 12px;padding:4px 14px;border-left:3px solid var(--shop-border);color:var(--shop-muted)}`
    + `${scope} .shop-cms code{background:var(--shop-surface);padding:0 4px}${scope} .shop-cms hr{border:0;border-top:1px solid var(--shop-border)}`
    + `${scope} .shop-cms-inline{display:inline}${scope} .shop-cms-inline p{display:inline;margin:0}${scope} .shop-cms-inline a{color:inherit;text-decoration:underline}`
    + `${scope} .shop-cms-tight>:first-child{margin-top:0}${scope} .shop-cms-tight>:last-child{margin-bottom:0}`
    + `${scope} .shop-sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}`
    + winkelwagenCss(scope) + lijstbalkCss(scope)
    + `@media (prefers-reduced-motion:reduce){${scope} *{scroll-behavior:auto!important;transition:none!important}}`;
}

/** Regels in de winkelwagen: foto, naam, aantal en prijs; op een telefoon aantal en prijs onder de naam. */
function winkelwagenCss(s) {
  return `${s} .shop-mandregel{display:grid;grid-template-columns:72px minmax(0,1fr) auto 92px 44px;gap:4px 14px;align-items:center;padding:14px 0;border-bottom:1px solid var(--shop-border)}`
    + `${s} .shop-mandfoto{display:block;width:72px;height:72px;background:var(--shop-surface);border-radius:min(var(--shop-radius),10px);overflow:hidden}`
    + `${s} .shop-mandfoto img{display:block;width:100%;height:100%;object-fit:contain}`
    + `${s} .shop-mandfoto--klein{flex:none;width:48px;height:48px}`
    + `${s} .shop-mandnaam{color:inherit;text-decoration:none;overflow-wrap:break-word}${s} .shop-mandnaam:hover{text-decoration:underline;text-underline-offset:3px}`
    + `${s} .shop-mandprijs{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}`
    + `${s} .shop-mandweg{width:44px;height:44px;padding:0;background:none;border:0;color:var(--shop-muted);font-size:20px;line-height:1;cursor:pointer}${s} .shop-mandweg:hover{color:var(--shop-text)}`
    + `@media (max-width:640px){${s} .shop-mandregel{grid-template-columns:72px minmax(0,1fr) 44px;grid-template-areas:"foto naam weg" "foto aantal prijs";gap:10px 12px}`
      + `${s} .shop-mandregel>.shop-mandfoto{grid-area:foto;align-self:start}${s} .shop-mandregel>.shop-mandtekst{grid-area:naam}${s} .shop-mandregel>.shop-mandweg{grid-area:weg;align-self:start;margin-top:-10px}`
      + `${s} .shop-mandregel>.shop-mandaantal{grid-area:aantal;justify-self:start}${s} .shop-mandregel>.shop-mandprijs{grid-area:prijs;justify-self:end}}`
    // Weinig op de pagina (lege winkelwagen, niets gevonden): geen heel scherm leegte boven de footer.
    + `${s} main:has(.shop-leeg){min-height:45vh!important}`;
}

/** Overzicht op een telefoon: Filters en sorteren op een regel, de sorteerknoppen schuiven; aantal en uitleg eronder. */
function lijstbalkCss(s) {
  return `@media (max-width:800px){${s} main:has(.shop-lijst-balk){padding-top:8px!important}}${s} .shop-lijst-balk{display:flex;align-items:center;gap:8px;min-height:44px;margin:0 0 6px}`
    + `${s} .shop-lijst-balk>.shop-filter-knop{flex:none;min-height:44px;padding:0 16px!important;font-weight:600}${s} .shop-lijst-balk>select{flex:1 1 0;min-width:0!important;min-height:44px}`
    + `${s} .shop-lijst-balk>.shop-pro-sortbar{flex:1 1 0;min-width:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;position:static;margin:0;padding:0;border:0;background:none}`
    + `${s} .shop-lijst-balk>.shop-pro-sortbar::-webkit-scrollbar{display:none}${s} .shop-lijst-balk>.shop-pro-sortbar>*{flex:none}`
    + `${s} .shop-lijst-balk .shop-pro-sortlabel,${s} .shop-lijst-balk .shop-pro-total{display:none}`
    + `${s} .shop-lijst-regel{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin:0 0 12px;font-size:13px;color:var(--shop-muted)}`
    + `@media (max-width:800px){${s} .shop-filter-dicht{display:none}}`;
}

/**
 * Vaste regels voor de warenhuissecties (tegels, productrij, campagneblok, blogkaarten, kop met pictogrammen).
 * Alleen klassen met shop-: geen invloed op winkels die deze secties niet gebruiken.
 */
function storeCss(scope) {
  const s = scope;
  return `${s} .shop-tiles{display:grid;grid-template-columns:repeat(var(--tiles,3),minmax(0,1fr));gap:16px}`
    + `${s} .shop-brands{display:grid;grid-template-columns:repeat(var(--tiles,6),minmax(0,1fr));gap:12px}`
    + `@media (max-width:900px){${s} .shop-brands{grid-template-columns:repeat(3,minmax(0,1fr))}}`
    + `@media (max-width:700px){${s} .shop-tiles,${s} .shop-brands{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}`
    + `${s} .shop-tile{display:block;color:var(--shop-text);text-decoration:none;position:relative;overflow:hidden}`
    + `${s} .shop-tile .shop-tile-img{display:block;width:100%;object-fit:cover;background:var(--shop-surface);transition:transform .4s ease}`
    + `${s} .shop-tile:hover .shop-tile-img{transform:scale(1.03)}`
    + `${s} .shop-tile:hover .shop-tile-label,${s} .shop-tile:focus-visible .shop-tile-label{text-decoration:underline}`
    // Productrij: de bestaande productkaarten (ProductGrid) als één rij die horizontaal scrolt, met snap.
    + `${s} .shop-carousel-track>div{display:grid!important;grid-auto-flow:column;grid-template-columns:none!important;`
    + `grid-auto-columns:calc((100% - (var(--shop-cols,5) - 1) * 18px) / var(--shop-cols,5));overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;`
    + `overscroll-behavior-x:contain;scrollbar-width:thin;padding-bottom:8px}`
    + `${s} .shop-carousel-track>div>*{scroll-snap-align:start}`
    + `@media (max-width:1000px){${s} .shop-carousel-track>div{grid-auto-columns:calc((100% - 36px) / 3)}}`
    + `@media (max-width:640px){${s} .shop-carousel-track>div{grid-auto-columns:42%}}`
    + `${s} .shop-carousel-btn{width:40px;height:40px;border:1px solid var(--shop-border);background:var(--shop-bg);color:var(--shop-text);cursor:pointer;border-radius:var(--shop-radius);font-size:18px;line-height:1}`
    + `${s} .shop-carousel-btn:disabled{opacity:.35;cursor:default}`
    + `${s} .shop-promo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:360px}`
    + `${s} .shop-promo-full{position:relative;display:flex;align-items:center;min-height:380px;overflow:hidden}`
    + `@media (max-width:760px){${s} .shop-promo{grid-template-columns:1fr}${s} .shop-promo-full{min-height:300px}}`
    + `${s} .shop-collage{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:16px}`
    + `${s} .shop-blog-grid{display:grid;grid-template-columns:repeat(var(--tiles,4),minmax(0,1fr));gap:24px}`
    + `@media (max-width:1000px){${s} .shop-blog-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:560px){${s} .shop-blog-grid{grid-template-columns:1fr}}`
    + `${s} .shop-link-arrow{color:var(--shop-text);font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap}${s} .shop-link-arrow:hover{text-decoration:underline}`
    + `${s} .shop-icon-link{display:inline-flex;flex-direction:column;align-items:center;gap:2px;color:var(--shop-text);text-decoration:none;font-size:12px;position:relative;min-width:44px}`
    + `${s} .shop-icon-badge{position:absolute;top:-6px;right:2px;background:var(--shop-accent);color:#fff;font-size:11px;font-weight:700;min-width:18px;height:18px;border-radius:9px;display:flex;align-items:center;justify-content:center;padding:0 4px}`
    + `@media (max-width:800px){${s} .shop-icon-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}}`
    + `${s} .shop-store-search{flex:1 1 320px;min-width:0;max-width:680px}`
    + `@media (max-width:800px){${s} .shop-store-search{order:5;flex-basis:100%;max-width:none}`
    // Logo krijgt de ruimte die overblijft: de rij breekt niet af als het logo later binnenkomt.
    + `${s} .shop-store-brand{flex:1 1 0;min-width:0;overflow:hidden}${s} .shop-store-brand img{max-width:100%;object-fit:contain;object-position:left center}${s} .shop-store-bar{gap:10px!important}${s} .shop-store-icons>*{gap:2px!important}}`
    + `@media (max-width:360px){${s} .shop-store-icons .shop-icon-link{min-width:40px}}`;
}

// ── Toegang ─────────────────────────────────────────────────────────────────
/**
 * Winkelgegevens en thema die de server in de pagina zet (<script type="application/json" id="winkel-start">, backend
 * storefront/seo.js): { slug, shop, theme } of null. Niet met een voorbeeld- of toegangssleutel: dan telt alleen /theme.
 */
export function winkelStart(slug) {
  try {
    if (ses.get(accessKey(slug)) || ses.get(previewKey(slug)) || new URLSearchParams(window.location.search).get('preview')) return null;
    const d = JSON.parse(document.getElementById('winkel-start')?.textContent || 'null');
    return d && d.slug === slug && isObj(d.shop) && isObj(d.theme) ? d : null;
  } catch { return null; }
}
/** Staat in de pagina dat de winkel dit niet gebruikt ('markten' of 'tests')? */
export const startZonder = (slug, wat) => { const z = winkelStart(slug)?.zonder; return Array.isArray(z) && z.includes(wat); };
/** De productlijst die met de pagina meekwam, alleen bij precies hetzelfde adres; anders null. */
export function winkelLijst(slug, adres) {
  try {
    const l = window.nimbiWinkelLijst;
    const vol = (u) => new URL(u, window.location.href).href;
    return l && vol(l.url) === vol(adres) && winkelStart(slug) ? l.data : null;
  } catch { return null; }
}

// Toegangssleutel (na het wachtwoord) en voorbeeldsleutel: alleen in sessionStorage (verdwijnt met het tabblad), nooit localStorage.
const ses = { get: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch { /* geen opslag */ } } };
export const accessKey = (slug) => `nimbi-shop-access:${slug}`;
export const previewKey = (slug) => `nimbi-shop-preview:${slug}`;
export function shopHeaders(slug) {
  const h = {};
  const a = ses.get(accessKey(slug)); if (a) h['X-Shop-Access'] = a;
  const p = ses.get(previewKey(slug)); if (p) h['X-Shop-Preview'] = p;
  return h;
}
export function setAccess(slug, token) { ses.set(accessKey(slug), token); }
/** ?preview=<sleutel> uit de link onthouden (voor dit tabblad) en uit de adresbalk halen. */
export function takePreviewFromUrl(slug) {
  try {
    const u = new URL(window.location.href);
    const p = u.searchParams.get('preview');
    if (p && /^[A-Za-z0-9_-]{43}$/.test(p)) {
      ses.set(previewKey(slug), p);
      u.searchParams.delete('preview');
      window.history.replaceState(null, '', `${u.pathname}${u.search}${u.hash}`);
    }
    // ?lang=xx (hreflang-links): taal van de winkel kiezen (es = Spanje, es-419 = Latijns-Amerika).
    const lang = shopLanguageCode(u.searchParams.get('lang'));
    if (lang && window.localStorage.getItem('nimbi_language') !== lang) {
      window.localStorage.setItem('nimbi_language', lang);
      window.dispatchEvent(new Event('nimbi:language-changed')); // tNL leest de nieuwe taal en laadt haar zinnen
    }
  } catch { /* geen opslag */ }
  return ses.get(previewKey(slug));
}
export function stopPreview(slug) { ses.set(previewKey(slug), null); }
