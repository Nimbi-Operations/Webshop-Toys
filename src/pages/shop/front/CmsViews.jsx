// Webshop > CMS in de storefront: informatiepagina's, blog, landingspagina's (/pagina/<slug>), special deals
// (/deal/<slug> en het overzicht /deals), merkpagina's (/merk/<slug>, plus een kop of link "Meer over <merk>" bij
// het merkfilter en op de productpagina) en statische blokken per plek (aankondigingsbalk, onder het menu,
// homepage boven/onder, boven productoverzichten, productpagina, winkelwagen, afrekenen, boven de footer).
// Inhoud komt als body_html van de server (ge-escaped, alleen vaste opmaak, links en afbeeldingen gecontroleerd):
// alleen dát gaat via dangerouslySetInnerHTML; al het andere als tekst (React escapet). Interne links in die
// HTML krijgen de winkel-root en gaan via go() (zie CmsHtml).

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { shopLocale } from './shopTexts'; // datums in de taal van de bezoeker
import { SectionList } from './HomeSections';
import { FollowBrandButton } from '../marketing/ShopMarketing';
import { shopSlug } from '../checkout/ui';
import { safeImg, rewriteInternalLinks, splitDuration } from './themeKit';

const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)'; const LINE = 'var(--shop-border, #e5e7eb)'; const BG = 'var(--shop-surface, #fafafa)';
const ACCENT = 'var(--shop-accent, #b91c1c)';
const ghost = { background: 'var(--shop-bg, #fff)', color: INK, border: `1px solid ${LINE}`, borderRadius: 'var(--shop-radius, 0)', padding: '9px 14px', fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' };
const wide = { maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '0 16px' };
const shopLang = () => { try { return window.localStorage.getItem('nimbi_language') || 'nl'; } catch { return 'nl'; } };
const enc = encodeURIComponent;

// ── Cache per winkel (api-functie): één keer per paginalading per plek/merk ──
const caches = new WeakMap();
function cacheOf(api) { let c = caches.get(api); if (!c) { c = new Map(); caches.set(api, c); } return c; }
/** Eén keer laden per sleutel; bij een fout niets onthouden (volgende keer opnieuw) en null teruggeven. */
function loadOnce(api, key, load) {
  const c = cacheOf(api);
  if (!c.has(key)) {
    const entry = { done: false, value: null, promise: null };
    entry.promise = load().then((v) => { entry.done = true; entry.value = v; return v; }).catch(() => { c.delete(key); return null; });
    c.set(key, entry);
  }
  return c.get(key);
}
/** [waarde, klaar] uit de cache; laadt bij een nieuwe sleutel. key = null: niets laden. */
function useCached(api, key, load) {
  const peek = () => { const e = key ? cacheOf(api).get(key) : null; return e?.done ? e.value : undefined; };
  const [state, setState] = useState(() => ({ key, value: peek() }));
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    const e = loadOnce(api, key, load);
    if (e.done) setState((s) => (s.key === key && s.value === e.value ? s : { key, value: e.value }));
    else e.promise.then((v) => { if (alive) setState({ key, value: v }); });
    return () => { alive = false; };
  }, [api, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? [state.value, state.value !== undefined] : [peek(), false];
}

// ── Veilige HTML van de server ───────────────────────────────────────────────
/**
 * body_html (pagina's en blokken) van de server. Interne links (/pagina/…, /deal/…, /merk/…) krijgen de root van de
 * winkel in hun href (nieuw tabblad, crawlers) en een klik gaat via go() (event delegation); /api/… en externe links
 * blijven gewone links (extern: target=_blank van de server).
 */
export function CmsHtml({ html, root, go, inline = false, className = '', style }) {
  const out = useMemo(() => rewriteInternalLinks(html, root), [html, root]);
  const onClick = useCallback((e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target?.closest ? e.target.closest('a[data-shop-path]') : null;
    if (!a || !e.currentTarget.contains(a) || a.target === '_blank') return;
    e.preventDefault();
    go(a.getAttribute('data-shop-path'));
  }, [go]);
  if (!out.trim()) return null;
  const Tag = inline ? 'span' : 'div';
  // Alleen body_html van de server (veilig gerenderde Markdown), nooit andere velden.
  return <Tag className={`shop-cms${inline ? ' shop-cms-inline' : ''}${className ? ` ${className}` : ''}`} style={style} onClick={onClick} dangerouslySetInnerHTML={{ __html: out }} />;
}

// ── Statische blokken ────────────────────────────────────────────────────────
/** Blokken voor één plek (met merk/categorie als context); één keer per paginalading per combinatie. */
export function useCmsBlocks(api, placement, { brand = null, category = null, enabled = true } = {}) {
  const key = enabled && placement ? `blocks|${placement}|${String(brand || '').toLowerCase()}|${String(category || '').toLowerCase()}` : null;
  const [blocks] = useCached(api, key, () => {
    const qs = new URLSearchParams({ placement });
    if (brand) qs.set('brand', brand);
    if (category) qs.set('category', category);
    return api(`/cms/blocks?${qs}`);
  });
  return Array.isArray(blocks) ? blocks : [];
}

// Boven de h1 van de pagina (onder het menu, boven productoverzichten, homepage bovenaan): titels zonder kopniveau.
const ABOVE_TITLE = new Set(['header', 'category_top', 'home_top']);
/**
 * Statische blokken op een plek. frame = true: met de maximale breedte van de winkel (buiten <main>).
 * brand/category: context voor blokken die alleen bij een merk of categorie horen.
 */
export function CmsBlocks({ api, placement, brand = null, category = null, root, go, frame = false, style }) {
  const blocks = useCmsBlocks(api, placement, { brand, category });
  if (!blocks.length) return null;
  const heading = !ABOVE_TITLE.has(placement);
  return (
    <div data-cms-placement={placement} style={{ ...(frame ? { ...wide, marginTop: 16, marginBottom: 16 } : { margin: '0 0 16px' }), ...style }}>
      {blocks.map((b) => (
        <div key={b.identifier} style={{ marginBottom: 12 }}>
          {b.title && (heading
            ? <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>{b.title}</h2>
            : <div style={{ fontSize: 16, fontWeight: 700, margin: '0 0 4px' }}>{b.title}</div>)}
          <CmsHtml html={b.body_html} root={root} go={go} className="shop-cms-tight" />
        </div>
      ))}
    </div>
  );
}

/**
 * Aankondigingen uit CMS-blokken (plek "announcement"), onder de aankondiging van het thema (die blijft zoals hij is).
 * Zelfde kleuren als de thema-aankondiging; per blok wegklikbaar voor deze sessie.
 */
export function CmsAnnouncement({ api, theme, root, go, slug }) {
  const blocks = useCmsBlocks(api, 'announcement');
  const keyOf = (b) => `nimbi-shop-cmsann:${slug}:${b.identifier}`;
  const [hidden, setHidden] = useState(() => new Set());
  const isHidden = (b) => { if (hidden.has(b.identifier)) return true; try { return window.sessionStorage.getItem(keyOf(b)) === '1'; } catch { return false; } };
  const visible = blocks.filter((b) => !isHidden(b));
  if (!visible.length) return null;
  const an = theme?.announcement || {};
  const bg = /^#[0-9a-f]{6}$/i.test(an.background || '') ? an.background : '#111111';
  const fg = /^#[0-9a-f]{6}$/i.test(an.color || '') ? an.color : '#ffffff';
  const hide = (b) => { try { window.sessionStorage.setItem(keyOf(b), '1'); } catch { /* geen opslag */ } setHidden((s) => new Set([...s, b.identifier])); };
  return (
    <div role="region" aria-label={tNL("Mededelingen")}>
      {visible.map((b) => (
        <div key={b.identifier} style={{ background: bg, color: fg, fontSize: 14, textAlign: 'center', padding: '8px 40px', position: 'relative', borderTop: '1px solid rgba(255,255,255,.12)' }}>
          {b.title && <strong>{b.title}</strong>}{b.title && b.body_html ? ' ' : null}
          <CmsHtml html={b.body_html} root={root} go={go} inline />
          <button type="button" onClick={() => hide(b)} aria-label={tNL("Mededeling sluiten")}
            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: fg, fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button>
        </div>
      ))}
    </div>
  );
}

// ── Merkpagina's ─────────────────────────────────────────────────────────────
/** Merkpagina bij een merknaam (zoals Product.brand), of null. Eén keer per merk per paginalading. */
export function useBrandPage(api, brand) {
  const b = String(brand || '').trim();
  const [page] = useCached(api, b ? `brand|${b.toLowerCase()}` : null, () => api(`/cms/brand-page?brand=${enc(b)}`));
  return b && page ? page : null;
}
function PathLink({ to, root, go, children, style, className }) {
  return <a href={`${root}${to}`} className={className} style={style} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }}>{children}</a>;
}
const pagePathOf = (p) => (typeof p?.url === 'string' && /^\/(pagina|deal|merk)\/[^/\s]+$/.test(p.url) ? p.url
  : p?.kind === 'brand' ? `/merk/${enc(p.slug)}` : p?.kind === 'deal' ? `/deal/${enc(p.slug)}` : `/pagina/${enc(p?.slug || '')}`);

