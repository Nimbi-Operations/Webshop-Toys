// Storefront: de winkel op BASE_PATH (src/config.js). Alles via de publieke Storefront-API
// (/api/store/:slug): catalogus, product, winkelwagen, afrekenen (Mollie of testbetaling),
// bedankpagina, bestelling volgen (met factuur), klantaccount en wachtwoord herstellen.
// Paden (onder de root): /, /p/:ref, /winkelwagen, /afrekenen, /bedankt, /bestelling, /account, /wachtwoord,
// /abonnementen (kiezen en starten), /abonnement?token= (beheren via de link uit de mail),
// /verlanglijst/:token (gedeelde verlanglijst), /beoordelen (winkelier beoordelen), /retourneren (retourportaal,
// returns/ReturnPortal.jsx). Slimme widgets: ShopWidgets.jsx.
// Winkelinrichting (front/): huisstijl, aankondiging, kop met menu, footer, homepage-secties, /producten,
// /categorie/<pad>, wachtwoordpagina en voorbeeld.
// Webshop > CMS (front/CmsViews.jsx): /pagina/<slug> (ook landingspagina's), /merk/<slug>, /deal/<slug>, /deals en
// statische blokken per plek (aankondiging, onder het menu, homepage, boven overzichten, product, winkelwagen,
// afrekenen, boven de footer).

import React, { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { API_BASE_URL, SHOP_SLUG, BASE_PATH } from '../../config.js';
import { tNL, tNLt } from '../../i18n/tNL';
import { translateError, laadFoutmeldingen } from '../../i18n/translateError';
import { appConfirm } from '../../components/ui/appDialog';
import useGrowthTracking from './growth/useGrowthTracking';
import { WidgetRows, ProductExtras, Reviews, Questions, FreeShippingBar, ShopRating, RecentPurchases, NewsletterPopup, Assistant, WishlistShare,
  SharedWishlist, MerchantReviewForm, MerchantScore, Badges, MiniRating, useWidgetConfig, setEventsUrl, getSid, widgetFor, productHref } from './ShopWidgets';
import { productPath, refFromPath } from './productPath';
import { merchantHidden, setMerchantHidden, withMerchantPrivacy } from './merchantVisibility';
// Afrekenen en conversie: cookiebanner/pixels, afrekenen, bedankpagina, productpagina-extra's, account-extra's.
import ConsentBanner from './checkout/ConsentBanner';
import { CodeLogin, AddressBook } from './checkout/AccountPlus';
import { ProductTypeBox, productTypeLine, productTypeMissing, Purchases, AppointmentPage } from './checkout/ProductTypes'; // digitaal, afspraak, virtueel passen
import { BuyNowButton, QuickCheckoutButton, ExpressPayButtons } from './checkout/ExpressButtons';
import SocialLogin, { LinkedLogins } from './checkout/SocialLogin';
import { PasskeyLogin, PasskeyList } from './agents/Passkeys'; // passkeys voor klantaccounts (per winkel aan/uit)
import useWebMcp from './agents/webmcp'; // WebMCP-tools voor AI-browsers (per winkel aan/uit)
import { PushSettings } from './shopPush';
import { useProductExtras, ProductVideo, VideoThumb, videoMode, SizeChart, Personalisation, personalisationState, PreorderNotice, swatchColor } from './checkout/ProductPlus';
import { usePlusConfig, shopSlug, shopRoot, setShopSlug, LineProps } from './checkout/ui';
import { Err, Field, FormErrors, Check } from './formFields'; // naam en foutmelding bij het veld
import ApplySelect from './ApplySelect'; // taal en valuta: pas wisselen na Toepassen
import { track as trackShop } from './checkout/consent';
import { useShopTheme, ThemeStyle, AnnouncementBar, ShopHeader, ShopFooter, PasswordPage, PreviewBanner, useShopHead, useMenuItems, categoryFromSlug } from './front/ShopChrome';
import HomeSections from './front/HomeSections';
import EditorBrug, { EditDeel } from './front/EditorBrug'; // visuele editor (Nimbi CMS > Webshop)
import { CmsPageView, DealsOverview, CmsBlocks, CmsAnnouncement, BrandTeaser } from './front/CmsViews';
import { BlogIndex, BlogArticle } from './front/BlogViews'; // blog: kaarten op /blog, artikelpagina
import { StoreIcons } from './front/StoreChrome'; // kop in warenhuisstijl (layout.header = store)
import { InviteBanner, StoreAvailability, LoyaltyAccount } from './omni/OmniStorefront'; // omnichannel
import { shopHeaders, nodeSlug, PRODUCT_MEDIA, PRODUCT_IMG, productThumb, winkelLijst, winkelStart } from './front/themeKit';
import { metMailtaal } from './mailTaal.js'; // taal van de bezoeker mee bij verzoeken waar een klantmail uit volgt
import { SHOP_LANGUAGES, shopDict, translateTheme, translateTree, setShopTexts, tShop, shopLocale, countryName } from './front/shopTexts'; // winkelteksten in de taal van de bezoeker
// Stijl High-end (layout 'pro'/'hero'): kaarten, productpagina, categoriekop, knoppen in de kop.
import { ShopLook, cardChips } from './front/proKit';
import { colorwaysOf, initialColorway, variantsFor, imagesFor, switchColorway, shownVariant, firstVariant } from './front/colorways'; // kleurvarianten
import { ColorwayChoice } from './front/ColorwayChoice';
import { keuzeNaamVan, kiesMelding, maatFilter } from './front/keuze'; // naam van de keuze: maat, inhoud, opslag
import { useRegelFotos, RegelFoto } from './front/regelFoto'; // foto bij een regel in de winkelwagen
import UgcGallery from './front/UgcGallery'; // klantfoto's en social (shoppable galerij)
import { ProProductGrid } from './front/ProCards';
import { ProProductView, shownAttributes, attrLabel, attrValue } from './front/ProProduct';
import { CategoryHero, SortPills } from './front/CategoryHero';
import { ProHeaderIcons } from './front/ProChrome';
import { uitStijl, stijl, stijlenVan, useStijlen } from './front/stijlen'; // stijlen per branche, los geladen
import { ProIcon } from './front/ProIcons';
import { partDeliveries, returnCheckText, seasonAnnouncement } from './levering';
// Service, markten en A/B-testen: contact/berichten, markt (submap, valuta, ?mk=), testvarianten.
import { useShopService, applyAb, ContactPage, MessagesPage, OrderQuestion, ProductQuestionLink, SERVICE_PATHS } from './service/ShopService';
import { marketRoot, withMarket } from './service/marketState';
import { luiePagina } from './front/luiePagina'; // pagina's die pas laden als iemand ze opent
import { useShopMarketing, GiftProgress, FollowBrandButton, MailPreferences } from './marketing/ShopMarketing'; // webshop-marketing
import { initPromoTracking } from './growth/promoTracking'; // banner-meting
import { SizeAdviceNote, BracketingHint, MySizes } from './sizing/SizeAdvice'; // maatadvies en retourpreventie
import { useShopDonkerActief, zetShopDonker, SHOP_DONKER_CSS } from './front/shopDonker'; // donkere modus (knop in de footer)
import ProductSafety from './front/ProductSafety'; // productveiligheid (GPSR)
import { LEGAL_PATHS, MAIN_ID, LegalRoutes, legalFooterLinks, SkipLink, ReportLink, RankingNote } from './legal/LegalPages'; // herroepen, melden, sortering, toegankelijkheid
import { A11Y_CSS, productAlt } from './legal/a11y';
import { useCatalogus, BrandIndex, BrandSalePage, SellPage, KeuzehulpResultBar } from './front/CatalogusViews'; // merken A-Z, sale per merk, verkopen, keuzehulp
import { catalogFromQuery, catalogToSearch, keuzehulpOrder } from './front/catalogusKit';

const CheckoutPlus = luiePagina(() => import('./checkout/CheckoutPlus'));
const ThankYouPlus = luiePagina(() => import('./checkout/ThankYouPlus'));
const ReturnPortal = luiePagina(() => import('./returns/ReturnPortal'));

// Onderdelen van de branchestijlen: pas opgehaald als het thema van de winkel de stijl gebruikt (front/stijlen.js).
const SpeelgoedGrid = uitStijl('speelgoed', 'SpeelgoedGrid');
const SpeelgoedProductView = uitStijl('speelgoed', 'SpeelgoedProductView');
const SpeelgoedCart = uitStijl('speelgoed', 'SpeelgoedCart');
const SpeelgoedCategoryHead = uitStijl('speelgoed', 'SpeelgoedCategoryHead');

// Kleuren uit de huisstijl van de winkel (CSS-variabelen, front/themeKit.js); de waarde na de komma is de standaard.
const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)'; const LINE = 'var(--shop-border, #e5e7eb)'; const BG = 'var(--shop-surface, #fafafa)';
const btn = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const ghost = { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, borderRadius: 'var(--shop-radius, 0)', padding: '9px 14px', fontSize: 14, cursor: 'pointer' };
const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 16, background: 'var(--shop-bg, #fff)', color: INK };
const label = { display: 'block', fontSize: 13, fontWeight: 600, color: INK, margin: '0 0 6px' };
// Prijzen tonen in de gekozen valuta (afrekenen blijft in euro: eurReal).
let CUR = { code: 'EUR', rate: 1 };
const eurReal = (v) => (v == null ? '' : `€ ${Number(v).toFixed(2).replace('.', ',')}`);
const eur = (v) => {
  if (v == null) return '';
  if (CUR.code === 'EUR') return eurReal(v);
  try { return `≈ ${new Intl.NumberFormat(shopLocale(), { style: 'currency', currency: CUR.code }).format(Number(v) * CUR.rate)}`; } catch { return eurReal(v); }
};
const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
const store = { get: (k) => { try { return window.localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { if (v == null) window.localStorage.removeItem(k); else window.localStorage.setItem(k, v); } catch { /* geen opslag */ } } };
const textOnly = (html) => String(html || '').replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();

const shopLang = () => { try { return window.localStorage.getItem('nimbi_language') || 'nl'; } catch { return 'nl'; } };
function useApi(slug) {
  const base = `${API_BASE_URL}/api/store/${encodeURIComponent(slug)}`;
  const lang = shopLang();
  const adres = useCallback((path, method = 'GET') => {
    // Productteksten in de gekozen taal (als de winkel ze vertaald heeft).
    const withLang = method === 'GET' && lang !== 'nl' && /^\/products/.test(path) ? `${path}${path.includes('?') ? '&' : '?'}lang=${encodeURIComponent(lang)}` : path;
    return `${base}${withMarket(withLang, method)}`;
  }, [base, lang]);
  const api = useCallback(async (path, { method = 'GET', body, token, raw } = {}) => {
    // Toegang na de wachtwoordpagina of een voorbeeldlink (sessionStorage, front/themeKit.js).
    const res = await fetch(adres(path, method), { method, headers: { ...shopHeaders(slug), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(metMailtaal(path, method, body, lang)) : undefined });
    if (raw && res.ok) return res.blob();
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) { const e = new Error(translateError(j.message) || tNL("Er ging iets mis.")); e.field = j.field; e.status = res.status; e.code = j.code; e.redirect = j.redirect; throw e; }
    // Meldingen van de server ("Bedankt voor je review.") in de taal van de bezoeker.
    return j.data && typeof j.data === 'object' && typeof j.data.message === 'string' ? { ...j.data, message: translateError(j.data.message) } : j.data;
  }, [adres, slug, lang]);
  api.begin = (path) => winkelLijst(slug, adres(path)); // productlijst die al met de pagina meekwam (front/storeData.js)
  return api;
}

// root: BASE_PATH (src/config.js), eventueel met de submap van een markt.
function useRoute(root) {
  const read = () => ({ path: window.location.pathname.slice(root.length) || '/', query: new URLSearchParams(window.location.search) });
  const [route, setRoute] = useState(read);
  useEffect(() => { const on = () => setRoute(read()); window.addEventListener('popstate', on); return () => window.removeEventListener('popstate', on); });
  const go = useCallback((to) => { window.history.pushState(null, '', `${root}${to}`); setRoute(read()); window.scrollTo(0, 0); }, [root]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...route, go, root };
}

const safeDecode = (v) => { try { return decodeURIComponent(v); } catch { return null; } };
// ── Paginatitels (WCAG 2.4.2) ───────────────────────────────────────────────
// Schermen zonder eigen titel krijgen "<scherm> · <winkel>"; product-, blog-, merk- en CMS-schermen zetten hun titel zelf.
let SHOP_NAME = '';
const SCREEN_TITLES = {
  '/winkelwagen': () => tNL("Winkelwagen"), '/afrekenen': () => tNL("Afrekenen"), '/bedankt': () => tNL("Bedankt voor je bestelling"),
  '/bestelling': () => tNL("Bestelling volgen"), '/retourneren': () => tNL("Retourneren"), '/wachtwoord': () => tNL("Nieuw wachtwoord"),
  '/voorkeuren': () => tNL("Mailvoorkeuren"), '/verlanglijst': () => tNL("Verlanglijst"), '/vergelijken': () => tNL("Vergelijken"),
  '/snel-bestellen': () => tNL("Snel bestellen"), '/abonnementen': () => tNL("Abonnementen"), '/contact': () => tNL("Contact"),
  '/berichten': () => tNL("Berichten"), '/herroepen': () => tNL("Overeenkomst herroepen"), '/melden': () => tNL("Illegale inhoud melden"),
  '/sortering': () => tNL("Hoe we zoekresultaten sorteren"), '/toegankelijkheid': () => tNL("Toegankelijkheidsverklaring"),
};
// heading: de naam van het scherm als die uit de route volgt (categoriepagina); search: zoekterm (?q= op / of /producten).
export function screenTitle(path, shopName, { account = null, sale = false, search = '', heading = null } = {}) {
  const own = heading || ((path === '/' || path === '/producten') && search ? `${tNL("Zoekresultaten")}: ${search}`
    : path === '/account' ? (account ? tNL("Mijn account") : tNL("Inloggen"))
    : path === '/producten' ? (sale ? tNL("Sale") : tNL("Alle producten"))
      : SCREEN_TITLES[path]?.());
  return own ? `${own} · ${shopName}` : shopName;
}
/** Tekst voor een role="status"-regel: de nieuwe paginatitel na een klik naar een ander scherm (niet bij het laden). */
function useRouteMessage(path) {
  const [msg, setMsg] = useState('');
  const start = useRef(path); const moved = useRef(false);
  useEffect(() => {
    if (!moved.current && path === start.current) return undefined;
    moved.current = true;
    const t = setTimeout(() => setMsg(document.title), 800); // schermen met een eigen titel zetten die na het laden
    return () => clearTimeout(t);
  }, [path]);
  return msg;
}

// ── Zoekinzichten (anoniem, alleen tellingen): klik op zoekresultaat, product bekeken, in winkelwagen ──
let TRACK_URL = null;
const LASTQ = 'nimbi-shop-lastq';
const lastQuery = () => { try { return window.sessionStorage.getItem(LASTQ) || null; } catch { return null; } };
const setLastQuery = (q) => { try { if (q) window.sessionStorage.setItem(LASTQ, q); else window.sessionStorage.removeItem(LASTQ); } catch { /* geen opslag */ } };
function track(events) {
  if (!TRACK_URL || !events.length) return;
  // Met de anonieme sessie-ID: ook voor "anderen bekeken ook", recent bekeken en "voor jou".
  fetch(TRACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid: getSid(), events }), keepalive: true }).catch(() => {});
}

// ── Catalogus ────────────────────────────────────────────────────────────────
function ProductGrid({ items, go, onPick = null }) {
  const look = useContext(ShopLook);
  if (look.theme?.layout?.card_style === 'pro') return <ProProductGrid items={items} go={go} onPick={onPick} />;
  if (look.theme?.layout?.card_style === 'speelgoed') return <SpeelgoedGrid items={items} go={go} onPick={onPick} />;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'var(--shop-grid, repeat(auto-fill, minmax(170px, 1fr)))', gap: 18 }}>
      {items.map((p, i) => (
        <a key={p.ref} href={productHref(p)} onClick={(e) => { e.preventDefault(); if (onPick) onPick(p, i); go(productPath(p)); }} style={{ color: INK, textDecoration: 'none' }}>
          <div style={PRODUCT_MEDIA}>{p.image && <img src={p.image} alt={productAlt(p)} loading="lazy" style={PRODUCT_IMG} />}</div>
          <Badges items={p.badges} />
          <div style={{ fontSize: 12, color: SUB, marginTop: 8, textTransform: 'uppercase', letterSpacing: 0.4 }}>{p.brand}</div>
          <div style={{ fontSize: 14, margin: '2px 0 4px', lineHeight: 1.3 }}>{p.title}</div>
          <MiniRating rating={p.rating} />
          <CardColors p={p} />
          <div style={{ fontSize: 14, fontWeight: 700 }}>{p.list_price && <s style={{ color: SUB, fontWeight: 400, marginRight: 6 }}>{eur(p.list_price)}</s>}{eur(p.price)}</div>
          {p.sale_pct ? <div style={{ fontSize: 12, color: 'var(--shop-sale, #b91c1c)', fontWeight: 700 }}>-{p.sale_pct}%</div> : null}
          {p.in_stock === false && <div style={{ fontSize: 12, color: '#b91c1c' }}>{tNL("Uitverkocht")}</div>}
        </a>
      ))}
    </div>
  );
}

/** Kaart: "3 kleuren" met hoogstens 4 bolletjes als het product meer kleuren heeft (zelfde regel als de pro-kaart). */
export function CardColors({ p }) {
  const c = (p?.colors || []).filter(Boolean).length > 1 ? cardChips(p).find((x) => x.key === 'colors') : null;
  if (!c) return null;
  return (
    <div className="shop-card-colors" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: SUB, margin: '0 0 4px' }}>
      {c.dots?.length > 0 && <span aria-hidden="true" style={{ display: 'inline-flex' }}>{c.dots.map((d, k) => <i key={k} style={{ width: 10, height: 10, borderRadius: 999, background: d, border: '1px solid #d1d5db', marginLeft: k ? -3 : 0 }} />)}</span>}
      {c.label}
    </div>
  );
}

// Kleurnamen uit feeds → een bolletje (anders alleen de naam).
const SWATCH = { zwart: '#111', black: '#111', wit: '#fff', white: '#fff', grijs: '#9ca3af', grey: '#9ca3af', gray: '#9ca3af', blauw: '#2563eb', blue: '#2563eb', navy: '#1e3a8a', rood: '#dc2626', red: '#dc2626',
  groen: '#16a34a', green: '#16a34a', geel: '#facc15', yellow: '#facc15', roze: '#f472b6', pink: '#f472b6', paars: '#7c3aed', purple: '#7c3aed', oranje: '#f97316', orange: '#f97316',
  bruin: '#92400e', brown: '#92400e', beige: '#e7d8b8', camel: '#c19a6b', creme: '#f5f0e1', cream: '#f5f0e1', goud: '#d4af37', gold: '#d4af37', zilver: '#c0c0c0', silver: '#c0c0c0', khaki: '#b5a46b', taupe: '#8b7d6b', bordeaux: '#7f1d1d',
  meerkleurig: 'conic-gradient(#ef4444, #f59e0b, #facc15, #22c55e, #2563eb, #7c3aed, #ef4444)' };
// De kleurfilter heeft vaste basiskleuren (vaste lijst op de server): die vertalen we; een andere waarde blijft zoals hij is.
const colorLabel = (v) => ({ Zwart: tNL('Zwart'), Wit: tNL('Wit'), Grijs: tNL('Grijs'), Blauw: tNL('Blauw'), Rood: tNL('Rood'),
  Groen: tNL('Groen'), Geel: tNL('Geel'), Oranje: tNL('Oranje'), Roze: tNL('Roze'), Paars: tNL('Paars'), Bruin: tNL('Bruin'),
  Beige: tNL('Beige'), Zilver: tNL('Zilver'), Goud: tNL('Goud'), Meerkleurig: tNL('Meerkleurig') })[v] || v;
