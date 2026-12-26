// Homepage-secties in de stijl High-end (preset highend, ook los te kiezen): grote productcarrousel (spotlight)
// met ernaast een merk in de spotlight (brand_feature) en snel naar een categorie (category_finder), veelgestelde
// vragen (faq), en de pro-varianten van USP-balk en nieuwsbrief. Gegevens alleen via de Storefront-API
// (front/storeData.js); tekst van de winkelier als tekst (React escapet), links alleen via ThemeLink/linkHref,
// beelden alleen https of /api/files (safeImg). Opmaak: front/proCss.js.

import React, { useContext, useEffect, useId, useRef, useState } from 'react';
import { useAangeraakt } from './aangeraakt';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ThemeLink } from './ShopChrome';
import { EditDeel } from './EditorBrug';
import { safeImg, linkHref, nodeSlug } from './themeKit';
import { useSourceProducts, sourceLink, useTopBrands, useTopCategories, useBrandPages, brandLink, useAutoImage, useLoad } from './storeData';
import { ShopLook, spotlightHighlights, stockState, stockLabel, cardBadges, fmtCount, productImg } from './proKit';
import { ProIcon } from './ProIcons';
import { productPath } from '../productPath';
import { withSeasonUsp } from '../levering';
import { useShopMarketing, InterestChoice } from '../marketing/ShopMarketing';
import { shopSlug } from '../checkout/ui';

const enc = encodeURIComponent;
const lastPart = (path) => String(path || '').split('>').map((x) => x.trim()).filter(Boolean).pop() || '';

function useReducedMotion() {
  const [r, setR] = useState(() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } });
  useEffect(() => {
    let mq = null;
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)'); } catch { return undefined; }
    const on = () => setR(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return r;
}

/** Link naar een product (SPA via go; nieuw tabblad met cmd/ctrl werkt gewoon). */
function ProductLink({ p, root, go, className, children, label, tabIndex }) {
  const to = productPath(p);
  return (
    <a href={`${root}${to}`} className={className} aria-label={label} tabIndex={tabIndex}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }}>{children}</a>
  );
}

// ── Spotlight: uitgelichte producten als grote carrousel ─────────────────────
/**
 * Eén product tegelijk: beeld links, rechts merk en categorie, naam, kenmerken, prijs, voorraad en knoppen.
 * Pijlen, stippen, swipen; loopt vanzelf door (pauze bij aanwijzen/focus, niet bij "minder beweging").
 */