/**
 * Bij een merk: als er een merkpagina is een kleine kop met logo (variant "header", bij het merkfilter) of
 * een link "Meer over <merk>" (variant "link", op de productpagina). Zonder merkpagina niets.
 */
export function BrandTeaser({ api, brand, root, go, variant = 'link' }) {
  const page = useBrandPage(api, brand);
  if (!page) return null;
  const logo = safeImg(page.logo);
  const name = page.brand || brand;
  const to = pagePathOf(page);
  if (variant === 'header') {
    return (
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', border: `1px solid ${LINE}`, background: BG, padding: 14, marginBottom: 16 }}>
        {logo && <img src={logo} alt={tNLt`Logo van ${name}`} style={{ height: 48, width: 'auto', maxWidth: 160, objectFit: 'contain' }} />}
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>{page.title || name}</div>
          {page.excerpt && <div style={{ fontSize: 14, color: SUB, marginTop: 2 }}>{page.excerpt}</div>}
        </div>
        <PathLink to={to} root={root} go={go} style={{ color: INK, fontSize: 14, fontWeight: 600 }}>{tNLt`Meer over ${name}`}</PathLink>
      </div>
    );
  }
  return (
    <PathLink to={to} root={root} go={go} style={{ display: 'inline-flex', gap: 8, alignItems: 'center', color: INK, fontSize: 14, margin: '0 0 10px' }}>
      {logo && <img src={logo} alt="" style={{ height: 22, width: 'auto', maxWidth: 80, objectFit: 'contain' }} />}
      <span style={{ textDecoration: 'underline' }}>{tNLt`Meer over ${name}`}</span>
    </PathLink>
  );
}