const swatchOf = (v) => { const k = String(v || '').toLowerCase().split(/[\s/-]+/).find((w) => SWATCH[w]); return k ? SWATCH[k] : null; };
const lastPart = (path) => String(path || '').split('>').map((x) => x.trim()).filter(Boolean).pop() || path;
// Korte namen voor categoriepaden; eindigen er meer op hetzelfde woord ("Jassen"), dan ook het niveau erboven.
const catLabels = (paths) => {
  const parts = paths.map((p) => String(p || '').split('>').map((x) => x.trim()).filter(Boolean));
  const seen = {};
  for (const ps of parts) { const k = (ps[ps.length - 1] || '').toLowerCase(); seen[k] = (seen[k] || 0) + 1; }
  return new Map(paths.map((p, i) => { const ps = parts[i]; const last = ps[ps.length - 1] || p; return [p, seen[last.toLowerCase()] > 1 && ps.length > 1 ? ps.slice(-2).join(' › ') : last]; }));
};
const FACET_PARAM = { brand: 'brands', category: 'categories', merchant: 'merchants', size: 'sizes', color: 'colors' };
// Standaardnamen van de filters komen Nederlands uit de API (search/merch.js DEFAULT_FACETS); die vertalen we hier.
// Een eigen naam uit een filtersjabloon (Webshop > Zoeken) laten we staan: die kiest de winkel zelf.
const FACET_NL = { category: 'Categorie', brand: 'Merk', merchant: 'Winkel', size: 'Maat', color: 'Kleur', price: 'Prijs', sale: 'Sale' };
const facetLabel = (f) => {
  if (f.label !== FACET_NL[f.key]) return f.label;
  return ({ category: tNL("Categorie"), brand: tNL("Merk"), merchant: tNL("Winkel"), size: tNL("Maat"), color: tNL("Kleur"), price: tNL("Prijs"), sale: tNL("Sale") })[f.key];
};

function Facet({ f, sel, toggle, setRange, setSale }) {
  const [min, setMin] = useState(''); const [max, setMax] = useState('');
  const [open, setOpen] = useState(false); const [zoek, setZoek] = useState('');
  const box = { borderTop: `1px solid ${LINE}`, padding: '12px 0' };
  const label = facetLabel(f);
  const head = <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>;
  if (f.type === 'range') {
    const apply = (e) => { e.preventDefault(); setRange(min, max); };
    return (
      <form style={box} onSubmit={apply}>{head}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input style={{ ...input, padding: '6px 8px' }} inputMode="decimal" placeholder={`€ ${f.min}`} value={min} onChange={(e) => setMin(e.target.value)} aria-label={tNL("Prijs vanaf")} onBlur={apply} />
          <span>–</span>
          <input style={{ ...input, padding: '6px 8px' }} inputMode="decimal" placeholder={`€ ${f.max}`} value={max} onChange={(e) => setMax(e.target.value)} aria-label={tNL("Prijs tot")} onBlur={apply} />
        </div>
      </form>
    );
  }
  if (f.type === 'toggle') return <div style={box}><label style={{ display: 'flex', gap: 8, fontSize: 14, cursor: 'pointer' }}><input type="checkbox" checked={!!f.selected} onChange={(e) => setSale(e.target.checked)} />{label} <span style={{ color: SUB }}>({f.count})</span></label></div>;
  const chosen = sel[f.key] || [];
  // "en N meer": met extra (overige waarden van de server) een knop die alles toont; zonder (oudere server) alleen tekst.
  const extra = Array.isArray(f.extra) ? f.extra : [];
  const all = open ? [...f.values, ...extra] : f.values;
  const term = zoek.trim().toLowerCase();
  const shown = open && term ? all.filter((v) => String(v.label || colorLabel(v.value) || v.value).toLowerCase().includes(term) || String(v.value).toLowerCase().includes(term)) : all;
  const linkBtn = { background: 'none', border: 0, padding: '6px 0 0', fontSize: 13, textDecoration: 'underline', cursor: 'pointer', color: INK, font: 'inherit' };
  const meer = f.more > 0 && extra.length > 0
    ? <>
        <button type="button" style={linkBtn} aria-expanded={open} onClick={() => { setOpen(!open); setZoek(''); }}>{open ? tNL("Minder tonen") : tNLt`Toon ${f.more} meer`}</button>
        {open && f.more > extra.length && <div style={{ fontSize: 12, color: SUB }}>{tNLt`en ${f.more - extra.length} meer`}</div>}
      </>
    : f.more > 0 ? <div style={{ fontSize: 12, color: SUB }}>{tNLt`en ${f.more} meer`}</div> : null;
  const zoekVeld = open && all.length > 15
    ? <input style={{ ...input, padding: '6px 8px', marginBottom: 8 }} type="search" value={zoek} onChange={(e) => setZoek(e.target.value)} placeholder={tNL("Zoeken")} aria-label={tNLt`Zoek in ${label}`} />
    : null;
  const leeg = open && term && !shown.length ? <div style={{ fontSize: 13, color: SUB }}>{tNL("Niets gevonden.")}</div> : null;
  if (f.type === 'swatch') {
    return (
      <div style={box}>{head}{zoekVeld}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {shown.map((v) => {
            const on = chosen.includes(v.value); const c = swatchOf(v.value);
            return (
              <button key={v.value} type="button" onClick={() => toggle(f.key, v.value)} aria-pressed={on} title={`${colorLabel(v.value)} (${v.count})`}
                style={{ display: 'flex', gap: 6, alignItems: 'center', border: `1px solid ${on ? INK : LINE}`, background: '#fff', padding: '4px 8px', fontSize: 13, cursor: 'pointer', borderRadius: 999 }}>
                {c && <span style={{ width: 14, height: 14, borderRadius: 999, background: c, border: '1px solid #d1d5db' }} />}{colorLabel(v.value)}
              </button>
            );
          })}
        </div>{leeg}{meer}
      </div>
    );
  }
  const labels = f.key === 'category' ? catLabels(all.map((v) => v.value)) : null;
  return (
    <div style={box}>{head}{zoekVeld}
      {shown.map((v) => {
        const on = f.key === 'merchant' ? chosen.includes(v.value) : chosen.map((x) => String(x).toLowerCase()).includes(String(v.value).toLowerCase());
        return (
          <label key={v.value} title={v.value} style={{ display: 'flex', gap: 8, fontSize: 14, padding: '3px 0', cursor: 'pointer' }}>
            <input type="checkbox" checked={on} onChange={() => toggle(f.key, v.value)} />
            <span style={{ flex: 1 }}>{labels ? labels.get(v.value) : (v.label || v.value)}</span><span style={{ color: SUB }}>{v.count}</span>
          </label>
        );
      })}
      {leeg}{meer}
    </div>
  );
}

const emptySel = { brand: [], category: [], merchant: [], size: [], color: [] };

/** Knoop in de categorieboom bij een pad (hoofdletters maken niet uit), met de weg ernaartoe. */
function findCategory(tree, path) {
  const want = String(path || '').split('>').map((x) => x.trim().toLowerCase()).filter(Boolean).join(' > ');
  const walk = (nodes, trail) => {
    for (const n of nodes || []) {
      const t = [...trail, n];
      if (n.path.toLowerCase() === want) return t;
      if (want.startsWith(`${n.path.toLowerCase()} > `)) { const f = walk(n.children, t); if (f) return f; }
    }
    return null;
  };
  return want ? walk(tree, []) : null;
}

// Titel zoals "Heren horloges" / "Meisjes jurken": de doelgroep erbij als die in het pad zit. De doelgroep herkennen aan
// de Nederlandse naam (name_nl, als de boom vertaald is). In een andere taal de vertaalde hele titel uit de woordenlijst
// van de winkel, anders alleen de categorienaam (het kruimelpad toont de doelgroep al).
function categoryTitle(trail) {
  const node = trail[trail.length - 1];
  const nl = (n) => n?.name_nl || n?.name;
  const aud = ['Dames', 'Heren', 'Kinderen'].includes(nl(trail[0])) ? trail[0] : null;
  const who = aud && nl(aud) === 'Kinderen' && ['Meisjes', 'Jongens'].includes(nl(trail[1])) ? trail[1] : aud;
  if (!who || who === node) return node.name;
  const nlTitle = `${nl(who)} ${nl(node)}`;
  if (!node.name_nl) return nlTitle;
  const t = tShop(nlTitle);
  return t !== nlTitle ? t : node.name;
}

// Categorieën zijn navigatie, geen filter: kruimelpad, titel en de subcategorieën als knoppen (zoals een modewinkel).
function CategoryNav({ tree, path, go, showTitle, showTrail = true, attrs = null, attr = '', setAttr = null }) {
  const look = useContext(ShopLook); // eigen categoriekop per stijl
  const trail = findCategory(tree, path);
  const node = trail ? trail[trail.length - 1] : null;
  const kids = node ? node.children : (tree || []);
  // Eigen webadres van de categorie (eigen categorieboom), anders afgeleid van het pad.
  const href = (n) => `categorie/${nodeSlug(n)}`;
  const open = (e, n) => { e.preventDefault(); go(`/categorie/${nodeSlug(n)}`); };
  const crumb = { color: SUB, textDecoration: 'none' };
  if (!node && !kids.length) return null;
  return (
    <div style={{ marginBottom: 18 }}>
      {trail && showTrail && (
        <nav aria-label={tNL("Kruimelpad")} className="shop-crumbs" style={{ fontSize: 14, marginBottom: 8 }}>
          <a className="shop-tap" href="./" onClick={(e) => { e.preventDefault(); go('/producten'); }} style={crumb}>{tNL("Alle producten")}</a>
          {trail.map((n, i) => (
            <span key={n.path}>
              <span aria-hidden="true" style={{ color: SUB, margin: '0 6px' }}>/</span>
              {i === trail.length - 1 ? <span aria-current="page" style={{ color: INK, textDecoration: 'underline' }}>{n.name}</span> : <a className="shop-tap" href={href(n)} onClick={(e) => open(e, n)} style={crumb}>{n.name}</a>}
            </span>
          ))}
        </nav>
      )}
      {node && showTitle && <h1 style={{ fontSize: 26, margin: '0 0 12px', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.5 }}>{categoryTitle(trail)}</h1>}
      {kids.length > 0 && (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: node ? 'center' : 'flex-start' }} aria-label={tNL("Categorieën")}>
          {kids.map((k) => (
            <a key={k.path} href={href(k)} onClick={(e) => open(e, k)}
              style={{ border: `1px solid ${LINE}`, borderRadius: 999, padding: '7px 16px', fontSize: 14, color: INK, textDecoration: 'none', background: 'var(--shop-bg, #fff)' }}>
              {k.name} <span style={{ color: SUB, fontSize: 12 }}>{k.count}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// Categoriepagina (/categorie/...): de categorie uit het pad plus de overige filters uit het adres (?maat=42).
// useMemo: een nieuwe query bij elke render zette de gekozen filters steeds terug (bijv. na een klik op het hartje).
function CategoryCatalog({ catPath, query, ...rest }) {
  const q = useMemo(() => { const x = new URLSearchParams(query); x.set('categorie', catPath); return x; }, [catPath, query]);
  return <Catalog {...rest} query={q} listing pathCategory={catPath} />;
}

// listing: een productoverzicht (alle producten, categorie, collectie, zoeken/filter) → CMS-blokken "boven overzichten".
function Catalog({ api, go, query, collection = null, addLines = null, embedded = false, tree = null, root = '', listing = false, pathCategory = null, titled = false }) {
  const look = useContext(ShopLook);
  const [bundles, setBundles] = useState([]);
  const [bmsg, setBmsg] = useState(null);
  const [attrs, setAttrs] = useState([]);
  const [attrsReady, setAttrsReady] = useState(false); // de kenmerken van de filters zijn opgehaald
  const [cols, setCols] = useState([]);
  const [col, setCol] = useState(null);
  const fromQuery = () => ({ ...emptySel, ...catalogFromQuery(query).sel }); // ?merk=A|B&maat=&kleur= (keuzehulp, catalogusKit)
  const [search, setSearch] = useState(query.get('q') || '');
  const [sel, setSel] = useState(fromQuery);
  const [f, setF] = useState({ sort: query.get('sort') || '', attr: '', min: '', max: '', ...catalogFromQuery(query).extra, sale: query.get('sale') === '1' }); // ?sale=1 en ?sort= uit links (Sale-menu, Shop alles)
  const [res, setRes] = useState(null);
  const [items, setItems] = useState([]);
  const [offset, setOffset] = useState(0);
  const [err, setErr] = useState(null);
  const [fallback, setFallback] = useState([]);
  const [showFilters, setShowFilters] = useState(() => { try { return window.matchMedia('(min-width: 800px)').matches; } catch { return true; } });
  // Slim zoeken: filters die de winkel uit de zoekterm haalde; weghalen = zoeken zoals getypt.
  const [understand, setUnderstand] = useState(true);
  useEffect(() => {
    api('/attributes').then(setAttrs).catch(() => {}).finally(() => setAttrsReady(true));
    if (!collection) { api('/collections').then(setCols).catch(() => {}); api('/bundles').then(setBundles).catch(() => {}); }
  }, [api, collection]);
  useEffect(() => { setSearch(query.get('q') || ''); setSel(fromQuery()); setOffset(0); setUnderstand(true); if (query.get('sale') || query.get('sort') || query.get('keuzehulp') || query.get('kenmerk')) setF((x) => ({ ...x, ...(query.get('keuzehulp') || query.get('kenmerk') ? catalogFromQuery(query).extra : {}), sale: query.get('sale') === '1', sort: query.get('sort') || x.sort })); }, [query]); // eslint-disable-line react-hooks/exhaustive-deps
  // Gekozen filters in het adres (zonder nieuwe stap in de geschiedenis): terug, vernieuwen en delen houden de selectie.
  const syncUrl = !embedded && !collection && (listing || !!search);
  useEffect(() => {
    if (!syncUrl) return;
    try {
      const next = catalogToSearch(window.location.search, sel, f, { omitCategory: pathCategory });
      if (next !== window.location.search) window.history.replaceState(window.history.state, '', `${window.location.pathname}${next}${window.location.hash}`);
    } catch { /* geen geschiedenis: filters werken toch */ }
  }, [syncUrl, sel, f.min, f.max, f.attr, f.sale, f.sort, pathCategory]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const [ak, av] = f.attr ? f.attr.split('=') : [];
    const qs = new URLSearchParams({ limit: '24', offset: String(offset), facets: 'true', ...(f.sort ? { sort: f.sort } : {}), ...(search ? { search } : {}),
      ...(ak ? { attr_key: ak, attr_value: av } : {}), ...(f.min ? { min_price: f.min } : {}), ...(f.max ? { max_price: f.max } : {}), ...(f.sale ? { sale: 'true' } : {}), ...(understand ? {} : { understand: 'false' }) });
    for (const [k, p] of Object.entries(FACET_PARAM)) if (sel[k].length) qs.set(p, sel[k].join('|'));
    const url = collection ? `/collections/${encodeURIComponent(collection)}?${new URLSearchParams({ limit: '24', offset: String(offset), ...(f.sort ? { sort: f.sort } : {}) })}` : `/products?${qs}`;
    setErr(null);
    api(url).then((d) => {
      if (d.redirect) { if (/^https?:\/\//i.test(d.redirect)) window.location.assign(d.redirect); else go(d.redirect); return; }
      setCol(d.collection || null); setRes(d); setItems((x) => (offset ? [...x, ...d.products] : d.products));
      setLastQuery(search || null);
    }).catch((e) => setErr(e.message));
  }, [api, f, sel, search, offset, collection, understand]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (collection && col?.title) document.title = SHOP_NAME ? `${col.title} · ${SHOP_NAME}` : col.title; }, [collection, col?.title]); // paginatitel collectie (WCAG 2.4.2)
  // Niets gevonden: laat in elk geval de populairste producten zien.
  useEffect(() => {
    if (!collection && search && res && res.total === 0 && !res.redirect) api('/products?limit=8').then((d) => setFallback(d.products || [])).catch(() => setFallback([]));
    else setFallback([]);
  }, [api, res, search, collection]);
  const toggle = (key, value) => { setSel((s) => { const has = s[key].map((x) => String(x).toLowerCase()).includes(String(value).toLowerCase()); return { ...s, [key]: has ? s[key].filter((x) => String(x).toLowerCase() !== String(value).toLowerCase()) : (key === 'category' ? [value] : [...s[key], value]) }; }); setOffset(0); };
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })); setOffset(0); };
  const clearAll = () => { setSel(emptySel); setF((x) => ({ ...x, attr: '', min: '', max: '', sale: false })); setOffset(0); };
  const smal = useNarrow();
  const leeg = !!res && !res.total && !!search && !Object.values(sel).some((x) => x.length) && !f.min && !f.max && !f.sale && !f.attr; // niets gevonden: niets te filteren of te sorteren
  const sel2 = { ...input, width: 'auto', minWidth: 150, padding: '8px 10px', fontSize: 14 };
  const facets = res?.facets || [];
  // Een stijl kan de kenmerkfilters vooraan zetten, per categorie kiezen welke tellen en filternamen aanpassen.
  const looks = look?.winkel?.filters || {};
  const attrFilters = (looks.attrs ? looks.attrs(attrs, sel.category[0] || pathCategory) : attrs).map((a) => (
    <div key={a.key} className="shop-filter-attr" style={{ borderTop: `1px solid ${LINE}`, padding: '12px 0' }}>
      <select style={{ ...sel2, width: '100%' }} value={f.attr.startsWith(`${a.key}=`) ? f.attr : ''} onChange={set('attr')} aria-label={a.label}><option value="">{a.label}</option>{a.values.map((v) => <option key={v.value} value={`${a.key}=${v.value}`}>{v.value} ({v.products})</option>)}</select>
    </div>
  ));
  // De categorie staat in het kruimelpad, niet als filterknop.
  const chips = [...Object.entries(sel).filter(([k]) => k !== 'category' || !tree).flatMap(([k, vals]) => vals.map((v) => ({ k, v, label: k === 'category' ? tShop(lastPart(v)) : v }))),
    ...(f.min || f.max ? [{ k: 'price', label: `€ ${f.min || '0'} – ${f.max || '…'}` }] : []), ...(f.sale ? [{ k: 'sale', label: tNL("Sale") }] : [])];
  const onPick = (p, i) => { if (search) track([{ type: 'click', ref: p.ref, query: search, position: offset + i + 1 }]); };
  const total = res?.total || 0;
  // CMS: blokken boven het overzicht (met merk/categorie als context) en een merkkop bij precies één merk.
  const oneBrand = sel.brand.length === 1 ? sel.brand[0] : null;
  const oneCat = sel.category.length === 1 ? sel.category[0] : null;
  // Stijl High-end: donkere categoriekop met kruimelpad, merken en voordelen; sorteren als knoppen.
  const hero = ['hero', 'speelgoed'].includes(look.theme?.layout?.category_header) && listing && !search && !collection;
  let heroEl = null;
  if (hero) {
    const trail = tree && oneCat ? findCategory(tree, oneCat) : null;
    const node = trail ? trail[trail.length - 1] : null;
    const crumbs = [{ label: tNL("Home"), to: '/' }, { label: tNL("Alle producten"), to: '/producten' },
      ...(trail || []).map((n) => ({ label: n.name, to: `/categorie/${nodeSlug(n)}` }))];
    const title = node ? categoryTitle(trail) : (oneBrand || (f.sale ? tNL("Sale") : tNL("Alle producten")));
    const eyebrow = trail && trail.length > 1 ? trail[trail.length - 2].name : (oneBrand ? tNL("Merk") : tNL("Collectie"));
    const uspSec = (look.theme?.home?.sections || []).find((x) => x?.type === 'usp_bar' && x.enabled !== false);
    const usps = (uspSec?.settings?.items || []).map((x) => x?.text).filter(Boolean).slice(0, 4);
    if (!usps.length) { if (returnCheckText(look.info)) usps.push(returnCheckText(look.info)); usps.push(tNL("Veilig betalen")); }
    heroEl = <CategoryHero crumbs={crumbs} eyebrow={eyebrow} title={title} total={res ? total : null} laden={!res && !err} facets={facets} usps={usps} resultsId="shop-results" root={root} go={go}
      onBrand={(b) => toggle('brand', b)} />;
    // Stijl Speelgoed en baby: kop met leeftijdsknoppen en subcategorieën.
    if (look.theme.layout.category_header === 'speelgoed') heroEl = <SpeelgoedCategoryHead crumbs={crumbs} title={title} total={res ? total : null} kids={node ? node.children : tree}
      attrs={attrs} attr={f.attr} onAttr={(v) => { setF((x) => ({ ...x, attr: v })); setOffset(0); }} root={root} go={go} />;
  }
  // Ook zolang de resultaten laden staat de filterknop er al, anders schuift de lijst op een telefoon omlaag.
  const filterKnop = !collection && (!res || facets.some((fc) => fc.key !== 'category')) ? (
    <button type="button" className="shop-filter-knop" style={{ ...ghost, ...(smal ? {} : { width: '100%', marginBottom: 6 }) }} onClick={() => setShowFilters((x) => !x)} aria-expanded={showFilters}>{showFilters ? tNL("Filters verbergen") : tNLt`Filters${chips.length ? ` (${chips.length})` : ''}`}</button>
  ) : null;
  const sorteer = hero ? <SortPills value={f.sort} onChange={(v) => { setF((x) => ({ ...x, sort: v })); setOffset(0); }} total={res ? total : null} /> : (
            <select style={sel2} value={f.sort} onChange={set('sort')} aria-label={tNL("Sorteren")}>
              <option value="">{tNL("Aanbevolen")}</option><option value="popular">{tNL("Populair")}</option><option value="newest">{tNL("Nieuwste")}</option>
              <option value="price_asc">{tNL("Prijs laag-hoog")}</option><option value="price_desc">{tNL("Prijs hoog-laag")}</option><option value="title">{tNL("Naam")}</option>
            </select>
  );
  const chipRij = (
          <>
            {chips.map((c) => (
              <button key={`${c.k}-${c.v || c.label}`} type="button" style={{ ...ghost, padding: '5px 10px', fontSize: 13, borderRadius: 999 }}
                onClick={() => { if (c.k === 'price') { setF((x) => ({ ...x, min: '', max: '' })); setOffset(0); } else if (c.k === 'sale') { setF((x) => ({ ...x, sale: false })); setOffset(0); } else toggle(c.k, c.v); }}
                aria-label={tNLt`Filter ${c.label} weghalen`}>{c.label} ×</button>
            ))}
            {chips.length > 1 && <button type="button" style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }} onClick={clearAll}>{tNL("Alles wissen")}</button>}
          </>
  );
  return (
    <div>
      {heroEl}
      <Err text={err} />
      {col && <div style={{ marginBottom: 20 }}>{col.image && <img src={col.image} alt="" style={{ width: '100%', maxHeight: 260, objectFit: 'cover', marginBottom: 12 }} />}<h1 style={{ fontSize: 26, margin: 0 }}>{col.title}</h1>{col.description && <p style={{ color: SUB }}>{col.description}</p>}</div>}
      {(listing || search || chips.length > 0) && <CmsBlocks api={api} placement="category_top" brand={oneBrand} category={oneCat} root={root} go={go} />}
      {oneBrand && !collection && <BrandTeaser api={api} brand={oneBrand} root={root} go={go} variant="header" />}
      {/* Collecties en voordeelsets alleen in de hele catalogus, niet op een categoriepagina. */}
      {!collection && !search && !embedded && !sel.category.length && cols.length > 0 && (
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', marginBottom: 18, paddingBottom: 4 }}>
          {cols.map((c) => (
            <a key={c.handle} href={`c/${c.handle}`} onClick={(e) => { e.preventDefault(); go(`/c/${encodeURIComponent(c.handle)}`); }}
              style={{ flex: '0 0 auto', border: `1px solid ${LINE}`, padding: c.image ? 0 : '10px 16px', color: INK, textDecoration: 'none', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10 }}>
              {c.image && <img src={c.image} alt="" style={{ width: 64, height: 64, objectFit: 'cover' }} />}<span style={{ paddingRight: c.image ? 14 : 0 }}>{c.title}</span>
            </a>
          ))}
        </div>
      )}
      {!collection && !search && !sel.category.length && bundles.length > 0 && addLines && (
        <div style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 18 }}>{tNL("Voordeelsets")}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
            {bundles.map((b) => (<div key={b.handle} style={{ border: `1px solid ${LINE}`, padding: 12 }}>
              {b.image && <img src={b.image} alt="" style={{ width: '100%', height: 160, objectFit: 'cover' }} />}
              <div style={{ fontWeight: 700, marginTop: 6 }}>{b.title}</div><div style={{ fontSize: 13, color: SUB }}>{b.items.map((i) => `${i.quantity}× ${i.title || ''}`).join(', ')}</div>
              <div style={{ fontWeight: 700, margin: '6px 0' }}>{eur(b.price)}</div>
              <button type="button" style={btn} onClick={async () => { try { await addLines([{ ref: b.ref, sku_ref: 'bundle', quantity: 1 }]); setBmsg(tNL("In je winkelwagen gelegd.")); } catch (e) { setBmsg(e.message); } }}>{tNL("In winkelwagen")}</button>
            </div>))}
          </div>
          {bmsg && <p style={{ fontSize: 14 }}>{bmsg}</p>}
        </div>
      )}
      {res?.banner && (
        <a href={res.banner.link || undefined} onClick={(e) => { if (res.banner.link && res.banner.link.startsWith('/')) { e.preventDefault(); go(res.banner.link); } }}
          style={{ display: 'flex', gap: 16, alignItems: 'center', background: BG, border: `1px solid ${LINE}`, padding: res.banner.image ? 0 : 16, marginBottom: 16, color: INK, textDecoration: 'none' }}>
          {res.banner.image && <img src={res.banner.image} alt="" style={{ width: 200, maxWidth: '40%', height: 110, objectFit: 'cover' }} />}
          <div style={{ padding: res.banner.image ? 12 : 0 }}>{res.banner.title && <div style={{ fontSize: 18, fontWeight: 700 }}>{res.banner.title}</div>}{res.banner.text && <div style={{ fontSize: 14, color: SUB }}>{res.banner.text}</div>}</div>
        </a>
      )}
      {/* Startpagina-lijsten alleen in de hele catalogus: een categorie is geen chip meer, dus apart uitsluiten. */}
      {!collection && !search && !embedded && !sel.category.length && chips.length === 0 && offset === 0 && <WidgetRows api={api} page="home" go={go} />}
      {!collection && !search && tree && look.theme?.layout?.category_header !== 'speelgoed' && <CategoryNav tree={tree} path={sel.category[0] || null} go={go} showTitle={!embedded && !hero} showTrail={!hero}
        attrs={attrsReady ? attrs : null} attr={f.attr} setAttr={(v) => { setF((x) => ({ ...x, attr: v })); setOffset(0); }} />}
      {!collection && !search && sel.category.length === 1 && chips.length === (tree ? 0 : 1) && offset === 0 && <WidgetRows key={sel.category[0]} api={api} page="category" category={sel.category[0]} go={go} />}
      {search && res?.corrected_query && <p style={{ fontSize: 15 }}>{tNLt`Geen resultaten voor "${search}". We tonen resultaten voor "${res.corrected_query}".`}</p>}
      {/* De kop staat er al (onzichtbaar) zolang de resultaten laden, zodat de lijst niet omlaag schuift als hij verschijnt. */}
      {search && !res?.corrected_query && <h1 style={{ fontSize: 20, margin: '0 0 12px', visibility: res ? undefined : 'hidden' }}>{res ? tNLt`${total} resultaten voor "${search}"` : search}</h1>}
      {/* Overzicht zonder zoekterm, categorie, collectie of donkere kop: toch één paginatitel (toegankelijkheid, SEO). */}
      {listing && (!embedded || titled) && !search && !collection && !hero && !sel.category.length && <h1 style={{ fontSize: 22, margin: '0 0 12px' }}>{oneBrand || (f.sale ? tNL("Sale") : tNL("Alle producten"))}</h1>}
      {search && res?.understood?.filters?.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '-4px 0 12px', fontSize: 14 }}>
          <span style={{ color: SUB }}>{tNL("Gefilterd op")}:</span>
          {res.understood.filters.map((x) => <span key={`${x.key}-${x.value}`} style={{ border: `1px solid ${LINE}`, borderRadius: 999, padding: '3px 10px' }}>{understoodLabel(x)}</span>)}
          <button type="button" style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, color: INK }} onClick={() => { setUnderstand(false); setOffset(0); }}>{tNL("Zoek zonder deze filters")}</button>
        </div>
      )}
      {/* Op een telefoon staan Filters en sorteren samen boven de lijst; het paneel opent eronder. */}
      {smal && !leeg && <div className="shop-lijst-balk" id={hero ? 'shop-results' : undefined} style={{ scrollMarginTop: hero ? 90 : undefined }}>{filterKnop}{sorteer}</div>}
      {smal && !leeg && <div className="shop-lijst-regel">
            {chipRij}
            {!search && <span style={{ visibility: res ? undefined : 'hidden' }}>{tNLt`${total} producten`}</span>}
            <RankingNote go={go} root={root} />
      </div>}
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {filterKnop && (!smal || showFilters) && (
          <aside style={{ flex: '1 1 220px', maxWidth: showFilters && !smal ? 280 : 'none', minWidth: 200 }} aria-label={tNL("Filters")}>
            {smal ? <button type="button" className="shop-filter-dicht" style={ghost} onClick={() => setShowFilters(false)} aria-expanded>{tNL("Filters verbergen")}</button> : filterKnop}
            {showFilters && <>
              {looks.specsFirst && attrFilters}
              {facets.filter((fc) => fc.key !== 'category').map((fc) => <Facet key={`${fc.key}-${fc.key === 'price' ? `${f.min}-${f.max}` : ''}`} f={looks.label?.(fc) || maatFilter(fc, stijl(look.theme?.layout?.product_page)?.keuzeNaam)} sel={sel}
                toggle={toggle} setRange={(a, b) => { setF((x) => ({ ...x, min: a, max: b })); setOffset(0); }} setSale={(v) => { setF((x) => ({ ...x, sale: v })); setOffset(0); }} />)}
              {!looks.specsFirst && attrFilters}
            </>}
          </aside>
        )}
        {/* Tot de resultaten er zijn een schermhoogte vrijhouden: anders staat de voettekst in beeld en springt die weg. */}
        <div id={hero && !smal ? 'shop-results' : undefined} style={{ flex: '999 1 420px', minWidth: 0, minHeight: res || embedded ? undefined : '100vh', scrollMarginTop: hero ? 140 : undefined }}>
          {hero && !smal && sorteer}
          {!smal && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14, alignItems: 'center' }}>
            {chipRij}
            <span style={{ flex: 1 }} />
            {!search && !hero && <span style={{ color: SUB, fontSize: 14 }}>{tNLt`${total} producten`}</span>}
            {!hero && sorteer}
            <RankingNote go={go} root={root} />
          </div>}
          {res && total === 0 && (
            <div className="shop-leeg" style={{ padding: '24px 0' }}>
              <p style={{ fontSize: 15 }}>{search ? tNLt`Niets gevonden voor "${search}". Probeer een ander woord of minder filters.` : tNL("Geen producten met deze filters.")}</p>
              {chips.length > 0 && <button type="button" style={ghost} onClick={clearAll}>{tNL("Filters wissen")}</button>}
              {search && <WidgetRows key={search} api={api} page="search_empty" go={go}
                fallback={fallback.length > 0 ? <><h2 style={{ fontSize: 18, marginTop: 24 }}>{tNL("Populair in de winkel")}</h2><ProductGrid items={fallback} go={go} /></> : null} />}
            </div>
          )}
          <ProductGrid items={items} go={go} onPick={onPick} />
          {items.length < total && <div style={{ textAlign: 'center', marginTop: 24 }}><button type="button" style={{ ...ghost, minHeight: 44 }} onClick={() => setOffset(items.length)}>{tNL("Meer laden")}</button></div>}
        </div>
      </div>
    </div>
  );
}