export function Spotlight({ api, s, root, go }) {
  const { money } = useContext(ShopLook);
  const limit = Math.max(1, Math.min(8, Number(s.limit) || 5));
  const [all, ready] = useSourceProducts(api, s.source || { type: 'list', value: 'new' }, limit);
  const products = all.filter((p) => p?.ref && productImg(p.image)).slice(0, limit);
  const n = products.length;
  const [idx, setIdx] = useState(0);
  // Overvloeien alleen na een wissel: bij het openen staat de eerste dia meteen volledig in beeld.
  const [moved, setMoved] = useState(false);
  const [hold, setHold] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [paused, setPaused] = useState(false); // pauzeknop (WCAG 2.2.2): blijft stilstaan tot de bezoeker weer op afspelen drukt
  const reduced = useReducedMotion();
  const id = useId();
  const touch = useRef(null);
  const canPlay = s.autoplay !== false && n > 1 && !reduced;
  const auto = canPlay && !hold && !hidden && !paused;
  const aangeraakt = useAangeraakt();
  useEffect(() => {
    if (!auto || !aangeraakt) return undefined;
    const t = setInterval(() => { setMoved(true); setIdx((i) => (i + 1) % n); }, 7000);
    return () => clearInterval(t);
  }, [auto, aangeraakt, n]);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  if (ready && !n) return null;
  if (!n) return <div className="shop-pro-spot" aria-hidden="true"><div className="shop-pro-spot-media" /><div className="shop-pro-spot-info shop-pro-spot-wacht" /></div>; // plek vasthouden tijdens het laden (geen verspringen)
  const i = idx % n;
  const p = products[i];
  const step = (d) => { setMoved(true); setIdx((x) => (x + d + n) % n); };
  const fade = moved ? 'shop-pro-fade ' : '';
  const sale = !!(p.list_price && Number(p.list_price) > Number(p.price || 0));
  const st = stockState(p);
  const badges = [...(s.badge ? [{ kind: 'own', label: s.badge }] : []), ...cardBadges(p).filter((b) => b.kind === 'sale')].slice(0, 2);
  const more = s.link && linkHref(s.link) ? s.link : sourceLink(s.source);
  const onTouchStart = (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, at: Date.now() }; setHold(true); };
  const onTouchEnd = (e) => {
    const start = touch.current; touch.current = null;
    if (start) { const dx = (e.changedTouches?.[0]?.clientX ?? start.x) - start.x; if (Math.abs(dx) > 40 || (Math.abs(dx) > 20 && Date.now() - start.at < 250)) step(dx < 0 ? 1 : -1); }
  };
  return (
    <section className="shop-pro-spot" aria-roledescription={tNL("carrousel")} aria-label={s.title || tNL("Uitgelichte producten")}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHold(true); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHold(false); }}
      onFocus={() => setHold(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHold(false); }}>
      <div className="shop-pro-spot-media" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {badges.length > 0 && <div className="shop-pro-spot-badges">{badges.map((b) => <span key={b.kind} className={`shop-pro-pill${b.kind === 'sale' ? ' shop-pro-pill--sale' : ''}`}>{b.label}</span>)}</div>}
        <ProductLink p={p} root={root} go={go} tabIndex={-1} label={p.title}><img key={p.ref} className={moved ? 'shop-pro-fade' : undefined} src={productImg(p.image)} alt="" loading={i === 0 ? 'eager' : 'lazy'} /></ProductLink>
        {n > 1 && <>
          <button type="button" className="shop-pro-round shop-pro-round--glass shop-pro-spot-prev" aria-controls={`${id}-slide`} aria-label={tNL("Vorig product")} onClick={() => step(-1)}><ProIcon name="left" /></button>
          <button type="button" className="shop-pro-round shop-pro-round--glass shop-pro-spot-next" aria-controls={`${id}-slide`} aria-label={tNL("Volgend product")} onClick={() => step(1)}><ProIcon name="right" /></button>
          {canPlay && <button type="button" className="shop-pro-round shop-pro-round--glass shop-pro-spot-pause" aria-label={paused ? tNL("Afspelen") : tNL("Pauzeren")} onClick={() => setPaused((x) => !x)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{paused ? <path d="M7 4.5v15l12-7.5z" /> : <><rect x="6" y="4.5" width="4" height="15" /><rect x="14" y="4.5" width="4" height="15" /></>}</svg>
          </button>}
          <div className="shop-pro-spot-dots">
            {products.map((x, k) => <button key={x.ref} type="button" aria-label={tNLt`Product ${k + 1} van ${n}`} aria-current={k === i ? 'true' : undefined} onClick={() => { setMoved(true); setIdx(k); }} />)}
          </div>
        </>}
      </div>
      <div id={`${id}-slide`} className="shop-pro-spot-info" role="group" aria-roledescription={tNL("dia")} aria-label={tNLt`${i + 1} van ${n}`} aria-live={auto ? 'off' : 'polite'}>
        <div key={p.ref} className={`${fade}shop-pro-spot-body`}>
          <p className="shop-pro-eyebrow">{[p.brand, lastPart(p.category)].filter(Boolean).join(' · ')}</p>
          <h2 className="shop-pro-display shop-pro-spot-title"><ProductLink p={p} root={root} go={go}>{p.title}</ProductLink></h2>
          <ul className="shop-pro-checks">
            {spotlightHighlights(p, s.highlights).map((h) => <li key={h}><ProIcon name="check" size={16} />{h}</li>)}
          </ul>
          <div className="shop-pro-spot-price">
            <div className="shop-pro-pricerow">
              {Number(p.price_max) > Number(p.price) + 0.004 && <span className="shop-pro-eyebrow" style={{ letterSpacing: '.08em' }}>{tNL("vanaf")}</span>}
              <span className={`shop-pro-price${sale ? ' shop-pro-price--sale' : ''}`}>{money(p.price)}</span>
              {sale && <s className="shop-pro-old"><span className="shop-sr-only">{tNL("Oude prijs")} </span>{money(p.list_price)}</s>}
            </div>
            <span className="shop-pro-stock"><span className="shop-pro-dot" data-state={st} />{stockLabel(st)}</span>
          </div>
          <div className="shop-pro-spot-cta">
            <ProductLink p={p} root={root} go={go} className="shop-pro-btn">{s.button_label || tNL("Bekijk product")} <ProIcon name="arrow" size={16} /></ProductLink>
            {linkHref(more) && <ThemeLink link={more} root={root} go={go} className="shop-pro-more shop-pro-spot-more">{s.link_label || tNL("Bekijk alles")} <ProIcon name="arrow" size={12} /></ThemeLink>}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Merk in de spotlight ─────────────────────────────────────────────────────
/** Merkkaart: eigen beeld (donker verloop, witte tekst) of een productfoto van het merk op het vlak; "Vanaf €…". */
export function BrandFeature({ api, s, root, go }) {
  const { money } = useContext(ShopLook);
  const auto = s.mode !== 'manual' || !s.brand;
  const top = useTopBrands(api, 1, auto);
  const brand = auto ? top[0] : s.brand;
  const own = safeImg(s.image);
  const pages = useBrandPages(api, !!brand && !linkHref(s.link));
  const [cheap] = useLoad(api, brand && s.show_price !== false ? `pro-from|${brand}` : null, () => api(`/products?limit=1&brands=${enc(brand)}&sort=price_asc`));
  const autoImg = useAutoImage(api, brand ? { type: 'brand', value: brand } : null, !own && !!brand);
  if (!brand) return null;
  const from = cheap?.products?.[0]?.price;
  const link = linkHref(s.link) ? s.link : brandLink(brand, pages);
  return (
    <ThemeLink link={link} root={root} go={go} className={`shop-pro-brand${own ? ' shop-pro-brand--image' : ''}`}>
      {own ? <img className="shop-pro-brand-img" src={own} alt={s.image_alt || ''} loading="lazy" /> : autoImg ? <img className="shop-pro-brand-prod" src={autoImg} alt="" loading="lazy" /> : null}
      {s.eyebrow && <span className={`shop-pro-pill${own ? ' shop-pro-pill--light' : ''}`}>{s.eyebrow}</span>}
      <span className="shop-pro-display shop-pro-brand-name">{brand}</span>
      {s.tagline && <span className="shop-pro-brand-tag">{s.tagline}</span>}
      {from != null ? <span className="shop-pro-brand-from">{tNLt`Vanaf ${money(from)}`} <ProIcon name="arrow" size={14} /></span>
        : <span className="shop-pro-brand-from">{tNL("Bekijk het merk")} <ProIcon name="arrow" size={14} /></span>}
    </ThemeLink>
  );
}

// ── Snel naar een categorie ──────────────────────────────────────────────────
function findPath(tree, path) {
  const want = String(path || '').toLowerCase();
  const walk = (nodes) => { for (const x of nodes || []) { if (String(x.path || '').toLowerCase() === want) return x; const f = walk(x.children); if (f) return f; } return null; };
  return want ? walk(tree) : null;
}
/** Kaart met een kop en de categorieën als regels met het aantal producten (automatisch of eigen regels). */
export function CategoryFinder({ api, s, root, go }) {
  const auto = s.mode !== 'manual';
  const limit = Math.max(2, Math.min(8, Number(s.limit) || 4));
  const cats = useTopCategories(api, limit, auto);
  const counts = s.show_counts !== false;
  const [tree] = useLoad(api, !auto && counts ? 'categories' : null, () => api('/categories'));
  const id = useId();
  const items = auto
    ? cats.map((c) => ({ label: c.name, link: { type: 'category', value: c.path, slug: nodeSlug(c) }, count: c.count }))
    : (s.items || []).filter((x) => x?.label && linkHref(x.link)).map((x) => {
      const node = x.link?.type === 'category' ? findPath(Array.isArray(tree) ? tree : [], x.link.value) : null;
      return { ...x, link: node ? { ...x.link, slug: nodeSlug(node) } : x.link, count: node?.count };
    });
  if (!items.length) return null;
  return (
    <section className="shop-pro-finder" aria-labelledby={`${id}-h`}>
      <div className="shop-pro-finder-head">
        <div>
          {s.eyebrow && <p className="shop-pro-eyebrow">{s.eyebrow}</p>}
          <h2 id={`${id}-h`} className="shop-pro-display shop-pro-finder-title">{s.title || tNL("Waar ben je naar op zoek?")}</h2>
        </div>
        <ThemeLink link={{ type: 'all' }} root={root} go={go} className="shop-pro-more">{tNL("Alles")} <ProIcon name="arrow" size={12} /></ThemeLink>
      </div>
      <ul className="shop-pro-finder-list">
        {items.map((it, k) => (
          <li key={`${it.label}-${k}`}>
            <ThemeLink link={it.link} root={root} go={go} className="shop-pro-finder-link">
              <span>{it.label}</span>
              {counts && it.count != null ? <span className="shop-pro-finder-count">{fmtCount(it.count)}<span className="shop-sr-only"> {tNL("producten")}</span></span> : <ProIcon name="arrow" size={14} />}
            </ThemeLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── Veelgestelde vragen ──────────────────────────────────────────────────────
/** Links een kop met tekst en een link, rechts de vragen die openklappen (één tegelijk; de eerste staat open). */
export function Faq({ s, root, go }) {
  const items = (s.items || []).filter((x) => x?.question && x?.answer);
  const [open, setOpen] = useState(0);
  const id = useId();
  if (!items.length) return null;
  return (
    <section className="shop-pro-faq" aria-labelledby={`${id}-h`}>
      <div className="shop-pro-faq-intro">
        {s.eyebrow && <p className="shop-pro-eyebrow">{s.eyebrow}</p>}
        <h2 id={`${id}-h`} className="shop-pro-display shop-pro-faq-title">{s.title || tNL("Veelgestelde vragen")}</h2>
        {s.text && <p>{s.text}</p>}
        {s.link_label && linkHref(s.link) && <ThemeLink link={s.link} root={root} go={go} className="shop-pro-more">{s.link_label} <ProIcon name="arrow" size={12} /></ThemeLink>}
      </div>
      <div className="shop-pro-faq-list">
        {items.map((it, k) => {
          const on = open === k;
          return (
            <div key={`${k}-${it.question}`} className="shop-pro-faq-item">
              <h3>
                <button type="button" id={`${id}-q${k}`} className="shop-pro-faq-q" aria-expanded={on} aria-controls={`${id}-a${k}`} onClick={() => setOpen(on ? null : k)}>
                  <span>{it.question}</span><span className="shop-pro-faq-tag" aria-hidden="true"><span className="shop-pro-faq-tag-text">{on ? tNL("Sluit") : tNL("Lees")}</span></span>
                </button>
              </h3>
              <div id={`${id}-a${k}`} role="region" aria-labelledby={`${id}-q${k}`} className="shop-pro-faq-a shop-pro-fade" hidden={!on}>{it.answer}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ── USP-balk (pro) en donkere nieuwsbrief ────────────────────────────────────
export function ProUspBar({ s }) {
  const { info } = useContext(ShopLook) || {};
  const items = withSeasonUsp(s.items, info).filter((x) => x?.text).slice(0, 6);
  if (!items.length) return null;
  return (
    <section aria-label={tNL("Voordelen")} className="shop-pro-usp">
      <ul style={{ '--n': Math.min(4, items.length) }}>
        {items.map((it, k) => (
          <li key={k}><span className="shop-pro-usp-icon"><ProIcon name={it.icon} size={18} /></span><span><b>{it.text}</b>{it.detail && <small>{it.detail}</small>}</span></li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Nieuwsbrief als donker blok (knopkleur met knoptekst: altijd op contrast). De sectie zelf is de keuze van de winkelier:
 * zichtbaar zodra de widgetinstellingen geladen zijn (toestemmingstekst: Widgets > Nieuwsbrief), ook als de pop-up uit staat.
 */
export function DarkNewsletter({ api, s, cfg }) {
  const [mail, setMail] = useState(''); const [consent, setConsent] = useState(false); const [msg, setMsg] = useState(null); const [err, setErr] = useState(false);
  const id = useId();
  const mk = useShopMarketing(api, shopSlug()); const [interests, setInterests] = useState([]); // voorkeuren (alleen als de winkel ze vraagt)
  if (!cfg?.newsletter) return null;
  const submit = async (e) => {
    e.preventDefault(); setMsg(null); setErr(false);
    try { const d = await api('/newsletter', { method: 'POST', body: { email: mail, consent, source: 'homepage', ...(interests.length ? { interests } : {}) } }); setMsg(d.message); setMail(''); setConsent(false); }
    catch (x) { setErr(true); setMsg(x.message); }
  };
  return (
    <section className="shop-pro-news" aria-labelledby={`${id}-h`}>
      <div className="shop-pro-news-inner">
        <div>
          <h2 id={`${id}-h`} className="shop-pro-display shop-pro-news-title">{s.title || tNL("Blijf op de hoogte")}</h2>
          {s.text && <p>{s.text}</p>}
        </div>
        <form onSubmit={submit}>
          <div className="shop-pro-news-field">
            <label htmlFor={`${id}-mail`} className="shop-sr-only">{tNL("E-mailadres")}</label>
            <input id={`${id}-mail`} type="email" required autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} placeholder={tNL("Je e-mailadres")} />
            <button type="submit">{tNL("Aanmelden")}</button>
          </div>
          <InterestChoice cfg={mk} value={interests} onChange={setInterests} />
          <label className="shop-pro-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />{cfg.newsletter.consent_text}</label>
          {msg && <p role={err ? 'alert' : 'status'} style={{ fontSize: 14, margin: '12px 0 0' }}>{msg}</p>}
        </form>
      </div>
    </section>
  );
}

// ── Rij: spotlight met kolom ernaast ─────────────────────────────────────────
function AsideBlock({ sec, api, root, go }) {
  const s = sec.settings || {};
  return sec.type === 'brand_feature' ? <BrandFeature api={api} s={s} root={root} go={go} /> : <CategoryFinder api={api} s={s} root={root} go={go} />;
}
/** Spotlight links (2/3), merk en/of categorieën rechts (1/3); op een smal scherm onder elkaar. */
export function ProHeroRow({ row, api, root, go }) {
  return (
    <div className="shop-pro-hero">
      <EditDeel id={row.main.id}><Spotlight api={api} s={row.main.settings || {}} root={root} go={go} /></EditDeel>
      <div className="shop-pro-hero-aside">{row.aside.map((sec, k) => <EditDeel key={sec.id || k} id={sec.id}><AsideBlock sec={sec} api={api} root={root} go={go} /></EditDeel>)}</div>
    </div>
  );
}

export const PRO_SECTION_TYPES = ['spotlight', 'brand_feature', 'category_finder', 'faq'];
/** Eén pro-sectie (los, over de volle breedte van de pagina), of null bij een andere soort. */
export function renderProSection(sec, i, { api, root, go }) {
  const s = sec.settings || {};
  const k = sec.id || `${sec.type}-${i}`;
  switch (sec.type) {
    case '__pro_hero': return <ProHeroRow key={k} row={sec} api={api} root={root} go={go} />;
    case 'spotlight': return <div key={k} className="shop-pro-section"><Spotlight api={api} s={s} root={root} go={go} /></div>;
    case 'brand_feature': return <div key={k} className="shop-pro-section"><BrandFeature api={api} s={s} root={root} go={go} /></div>;
    case 'category_finder': return <div key={k} className="shop-pro-section"><CategoryFinder api={api} s={s} root={root} go={go} /></div>;
    case 'faq': return <Faq key={k} s={s} root={root} go={go} />;
    default: return null;
  }
}