// ── Aftelklok ────────────────────────────────────────────────────────────────
// WCAG 2.2.2: de klok toont dagen, uren en minuten en verandert dus hooguit één keer per minuut; geen seconden.
// targets: tijdstippen (ms). Wordt wakker net na elke minuutgrens, en als een tijdstip bereikt is.
function useNow(targets) {
  const [now, setNow] = useState(() => Date.now());
  const key = targets.filter(Boolean).join('|');
  useEffect(() => {
    if (!key) return undefined;
    const ends = key.split('|').map(Number);
    let t;
    const tick = () => {
      const cur = Date.now(); setNow(cur);
      const left = ends.map((x) => x - cur).filter((x) => x > 0);
      if (left.length) t = setTimeout(tick, Math.min(...left.map((x) => (x > 60000 ? (x % 60000) + 1000 : x))));
    };
    tick();
    return () => clearTimeout(t);
  }, [key]);
  return now;
}
/** Resterende tijd in woorden: "2 dagen, 3 uur en 12 minuten"; onder de minuut "minder dan 1 minuut". */
export function durationText(seconds) {
  const { d, h, m } = splitDuration(seconds);
  const parts = [];
  if (d) parts.push(d === 1 ? tNL("1 dag") : tNLt`${d} dagen`);
  if (h) parts.push(tNLt`${h} uur`);
  if (m) parts.push(m === 1 ? tNL("1 minuut") : tNLt`${m} minuten`);
  if (!parts.length) return tNL("minder dan 1 minuut");
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ${tNL("en")} ${parts[parts.length - 1]}` : parts[0];
}
/** Resterende tijd van een actie. Wijzigt per minuut en wordt niet uit zichzelf voorgelezen (aria-live off). */
function Countdown({ seconds, upcoming = false, compact = false }) {
  return (
    <div role="timer" aria-live="off" aria-atomic="true" style={{ display: 'inline-flex', gap: 6, alignItems: 'baseline', flexWrap: 'wrap', fontSize: compact ? 13 : 15 }}>
      <span style={{ color: SUB }}>{upcoming ? tNL("Begint over") : tNL("Nog")}</span>{' '}
      <span style={{ fontWeight: 700, fontSize: compact ? 15 : 20, color: upcoming ? INK : ACCENT }}>{durationText(seconds)}</span>
    </div>
  );
}
/**
 * Stand van een deal, per minuut bijgewerkt vanaf seconds_left / seconds_to_start (bij het laden omgezet naar een
 * vast tijdstip op de klok van de bezoeker). { left, toStart, ended, upcoming }.
 */
function useDealClock(deal) {
  const marks = useMemo(() => {
    const t = Date.now();
    return {
      end: deal?.active && deal.seconds_left != null ? t + Number(deal.seconds_left) * 1000 : null,
      start: deal && !deal.active && deal.seconds_to_start != null ? t + Number(deal.seconds_to_start) * 1000 : null,
    };
  }, [deal]);
  const now = useNow([marks.end, marks.start]);
  const left = marks.end ? Math.max(0, Math.ceil((marks.end - now) / 1000)) : null;
  const toStart = marks.start ? Math.max(0, Math.ceil((marks.start - now) / 1000)) : null;
  return { left, toStart, ended: !!deal && ((deal.active && left === 0) || (!deal.active && deal.seconds_to_start == null)), upcoming: !!deal && !deal.active && toStart != null && toStart > 0, started: toStart === 0 };
}

function Badge({ text }) {
  if (!text) return null;
  return <span style={{ display: 'inline-block', background: ACCENT, color: '#fff', fontSize: 12, fontWeight: 700, padding: '3px 8px', textTransform: 'uppercase', letterSpacing: 0.4, borderRadius: 'var(--shop-radius, 0)' }}>{text}</span>;
}

function VoucherCode({ code }) {
  const [copied, setCopied] = useState(false);
  const [codeEl, setCodeEl] = useState(null);
  useEffect(() => { if (!copied) return undefined; const t = setTimeout(() => setCopied(false), 2500); return () => clearTimeout(t); }, [copied]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); return; } catch { /* geen klembord-API: tekst selecteren */ }
    try {
      const r = document.createRange(); r.selectNodeContents(codeEl);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      setCopied(document.execCommand('copy'));
    } catch { setCopied(false); }
  };
  return (
    <div style={{ margin: '14px 0' }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{tNL("Kortingscode")}</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', flexWrap: 'wrap' }}>
        <code ref={setCodeEl} style={{ border: `2px dashed ${ACCENT}`, padding: '8px 14px', fontSize: 18, fontWeight: 700, letterSpacing: 1, background: 'var(--shop-bg, #fff)', color: INK, userSelect: 'all' }}>{code}</code>
        <button type="button" style={ghost} onClick={copy}>{copied ? tNL("Gekopieerd") : tNL("Code kopiëren")}</button>
      </div>
      <span role="status" className="shop-sr-only">{copied ? tNLt`Kortingscode ${code} gekopieerd.` : ''}</span>
      <div style={{ fontSize: 13, color: SUB, marginTop: 6 }}>{tNL("Vul de code in bij je winkelwagen.")}</div>
    </div>
  );
}

/** Deal-blok op de dealpagina: badge, aftelklok of "Begint over …", kortingscode, voorwaarden; afgelopen-melding. */
function DealPanel({ deal, hideBadge = false, onStarted, go, root }) {
  const clock = useDealClock(deal);
  const { started } = clock;
  useEffect(() => { if (started) onStarted?.(); }, [started]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!deal) return null;
  if (clock.ended) {
    return (
      <div role="status" style={{ border: `1px solid ${LINE}`, background: BG, padding: 16, margin: '0 0 20px' }}>
        <div style={{ fontWeight: 700, fontSize: 17 }}>{tNL("Deze actie is afgelopen")}</div>
        <div style={{ marginTop: 8 }}><PathLink to="/deals" root={root} go={go} style={{ color: INK, fontSize: 14 }}>{tNL("Bekijk de lopende aanbiedingen")}</PathLink></div>
      </div>
    );
  }
  return (
    <div style={{ border: `1px solid ${LINE}`, background: BG, padding: 16, margin: '0 0 20px' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {!hideBadge && <Badge text={deal.badge} />}
        {deal.countdown && clock.left != null && <Countdown seconds={clock.left} />}
        {clock.upcoming && <Countdown seconds={clock.toStart} upcoming />}
      </div>
      {clock.upcoming && <p style={{ fontSize: 14, color: SUB, margin: '8px 0 0' }}>{tNL("Deze actie is nog niet begonnen. De kortingscode verschijnt hier zodra de actie loopt.")}</p>}
      {deal.voucher_code && <VoucherCode code={deal.voucher_code} />}
      {deal.terms && (
        <details style={{ marginTop: 10, fontSize: 14 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{tNL("Actievoorwaarden")}</summary>
          <p style={{ whiteSpace: 'pre-line', color: SUB, margin: '8px 0 0', lineHeight: 1.6 }}>{deal.terms}</p>
        </details>
      )}
    </div>
  );
}

// ── Producten van een pagina ─────────────────────────────────────────────────
const SORTS = () => [['', tNL("Aanbevolen")], ['popular', tNL("Populair")], ['newest', tNL("Nieuwste")], ['price_asc', tNL("Prijs laag-hoog")], ['price_desc', tNL("Prijs hoog-laag")]];
export function PageProducts({ api, pageSlug, title, go, ProductGrid, sortable = true }) {
  const [sort, setSort] = useState('');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let alive = true;
    const qs = new URLSearchParams({ offset: String(offset), limit: '24' });
    if (sort) qs.set('sort', sort);
    const lang = shopLang(); if (lang !== 'nl') qs.set('lang', lang);
    setBusy(true); setErr(null);
    api(`/pages/${enc(pageSlug)}/products?${qs}`).then((d) => {
      if (!alive) return;
      setTotal(d.total || 0); setItems((x) => (offset ? [...x, ...(d.products || [])] : d.products || [])); setLoaded(true);
    }).catch((e) => { if (alive) { setErr(e.message); setLoaded(true); } }).finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [api, pageSlug, sort, offset]);
  if (loaded && !items.length && !err && !sort) return null;
  return (
    <section aria-labelledby="cms-products-title" style={{ marginTop: 28 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'baseline', flexWrap: 'wrap', marginBottom: 14 }}>
        <h2 id="cms-products-title" style={{ fontSize: 22, margin: 0, flex: 1 }}>{title}</h2>
        {loaded && <span style={{ color: SUB, fontSize: 14 }}>{tNLt`${total} producten`}</span>}
        {sortable && total > 1 && (
          <select value={sort} onChange={(e) => { setSort(e.target.value); setOffset(0); setLoaded(false); }} aria-label={tNL("Sorteren")}
            style={{ border: `1px solid ${LINE}`, padding: '8px 10px', fontSize: 14, background: 'var(--shop-bg, #fff)', color: INK }}>
            {SORTS().map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
      </div>
      {err && <div role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{err}</div>}
      {!loaded && <div style={{ color: SUB }}>{tNL("Producten laden…")}</div>}
      <ProductGrid items={items} go={go} />
      {items.length < total && (
        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <button type="button" style={ghost} disabled={busy} onClick={() => setOffset(items.length)}>{busy ? tNL("Laden…") : tNL("Meer laden")}</button>
        </div>
      )}
    </section>
  );
}

// ── Eén CMS-pagina ───────────────────────────────────────────────────────────
const dateNL = (v) => { try { return new Date(v).toLocaleDateString(shopLocale(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
/**
 * /pagina/<slug> (informatiepagina, blog, landingspagina; ook een deal of merkpagina die zo bereikt wordt),
 * /deal/<slug> (kind "deal") en /merk/<slug> (kind "brand"). Tekst (body_html), secties zoals op de homepage en
 * producten met "Meer laden". renderNotFound: wat er bij een onbekende pagina komt (doorverwijzingen in ShopPage).
 * BlogArticle: weergave van een blogartikel (front/BlogViews.jsx; als prop om een kringverwijzing te voorkomen).
 */
export function CmsPageView({ api, go, root, kind = 'page', pageSlug, wcfg, ProductGrid, renderCatalog = null, renderNotFound = null, BlogArticle = null, token = null }) {
  const [p, setP] = useState(null);
  const [err, setErr] = useState(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let alive = true;
    setErr(null);
    // Deals vers ophalen (de REST-antwoorden mogen 30–60 s in de cache staan; de aftelklok moet kloppen).
    // Opnieuw laden (deal begint) ook vers.
    const fresh = kind === 'deal' || reload > 0 ? `?_=${Date.now()}` : '';
    const url = `${kind === 'deal' ? `/cms/deals/${enc(pageSlug)}` : kind === 'brand' ? `/cms/brands/${enc(pageSlug)}` : `/pages/${enc(pageSlug)}`}${fresh}`;
    api(url).then((d) => {
      if (!alive) return;
      setP(d);
      const t = d.seo_title || d.title; if (t) document.title = t;
    }).catch((e) => { if (alive) { setP(null); setErr(e); } });
    return () => { alive = false; };
  }, [api, kind, pageSlug, reload]);
  useEffect(() => { setP(null); }, [kind, pageSlug]);
  const onStarted = useCallback(() => setReload((n) => n + 1), []);

  if (err) {
    if (err.status === 404 && kind === 'deal') {
      return (
        <div role="status">
          <h1 style={{ fontSize: 24, marginTop: 0 }}>{tNL("Deze actie is afgelopen")}</h1>
          <p style={{ color: SUB }}>{tNL("Deze aanbieding loopt niet meer of bestaat niet.")}</p>
          <PathLink to="/deals" root={root} go={go} className="shop-btn">{tNL("Bekijk de lopende aanbiedingen")}</PathLink>
        </div>
      );
    }
    if (err.status === 404 && renderNotFound) return renderNotFound();
    return <div role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{err.message}</div>;
  }
  if (!p) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  if (p.kind === 'blog' && BlogArticle) return <BlogArticle p={p} api={api} go={go} root={root} ProductGrid={ProductGrid} />;

  const brandPage = p.kind === 'brand';
  const img = safeImg(p.image);
  const logo = brandPage ? safeImg(p.logo) : null;
  const text = { maxWidth: 760 };
  const productsTitle = p.products_title || (brandPage && p.brand ? tNLt`Producten van ${p.brand}` : p.kind === 'deal' ? tNL("Producten in deze actie") : tNL("Producten"));
  return (
    <article>
      {brandPage ? (
        <header style={{ marginBottom: 20 }}>
          {img && <img src={img} alt="" style={{ width: '100%', maxHeight: 320, objectFit: 'cover', display: 'block', marginBottom: 16 }} />}
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            {logo && <img src={logo} alt={tNLt`Logo van ${p.brand || p.title}`} style={{ height: 64, width: 'auto', maxWidth: 200, objectFit: 'contain' }} />}
            <div style={{ flex: '1 1 260px', minWidth: 0 }}>
              <h1 style={{ fontSize: 28, margin: 0 }}>{p.title}</h1>
              {p.excerpt && <p style={{ color: SUB, margin: '6px 0 0', fontSize: 16 }}>{p.excerpt}</p>}
              {p.brand && <FollowBrandButton api={api} slug={shopSlug()} brand={p.brand} token={token} />}
            </div>
          </div>
        </header>
      ) : (
        <header style={{ ...text, marginBottom: 12 }}>
          {img && <img src={img} alt="" style={{ width: '100%', maxHeight: 360, objectFit: 'cover', marginBottom: 16, display: 'block' }} />}
          {p.kind === 'deal' && p.deal?.badge && <div style={{ marginBottom: 8 }}><Badge text={p.deal.badge} /></div>}
          <h1 style={{ fontSize: 28, marginTop: 0, marginBottom: 8 }}>{p.title}</h1>
          {p.kind === 'blog' && p.published_at && <div style={{ color: SUB, fontSize: 14, marginBottom: 12 }}>{dateNL(p.published_at)}</div>}
          {(p.kind === 'landing' || p.kind === 'deal') && p.excerpt && <p style={{ color: SUB, fontSize: 17, margin: '0 0 12px', lineHeight: 1.5 }}>{p.excerpt}</p>}
        </header>
      )}
      {p.kind === 'deal' && <div style={text}><DealPanel deal={p.deal} hideBadge onStarted={onStarted} go={go} root={root} /></div>}
      <CmsHtml html={p.body_html} root={root} go={go} style={{ ...text, marginBottom: 20 }} />
      {p.sections?.length > 0 && (
        <div style={{ margin: '8px -16px 0' }}>
          <SectionList sections={p.sections} api={api} go={go} root={root} wcfg={wcfg} ProductGrid={ProductGrid} renderCatalog={renderCatalog} allowH1={false} scope={`cms:${p.slug || p.id || 'pagina'}`} />
        </div>
      )}
      {p.has_products && <PageProducts key={p.slug} api={api} pageSlug={p.slug} title={productsTitle} go={go} ProductGrid={ProductGrid} />}
      {brandPage && p.brand && (
        <p style={{ marginTop: 20 }}><PathLink to={`/?merk=${enc(p.brand)}`} root={root} go={go} style={{ color: INK, fontSize: 14 }}>{tNLt`Alle producten van ${p.brand} met filters`}</PathLink></p>
      )}
    </article>
  );
}

// ── /deals: overzicht ────────────────────────────────────────────────────────
function DealCard({ page, root, go, level = 2 }) {
  const clock = useDealClock(page.deal);
  const img = safeImg(page.image);
  const H = level === 3 ? 'h3' : 'h2';
  const to = pagePathOf(page);
  return (
    <PathLink to={to} root={root} go={go} style={{ display: 'flex', flexDirection: 'column', border: `1px solid ${LINE}`, color: INK, textDecoration: 'none', background: 'var(--shop-bg, #fff)' }}>
      <div style={{ position: 'relative', aspectRatio: '16 / 9', background: BG }}>
        {img && <img src={img} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
        {page.deal?.badge && <div style={{ position: 'absolute', top: 10, left: 10 }}><Badge text={page.deal.badge} /></div>}
      </div>
      <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        <H style={{ fontSize: 18, margin: 0 }}>{page.title}</H>
        {page.excerpt && <p style={{ fontSize: 14, color: SUB, margin: 0, lineHeight: 1.5 }}>{page.excerpt}</p>}
        <div style={{ marginTop: 'auto', paddingTop: 6 }}>
          {clock.ended ? <span style={{ fontSize: 14, fontWeight: 600, color: SUB }}>{tNL("Afgelopen")}</span>
            : clock.upcoming ? <Countdown seconds={clock.toStart} upcoming compact />
              : page.deal?.countdown && clock.left != null ? <Countdown seconds={clock.left} compact /> : null}
        </div>
      </div>
    </PathLink>
  );
}
/** /deals: lopende acties (eerst die het snelst aflopen), daaronder de acties die binnenkort beginnen. */
export function DealsOverview({ api, go, root }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let alive = true;
    document.title = tNL("Aanbiedingen");
    api(`/cms/deals?upcoming=true&_=${Date.now()}`).then((d) => { if (alive) setList(Array.isArray(d) ? d : []); }).catch((e) => { if (alive) setErr(e.message); });
    return () => { alive = false; };
  }, [api]);
  const running = (list || []).filter((d) => d.deal?.active);
  const upcoming = (list || []).filter((d) => !d.deal?.active);
  const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 18 };
  return (
    <div>
      <h1 style={{ fontSize: 28, marginTop: 0 }}>{tNL("Aanbiedingen")}</h1>
      {err && <div role="alert" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 }}>{err}</div>}
      {!list && !err && <div style={{ color: SUB }}>{tNL("Laden…")}</div>}
      {list && running.length === 0 && (
        <div>
          <p style={{ color: SUB }}>{tNL("Er lopen op dit moment geen acties.")}</p>
          <PathLink to="/producten" root={root} go={go} className="shop-btn">{tNL("Alle producten")}</PathLink>
        </div>
      )}
      {running.length > 0 && <div style={grid}>{running.map((d) => <DealCard key={d.slug} page={d} root={root} go={go} />)}</div>}
      {upcoming.length > 0 && (
        <section aria-labelledby="deals-soon" style={{ marginTop: 36 }}>
          <h2 id="deals-soon" style={{ fontSize: 22 }}>{tNL("Binnenkort")}</h2>
          <div style={grid}>{upcoming.map((d) => <DealCard key={d.slug} page={d} root={root} go={go} level={3} />)}</div>
        </section>
      )}
    </div>
  );
}