// Smal scherm (telefoon): kortere teksten waar de ruimte op is.
function useNarrow(query = '(max-width: 800px)') {
  const get = () => { try { return window.matchMedia(query).matches; } catch { return false; } };
  const [narrow, setNarrow] = useState(get);
  useEffect(() => {
    let m; try { m = window.matchMedia(query); } catch { return undefined; }
    const on = () => setNarrow(m.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, [query]);
  return narrow;
}

// Slim zoeken: labels voor de filters die de winkel uit de zoekterm haalde.
const understoodLabel = (x) => (x.key === 'max_price' ? `${tNL("tot")} ${eur(x.value)}` : x.key === 'min_price' ? `${tNL("vanaf")} ${eur(x.value)}`
  : x.key === 'color' ? colorLabel(String(x.value).charAt(0).toUpperCase() + String(x.value).slice(1)) : x.value);

// Zoeken met een foto (alleen als de winkel het aanzet): de foto gaat alleen naar de zoekfunctie en wordt niet
// bewaard. De uitkomst blijft in deze tab (sessionStorage), zodat terug van een product weer de resultaten toont.
const PHOTO_KEY = 'nimbi-shop-photo';
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX = 5 * 1024 * 1024;
function usePhotoSearch(api) {
  const [on, setOn] = useState(false);
  useEffect(() => { let live = true; api('/search/ai').then((d) => { if (live) setOn(!!d?.photo_search); }).catch(() => {}); return () => { live = false; }; }, [api]);
  return on;
}
async function sendPhoto(file) {
  const slug = shopSlug();
  const qs = new URLSearchParams({ sid: getSid() || '', limit: '48' });
  const lang = shopLang();
  if (lang !== 'nl') qs.set('lang', lang);
  const res = await fetch(`${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/search/photo?${qs}`, { method: 'POST', headers: { ...shopHeaders(slug), 'Content-Type': file.type }, body: file });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.ok === false) throw new Error(translateError(j.message) || tNL("Zoeken met je foto lukte niet. Probeer het opnieuw."));
  return j.data;
}
function PhotoButton({ go }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const ref = React.useRef(null);
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr(null);
    if (!PHOTO_TYPES.includes(file.type)) { setErr(tNL("Gebruik een foto in jpg, png of webp.")); return; }
    if (file.size > PHOTO_MAX) { setErr(tNL("De foto is te groot: maximaal 5 MB.")); return; }
    setBusy(true);
    try {
      const d = await sendPhoto(file);
      try { window.sessionStorage.setItem(PHOTO_KEY, JSON.stringify({ query: d.query, products: d.products, total: d.total })); } catch { /* geen opslag */ }
      go('/foto');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <input ref={ref} type="file" accept={PHOTO_TYPES.join(',')} onChange={pick} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} aria-label={tNL("Zoeken met een foto")} title={tNL("Zoeken met een foto")}
        style={{ background: 'none', border: 0, padding: '0 8px', cursor: busy ? 'wait' : 'pointer', color: SUB, display: 'inline-flex', alignItems: 'center' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
        </svg>
      </button>
      {(busy || err) && (
        <span role={err ? 'alert' : 'status'} style={{ position: 'absolute', top: '100%', right: 0, zIndex: 11, background: '#fff', border: `1px solid ${LINE}`, padding: '6px 10px', fontSize: 13, width: 240, color: err ? '#991b1b' : INK }}>
          {err || tNL("Je foto wordt bekeken…")}
          {!err && <span style={{ display: 'block', color: SUB, marginTop: 2 }}>{tNL("We bewaren je foto niet.")}</span>}
        </span>
      )}
    </span>
  );
}
function PhotoResults({ go }) {
  const [d] = useState(() => { try { return JSON.parse(window.sessionStorage.getItem(PHOTO_KEY) || 'null'); } catch { return null; } });
  if (!d) return <p style={{ fontSize: 15 }}>{tNL("Kies een foto met de cameraknop in het zoekveld.")}</p>;
  return (
    <div>
      <h1 style={{ fontSize: 20, margin: '0 0 6px' }}>{tNL("Producten die op je foto lijken")}</h1>
      {d.query && <p style={{ fontSize: 14, color: SUB, margin: '0 0 6px' }}>{tNL("We zagen")}: <button type="button" style={{ background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', fontSize: 14, color: INK }} onClick={() => go(`/?q=${encodeURIComponent(d.query)}`)}>{d.query}</button></p>}
      <p style={{ fontSize: 13, color: SUB, margin: '0 0 16px' }}>{tNL("Je foto is alleen gebruikt om te zoeken en is niet bewaard.")}</p>
      {d.products?.length ? <ProductGrid items={d.products} go={go} /> : <p style={{ fontSize: 15 }}>{tNL("Niets gevonden dat op je foto lijkt. Probeer een andere foto of zoek met woorden.")}</p>}
    </div>
  );
}

function SearchBox({ api, go, pro = false }) {
  const [q, setQ] = useState('');
  const [s, setS] = useState(null);
  const narrow = useNarrow();
  useEffect(() => {
    if (q.trim().length < 2) { setS(null); return undefined; }
    const t = setTimeout(() => api(`/suggest?q=${encodeURIComponent(q)}`).then(setS).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [api, q]);
  const photoOn = usePhotoSearch(api);
  const pick = (to) => { setS(null); setQ(''); go(to); };
  const item = { display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 0, padding: '8px 12px', cursor: 'pointer', fontSize: 14, color: INK };
  const n = s ? (s.queries?.length || 0) + s.products.length + s.brands.length + s.categories.length : 0;
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) pick(`/?q=${encodeURIComponent(q.trim())}`); }} style={{ flex: '1 1 220px', position: 'relative' }}>
      {pro && <ProIcon name="search" size={18} style={{ color: SUB, flex: '0 0 auto' }} />}
      <input style={pro ? undefined : { ...input, padding: '8px 12px' }} type="search" placeholder={pro && !narrow ? tNL("Zoek op product, merk of categorie") : tNL("Zoek een product of merk")} value={q} onChange={(e) => setQ(e.target.value)} aria-autocomplete="list" aria-label={tNL("Zoeken")} />
      {photoOn && <PhotoButton go={go} />}
      {pro && <button type="submit" className="shop-pro-search-btn">{tNL("Zoeken")}</button>}
      {s && n > 0 && (
        <div role="listbox" style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: `1px solid ${LINE}`, zIndex: 10, boxShadow: '0 8px 24px rgba(0,0,0,.08)' }}>
          {s.corrected_query && <button type="button" style={{ ...item, color: SUB }} onClick={() => pick(`/?q=${encodeURIComponent(s.corrected_query)}`)}>{tNL("Bedoel je")}: <b style={{ color: INK }}>{s.corrected_query}</b>?</button>}
          {(s.queries || []).map((x) => <button key={`q${x}`} type="button" style={item} onClick={() => pick(`/?q=${encodeURIComponent(x)}`)}><ProIcon name="search" size={14} style={{ display: 'inline-block', verticalAlign: '-2px', marginRight: 6 }} />{x}</button>)}
          {s.brands.map((b) => <button key={`b${b}`} type="button" style={item} onClick={() => pick(`/?merk=${encodeURIComponent(b)}`)}>{tNL("Merk")}: <b>{b}</b></button>)}
          {s.categories.map((c) => <button key={`c${c}`} type="button" style={item} onClick={() => pick(`/?categorie=${encodeURIComponent(c)}`)}>{tNL("Categorie")}: <b>{catLabels(s.categories).get(c)}</b></button>)}
          {s.products.map((p) => <button key={p.ref} type="button" style={{ ...item, display: 'flex', gap: 10, alignItems: 'center' }} onClick={() => { track([{ type: 'click', ref: p.ref, query: q }]); pick(productPath(p)); }}>
            {p.image && <img src={p.image} alt="" style={productThumb({ width: 32, height: 40, padding: 1 })} />}<span style={{ flex: 1 }}>{p.title}</span><span>{eur(p.price)}</span></button>)}
          {s.total > s.products.length && <button type="button" style={{ ...item, fontWeight: 700 }} onClick={() => pick(`/?q=${encodeURIComponent(q.trim())}`)}>{tNLt`Alle ${s.total} resultaten`}</button>}
        </div>
      )}
    </form>
  );
}

// ── Product ──────────────────────────────────────────────────────────────────
/**
 * Oude productlink (bijv. één kleur die nu bij een model hoort, of een adres zonder of met een oude naam):
 * de API geeft het product onder zijn huidige ref en naam. Dan de adresbalk op /p/<naam>--<ref> zetten
 * zonder extra stap in de geschiedenis (terug blijft werken).
 */
export function keepRefInUrl(asked, actual, slug = '') {
  if (!actual) return;
  try {
    const path = window.location.pathname;
    if (!/\/p\/[^/]+\/?$/.test(path)) return;
    const next = path.replace(/\/p\/[^/]+(\/?)$/, `${productPath({ ref: actual, slug })}$1`);
    if (next === path) return;
    window.history.replaceState(window.history.state, '', `${next}${window.location.search}${window.location.hash}`);
  } catch { /* geen geschiedenis (test, oude browser): link werkt toch */ }
}

/**
 * Product dat te lang uitverkocht is (de API geeft 410 met redirect): naar zijn categorie (of de startpagina), zonder
 * de oude productlink in de geschiedenis (terug gaat dan niet steeds weer naar de doorverwijzing).
 */
export function leaveGoneProduct(root, to) {
  const target = `${root}${String(to || '/').startsWith('/') ? to : '/'}`;
  try {
    window.history.replaceState(null, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
  } catch { window.location.replace(target); }
}

export function Product({ api, refId, addToCart, go, token, wish, compare, wcfg, root = '' }) {
  const [p, setP] = useState(null);
  const [img, setImg] = useState(0);
  const [variant, setVariant] = useState(null);
  const [cw, setCw] = useState(null); // gekozen kleur (alleen bij een product met kleurvarianten)
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState(null);
  const [err, setErr] = useState(null);
  const [ins, setIns] = useState(null);
  const extras = useProductExtras(api, refId);
  const plus = usePlusConfig(api, shopSlug()) || {};
  const [pers, setPers] = useState({}); const [missing, setMissing] = useState([]);
  const [pt, setPt] = useState({ kind: null, service: null }); // digitaal of afspraak (checkout/ProductTypes.jsx)
  const look = useContext(ShopLook);
  const [showVideo, setShowVideo] = useState(false); // video in de galerij, pas na een klik
  useEffect(() => { setShowVideo(false); }, [refId]);
  useEffect(() => { if (p?.title) document.title = SHOP_NAME ? `${p.title} · ${SHOP_NAME}` : p.title; }, [p?.title]); // paginatitel (WCAG 2.4.2)
  useEffect(() => { setP(null); setVariant(null); setPers({}); setMissing([]); api(`/products/${encodeURIComponent(refId)}`).then((d) => { const cw0 = initialColorway(d); setP(d); setCw(cw0); setImg(0); keepRefInUrl(refId, d.ref, d.slug); track([{ type: 'view', ref: d.ref }]); trackShop('view_item', { items: [{ ref: d.ref, title: d.title, brand: d.brand, price: d.variants[0]?.price, quantity: 1 }] }); setVariant(firstVariant(d, cw0)); }).catch((e) => { if (e.code === 'gone' && e.redirect) leaveGoneProduct(root, e.redirect); else setErr(e.message); }); }, [api, refId, root]);
  if (err && !p) return <Err text={err} />;
  if (!p) return <div style={{ color: SUB, minHeight: '100vh' }}>{tNL("Laden…")}</div>;
  const preorder = extras?.preorder || null;
  // Kleurvarianten: kleurkeuze boven de maten; foto's, maten, prijs en voorraad volgen de gekozen kleur.
  const colorways = colorwaysOf(p);
  const sizeVariants = variantsFor(p, cw);
  const gallery = imagesFor(p, cw);
  const base = shownVariant(p, cw);
  const pickColorway = (key) => { setCw(key); setImg(0); setVariant(switchColorway(p, key, variant, { preorder: !!preorder })); setErr(null); };
  const lineFor = () => { const props = personalisationState(extras?.personalisation, pers).properties; return { ref: p.ref, sku_ref: variant.sku_ref, quantity: qty, ...(props ? { properties: props } : {}), ...productTypeLine(pt) }; };
  const ready = () => {
    if (!variant) {
      const maten = sizeVariants.map((v) => v.size).filter(Boolean);
      setErr(kiesMelding((stijl(look.theme?.layout?.product_page)?.keuzeNaam || keuzeNaamVan)(maten) || tNL("Uitvoering")));
      return false;
    }
    const st = personalisationState(extras?.personalisation, pers);
    setMissing(st.missing);
    if (st.missing.length) { setErr(tNL("Vul de verplichte personalisatie in.")); return false; }
    const ptMissing = productTypeMissing(pt);
    if (ptMissing) { setErr(ptMissing); return false; }
    setErr(null); return true;
  };
  const add = async () => {
    if (!ready()) return;
    try { await addToCart(lineFor()); track([{ type: 'cart', ref: p.ref, query: lastQuery(), widget: widgetFor(p.ref) || undefined }]); trackShop('add_to_cart', { items: [{ ref: p.ref, title: p.title, brand: p.brand, price: variant.price, quantity: qty, variant: variant.size || undefined }] }); setMsg(tNL("In je winkelwagen gelegd.")); } catch (e) { setErr(e.message); }
  };
  const hasVideo = !!videoMode(extras?.video);
  // Stijl Speelgoed en baby: dezelfde gegevens, opmaak in front/SpeelgoedProduct.jsx.
  if (look.theme?.layout?.product_page === 'speelgoed') {
    return <SpeelgoedProductView p={p} img={img} setImg={setImg} variant={variant} setVariant={setVariant} qty={qty} setQty={setQty} msg={msg} err={err} setErr={setErr}
      ins={ins} setIns={setIns} extras={extras} plus={plus} pers={pers} setPers={setPers} missing={missing} preorder={preorder} add={add} ready={ready} lineFor={lineFor}
      api={api} go={go} token={token} wish={wish} compare={compare} wcfg={wcfg} root={root} eur={eur} swatchOf={swatchOf} textOnly={textOnly} Err={Err}
      colorways={colorways} colorway={cw} pickColorway={pickColorway} images={gallery} sizeVariants={sizeVariants} baseVariant={base}
      typeBox={<ProductTypeBox api={api} refId={p.ref} value={pt} onChange={setPt} />} />;
  }
  // Stijl High-end: zelfde gegevens en functies, andere opmaak (front/ProProduct.jsx).
  if (look.theme?.layout?.product_page === 'pro') {
    return <ProProductView p={p} img={img} setImg={setImg} variant={variant} setVariant={setVariant} qty={qty} setQty={setQty} msg={msg} err={err} setErr={setErr}
      ins={ins} setIns={setIns} extras={extras} plus={plus} pers={pers} setPers={setPers} missing={missing} preorder={preorder} add={add} ready={ready} lineFor={lineFor}
      api={api} go={go} token={token} wish={wish} compare={compare} wcfg={wcfg} root={root} eur={eur} swatchOf={swatchOf} textOnly={textOnly} Err={Err}
      colorways={colorways} colorway={cw} pickColorway={pickColorway} images={gallery} sizeVariants={sizeVariants} baseVariant={base}
      typeBox={<ProductTypeBox api={api} refId={p.ref} value={pt} onChange={setPt} />} />;
  }
  return (
    <>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32 }}>
      <div>
        {showVideo && hasVideo ? <ProductVideo video={extras.video} start style={{ marginTop: 0 }} />
          : <div style={{ aspectRatio: '3 / 4', background: '#fff' }}>{gallery[img] && <img src={gallery[img]} alt={p.image_alt?.[gallery[img]] || productAlt(p, colorways.find((c) => c.key === cw)?.label || null)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}</div>}
        {(gallery.length > 1 || hasVideo) && <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>{gallery.slice(0, 8).map((u, i) => (
          <button key={u} type="button" onClick={() => { setShowVideo(false); setImg(i); }} aria-label={tNLt`Foto ${i + 1} van ${Math.min(gallery.length, 8)}`} aria-pressed={i === img && !showVideo} style={{ padding: 0, border: `2px solid ${i === img && !showVideo ? INK : 'transparent'}`, background: 'none', cursor: 'pointer' }}><img src={u} alt="" style={productThumb({ width: 56, height: 72 })} /></button>))}
          {hasVideo && <VideoThumb video={extras.video} active={showVideo} onClick={() => setShowVideo(true)} size={24} style={{ width: 60, height: 76, padding: 0, border: `2px solid ${showVideo ? INK : 'transparent'}` }} />}</div>}
      </div>
      <div>
        <div style={{ fontSize: 13, color: SUB, textTransform: 'uppercase', letterSpacing: 0.4 }}>{p.brand}</div>
        <h1 style={{ fontSize: 24, margin: '4px 0 10px' }}>{p.title}</h1>
        {p.brand && <BrandTeaser api={api} brand={p.brand} root={root} go={go} />}
        {p.brand && <FollowBrandButton api={api} slug={shopSlug()} brand={p.brand} token={token} />}
        <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>{eur(variant?.price ?? base?.price)}{(variant?.list_price ?? 0) > (variant?.price ?? 0) && <s style={{ color: SUB, fontWeight: 400, marginLeft: 8, fontSize: 16 }}>{eur(variant.list_price)}</s>}</div>
        <ProductExtras api={api} refId={p.ref} variant={variant} product={p} go={go} onData={setIns} />
        <ColorwayChoice colorways={colorways} value={cw} onPick={pickColorway} dotOf={(c) => swatchColor(c, plus.swatches, swatchOf)} labelStyle={label} />
        <div style={label}>{tNL("Maat")}<SizeChart chart={extras?.size_chart} /></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {sizeVariants.map((v) => { const orderable = v.in_stock || !!preorder; const dot = v.color && !colorways.length ? swatchColor(v.color, plus.swatches, swatchOf) : null; return (
            <button key={v.sku_ref} type="button" disabled={!orderable} onClick={() => setVariant(v)} title={!v.in_stock && preorder ? preorder.text : undefined}
              style={{ ...ghost, minWidth: 48, display: 'inline-flex', gap: 6, alignItems: 'center', borderColor: variant?.sku_ref === v.sku_ref ? INK : LINE, fontWeight: variant?.sku_ref === v.sku_ref ? 700 : 400, opacity: v.in_stock ? 1 : orderable ? 0.75 : 0.4, textDecoration: orderable ? 'none' : 'line-through' }}>
              {dot && <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 999, background: dot, border: '1px solid #d1d5db' }} />}
              {[v.size, colorways.length ? null : v.color].filter(Boolean).join(' · ') || tNL("Standaard")}</button>
          ); })}
        </div>
        <SizeAdviceNote api={api} product={p} sizes={sizeVariants.map((v) => v.size).filter(Boolean)} token={token} selected={variant?.size || null} hideGuest={!!ins?.fit} go={go}
          onPick={(size) => { const v = sizeVariants.find((x) => x.size === size && (x.in_stock || !!preorder)); if (v) { setVariant(v); setErr(null); } }} />
        <PreorderNotice preorder={preorder} variant={variant} />
        <StoreAvailability api={api} refId={p.ref} variant={variant} />
        <Personalisation fields={extras?.personalisation} values={pers} onChange={setPers} missing={missing} />
        <ProductTypeBox api={api} refId={p.ref} value={pt} onChange={setPt} />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
          <select style={{ ...input, width: 80 }} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label={tNL("Aantal")}>{Array.from({ length: Math.max(1, Math.min(10, variant && !variant.in_stock && preorder ? 10 : variant?.stock ?? 10)) }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select>
          <button type="button" style={btn} onClick={add}>{tNL("In winkelwagen")}</button>
          {plus.express?.buy_now && <BuyNowButton api={api} go={go} line={lineFor} validate={ready} onError={setErr} />}
          {wish && <button type="button" aria-pressed={wish.refs.includes(p.ref)} aria-label={tNL("Op verlanglijst")} style={{ ...ghost, fontSize: 18, padding: '7px 12px' }} onClick={() => wish.toggle(p.ref)}><ProIcon name="heart" size={18} style={wish.refs.includes(p.ref) ? { fill: 'currentColor' } : undefined} /></button>}
          {compare && <button type="button" aria-pressed={compare.refs.includes(p.ref)} style={ghost} onClick={() => compare.toggle(p.ref)}>{compare.refs.includes(p.ref) ? tNL("Niet vergelijken") : tNL("Vergelijken")}</button>}
        </div>
        {(plus.express?.apple_pay || plus.express?.google_pay) && <div style={{ maxWidth: 360, marginBottom: 12 }}><ExpressPayButtons api={api} go={go} plus={plus} token={token} root={root} express validate={ready}
          estimate={(variant?.price ?? base?.price ?? 0) * qty} getCart={async () => { const c = await api('/cart', { method: 'POST', body: { lines: [lineFor()] } }); if (c.unavailable?.length || !c.quote?.parts?.length) throw new Error(tNL("Dit artikel is nu niet leverbaar.")); return c; }} /></div>}
        <Err text={err} />
        <ProductQuestionLink api={api} go={go} refId={p.ref} />
        {msg && <div role="status" style={{ fontSize: 14, color: '#166534', marginBottom: 12 }}>{msg} <a href="../winkelwagen" onClick={(e) => { e.preventDefault(); go('/winkelwagen'); }} style={{ color: INK }}>{tNL("Naar winkelwagen")}</a></div>}
        {p.merchant && !merchantHidden() && <div style={{ fontSize: 14, color: SUB, marginBottom: 12 }}>{tNL("Verkocht en verzonden door")} <b style={{ color: INK }}>{p.merchant.name}</b>{wcfg?.reviews?.merchant_reviews !== false && <MerchantScore api={api} slug={p.merchant.slug} />}{p.merchant.shipping_days ? ` · ${p.merchant.shipping_days}` : ''}</div>}
        {p.description && <div style={{ fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-line', borderTop: `1px solid ${LINE}`, paddingTop: 16 }}>{textOnly(p.description)}</div>}
        <CmsBlocks api={api} placement="product_info" brand={p.brand || null} category={p.category || null} root={root} go={go} style={{ marginTop: 16 }} />
        {shownAttributes(p.attributes).length > 0 && <dl style={{ fontSize: 14, marginTop: 16, display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '4px 16px' }}>{shownAttributes(p.attributes).slice(0, 20).map(([k, v]) => <React.Fragment key={k}><dt style={{ color: SUB }}>{attrLabel(k)}</dt><dd style={{ margin: 0 }}>{attrValue(v)}</dd></React.Fragment>)}</dl>}
        <ProductSafety safety={p.safety} />
        <ReportLink go={go} root={root} refId={p.ref} style={{ marginTop: 16 }} />
      </div>
    </div>
    <Reviews api={api} refId={p.ref} token={token} cfg={wcfg} summary={ins?.review_summary || null} />
    {wcfg?.ugc?.enabled && wcfg?.ugc?.product?.enabled !== false && <UgcGallery api={api} go={go} root={root} placement="product" refId={p.ref} />}
    {wcfg?.reviews?.questions !== false && <Questions api={api} refId={p.ref} />}
    <WidgetRows api={api} page="product" refId={p.ref} go={go} token={token} />
    </>
  );
}

// ── Winkelwagen ──────────────────────────────────────────────────────────────
function Summary({ q }) {
  if (!q) return null;
  const row = (l, v, bold) => <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: bold ? 17 : 14, fontWeight: bold ? 700 : 400, margin: '6px 0' }}><span>{l}</span><span>{v}</span></div>;
  return (
    <div style={{ background: BG, border: `1px solid ${LINE}`, padding: 16 }}>
      {row(tNL("Subtotaal"), eur(q.subtotal))}
      {q.discount > 0 && row(tNL("Korting"), `-${eur(q.discount)}`)}
      {merchantHidden() ? (() => { const s = q.parts.reduce((t, p) => t + Number(p.shipping || 0), 0); return row(tNL("Verzending"), s > 0 ? eur(s) : tNL("Gratis")); })()
        : q.parts.map((p, i) => <div key={i}>{row(`${tNL("Verzending")}${q.parts.length > 1 && p.merchant ? ` ${p.merchant.name}` : ''}`, p.shipping > 0 ? eur(p.shipping) : tNL("Gratis"))}</div>)}
      {partDeliveries(q.parts).map((d) => <div key={d.key} className="shop-delivery-estimate" style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, color: '#166534', margin: '2px 0 6px' }}>
        <ProIcon name="truck" size={14} />{q.parts.length > 1 && d.name && !merchantHidden() ? `${d.name}: ${d.text}` : d.text}</div>)}
      {row(tNL("Totaal"), eurReal(q.total), true)}
      <div style={{ fontSize: 12, color: SUB }}>{tNLt`Inclusief ${eur(q.vat)} btw`}</div>
      {q.gift_applied > 0 && <>{(q.gift_cards || []).map((g) => <div key={g.last4}>{row(tNLt`Cadeaubon …${g.last4}`, `-${eur(g.applied)}`)}</div>)}{row(tNL("Nog te betalen"), eur(q.amount_due), true)}</>}
    </div>
  );
}
function GiftInput({ update, cart, setErr }) {
  const [code, setCode] = useState('');
  const add = () => update({ gift_card_code: code }).then(() => setCode('')).catch(setErr);
  return (
    <div style={{ marginTop: 12 }}>
      <Field name={tNL("Cadeaubon of tegoed")} field="gift_card_code" style={{ marginBottom: 0 }} after={<button type="button" style={ghost} onClick={add}>{tNL("Toevoegen")}</button>}>
        <input style={input} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
      </Field>
      {(cart.quote.gift_cards || []).map((g) => <div key={g.last4} style={{ fontSize: 14, color: '#166534', marginTop: 6 }}>{tNLt`Cadeaubon …${g.last4}: ${eur(g.applied)} gebruikt`} <button type="button" style={{ background: 'none', border: 0, color: SUB, textDecoration: 'underline', cursor: 'pointer' }} onClick={() => update({ remove_gift_card: g.last4 })}>{tNL("Weghalen")}</button></div>)}
    </div>
  );
}

/**
 * Meldingen boven de winkelwagen: aantal teruggezet naar de voorraad (adjusted, van de server) en artikelen die niet
 * meer leverbaar zijn. Ook als de winkelwagen daardoor leeg is, anders lijkt het alsof hij zomaar leeg is.
 */
export function CartNotices({ cart }) {
  const titles = new Map((cart?.quote?.parts || []).flatMap((p) => p.lines || []).map((l) => [`${l.ref}|${l.sku_ref}`, l.title]));
  return (
    <>
      {(cart?.adjusted || []).map((a) => (
        <div key={`adj-${a.ref}-${a.sku_ref}`} role="status" style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>
          {tNLt`Nog maar ${a.quantity} op voorraad van ${titles.get(`${a.ref}|${a.sku_ref}`) || tNL("dit artikel")}. We hebben het aantal aangepast.`}
        </div>
      ))}
      {cart?.unavailable?.length > 0 && <Err text={tNL("Een of meer artikelen zijn niet meer leverbaar en zijn weggehaald.")} />}
    </>
  );
}

function Cart({ cart, update, go, countries, api, token, account, wcfg }) {
  const plusCfg = usePlusConfig(api, shopSlug()) || {};
  const mk = useShopMarketing(api, shopSlug()); // cadeau bij besteding (marketing/ShopMarketing.jsx)
  const [code, setCode] = useState('');
  const [err, setErr] = useState(null);
  const foto = useRegelFotos(api, (cart?.quote?.parts || []).flatMap((p) => p.lines || []));
  if (!cart) return <div className="shop-leeg"><h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1><p style={{ color: SUB }}>{tNL("Je winkelwagen is leeg.")}</p><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button></div>;
  const lines = cart.quote.parts.flatMap((p) => p.lines.map((l) => ({ ...l, merchant: p.merchant }))).filter((l) => !l.free_gift); // het cadeau staat in GiftProgress
  const setLines = (fn) => update({ lines: fn(lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) }))) }).catch(setErr);
  if (!lines.length) return <div className="shop-leeg"><h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1><CartNotices cart={cart} /><p style={{ color: SUB }}>{tNL("Je winkelwagen is leeg.")}</p><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Verder winkelen")}</button></div>;
  return (
    <FormErrors error={err}>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Winkelwagen")}</h1>
        {wcfg?.free_shipping_bar?.enabled !== false && <FreeShippingBar api={api} cart={cart} />}
        <GiftProgress gift={cart.gift} cfg={mk} onDecline={(id) => update({ decline_gift: id }).catch(setErr)} onRestore={(id) => update({ restore_gift: id }).catch(setErr)} />
        <BracketingHint api={api} lines={lines} token={token} onKeepOnly={(ref, color, size) => setLines((ls) => ls.filter((_, j) => !(lines[j].ref === ref && String(lines[j].color || '').toLowerCase() === String(color || '').toLowerCase() && lines[j].size && lines[j].size !== size)))} />
        <CartNotices cart={cart} />
        {lines.map((l, i) => (
          <div key={`${l.sku_ref}-${i}`} className="shop-mandregel">
            <RegelFoto src={foto(l)} />
            <div className="shop-mandtekst">
              <a className="shop-mandnaam" style={{ fontSize: 15 }} href={productHref(l)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(productPath(l)); }}>{l.title}</a>
              <div style={{ fontSize: 13, color: SUB }}>{[l.bundle ? `${tNL("Set")}: ${l.bundle}` : null, l.color, l.size, l.brand, merchantHidden() ? null : l.merchant?.name].filter(Boolean).join(' · ')}</div>
              <LineProps line={l} />
            </div>
            <select className="shop-mandaantal" style={{ ...input, width: 70, minHeight: 44, padding: '6px 8px' }} aria-label={tNLt`Aantal ${l.title}`} value={l.quantity} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)))}>
              {Array.from({ length: 10 }, (_, k) => <option key={k + 1} value={k + 1}>{k + 1}</option>)}</select>
            <div className="shop-mandprijs" style={{ fontSize: 15 }}>{l.price_rule && l.list_price > l.price && <s style={{ color: SUB, fontSize: 12, display: 'block' }}>{eur(l.list_price * l.quantity)}</s>}{eur(l.total)}</div>
            <button type="button" className="shop-mandweg" aria-label={`${tNL("Verwijderen")}: ${l.title}`} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
      </div>
      <div>
        <Field name={tNL("Bezorgen in")}>
          <select style={input} value={cart.country} onChange={(e) => update({ country: e.target.value }).catch(setErr)}>{countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}</select>
        </Field>
        {cart.quote.undeliverable?.length > 0 && <Err text={tNL("Naar dit land kan niet alles in je winkelwagen bezorgd worden.")} />}
        <Summary q={cart.quote} />
        <Err text={err} />
        <button type="button" style={{ ...btn, width: '100%', marginTop: 12, minHeight: 48 }} disabled={cart.quote.undeliverable?.length > 0} onClick={() => go('/afrekenen')}>{tNL("Afrekenen")}</button>
        {token && account?.addresses?.length > 0 && plusCfg.express?.one_step && <QuickCheckoutButton go={go} disabled={cart.quote.undeliverable?.length > 0} />}
        <ExpressPayButtons api={api} go={go} plus={plusCfg} token={token} getCart={async () => cart} estimate={cart.quote.amount_due ?? cart.quote.total} disabled={cart.quote.undeliverable?.length > 0} />
        {/* Codes en offerte onder Afrekenen: de meeste kopers hebben ze niet nodig. */}
        <Field name={tNL("Kortingscode")} field="voucher_code" error={cart.voucher && !cart.voucher.ok ? cart.voucher.reason : null} style={{ margin: '16px 0 0' }}
          after={<button type="button" style={ghost} onClick={() => update({ voucher_code: code }).catch(setErr)}>{tNL("Toepassen")}</button>}>
          <input style={input} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
        </Field>
        {cart.voucher?.ok && (cart.voucher.automatic
            ? <div style={{ fontSize: 14, color: '#166534', marginTop: 6 }}>{tNLt`Actie: ${cart.voucher.description || cart.voucher.code}`}{cart.voucher.rejected?.reason ? <div style={{ color: '#991b1b' }}>{cart.voucher.rejected.reason}</div> : null}</div>
            : <div style={{ fontSize: 14, color: '#166534', marginTop: 6 }}>{tNLt`Code ${cart.voucher.code} toegepast.`} <button type="button" style={{ background: 'none', border: 0, color: SUB, textDecoration: 'underline', cursor: 'pointer' }} onClick={() => update({ voucher_code: '' })}>{tNL("Weghalen")}</button></div>)}
        <GiftInput update={update} cart={cart} setErr={setErr} />
        <QuoteRequest api={api} cart={cart} token={token} account={account} />
      </div>
    </div>
    <WidgetRows api={api} page="cart" cart={cart} go={go} token={token} />
    </FormErrors>
  );
}

// ── Afrekenen ────────────────────────────────────────────────────────────────
// Afrekenen en bedankpagina: zie checkout/CheckoutPlus.jsx en checkout/ThankYouPlus.jsx.
function Checkout(props) { return <CheckoutPlus {...props} />; }
function ThankYou(props) { return <ThankYouPlus root={shopRoot('bedankt')} {...props} />; }

// ── Bestelling volgen ────────────────────────────────────────────────────────
function OrderActions({ o, actions }) {
  const [mode, setMode] = useState(null);
  const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const { api, creds, token, cartKey, root, go } = actions;
  const post = (path, body) => api(path, { method: 'POST', token, body: { ...(creds || { order_number: o.number }), ...body } });
  const canCancel = o.status !== 'canceled' && o.shipments.every((s) => s.status === 'new');
  // Retourneren gaat via het retourportaal: ingelogd opent het meteen, anders met het bestelnummer al ingevuld.
  const toReturns = () => { const to = `/retourneren?order=${encodeURIComponent(o.number)}`; if (go) go(to); else window.location.assign(`${root}${to}`); };
  // Herroepknop (art. 11a): altijd zichtbaar bij een bestelling die niet geannuleerd is; de termijn controleert /herroepen.
  const toWithdraw = () => { const to = `/herroepen?order=${encodeURIComponent(o.number)}`; if (go) go(to); else window.location.assign(`${root}${to}`); };
  const cancel = async () => { if (!(await appConfirm(tNL("Weet je zeker dat je deze bestelling wilt annuleren?"), { danger: true, confirmLabel: tNL("Bestelling annuleren"), cancelLabel: tNL("Terug") }))) return; setErr(null); try { const d = await post('/orders/cancel', {}); setMsg(d.message); } catch (x) { setErr(x.message); } };
  const again = async () => { setErr(null); try { const c = await post('/orders/reorder', {}); store.set(cartKey, c.id); window.location.assign(`${root}/winkelwagen`); } catch (x) { setErr(x.message); } };
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {o.status !== 'canceled' && <button type="button" style={ghost} onClick={toReturns}>{tNL("Retour aanvragen")}</button>}
        {o.status !== 'canceled' && <button type="button" style={ghost} onClick={toWithdraw}>{tNL("Overeenkomst herroepen")}</button>}
        {canCancel && <button type="button" style={ghost} onClick={cancel}>{tNL("Annuleren")}</button>}
        <button type="button" style={ghost} onClick={again}>{tNL("Opnieuw bestellen")}</button>
        {creds?.email && <button type="button" style={ghost} onClick={() => setMode(mode === 'complaint' ? null : 'complaint')}>{tNL("Klacht melden")}</button>}
      </div>
      {mode === 'complaint' && <ComplaintBox o={o} api={api} creds={creds} />}
      {creds?.email && <ComplaintThreads api={api} creds={creds} />}
      <OrderQuestion o={o} api={api} creds={creds} token={token} />
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      <Err text={err} />
    </div>
  );
}

function ComplaintBox({ o, api, creds }) {
  const [f, setF] = useState({ subject: '', message: '', merchant_order: '' }); const [files, setFiles] = useState([]); const [msg, setMsg] = useState(null); const [err, setErr] = useState(null);
  const upload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return; setErr(null);
    try { const r = await fetch(`${API_BASE_URL}/api/store/${encodeURIComponent(shopSlug())}/complaints/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', headers: { 'Content-Type': file.type }, body: file }); const j = await r.json(); if (!r.ok) throw new Error(translateError(j.message) || tNL("Uploaden mislukt.")); setFiles([...files, j.data]); }
    catch (x) { setErr(x.message); } finally { e.target.value = ''; }
  };
  const send = async () => { setErr(null); try { const d = await api('/complaints', { method: 'POST', body: { ...creds, ...f, attachments: files } }); setMsg(d.message); } catch (x) { setErr(x); } };
  if (msg) return <p style={{ color: '#166534', fontSize: 14 }}>{msg}</p>;
  return (
    <FormErrors error={err}><div style={{ border: `1px solid ${LINE}`, padding: 14, marginTop: 10 }}>
      {o.shipments.length > 1 && <Field name={merchantHidden() ? tNL("Over welke zending?") : tNL("Over welke winkel?")}><select style={input} value={f.merchant_order} onChange={(e) => setF({ ...f, merchant_order: e.target.value })}><option value="">{tNL("De hele bestelling")}</option>{o.shipments.map((s) => <option key={s.number} value={s.number}>{(!merchantHidden() && s.merchant) || s.number}</option>)}</select></Field>}
      <Field name={tNL("Onderwerp")} field="subject"><input style={input} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={120} /></Field>
      <Field name={tNL("Wat is er gebeurd?")} field="message"><textarea style={{ ...input, minHeight: 100 }} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
      <label style={{ ...ghost, display: 'inline-block', cursor: 'pointer' }}>{tNL("Foto of PDF toevoegen")}<input type="file" accept="image/*,application/pdf" onChange={upload} style={{ display: 'none' }} /></label>
      {files.map((x) => <div key={x.url} style={{ fontSize: 13 }}>{x.name}</div>)}
      <div><button type="button" style={{ ...btn, marginTop: 10 }} onClick={send}>{tNL("Versturen")}</button></div><Err text={err} />
    </div></FormErrors>
  );
}
function ComplaintThreads({ api, creds }) {
  const [list, setList] = useState([]); const [text, setText] = useState({}); const [err, setErr] = useState(null);
  const load = useCallback(() => api('/complaints/list', { method: 'POST', body: creds }).then(setList).catch(() => {}), [api, creds]);
  useEffect(() => { load(); }, [load]);
  const reply = async (id) => {
    setErr(null);
    try { await api(`/complaints/${id}/reply`, { method: 'POST', body: { ...creds, message: text[id] } }); setText({ ...text, [id]: '' }); load(); } catch (x) { setErr({ id, text: x.message }); }
  };
  if (!list.length) return null;
  return (
    <div style={{ marginTop: 16 }}>
      <h3 style={{ fontSize: 16 }}>{tNL("Je klachten")}</h3>
      {list.map((k) => (
        <div key={k.id} style={{ borderTop: `1px solid ${LINE}`, padding: '8px 0', fontSize: 14 }}>
          <b>{k.number}</b> · {k.subject} · {k.status === 'closed' ? tNL("afgesloten") : tNL("open")}
          {k.messages.map((m, i) => <div key={i} style={{ borderLeft: `3px solid ${m.author === 'customer' ? LINE : INK}`, padding: '4px 10px', margin: '6px 0' }}><div style={{ color: SUB, fontSize: 12 }}>{m.author === 'customer' ? tNL("Jij") : tNL("Winkel")}</div><div style={{ whiteSpace: 'pre-line' }}>{m.body}</div></div>)}
          {k.status !== 'closed' && <Field name={tNL("Je reactie")} error={err?.id === k.id ? err.text : null} after={<button type="button" style={ghost} onClick={() => reply(k.id)}>{tNL("Versturen")}</button>}>
            <input style={input} value={text[k.id] || ''} onChange={(e) => setText({ ...text, [k.id]: e.target.value })} /></Field>}
        </div>
      ))}
    </div>
  );
}

function OrderView({ o, onInvoice, actions }) {
  return (
    <div style={{ marginTop: 16 }}>
      <h2 style={{ fontSize: 18 }}>{tNLt`Bestelling ${o.number}`}</h2>
      <div style={{ fontSize: 14, color: SUB }}>{new Date(o.placed_at).toLocaleDateString(shopLocale())} · {eur(o.total)}</div>
      {o.items.map((i, k) => <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, padding: '6px 0', borderBottom: `1px solid ${LINE}` }}><span>{i.title} × {i.quantity}</span><span>{eur(i.total)}</span></div>)}
      {o.shipments.map((s) => (
        <div key={s.number} style={{ fontSize: 14, marginTop: 10 }}>
          <b>{(!merchantHidden() && s.merchant) || (o.shipments.length > 1 ? tNLt`Zending ${s.number}` : tNL("Zending"))}</b>: {s.status === 'shipped' ? tNL("verzonden") : s.status === 'canceled' ? tNL("geannuleerd") : tNL("wordt klaargemaakt")}
          {s.tracking_code && <> · {s.tracking_url ? <a href={s.tracking_url} target="_blank" rel="noreferrer" style={{ color: INK }}>{s.tracking_code}</a> : s.tracking_code}</>}
        </div>
      ))}
      {onInvoice && o.invoices.map((i) => <button key={i.id} type="button" style={{ ...ghost, marginTop: 12, marginRight: 8 }} onClick={() => onInvoice(i)}>{i.kind === 'credit' ? tNL("Creditnota") : tNL("Factuur")} {i.number}</button>)}
      {actions && <OrderActions o={o} actions={actions} />}
    </div>
  );
}
function Lookup({ api, cartKey, root, go }) {
  const [no, setNo] = useState(''); const [mail, setMail] = useState('');
  const [o, setO] = useState(null); const [err, setErr] = useState(null);
  const find = async (e) => { e.preventDefault(); setErr(null); setO(null); try { setO(await api('/orders/lookup', { method: 'POST', body: { order_number: no, email: mail } })); } catch (x) { setErr(x.message); } };
  const invoice = async (i) => {
    try {
      const blob = await api('/orders/invoice', { method: 'POST', raw: true, body: { order_number: no, email: mail, invoice_id: i.id } });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${i.number}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (x) { setErr(x.message); }
  };
  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Bestelling volgen")}</h1>
      <form onSubmit={find}>
        <Field name={tNL("Bestelnummer")}><input style={input} value={no} onChange={(e) => setNo(e.target.value)} required /></Field>
        <Field name={tNL("E-mailadres")}><input style={input} type="email" value={mail} onChange={(e) => setMail(e.target.value)} required /></Field>
        <button type="submit" style={btn}>{tNL("Opzoeken")}</button>
      </form>
      <Err text={err} />
      {o && <OrderView o={o} onInvoice={invoice} actions={{ api, creds: { order_number: no, email: mail }, cartKey, root, go }} />}
    </div>
  );
}

// ── Account ──────────────────────────────────────────────────────────────────
// Links onder het inlogformulier: op één regel per link (niet in smalle kolommen afbreken), naast elkaar waar het past.
const accLink = { background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', whiteSpace: 'nowrap', color: 'inherit', font: 'inherit' };
function Account({ api, token, setToken, root, cartKey, cart, addLines, go }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ email: '', password: '', first_name: '', last_name: '' });
  const [me, setMe] = useState(null); const [orders, setOrders] = useState([]); const [open, setOpen] = useState(null);
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null);
  useEffect(() => {
    if (!token) { setMe(null); return; }
    api('/account', { token }).then(setMe).catch(() => setToken(null));
    api('/account/orders', { token }).then(setOrders).catch(() => {});
  }, [api, token, setToken]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setMsg(null);
    try {
      if (mode === 'reset') { const d = await api('/account/password-reset', { method: 'POST', body: { email: f.email, reset_url: `${window.location.origin}${root}/wachtwoord` } }); setMsg(d.message); return; }
      const d = await api(mode === 'login' ? '/account/login' : '/account/register', { method: 'POST', body: f });
      setToken(d.token);
    } catch (x) { setErr(x); }
  };
  const plusCfg = usePlusConfig(api, shopSlug()) || {};
  if (token && me) return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNLt`Hallo ${me.first_name || me.email}`}</h1>
      <button type="button" style={ghost} onClick={() => setToken(null)}>{tNL("Uitloggen")}</button>
      <h2 style={{ fontSize: 18, marginTop: 24 }}>{tNL("Je bestellingen")}</h2>
      {orders.length === 0 && <p style={{ color: SUB }}>{tNL("Nog geen bestellingen.")}</p>}
      {orders.map((o) => (
        <div key={o.number} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
          <span>{o.number} · {new Date(o.placed_at).toLocaleDateString(shopLocale())}</span><span>{eur(o.total)}</span>
          <span style={{ display: 'flex', gap: 8 }}>
            {o.status !== 'canceled' && <button type="button" style={ghost} onClick={() => go(`/retourneren?order=${encodeURIComponent(o.number)}`)}>{tNL("Retourneren")}</button>}
            <button type="button" style={ghost} onClick={async () => setOpen(await api(`/account/orders/${o.number}`, { token }))}>{tNL("Bekijken")}</button>
          </span>
        </div>
      ))}
      {open && <OrderView o={open} actions={{ api, token, cartKey, root, go, creds: { order_number: open.number, email: me.email } }} />}
      <Purchases api={api} token={token} go={go} />
      <AddressBook api={api} token={token} lookup={!!plusCfg.address_lookup} />
      <MySizes api={api} token={token} />
      <LinkedLogins api={api} token={token} setToken={setToken} />
      <PasskeyList api={api} token={token} />
      <PushSettings api={api} token={token} />
      <LoyaltyAccount api={api} token={token} />
      <div style={{ marginTop: 24 }}><h2 style={{ fontSize: 18 }}>{tNL("Mailvoorkeuren")}</h2><MailPreferences api={api} token={token} title={false} /></div>
      <BusinessBox api={api} token={token} />
      <OrderLists api={api} token={token} cart={cart} addLines={addLines} go={go} />
    </div>
  );
  return (
    <div style={{ maxWidth: 420 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{mode === 'register' ? tNL("Account aanmaken") : mode === 'reset' ? tNL("Wachtwoord vergeten") : tNL("Inloggen")}</h1>
      {mode === 'code' ? <CodeLogin api={api} setToken={setToken} onCancel={() => setMode('login')} /> : <>
      {mode === 'login' && <PasskeyLogin api={api} setToken={setToken} />}
      <SocialLogin api={api} token={token} setToken={setToken} mode={mode} />
      <FormErrors error={err}><form onSubmit={submit}>
        {mode === 'register' && <><Field name={tNL("Voornaam")}><input style={input} value={f.first_name} onChange={set('first_name')} /></Field><Field name={tNL("Achternaam")}><input style={input} value={f.last_name} onChange={set('last_name')} /></Field></>}
        <Field name={tNL("E-mailadres")} field="email"><input style={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></Field>
        {mode !== 'reset' && <Field name={tNL("Wachtwoord")} field="password" hint={mode === 'register' ? tNL("Minimaal 10 tekens.") : null}><input style={input} type="password" required value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>}
        <button type="submit" style={btn}>{mode === 'register' ? tNL("Account aanmaken") : mode === 'reset' ? tNL("Stuur een link") : tNL("Inloggen")}</button>
      </form>
      <Err text={err} /></FormErrors>
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', marginTop: 16, fontSize: 14 }}>
        {mode !== 'login' && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('login')}>{tNL("Inloggen")}</button>}
        {mode !== 'register' && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('register')}>{tNL("Account aanmaken")}</button>}
        {mode !== 'reset' && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('reset')}>{tNL("Wachtwoord vergeten")}</button>}
        {mode === 'login' && plusCfg.code_login && <button type="button" className="shop-tap" style={accLink} onClick={() => setMode('code')}>{tNL("Inloggen met een code")}</button>}
      </div></>}
    </div>
  );
}
function NewPassword({ api, query, setToken, go }) {
  const [pw, setPw] = useState(''); const [err, setErr] = useState(null);
  const save = async (e) => { e.preventDefault(); setErr(null); try { const d = await api('/account/password-reset/confirm', { method: 'POST', body: { token: query.get('token'), password: pw } }); setToken(d.token); go('/account'); } catch (x) { setErr(x); } };
  return (
    <FormErrors error={err}><form onSubmit={save} style={{ maxWidth: 420 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Nieuw wachtwoord")}</h1>
      <Field name={tNL("Nieuw wachtwoord, minimaal 10 tekens")} field="password"><input style={input} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required /></Field>
      <button type="submit" style={btn}>{tNL("Opslaan")}</button>
      <Err text={err} />
    </form></FormErrors>
  );
}

function Redirecting({ api, path, go }) {
  const [none, setNone] = useState(false);
  useEffect(() => { api(`/redirect?path=${encodeURIComponent(path)}`).then((d) => { if (d.to) { if (/^https:/.test(d.to)) window.location.assign(d.to); else go(d.to); } else setNone(true); }).catch(() => setNone(true)); }, [api, path, go]);
  return none ? <div><h1 style={{ fontSize: 22 }}>{tNL("Pagina niet gevonden")}</h1><button type="button" style={ghost} onClick={() => go('/')}>{tNL("Naar de winkel")}</button></div> : null;
}


// ── Pagina's, blog, reviews, verlanglijst, snel bestellen ───────────────────
// Pagina's (ook landingspagina's, deals en merkpagina's): front/CmsViews.jsx (veilige HTML van de server); blog: front/BlogViews.jsx.
function useWishlist(api, token, slug) {
  const key = `nimbi-shop-wish:${slug}`;
  const [refs, setRefs] = useState(() => { try { return JSON.parse(store.get(key) || '[]'); } catch { return []; } });
  useEffect(() => { if (token) api('/account/wishlist', { token }).then((d) => setRefs(d.refs)).catch(() => {}); }, [api, token]);
  const toggle = async (ref) => {
    const next = refs.includes(ref) ? refs.filter((x) => x !== ref) : [...refs, ref];
    setRefs(next);
    if (token) await api('/account/wishlist', { method: 'PUT', token, body: { refs: next } }).catch(() => {}); else store.set(key, JSON.stringify(next));
  };
  return { refs, toggle };
}
function Wishlist({ api, wish, go, token, wcfg }) {
  const [items, setItems] = useState(null);
  useEffect(() => {
    Promise.all(wish.refs.map((r) => api(`/products/${encodeURIComponent(r)}`).then((d) => ({ ref: d.ref, title: d.title, brand: d.brand, image: d.images?.[0], price: d.variants?.[0]?.price })).catch(() => null)))
      .then((x) => setItems(x.filter(Boolean)));
  }, [api, wish.refs]);
  return (
    <div>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Verlanglijst")}</h1>
      {items?.length > 0 && <WishlistShare api={api} token={token} cfg={wcfg} />}
      {items && !items.length && <p style={{ color: SUB }}>{tNL("Nog niets bewaard. Klik op het hartje bij een product.")}</p>}
      {items && <ProductGrid items={items} go={go} />}
    </div>
  );
}
function QuickOrder({ api, addLines, go }) {
  const [text, setText] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState(null);
  const find = async () => {
    setErr(null);
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const [code, q] = l.split(/[\s,;]+/); return { code, quantity: Number(q) || 1 }; });
    try { setRes(await api('/quick-order', { method: 'POST', body: { lines } })); } catch (x) { setErr(x.message); }
  };
  return (
    <div style={{ maxWidth: 640 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Snel bestellen")}</h1>
      <p style={{ color: SUB, fontSize: 14 }}>{tNL("Eén artikel per regel: artikelnummer, SKU of EAN, en eventueel het aantal. Bijvoorbeeld: 8712345678901 2")}</p>
      <Field name={tNL("Artikelen")}><textarea style={{ ...input, minHeight: 160, fontFamily: 'monospace' }} value={text} onChange={(e) => setText(e.target.value)} /></Field>
      <button type="button" style={btn} onClick={find}>{tNL("Zoeken")}</button>
      <Err text={err} />
      {res && (
        <div style={{ marginTop: 14 }}>
          {res.lines.map((l, i) => <div key={i} style={{ fontSize: 14, padding: '4px 0' }}>{l.title} × {l.quantity}</div>)}
          {res.not_found.length > 0 && <Err text={`${tNL("Niet gevonden")}: ${res.not_found.join(', ')}`} />}
          {res.lines.length > 0 && <button type="button" style={{ ...btn, marginTop: 10 }} onClick={async () => { try { await addLines(res.lines); go('/winkelwagen'); } catch (x) { setErr(x.message); } }}>{tNL("In winkelwagen")}</button>}
        </div>
      )}
    </div>
  );
}

// ── Pagina ───────────────────────────────────────────────────────────────────
// ── Zakelijk, offertes, abonnementen ─────────────────────────────────────────
// Hele zinnen, zodat elke taal haar eigen woordvolgorde houdt ("alle 2 Wochen", "cada 2 semanas").
const everyText = (count, unit) => {
  const n = Number(count) || 1;
  if (unit === 'week') return n > 1 ? tNLt`elke ${n} weken` : tNL("elke week");
  return n > 1 ? tNLt`elke ${n} maanden` : tNL("elke maand");
};
function BusinessBox({ api, token }) {
  const [b, setB] = useState(null);
  const [f, setF] = useState({ company_name: '', vat_number: '', kvk: '' });
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null); const [open, setOpen] = useState(false);
  const load = useCallback(() => api('/account/business', { token }).then(setB).catch(() => {}), [api, token]);
  useEffect(() => { load(); }, [load]);
  if (!b) return null;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    try { const d = await api('/account/business', { method: 'POST', token, body: f }); setMsg(d.message); setOpen(false); load(); } catch (x) { setErr(x); }
  };
  return (
    <div style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 18 }}>{tNL("Zakelijk")}</h2>
      {b.status === 'approved' && <p style={{ fontSize: 14 }}>{b.company_name}{b.vat_number ? ` · ${tNL("Btw")} ${b.vat_number}` : ''}<br />{b.payment_terms_days != null ? tNLt`Je kunt op rekening bestellen, betaaltermijn ${b.payment_terms_days} dagen.` : tNL("Je bedrijfsgegevens staan op je facturen.")}</p>}
      {b.status === 'pending' && <p style={{ fontSize: 14, color: SUB }}>{tNLt`Je aanvraag voor ${b.company_name} wordt beoordeeld.`}</p>}
      {b.status === 'rejected' && <p style={{ fontSize: 14, color: SUB }}>{tNL("Je aanvraag voor een zakelijk account is niet goedgekeurd.")}</p>}
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      {b.status === 'none' && !open && <button type="button" style={ghost} onClick={() => setOpen(true)}>{tNL("Zakelijk account aanvragen")}</button>}
      {open && (
        <FormErrors error={err}><form onSubmit={submit} style={{ maxWidth: 420 }}>
          <Field name={tNL("Bedrijfsnaam")} field="company_name"><input style={input} required value={f.company_name} onChange={set('company_name')} autoComplete="organization" /></Field>
          <Field name={tNL("Btw-nummer")} field="vat_number"><input style={input} value={f.vat_number} onChange={set('vat_number')} placeholder="NL123456789B01" /></Field>
          <Field name={tNL("KvK-nummer")} field="kvk"><input style={input} value={f.kvk} onChange={set('kvk')} inputMode="numeric" /></Field>
          <button type="submit" style={btn}>{tNL("Aanvraag versturen")}</button>
          <Err text={err} />
        </form></FormErrors>
      )}
    </div>
  );
}
function QuoteRequest({ api, cart, token, account }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: account?.email || '', message: '' });
  const [err, setErr] = useState(null); const [done, setDone] = useState(null);
  if (done) return <p style={{ fontSize: 14, color: '#166534', marginTop: 12 }}>{done}</p>;
  if (!open) return <button type="button" style={{ ...ghost, marginTop: 12 }} onClick={() => setOpen(true)}>{tNL("Offerte aanvragen")}</button>;
  const submit = async (e) => {
    e.preventDefault(); setErr(null);
    try { const d = await api('/quotes', { method: 'POST', token, body: { cart_id: cart.id, email: f.email, message: f.message } }); setDone(d.message); } catch (x) { setErr(x); }
  };
  return (
    <FormErrors error={err}><form onSubmit={submit} style={{ marginTop: 12, borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
      <div style={{ fontSize: 14, color: SUB, marginBottom: 8 }}>{tNL("Grote bestelling? Vraag een prijs aan voor deze winkelwagen. Je krijgt de offerte per mail.")}</div>
      {!token && <Field name={tNL("E-mailadres")} field="email"><input style={input} type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>}
      <Field name={tNL("Toelichting")}><textarea style={{ ...input, minHeight: 70 }} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} /></Field>
      <button type="submit" style={ghost}>{tNL("Offerte aanvragen")}</button>
      <Err text={err} />
    </form></FormErrors>
  );
}
function SubscriptionPlans({ api, info, token, account, root }) {
  const [plans, setPlans] = useState(null);
  const [products, setProducts] = useState({});
  const [pick, setPick] = useState(null);
  const a0 = account?.addresses?.[0] || {};
  const [f, setF] = useState({ email: account?.email || '', firstName: a0.firstName || account?.first_name || '', lastName: a0.lastName || account?.last_name || '', street: a0.street || '', houseNr: a0.houseNr || '', houseNrExt: a0.houseNrExt || '', postcode: a0.postcode || '', city: a0.city || '', accept: false });
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/subscriptions').then(async (ps) => {
      setPlans(ps);
      // ?plan=<handle> (bijv. vanaf de productpagina): dat abonnement meteen gekozen.
      try { const want = new URLSearchParams(window.location.search).get('plan'); if (want) setPick(ps.find((x) => x.handle === want) || null); } catch { /* geen adres */ }
      const out = {};
      await Promise.all(ps.map((p) => api(`/products/${encodeURIComponent(p.ref)}`).then((d) => { out[p.ref] = d; }).catch(() => {})));
      setProducts(out);
    }).catch(() => setPlans([]));
  }, [api]);
  if (!plans) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const start = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      const d = await api('/subscriptions', { method: 'POST', token, body: { plan: pick.handle, customer: { email: f.email },
        shipping_address: { firstName: f.firstName, lastName: f.lastName, street: f.street, houseNr: f.houseNr, houseNrExt: f.houseNrExt || null, postcode: f.postcode, city: f.city, country: 'NL' },
        accept_terms: f.accept, return_url: `${window.location.origin}${root}/bedankt?abonnement=1` } });
      window.location.assign(d.payment_url);
    } catch (x) { setErr(x); setBusy(false); }
  };
  const g = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 };
  return (
    <div>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{tNL("Abonnementen")}</h1>
      {plans.length === 0 && <p style={{ color: SUB }}>{tNL("Er zijn nu geen abonnementen.")}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
        {plans.map((p) => { const pr = products[p.ref]; const base = pr ? Number(pr.price ?? pr.variants?.[0]?.price) : NaN; const price = Number.isFinite(base) ? base * (1 -Number(p.discount_pct) / 100) * p.quantity : null; return (
          <div key={p.handle} style={{ border: `1px solid ${pick?.handle === p.handle ? INK : LINE}`, padding: 14 }}>
            {pr?.images?.[0] && <img src={pr.images[0]} alt="" style={productThumb({ width: '100%', aspectRatio: '1 / 1', padding: '8%' })} />}
            <div style={{ fontWeight: 700, marginTop: 8 }}>{p.title}</div>
            <div style={{ fontSize: 14, color: SUB }}>{p.quantity > 1 ? `${p.quantity} × ` : ''}{pr?.title || ''} · {everyText(p.interval_count, p.interval_unit)}</div>
            {p.description && <div style={{ fontSize: 14, marginTop: 4 }}>{p.description}</div>}
            {price != null && <div style={{ marginTop: 6 }}>{eur(price)} {Number(p.discount_pct) > 0 && <span style={{ fontSize: 13, color: '#166534' }}>{tNLt`${Number(p.discount_pct)}% korting`}</span>}</div>}
            <button type="button" style={{ ...btn, marginTop: 10, width: '100%' }} onClick={() => setPick(p)}>{tNL("Kies dit abonnement")}</button>
          </div>); })}
      </div>
      {pick && (
        <FormErrors error={err}><form onSubmit={start} style={{ maxWidth: 560, marginTop: 28 }}>
          <h2 style={{ fontSize: 18 }}>{pick.title}</h2>
          <Field name={tNL("E-mailadres")} field="customer.email"><input style={input} type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></Field>
          <div style={g}>
            <Field name={tNL("Voornaam")}><input style={input} value={f.firstName} onChange={set('firstName')} autoComplete="given-name" /></Field>
            <Field name={tNL("Achternaam")} field="shipping_address.lastName"><input style={input} required value={f.lastName} onChange={set('lastName')} autoComplete="family-name" /></Field>
          </div>
          <div style={g}>
            <Field name={tNL("Straat")} field="shipping_address.street"><input style={input} required value={f.street} onChange={set('street')} autoComplete="address-line1" /></Field>
            <Field name={tNL("Huisnummer")} field="shipping_address.houseNr"><input style={input} value={f.houseNr} onChange={set('houseNr')} inputMode="numeric" /></Field>
            <Field name={tNL("Toevoeging")}><input style={input} value={f.houseNrExt} onChange={set('houseNrExt')} /></Field>
          </div>
          <div style={g}>
            <Field name={tNL("Postcode")} field="shipping_address.postcode"><input style={input} required value={f.postcode} onChange={set('postcode')} autoComplete="postal-code" /></Field>
            <Field name={tNL("Plaats")} field="shipping_address.city"><input style={input} required value={f.city} onChange={set('city')} autoComplete="address-level2" /></Field>
          </div>
          {info?.terms?.termsUrl && <Check field="accept_terms" checked={f.accept} onChange={set('accept')}>{tNL("Ik ga akkoord met de")} <a href={info.terms.termsUrl} target="_blank" rel="noreferrer" style={{ color: INK }}>{tNL("algemene voorwaarden")}</a>.</Check>}
          <p style={{ fontSize: 13, color: SUB }}>{tNL("Na je eerste betaling wordt het abonnement automatisch afgeschreven. Pauzeren of stoppen kan altijd via de link in je mail.")}</p>
          <Err text={err} />
          <button type="submit" style={{ ...btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Abonnement starten")}</button>
        </form></FormErrors>
      )}
    </div>
  );
}
const SUBSTATUS = { pending: tNL("Wacht op je eerste betaling"), active: tNL("Actief"), paused: tNL("Gepauzeerd"), canceled: tNL("Opgezegd"), past_due: tNL("Betaling mislukt") };
function ManageSubscription({ api, query }) {
  const token = query.get('token') || '';
  const [s, setS] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { api('/subscriptions/manage', { method: 'POST', body: { token } }).then(setS).catch((e) => setErr(e.message)); }, [api, token]);
  const act = async (action) => {
    if (action === 'cancel' && !(await appConfirm(tNL("Weet je zeker dat je je abonnement wilt stoppen?"), { danger: true, confirmLabel: tNL("Abonnement stoppen"), cancelLabel: tNL("Terug") }))) return;
    setErr(null);
    try { setS(await api('/subscriptions/manage', { method: 'POST', body: { token, action } })); } catch (e) { setErr(e.message); }
  };
  if (err && !s) return <Err text={err} />;
  if (!s) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  return (
    <div style={{ maxWidth: 520 }}>
      <h1 style={{ fontSize: 22, marginTop: 0 }}>{s.title}</h1>
      <p style={{ fontSize: 15 }}>{SUBSTATUS[s.status]} · {everyText(s.interval_count, s.interval_unit)}</p>
      {s.status === 'active' && s.next_date && <p style={{ fontSize: 14, color: SUB }}>{tNLt`Volgende levering: ${new Date(`${s.next_date}T00:00:00Z`).toLocaleDateString(shopLocale(), { timeZone: 'UTC' })}`}</p>}
      <Err text={err} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {s.status === 'active' && <button type="button" style={ghost} onClick={() => act('pause')}>{tNL("Pauzeren")}</button>}
        {s.status === 'paused' && <button type="button" style={btn} onClick={() => act('resume')}>{tNL("Hervatten")}</button>}
        {s.status !== 'canceled' && <button type="button" style={ghost} onClick={() => act('cancel')}>{tNL("Abonnement stoppen")}</button>}
      </div>
    </div>
  );
}

// ── Vergelijken en bestellijsten ─────────────────────────────────────────────
function useCompare(slug) {
  const key = `nimbi-shop-compare:${slug}`;
  const [refs, setRefs] = useState(() => { try { return JSON.parse(store.get(key) || '[]'); } catch { return []; } });
  const toggle = (ref) => setRefs((cur) => { const next = cur.includes(ref) ? cur.filter((x) => x !== ref) : [...cur, ref].slice(-4); store.set(key, JSON.stringify(next)); return next; });
  const clear = () => { store.set(key, null); setRefs([]); };
  return { refs, toggle, clear };
}
// Testwinkel: vast onderaan in beeld. checkout-info komt vaak na de eerste weergave binnen; in de flow duwde de strook
// dan de hele pagina omlaag. De footer krijgt onderaan evenveel ruimte in zijn eigen kleur, zodat de vaste strook niets
// afdekt en er geen lichte rand onder de footer staat.
const TEST_STRIP = { background: '#fffbeb', color: '#92400e', fontSize: 13, textAlign: 'center', padding: 6 };
function TestShopStrip() {
  const text = tNL("Testwinkel: bestellingen worden niet echt betaald of verzonden.");
  return (
    <>
      <style>{'.nimbi-shop footer::after{content:"";display:block;flex:1 0 100%;grid-column:1/-1;height:34px}'}</style>
      <div role="region" aria-label={tNL("Testmodus")} className="shop-test-notice" style={{ ...TEST_STRIP, position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 20 }}>{text}</div>
    </>
  );
}

// Balk onderin zodra er iets te vergelijken is: zonder balk zag je na "Vergelijken" niets gebeuren
// (de enige ingang was een link in de footer).
const COMPARE_BAR_CSS = '.shop-cmpbar{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:35;width:min(560px,calc(100vw - 32px))}'
  + '@media (max-width:720px){.shop-cmpbar{bottom:76px}}@media (max-width:520px){.shop-cmpbar-empty{display:none}}';
function CompareBar({ api, compare, go, root }) {
  const [info, setInfo] = useState({});
  const refs = compare.refs;
  useEffect(() => {
    const missing = refs.filter((r) => !info[r]);
    if (!missing.length) return undefined;
    let live = true;
    Promise.all(missing.map((r) => api(`/products/${encodeURIComponent(r)}`).then((p) => [r, { title: p.title, image: p.images?.[0] || null }]).catch(() => [r, { title: '', image: null }])))
      .then((pairs) => { if (live) setInfo((cur) => ({ ...cur, ...Object.fromEntries(pairs) })); });
    return () => { live = false; };
  }, [api, refs, info]);
  if (!refs.length) return null;
  const n = refs.length;
  const open = (e) => { e.preventDefault(); go('/vergelijken'); };
  return (
    <div className="shop-cmpbar" role="region" aria-label={tNL("Vergelijken")}>
      <style>{COMPARE_BAR_CSS}</style>
      <div style={{ background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, boxShadow: '0 8px 24px rgba(0,0,0,.14)', display: 'flex', alignItems: 'center', gap: 12, padding: 10 }}>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {[0, 1, 2, 3].map((i) => {
            const r = refs[i]; const it = r ? info[r] : null;
            return (
              <div key={i} className={r ? undefined : 'shop-cmpbar-empty'} style={{ width: 40, height: 52, border: `1px ${r ? 'solid' : 'dashed'} ${LINE}`, background: '#fff', position: 'relative' }}>
                {it?.image && <img src={it.image} alt={it.title || ''} title={it.title || ''} style={productThumb({ width: '100%', height: '100%', padding: 2 })} />}
                {r && <button type="button" aria-label={tNLt`${it?.title || tNL("Product")} weghalen`} onClick={() => compare.toggle(r)}
                  style={{ position: 'absolute', top: -7, right: -7, width: 18, height: 18, borderRadius: 999, border: `1px solid ${LINE}`, background: '#fff', color: SUB, fontSize: 12, lineHeight: '14px', padding: 0, cursor: 'pointer' }}>×</button>}
              </div>
            );
          })}
        </div>
        <div style={{ flex: 1, minWidth: 0, fontSize: 13, color: SUB }}>
          {n === 1 ? tNL("Kies nog een product om te vergelijken.") : tNLt`${n} producten gekozen.`}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <a href={`${root}/vergelijken`} onClick={open} style={{ background: INK, color: 'var(--shop-bg, #fff)', padding: '8px 12px', fontSize: 13, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>{tNL("Bekijk vergelijking")}</a>
          <button type="button" onClick={compare.clear} style={{ background: 'none', border: 0, color: SUB, textDecoration: 'underline', cursor: 'pointer', padding: 0, fontSize: 12 }}>{tNL("Wissen")}</button>
        </div>
      </div>
    </div>
  );
}
// Vergelijkpagina: productkaarten bovenaan, daaronder per kenmerk een rij. Vaste kolombreedte zodat twee
// producten niet over de hele pagina uitgerekt worden; de kenmerkkolom blijft staan bij horizontaal scrollen.
const COMPARE_CSS = [
  '.shop-cmp-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px 24px;margin:8px 0 28px}',
  '.shop-cmp-head h1{font-family:var(--shop-font-heading,inherit);font-size:clamp(26px,3vw,36px);font-weight:500;line-height:1.1;margin:0}',
  '.shop-cmp-head p{margin:6px 0 0;font-size:14px;color:var(--shop-muted,#6b7280)}',
  '.shop-cmp-link{background:none;border:0;padding:0;font:inherit;font-size:14px;color:var(--shop-text,#111);text-decoration:underline;text-underline-offset:3px;cursor:pointer}',
  '.shop-cmp-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px}',
  '.shop-cmp-t{border-collapse:separate;border-spacing:0;table-layout:fixed;width:100%;min-width:calc(170px + var(--cmp-cols) * 200px);max-width:calc(170px + var(--cmp-cols) * 360px)}.shop-cmp-labcol{width:170px}',
  '.shop-cmp-t th,.shop-cmp-t td{text-align:left;vertical-align:top;padding:14px 18px;border-bottom:1px solid var(--shop-border,#e5e7eb);font-size:14px;line-height:1.45;background:var(--shop-bg,#fff)}',
  '.shop-cmp-t thead th,.shop-cmp-t thead td{border-bottom:0;padding:0 18px 24px;font-weight:400}',
  '.shop-cmp-t tbody tr:first-child>*{border-top:1px solid var(--shop-text,#111)}',
  '.shop-cmp-t tbody tr:nth-child(even)>*{background:color-mix(in srgb,var(--shop-text,#111) 3%,var(--shop-bg,#fff))}',
  '.shop-cmp-t tbody th{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--shop-muted,#6b7280)}',
  '.shop-cmp-lab{position:sticky;left:0;z-index:1}',
  '.shop-cmp-t tbody td,.shop-cmp-t thead th{text-align:center}.shop-cmp-chips,.shop-cmp-colors{justify-content:center}',
  '.shop-cmp-t thead .shop-cmp-lab{vertical-align:bottom}',
  '.shop-cmp-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px}',
  '.shop-cmp-img{position:relative;display:block;width:100%;aspect-ratio:3/4;background:#fff;border:1px solid var(--shop-border,#e5e7eb);margin-bottom:14px}',
  '.shop-cmp-img a{display:block;width:100%;height:100%}.shop-cmp-img img{width:100%;height:100%;object-fit:contain;object-position:center;padding:4%;box-sizing:border-box;display:block}',
  '.shop-cmp-x{position:absolute;top:8px;right:8px;width:32px;height:32px;border-radius:999px;border:1px solid var(--shop-border,#e5e7eb);background:#fff;color:var(--shop-text,#111);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}',
  '.shop-cmp-x:hover{border-color:var(--shop-text,#111)}',
  '.shop-cmp-brand{font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--shop-muted,#6b7280)}',
  '.shop-cmp-title{font-size:15px;font-weight:600;line-height:1.35;color:var(--shop-text,#111);text-decoration:none}',
  '.shop-cmp-title:hover{text-decoration:underline;text-underline-offset:3px}',
  '.shop-cmp-price{font-size:16px;margin-top:2px}.shop-cmp-price small{font-size:12px;color:var(--shop-muted,#6b7280);margin-right:4px}',
  '.shop-cmp-cta{margin-top:12px;width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-height:42px;padding:0 16px;border:1px solid var(--shop-text,#111);border-radius:var(--shop-radius,0);background:transparent;color:var(--shop-text,#111);font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none}',
  '.shop-cmp-cta:hover{background:var(--shop-text,#111);color:var(--shop-bg,#fff)}',
  '.shop-cmp-add{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;aspect-ratio:3/4;border:1px dashed var(--shop-border,#d1d5db);padding:16px;text-align:center;font-size:14px;color:var(--shop-muted,#6b7280);margin-bottom:12px}',
  '.shop-cmp-add strong{color:var(--shop-text,#111);font-weight:600}',
  '.shop-cmp-toggle{display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;color:var(--shop-text,#111);text-transform:none;letter-spacing:0;font-weight:400}',
  '.shop-cmp-toggle input{width:16px;height:16px;margin:0;accent-color:var(--shop-primary,#111)}',
  '.shop-cmp-chips{display:flex;flex-wrap:wrap;gap:6px}',
  '.shop-cmp-chip{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:28px;padding:0 8px;box-sizing:border-box;border:1px solid var(--shop-border,#e5e7eb);background:#fff;border-radius:var(--shop-radius,0);font-size:13px}',
  '.shop-cmp-chip--off{color:var(--shop-muted,#9ca3af);background:transparent;text-decoration:line-through}',
  '.shop-cmp-colors{display:flex;flex-wrap:wrap;gap:6px 14px}',
  '.shop-cmp-dot{display:inline-block;width:12px;height:12px;border-radius:999px;border:1px solid rgba(0,0,0,.18);margin-right:6px;vertical-align:-1px}',
  '.shop-cmp-empty{max-width:520px;margin:24px auto;padding:40px 24px;text-align:center;border:1px dashed var(--shop-border,#d1d5db)}',
  '.shop-cmp-empty h1{font-family:var(--shop-font-heading,inherit);font-size:28px;font-weight:500;margin:0 0 8px}',
  '.shop-cmp-empty p{color:var(--shop-muted,#6b7280);margin:0 0 20px}',
  '.shop-cmp-empty .shop-cmp-cta{display:inline-flex;margin:0}',
  // Mobiel: twee producten passen naast elkaar; de plek voor een extra product valt weg, meer dan twee scrollt opzij.
  '@media (max-width:720px){.shop-cmp-labcol{width:84px}.shop-cmp-t{min-width:calc(84px + var(--cmp-n) * 136px)}.shop-cmp-addcol{display:none}',
  '.shop-cmp-t th,.shop-cmp-t td{padding:10px 6px}.shop-cmp-t thead th,.shop-cmp-t thead td{padding:0 6px 18px}.shop-cmp-toggle{font-size:12px;align-items:flex-start}.shop-cmp-cta{min-height:38px;padding:0 8px;font-size:13px}',
  '.shop-cmp-t tbody th{font-size:11px;letter-spacing:.04em}.shop-cmp-title{font-size:14px}.shop-cmp-x{width:28px;height:28px;top:6px;right:6px}}',
].join('');
const SIZE_ORDER = ['xxxs', 'xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl', '4xl', '5xl'];
// Maten op een logische volgorde: getallen oplopend (36, 37.5, 38), dan XS–XXL, dan de rest op naam.
export function sortSizes(list) {
  const key = (s) => {
    const t = String(s).trim().toLowerCase();
    const n = parseFloat(t.replace(',', '.'));
    if (/^\d/.test(t) && !Number.isNaN(n)) return [0, n, t];
    const i = SIZE_ORDER.indexOf(t);
    return i >= 0 ? [1, i, t] : [2, 0, t];
  };
  return [...list].sort((a, b) => { const x = key(a); const y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2].localeCompare(y[2]); });
}
// Alle maten van een product, één keer per maat; op voorraad als minstens één variant met die maat leverbaar is.
export function sizeStock(variants) {
  const m = new Map();
  for (const v of variants || []) { if (!v.size) continue; const s = String(v.size).trim(); m.set(s, m.get(s) || !!v.in_stock); }
  return sortSizes([...m.keys()]).map((s) => ({ size: s, inStock: m.get(s) }));
}
// Kenmerken die al een eigen rij of plek op de kaart hebben.
const COMPARE_OWN = new Set(['kleur', 'kleuren', 'color', 'colour', 'maat', 'maten', 'size', 'merk', 'brand', 'prijs', 'price', 'categorie', 'category']);
export function Compare({ api, compare, go }) {
  const [items, setItems] = useState(null);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const plus = usePlusConfig(api, shopSlug()) || {};
  useEffect(() => { Promise.all(compare.refs.map((r) => api(`/products/${encodeURIComponent(r)}`).catch(() => null))).then((x) => setItems(x.filter(Boolean))); }, [api, compare.refs]);
  const style = <style>{COMPARE_CSS}</style>;
  if (!items) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  if (!items.length) {
    return (
      <div className="shop-cmp-empty">{style}
        <h1>{tNL("Vergelijken")}</h1>
        <p>{tNL("Kies bij een product Vergelijken om het hier naast andere te zetten.")}</p>
        <button type="button" className="shop-cmp-cta" onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
      </div>
    );
  }
  const shown = new Map(items.map((p) => [p.ref, Object.fromEntries(shownAttributes(p.attributes).filter(([k]) => !COMPARE_OWN.has(attrLabel(k).toLowerCase())))]));
  const keys = [...new Set(items.flatMap((p) => Object.keys(shown.get(p.ref))))].slice(0, 20);
  const prices = (p) => p.variants.map((v) => v.price).filter((v) => v != null);
  const colorsOf = (p) => [...new Set(p.variants.map((v) => v.color).filter(Boolean).map((c) => String(c).trim()))];
  const stockText = (p) => (p.variants.some((v) => v.in_stock) ? tNL("Op voorraad") : tNL("Uitverkocht"));
  // [label, waarde om te vergelijken, weergave]
  const rows = [
    [tNL("Categorie"), (p) => (p.category ? tShop(lastPart(p.category)) : '-')],
    [tNL("Maten"), (p) => sizeStock(p.variants).map((x) => `${x.size}${x.inStock ? '' : '-'}`).join(',') || stockText(p), (p) => {
      const sizes = sizeStock(p.variants);
      if (!sizes.length) return stockText(p);
      return <div className="shop-cmp-chips">{sizes.map((x) => (x.inStock
        ? <span key={x.size} className="shop-cmp-chip">{x.size}</span>
        : <span key={x.size} className="shop-cmp-chip shop-cmp-chip--off" title={tNL("Uitverkocht")}><s>{x.size}</s></span>))}</div>;
    }],
    [tNL("Kleur"), (p) => colorsOf(p).join(',') || '-', (p) => {
      const cs = colorsOf(p);
      if (!cs.length) return '-';
      return <div className="shop-cmp-colors">{cs.map((c) => { const dot = swatchColor(c, plus.swatches, swatchOf); return <span key={c}>{dot && <span className="shop-cmp-dot" style={{ background: dot }} aria-hidden="true" />}{colorLabel(c.charAt(0).toUpperCase() + c.slice(1))}</span>; })}</div>;
    }],
    ...(merchantHidden() ? [] : [[tNL("Verkocht door"), (p) => p.merchant?.name || '-']]),
    ...keys.map((k) => [attrLabel(k), (p) => (shown.get(p.ref)[k] == null ? '-' : attrValue(shown.get(p.ref)[k]))]),
  ];
  const differs = (val) => new Set(items.map((p) => String(val(p)).toLowerCase())).size > 1;
  const visible = onlyDiff && items.length > 1 ? rows.filter(([, val]) => differs(val)) : rows;
  const addCol = items.length < 4;
  const cols = items.length + (addCol ? 1 : 0);
  return (
    <div className="shop-cmp">{style}
      <div className="shop-cmp-head">
        <div>
          <h1>{tNL("Vergelijken")}</h1>
          <p>{items.length === 1 ? tNL("Je hebt één product gekozen. Kies bij een ander product Vergelijken om ze naast elkaar te zien.") : tNLt`${items.length} van 4 producten`}</p>
        </div>
        <button type="button" className="shop-cmp-link" onClick={() => { compare.clear(); go('/'); }}>{tNL("Alles wissen")}</button>
      </div>
      <div className="shop-cmp-scroll">
        <table className="shop-cmp-t" style={{ '--cmp-cols': cols, '--cmp-n': items.length }}>
          <colgroup><col className="shop-cmp-labcol" />{items.map((p) => <col key={p.ref} />)}{addCol && <col className="shop-cmp-addcol" />}</colgroup>
          <thead><tr>
            <td className="shop-cmp-lab">
              {items.length > 1 && <label className="shop-cmp-toggle"><input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} />{tNL("Alleen verschillen tonen")}</label>}
            </td>
            {items.map((p) => {
              const ps = prices(p); const min = ps.length ? Math.min(...ps) : null; const from = ps.length > 1 && Math.max(...ps) > min;
              const open = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(productPath(p)); };
              return (
                <th key={p.ref} scope="col">
                  <div className="shop-cmp-card">
                    <div className="shop-cmp-img">
                      <a href={productHref(p)} onClick={open} tabIndex={-1} aria-hidden="true">{p.images?.[0] && <img src={p.images[0]} alt="" loading="lazy" />}</a>
                      <button type="button" className="shop-cmp-x" aria-label={tNLt`${p.title} weghalen`} title={tNL("Weghalen")} onClick={() => compare.toggle(p.ref)}><ProIcon name="close" size={16} /></button>
                    </div>
                    {p.brand && <div className="shop-cmp-brand">{p.brand}</div>}
                    <a className="shop-cmp-title" href={productHref(p)} onClick={open}>{p.title}</a>
                    {min != null && <div className="shop-cmp-price">{from && <small>{tNL("vanaf")}</small>}{eur(min)}</div>}
                    <a className="shop-cmp-cta" href={productHref(p)} onClick={open}>{tNL("Bekijk product")}</a>
                  </div>
                </th>
              );
            })}
            {addCol && <td className="shop-cmp-addcol">
              <div className="shop-cmp-add"><strong>{tNL("Nog een product toevoegen")}</strong>{tNL("Kies Vergelijken bij een product.")}</div>
              <button type="button" className="shop-cmp-cta" style={{ width: '100%' }} onClick={() => go('/')}>{tNL("Verder winkelen")}</button>
            </td>}
          </tr></thead>
          <tbody>
            {visible.map(([label, val, render]) => (
              <tr key={label}>
                <th scope="row" className="shop-cmp-lab">{label}</th>
                {items.map((p) => <td key={p.ref}>{render ? render(p) : val(p)}</td>)}
                {addCol && <td className="shop-cmp-addcol" aria-hidden="true" />}
              </tr>
            ))}
            {!visible.length && <tr><td className="shop-cmp-lab" /><td colSpan={cols} style={{ color: SUB }}>{tNL("Geen verschillen gevonden.")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function OrderLists({ api, token, cart, addLines, go }) {
  const [lists, setLists] = useState(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null);
  useEffect(() => { api('/account/lists', { token }).then(setLists).catch(() => setLists([])); }, [api, token]);
  if (!lists) return null;
  const save = async (next) => { setErr(null); try { setLists(await api('/account/lists', { method: 'PUT', token, body: { lists: next } })); return true; } catch (x) { setErr(x.message); return false; } };
  const cartLines = (cart?.quote?.parts || []).flatMap((p) => p.lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, title: [l.title, l.color, l.size].filter(Boolean).join(' · ') })));
  const fromCart = async (e) => { e.preventDefault(); if (!name.trim() || !cartLines.length) return; if (await save([...lists, { name: name.trim(), lines: cartLines }])) { setName(''); setMsg(tNL("Bewaard als bestellijst.")); } };
  const toCart = async (l) => { setErr(null); try { await addLines(l.lines.map(({ ref, sku_ref, quantity }) => ({ ref, sku_ref, quantity }))); go('/winkelwagen'); } catch (x) { setErr(x.message); } };
  return (
    <div style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 18 }}>{tNL("Bestellijsten")}</h2>
      <p style={{ fontSize: 14, color: SUB }}>{tNL("Bewaar wat je vaak bestelt en zet het later in één keer in je winkelwagen.")}</p>
      {lists.map((l) => (
        <div key={l.id} style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', padding: '10px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
          <span style={{ flex: 1, minWidth: 180 }}><b>{l.name}</b> · {l.lines.reduce((a, x) => a + x.quantity, 0)} {tNL("artikelen")}<br /><span style={{ color: SUB }}>{l.lines.slice(0, 4).map((x) => `${x.quantity} × ${x.title || ''}`).join(', ')}{l.lines.length > 4 ? ' …' : ''}</span></span>
          <button type="button" style={ghost} onClick={() => toCart(l)}>{tNL("In winkelwagen")}</button>
          <button type="button" style={ghost} onClick={() => save(lists.filter((x) => x.id !== l.id))}>{tNL("Verwijderen")}</button>
        </div>
      ))}
      {cartLines.length > 0 ? (
        <form onSubmit={fromCart} style={{ marginTop: 10, maxWidth: 480 }}>
          <Field name={tNL("Naam van de lijst")} after={<button type="submit" style={ghost}>{tNL("Winkelwagen bewaren")}</button>}>
            <input style={input} placeholder={tNL("Naam, bijv. Weekbestelling")} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
        </form>
      ) : <p style={{ fontSize: 14, color: SUB }}>{tNL("Leg artikelen in je winkelwagen om een lijst te maken.")}</p>}
      {msg && <p style={{ fontSize: 14, color: '#166534' }}>{msg}</p>}
      <Err text={err} />
    </div>
  );
}

// Which shop: the slug and base path come from the configuration (src/config.js, VITE_SHOP_SLUG / VITE_BASE_PATH).
export default function ShopPage() {
  if (!/^[a-z0-9][a-z0-9-]{0,48}[a-z0-9]$/.test(SHOP_SLUG)) return <div style={{ fontFamily: 'system-ui, sans-serif', padding: 40 }}><Err text="VITE_SHOP_SLUG is not set to a valid shop slug." /></div>;
  return <ShopApp slug={SHOP_SLUG} root={marketRoot(BASE_PATH)} />;
}

function ShopApp({ slug, root }) {
  setShopSlug(slug);
  const api = useApi(slug);
  TRACK_URL = `${API_BASE_URL}/api/store/${encodeURIComponent(slug)}/events`;
  setEventsUrl(slug);
  const wcfg = withMerchantPrivacy(applyAb('widgets', useWidgetConfig(api))); // A/B-test op widgets; winkelier verbergen
  setMerchantHidden(wcfg?.show_merchant?.enabled === false);
  initPromoTracking(slug, useShopMarketing(api, slug)?.promotions); // banner-meting (growth/promoTracking.js)
  const { path, query, go } = useRoute(root);
  const th0 = useShopTheme(api, slug);
  const open = th0.ready && !th0.locked;
  const [rawTree, setTree] = useState(null);
  const [shop, setShop] = useState(() => { const s = winkelStart(slug)?.shop || null; if (s) SHOP_NAME = s.name || ''; return s; }); const [info, setInfo] = useState(null); const [err, setErr] = useState(null);
  const [cart, setCart] = useState(null);
  const [token, setTokenState] = useState(() => store.get(`nimbi-shop-token:${slug}`));
  const [account, setAccount] = useState(null);
  const [pages, setPages] = useState(null);
  const [hasPlans, setHasPlans] = useState(false);
  const [, rerender] = useState(0);
  const setCurrency = (code) => { const c = (info?.currencies || []).find((x) => x.code === code); CUR = c ? { code: c.code, rate: Number(c.rate) } : { code: 'EUR', rate: 1 }; store.set(`nimbi-shop-cur:${slug}`, CUR.code); rerender((n) => n + 1); };
  const setLanguage = (code) => { try { window.localStorage.setItem('nimbi_language', code); } catch { /* geen opslag */ } window.dispatchEvent(new Event('nimbi:language-changed')); rerender((n) => n + 1); };
  const wish = useWishlist(api, token, slug);
  const compare = useCompare(slug);
  const cartKey = `nimbi-shop-cart:${slug}`;
  const setToken = useCallback((t) => { store.set(`nimbi-shop-token:${slug}`, t); setTokenState(t); }, [slug]);
  const svc = useShopService({ api, slug, root, theme: th0, info, cart, update: cart ? (patch) => api(`/cart/${cart.id}`, { method: 'PUT', body: patch, token }).then(setCart) : null, path, query,
    setCur: (c) => { CUR = c; rerender((n) => n + 1); } }); // markt + A/B-thema
  // Winkelteksten (thema en categorienamen) in de taal van de bezoeker; de woordenlijst staat in het thema.
  const visitorLang = shopLang();
  const textDict = useMemo(() => shopDict(svc.th.theme, visitorLang), [svc.th.theme, visitorLang]);
  setShopTexts(textDict, visitorLang);
  useEffect(() => { laadFoutmeldingen(visitorLang); }, [visitorLang]); // meldingen van de server in de taal van de bezoeker
  const shownTheme = useMemo(() => translateTheme(svc.th.theme, textDict, visitorLang), [svc.th.theme, textDict, visitorLang]);
  const th = useMemo(() => (shownTheme === svc.th.theme ? svc.th : { ...svc.th, theme: shownTheme }), [svc.th, shownTheme]);
  const stijlKlaar = useStijlen(th0.ready ? stijlenVan(th.theme) : []); // eigen bestand per branche
  const tree = useMemo(() => translateTree(rawTree, textDict, visitorLang), [rawTree, textDict, visitorLang]);

  useEffect(() => {
    api('').then((s) => { setShop(s); SHOP_NAME = s.name || ''; document.title = s.name; }).catch((e) => setErr(e.message));
  }, [api]);
  useEffect(() => {
    if (!open) return;
    api('/checkout-info').then((d) => { setInfo(d); const want = store.get(`nimbi-shop-cur:${slug}`); const c = (d.currencies || []).find((x) => x.code === want); if (c) CUR = { code: c.code, rate: Number(c.rate) }; }).catch(() => {});
    api('/pages').then(setPages).catch(() => {});
    api('/subscriptions').then((ps) => setHasPlans(ps.length > 0)).catch(() => {});
    const fromMail = new URLSearchParams(window.location.search).get('cart');
    if (fromMail && /^[0-9a-f-]{36}$/i.test(fromMail)) store.set(cartKey, fromMail);
    const id = store.get(cartKey);
    // Alleen een winkelwagen die er niet meer is weggooien; bij een storing (429, 5xx, geen netwerk) blijft hij bewaard.
    if (id) api(`/cart/${id}`).then((c) => (c.checked_out ? store.set(cartKey, null) : setCart(c))).catch((x) => { if (x.status === 404 || x.status === 410) store.set(cartKey, null); });
  }, [api, cartKey, slug, open]);
  // Categorieboom: voor het grote categoriemenu en nette categorie-adressen (/categorie/dames/jassen).
  const needTree = open;
  useEffect(() => { if (needTree && !rawTree) api('/categories').then(setTree).catch(() => setTree([])); }, [api, needTree, rawTree]);
  const menu = useMenuItems(th.theme, { pages, categories: tree });
  useShopHead(path, { noindex: th.preview });
  useEffect(() => { if (token) api('/account', { token }).then(setAccount).catch(() => { setAccount(null); }); else setAccount(null); }, [api, token]);

  const countries = useMemo(() => {
    const list = new Set(info?.shipping?.countries || ['NL']);
    if (info?.shipping?.eu) EU.forEach((c) => list.add(c));
    return [...list].filter((c) => c.length === 2).sort((a, b) => (a === 'NL' ? -1 : b === 'NL' ? 1 : a.localeCompare(b)));
  }, [info]);
  const update = useCallback(async (patch) => { const c = await api(`/cart/${cart.id}`, { method: 'PUT', body: patch, token }); setCart(c); return c; }, [api, cart, token]);
  const addToCart = useCallback(async (line) => {
    if (!cart) { const c = await api('/cart', { method: 'POST', body: { lines: [line] } }); store.set(cartKey, c.id); setCart(c); return; }
    const lines = cart.quote.parts.flatMap((p) => p.lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) })));
    const same = !line.service && lines.find((l) => !l.service && l.sku_ref === line.sku_ref && l.ref === line.ref && JSON.stringify(l.properties || null) === JSON.stringify(line.properties || null));
    if (same) same.quantity = Math.min(20, same.quantity + line.quantity); else lines.push(line);
    await update({ lines });
  }, [api, cart, cartKey, update]);
  const onPaid = useCallback(() => { store.set(cartKey, null); setCart(null); keuzehulpOrder(api, new URLSearchParams(window.location.search).get('checkout')); }, [cartKey, api]);
  const addLines = useCallback(async (more) => {
    if (!cart) { const c = await api('/cart', { method: 'POST', body: { lines: more } }); store.set(cartKey, c.id); setCart(c); return; }
    const lines = cart.quote.parts.flatMap((p) => p.lines.map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, quantity: l.quantity, ...(l.properties ? { properties: l.properties } : {}), ...(l.service ? { service: l.service } : {}) })));
    await update({ lines: [...lines, ...more.map(({ ref, sku_ref, quantity }) => ({ ref, sku_ref, quantity }))] });
  }, [api, cart, cartKey, update]);

  useGrowthTracking({ slug, path, query, cartCount: cart?.item_count || 0, token }); // Groei: bezoek en funnel zonder cookies
  const catalogus = useCatalogus(api); // merken A-Z, sale per merk, aanmeldpagina winkeliers
  useWebMcp({ api, slug, root, go, addToCart }); // WebMCP-tools als de winkel het aan heeft en de browser het kent
  const donker = useShopDonkerActief();
  // Paginatitel per scherm (WCAG 2.4.2). useLayoutEffect loopt vóór de useEffect van product-, blog- en CMS-schermen,
  // die daarna hun eigen titel zetten. Na een klik naar een ander scherm leest een schermlezer de nieuwe titel voor.
  const catTrail = useMemo(() => {
    const m = path.match(/^\/categorie\/([a-z0-9/-]+)$/);
    const node = m && tree ? categoryFromSlug(tree, m[1]) : null;
    return node ? findCategory(tree, node.path) : null;
  }, [path, tree]);
  const routeTitle = shop?.name ? screenTitle(path, shop.name, { account, sale: query.get('sale') === '1', search: query.get('q') || '', heading: catTrail ? categoryTitle(catTrail) : null }) : null;
  useLayoutEffect(() => { if (routeTitle) document.title = routeTitle; }, [routeTitle, path]);
  const routeMsg = useRouteMessage(`${path}?${query.get('q') || ''}`); // ook een nieuwe zoekopdracht op hetzelfde scherm
  if (err) return <div style={{ fontFamily: 'system-ui, sans-serif', padding: 40 }}><Err text={err} /></div>;
  if (!shop || !th.ready || !stijlKlaar) return <div style={{ fontFamily: 'system-ui, sans-serif', padding: 40, color: '#6b7280' }}>{tNL("Laden…")}</div>;
  // api, addToCart, addLines en cartCount: voor stijlen met eigen onderdelen die zelf iets ophalen of in de winkelwagen leggen
  const look = { theme: th.theme, info, money: eur, root, api, addToCart, addLines, cartCount: cart?.item_count || 0 };
  const frame = (children) => (
    <ShopLook.Provider value={look}>
      <div className="nimbi-shop" style={{ fontFamily: 'var(--shop-font-body, system-ui, sans-serif)', color: INK, background: 'var(--shop-bg, #fff)', minHeight: '100vh' }}>
        <ThemeStyle theme={th.theme} />
        <style>{SHOP_DONKER_CSS}</style>
        <style>{A11Y_CSS}</style>
        {th.preview && <PreviewBanner draft={th.draft} live={th.live} slug={slug} changes={th.changes} />}
        {children}
      </div>
    </ShopLook.Provider>
  );
  if (th.locked) return frame(<PasswordPage api={api} theme={th.theme} shop={shop} page={th.passwordPage} newsletter={wcfg?.newsletter} onUnlocked={th.unlocked} />);
  const product = path.match(/^\/p\/(.+)$/);
  const known = path === '/' || !!product || path.startsWith('/c/') || ['/winkelwagen', '/afrekenen', '/bedankt', '/bestelling', '/account', '/wachtwoord', '/voorkeuren'].includes(path) || path.startsWith('/pagina/') || path === '/blog' || path === '/verlanglijst' || path === '/snel-bestellen' || path === '/abonnementen' || path === '/abonnement' || path === '/vergelijken' || path === '/beoordelen' || path === '/retourneren' || /^\/verlanglijst\/[A-Za-z0-9_-]{20,64}$/.test(path)
    || path === '/producten' || /^\/categorie\/[a-z0-9/-]+$/.test(path) || SERVICE_PATHS.includes(path)
    || path === '/deals' || /^\/(merk|deal)\/[^/]+$/.test(path) || path === '/foto' || LEGAL_PATHS.includes(path) || /^\/afspraak\/\d{1,15}\.[A-Za-z0-9_-]{32}$/.test(path)
    || path === '/merken' || /^\/merk\/[^/]+\/sale(\/[a-z0-9/-]+)?$/.test(path) || catalogus === undefined || path === catalogus?.sellPath;
  const saleMatch = path.match(/^\/merk\/([^/]+)\/sale(?:\/([a-z0-9/-]+))?$/);
  const cmsMatch = path.match(/^\/(pagina|merk|deal)\/([^/]+)$/);
  const cmsKind = cmsMatch ? { pagina: 'page', merk: 'brand', deal: 'deal' }[cmsMatch[1]] : null;
  const cmsSlug = cmsMatch ? safeDecode(cmsMatch[2]) : null;
  const sharedWish = path.match(/^\/verlanglijst\/([A-Za-z0-9_-]{20,64})$/);
  // Homepage uit secties (Winkelinrichting); alleen de catalogus = de winkel zoals hij altijd was.
  const homeRoute = path === '/' && !query.get('q') && !query.get('merk') && !query.get('categorie');
  const customHome = homeRoute && th.theme.home.sections.some((x) => x.enabled !== false && x.type !== 'catalog');
  const catMatch = path.match(/^\/categorie\/([a-z0-9/-]+)$/);
  const catNode = catMatch && tree ? categoryFromSlug(tree, catMatch[1]) : null;
  // Kop in warenhuisstijl (layout.header 'store'): pictogrammen met naam (StoreIcons) in plaats van de pictogrammen hieronder.
  const storeHeader = th.theme.layout.header === 'store';
  // Kop in de stijl High-end (layout.header 'pro'): breed zoekveld met knop, ronde knoppen en winkelwagen als pil.
  const proHeader = ['pro', 'speelgoed'].includes(th.theme.layout.header); // speelgoed gebruikt dezelfde kop met eigen opmaak
  const accountLabel = account ? (account.first_name || tNL("Mijn account")) : null;
  look.winkel = { compare, wishCount: wish.refs.length, cartCount: cart?.item_count || 0, accountLabel, api, filters: null };
  // Kop: alleen favorieten, inloggen en winkelwagen als pictogram. Bestelling volgen, retourneren,
  // vergelijken, land, taal en valuta staan in de footer.
  const iconLink = (to, label, icon, count) => (
    <a href={`${root}${to}`} onClick={(e) => { e.preventDefault(); go(to); }} aria-label={count ? `${label} (${count})` : label} title={label}
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 40, height: 40, color: INK, textDecoration: 'none' }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{icon}</svg>
      {count > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: 'var(--shop-accent, #111)', color: 'var(--shop-on-accent, #fff)', fontSize: 11, fontWeight: 700, lineHeight: '18px', textAlign: 'center' }}>{count > 99 ? '99+' : count}</span>}
    </a>
  );
  const tools = (
    <nav aria-label={tNL("Winkel")} style={{ display: 'flex', gap: 4, alignItems: 'center', minWidth: 0 }}>
      {iconLink('/verlanglijst', tNL("Favorieten"), <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />, wish.refs.length)}
      {iconLink('/account', account ? (account.first_name || tNL("Mijn account")) : tNL("Inloggen"), <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>, 0)}
      {iconLink('/winkelwagen', tNL("Winkelwagen"), <><path d="M6 7h15l-1.5 9h-12z" /><path d="M6 7 5 3H2" /><circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /></>, cart?.item_count || 0)}
    </nav>
  );
  const selectStyle = { border: `1px solid ${LINE}`, padding: '4px 6px', fontSize: 13, background: 'var(--shop-bg, #fff)', color: INK };
  const footerSettings = (
    <>
      {svc.selector}
      <ApplySelect label={tNL("Taal")} style={selectStyle} value={shopLang()} onApply={setLanguage}>
        {SHOP_LANGUAGES.map((l) => <option key={l.code} value={l.code} title={l.name} lang={l.code}>{l.short}</option>)}</ApplySelect>
      {info?.currencies?.length > 0 && !svc.market && <ApplySelect label={tNL("Valuta")} style={selectStyle} value={CUR.code} onApply={setCurrency}>
        <option value="EUR">EUR</option>{info.currencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</ApplySelect>}
      <button type="button" className="shop-donker-knop" aria-pressed={donker} aria-label={tNL("Donkere modus")} title={donker ? tNL("Lichte modus") : tNL("Donkere modus")} onClick={() => zetShopDonker(!donker)}
        style={{ ...selectStyle, alignSelf: 'stretch', minHeight: 28, width: 32, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          {donker ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
            : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
        </svg>
      </button>
    </>
  );
  return frame(
    <>
      <SkipLink />
      <ConsentBanner api={api} slug={slug} path={path} />{/* vooraan: met Tab meteen te bereiken, staat vast onderaan in beeld */}
      <div role="status" className="shop-sr-only">{routeMsg}</div>
      <EditorBrug actief={!!th.live} path={path} go={go} />
      <EditDeel id="@aankondiging" leeg={tNL("Geen aankondiging. Klik om er een te maken.")}><AnnouncementBar theme={th.theme} root={root} go={go} slug={slug} /></EditDeel>
      <CmsAnnouncement api={api} theme={th.theme} root={root} go={go} slug={slug} />
      {seasonAnnouncement(info) && <div role="region" aria-label={`${tNL("Aankondiging")}: ${seasonAnnouncement(info)}`} className="shop-season-announcement" style={{ background: th.theme.announcement?.background || '#111', color: th.theme.announcement?.color || '#fff', fontSize: 14, textAlign: 'center', padding: '8px 16px' }}>{seasonAnnouncement(info)}</div>}
      <InviteBanner api={api} />
      <EditDeel id="@kop">
      {(
      <ShopHeader theme={th.theme} shop={shop} root={root} go={go} menu={menu} search={<SearchBox api={api} go={go} pro={proHeader} />} tools={storeHeader || proHeader ? null : tools} accountLabel={accountLabel}
        icons={storeHeader ? <StoreIcons root={root} go={go} wishCount={wish.refs.length} cartCount={cart?.item_count || 0} accountLabel={accountLabel} />
          : proHeader ? <ProHeaderIcons root={root} go={go} wishCount={wish.refs.length} cartCount={cart?.item_count || 0} accountLabel={accountLabel} />
          : null} />
      )}
      </EditDeel>
      {th.theme.layout.header === 'speelgoed' && <SpeelgoedCart api={api} cart={cart} update={update} go={go} root={root} path={path} />}
      <CmsBlocks api={api} placement="header" root={root} go={go} frame />
      {customHome && (
        <main id={MAIN_ID} tabIndex={-1} style={{ padding: '0 0 32px' }}>
          <CmsBlocks api={api} placement="home_top" root={root} go={go} frame />
          <HomeSections sections={th.theme.home.sections} api={api} go={go} root={root} wcfg={wcfg} ProductGrid={ProductGrid} title={shop.name}
            renderCatalog={({ embedded }) => <Catalog api={api} go={go} query={query} addLines={addLines} embedded={embedded} tree={tree} root={root} />} />
          {/* Klantfoto's op home: aan in de instellingen en niet al als sectie in het thema geplaatst. */}
          {wcfg?.ugc?.enabled && wcfg?.ugc?.home?.enabled && !(th.theme.home.sections || []).some((x) => x?.type === 'ugc_gallery' && x.enabled !== false)
            && <UgcGallery api={api} go={go} root={root} placement="gallery" />}
          <CmsBlocks api={api} placement="home_bottom" root={root} go={go} frame />
        </main>
      )}
      {!customHome && <main id={MAIN_ID} tabIndex={-1} style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '24px 16px 64px' }}>
        {svc.banner(path)}
        {homeRoute && <CmsBlocks api={api} placement="home_top" root={root} go={go} />}
        {path === '/' && <EditDeel id={homeRoute ? th.theme.home.sections.find((x) => x.type === 'catalog')?.id : null}><Catalog api={api} go={go} query={query} addLines={addLines} tree={tree} root={root} listing={!homeRoute} /></EditDeel>}
        {path === '/' && wcfg?.ugc?.enabled && wcfg?.ugc?.home?.enabled && <UgcGallery api={api} go={go} root={root} placement="gallery" style={{ padding: 0, margin: '32px 0 0' }} />}
        {homeRoute && <CmsBlocks api={api} placement="home_bottom" root={root} go={go} style={{ marginTop: 32 }} />}
        {path === '/producten' && query.get('keuzehulp') && <KeuzehulpResultBar quiz={query.get('keuzehulp')} go={go} />}
        {path === '/foto' && <PhotoResults go={go} />}
        {path === '/producten' && <Catalog key="all" api={api} go={go} query={query} addLines={addLines} embedded titled tree={tree} root={root} listing />}
        {catMatch && catNode && <CategoryCatalog key={path} catPath={catNode.path} api={api} go={go} query={query} tree={tree} root={root} />}
        {catMatch && tree && !catNode && <Redirecting api={api} path={path} go={go} />}
        {path.startsWith('/c/') && <Catalog key={path} api={api} go={go} query={query} collection={decodeURIComponent(path.slice(3))} root={root} listing />}
        {!known && <Redirecting api={api} path={path} go={go} />}
        {product && <Product api={api} refId={refFromPath(path)} addToCart={addToCart} go={go} token={token} wish={wish} compare={compare} wcfg={wcfg} root={root} />}
        {cmsKind && cmsSlug && <CmsPageView key={`${cmsKind}:${cmsSlug}`} api={api} go={go} root={root} kind={cmsKind} pageSlug={cmsSlug} wcfg={wcfg} ProductGrid={ProductGrid}
          renderCatalog={({ embedded }) => <Catalog api={api} go={go} query={query} addLines={addLines} embedded={embedded} root={root} />}
          renderNotFound={() => <Redirecting api={api} path={path} go={go} />} BlogArticle={BlogArticle} token={token} />}
        {((path.startsWith('/pagina/') && !cmsMatch) || (cmsMatch && !cmsSlug)) && <Redirecting api={api} path={path} go={go} />}
        {path === '/deals' && <DealsOverview api={api} go={go} root={root} />}
        {path === '/merken' && <BrandIndex api={api} go={go} root={root} />}
        {saleMatch && <BrandSalePage key={path} api={api} go={go} root={root} segment={safeDecode(saleMatch[1]) || ''} category={saleMatch[2] || null} ProductGrid={ProductGrid} />}
        {catalogus?.sellPath && path === catalogus.sellPath && <SellPage api={api} go={go} root={root} path={path} />}
        {path === '/blog' && <BlogIndex api={api} go={go} root={root} query={query} />}
        {path === '/verlanglijst' && <Wishlist api={api} wish={wish} go={go} token={token} wcfg={wcfg} />}
        {sharedWish && <SharedWishlist api={api} shareToken={sharedWish[1]} go={go} />}
        {path === '/beoordelen' && <MerchantReviewForm api={api} cfg={wcfg} />}
        {path === '/beoordelen' && <ReportLink go={go} root={root} label={tNL("Deze verkoper of zijn producten melden")} style={{ marginTop: 16 }} />}
        <LegalRoutes path={path} api={api} token={token} account={account} query={query} go={go} />
        {path === '/vergelijken' && <Compare api={api} compare={compare} go={go} />}
        {path === '/snel-bestellen' && <QuickOrder api={api} addLines={addLines} go={go} />}
        {path === '/winkelwagen' && <CmsBlocks api={api} placement="cart" root={root} go={go} />}
        {path === '/winkelwagen' && <Cart cart={cart} update={update} go={go} countries={countries} api={api} token={token} account={account} wcfg={wcfg} />}
        {path === '/abonnementen' && <SubscriptionPlans api={api} info={info} token={token} account={account} root={root} />}
        {path === '/abonnement' && <ManageSubscription api={api} query={query} />}
        {path === '/afrekenen' && <CmsBlocks api={api} placement="checkout" root={root} go={go} />}
        {path === '/afrekenen' && <Checkout api={api} cart={cart} info={info} token={token} account={account} root={root} />}
        {path === '/bedankt' && <ThankYou api={api} query={query} onPaid={onPaid} go={go} />}
        {path === '/bestelling' && <Lookup api={api} cartKey={cartKey} root={root} go={go} />}
        {/^\/afspraak\/[^/]+$/.test(path) && <AppointmentPage api={api} linkToken={path.split('/')[2]} />}
        {path === '/retourneren' && <ReturnPortal api={api} token={token} account={account} root={root} query={query} go={go} info={info} />}
        {path === '/account' && <Account api={api} token={token} setToken={setToken} root={root} cartKey={cartKey} cart={cart} addLines={addLines} go={go} />}
        {path === '/wachtwoord' && <NewPassword api={api} query={query} setToken={setToken} go={go} />}
        {path === '/voorkeuren' && <MailPreferences api={api} t={query.get('t')} token={query.get('t') ? null : token} />}
        {path === '/contact' && <ContactPage api={api} query={query} go={go} info={info} />}
        {path === '/berichten' && <MessagesPage api={api} />}
      </main>}
      {/* Bestsellers, nieuw binnen e.d. onderaan: niet op een categoriepagina, niet op de startpagina (eigen lijsten) en niet bij het afrekenen. */}
      {!customHome && !homeRoute && !catMatch && !query.get('categorie') && (product || path === '/' || path === '/producten' || path.startsWith('/c/') || path.startsWith('/pagina/') || path === '/blog' || path === '/verlanglijst') && (
        <section style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '0 16px 24px' }} aria-label={tNL("Uitgelicht")}>
          <WidgetRows key={`footer-${path}`} api={api} page="footer" go={go} />
        </section>
      )}
      <CmsBlocks api={api} placement="footer" root={root} go={go} frame />
      <EditDeel id="@footer">
      <ShopFooter theme={th.theme} shop={shop} info={info} pages={pages} root={root} go={go} api={api}
        before={wcfg?.external?.show_badge !== false ? <div style={{ paddingTop: 20, textAlign: 'center' }}><ShopRating api={api} go={wcfg?.reviews?.merchant_reviews !== false ? go : null} /></div> : null}
        settings={footerSettings}
        extraLinks={[...svc.footerLinks, { id: 'volgen', label: tNL("Bestelling volgen"), link: { type: 'url', value: '/bestelling' } }, { id: 'retour', label: tNL("Retourneren"), link: { type: 'url', value: '/retourneren' } }, ...(compare.refs.length > 0 ? [{ id: 'vergelijk', label: `${tNL("Vergelijken")} (${compare.refs.length})`, link: { type: 'url', value: '/vergelijken' } }] : []), { id: 'snel', label: tNL("Snel bestellen"), link: { type: 'url', value: '/snel-bestellen' } }, ...(hasPlans ? [{ id: 'abo', label: tNL("Abonnementen"), link: { type: 'url', value: '/abonnementen' } }] : []),
          ...(catalogus?.brandsInFooter ? [{ id: 'merken', label: tNL("Alle merken"), link: { type: 'brands' } }] : []),
          ...(catalogus?.sellInFooter ? [{ id: 'verkopen', label: catalogus.sellTitle, link: { type: 'url', value: catalogus.sellPath } }] : []), ...legalFooterLinks()]} />
      </EditDeel>
      {info?.payments?.test && <TestShopStrip />}
      {!['/vergelijken', '/afrekenen', '/bedankt'].includes(path) && <CompareBar api={api} compare={compare} go={go} root={root} />}
      <RecentPurchases api={api} cfg={wcfg} go={go} />
      <NewsletterPopup api={api} cfg={wcfg} slug={slug} />
      <Assistant api={api} cfg={wcfg} go={go} />
    </>
  );
}
