// Homepage-secties in warenhuisstijl (Winkelinrichting > Homepage): categorietegels, merktegels, campagneblok,
// productrij om door te scrollen en blogartikelen. Alles uit de bestaande Storefront-API (front/storeData.js);
// zonder geüpload beeld een productfoto uit de catalogus. Tekst van de winkelier als tekst (React escapet),
// links alleen via ThemeLink/linkHref, beelden alleen https of /api/files (safeImg).

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { ThemeLink } from './ShopChrome';
import { safeImg, linkHref, PRODUCT_IMG } from './themeKit';
import { useAutoImage, useSourceProducts, sourceLink, linkSource, useTopBrands, useTopCategories, useBrandPages, brandLink, useBlogPosts, firstImage } from './storeData';
import { BlogCard } from './BlogCard';

const wrap = { maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto 48px', padding: '0 16px' };
const tileImg = (ratio) => ({ aspectRatio: ratio, width: '100%', height: 'auto' });

/** Kop van een sectie met rechts een link ("Shop alles →"). */
export function SectionHead({ id, title, link, linkLabel, root, go }) {
  if (!title && !link) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, margin: '0 0 16px' }}>
      {title ? <h2 id={id} className="shop-title" style={{ fontSize: 22, margin: 0 }}>{title}</h2> : <span />}
      {link && linkHref(link) && <ThemeLink link={link} root={root} go={go} className="shop-link-arrow">{linkLabel || tNL("Shop alles")}</ThemeLink>}
    </div>
  );
}

// ── Categorietegels ──────────────────────────────────────────────────────────
function CategoryTile({ api, tile, root, go, ratio, overlay }) {
  const own = safeImg(tile.image);
  const auto = useAutoImage(api, linkSource(tile.link), !own);
  const img = own || auto;
  return (
    <ThemeLink link={tile.link} root={root} go={go} className="shop-tile">
      <div style={{ overflow: 'hidden', background: 'var(--shop-surface, #fafafa)', ...tileImg(ratio) }}>
        {img && <img className="shop-tile-img" src={img} alt={own ? (tile.image_alt || '') : ''} loading="lazy" style={{ width: '100%', height: '100%' }} />}
      </div>
      {overlay ? (
        <span className="shop-tile-label shop-title" style={{ position: 'absolute', left: 12, bottom: 12, background: 'var(--shop-bg, #fff)', color: 'var(--shop-text, #111)', padding: '8px 14px', fontSize: 15 }}>{tile.label}</span>
      ) : (
        <span className="shop-tile-label shop-title" style={{ display: 'block', padding: '10px 0 0', fontSize: 16 }}>{tile.label}</span>
      )}
    </ThemeLink>
  );
}
export function CategoryTiles({ api, s, root, go }) {
  const auto = s.mode === 'auto';
  const cats = useTopCategories(api, Math.max(2, Math.min(6, Number(s.limit) || 4)), auto);
  const tiles = auto ? cats.map((c) => ({ label: c.name, link: { type: 'category', value: c.path } })) : (s.tiles || []).filter((t) => t?.label && linkHref(t.link));
  const id = useId();
  if (!tiles.length) return null;
  const cols = tiles.length <= 4 ? tiles.length : 3;
  return (
    <section style={wrap} aria-labelledby={s.title ? id : undefined} aria-label={s.title ? undefined : tNL("Categorieën")}>
      <SectionHead id={id} title={s.title} root={root} go={go} />
      <div className="shop-tiles" style={{ '--tiles': cols }}>
        {tiles.map((t, i) => <CategoryTile key={`${t.label}-${i}`} api={api} tile={t} root={root} go={go} ratio={cols <= 2 ? '4 / 3' : '3 / 4'} overlay={s.style === 'overlay'} />)}
      </div>
    </section>
  );
}

// ── Merktegels ───────────────────────────────────────────────────────────────
function BrandTile({ api, brand, pages, root, go, showName = true, compact = false }) {
  const own = safeImg(brand.image);
  const auto = useAutoImage(api, { type: 'brand', value: brand.name }, !own);
  const img = own || auto;
  return (
    <ThemeLink link={brandLink(brand.name, pages)} root={root} go={go} className="shop-tile">
      <div style={{ overflow: 'hidden', background: 'var(--shop-surface, #fafafa)', ...tileImg(compact ? '4 / 3' : '1 / 1') }}>
        {img && <img className="shop-tile-img" src={img} alt={own ? (brand.image_alt || '') : ''} loading="lazy" style={{ width: '100%', height: '100%', objectFit: own ? 'contain' : 'cover' }} />}
      </div>
      {showName ? <span className="shop-tile-label" style={{ display: 'block', padding: '8px 0 0', fontSize: 14, fontWeight: 700, textAlign: 'center' }}>{brand.name}</span>
        : <span className="shop-sr-only">{brand.name}</span>}
    </ThemeLink>
  );
}
export function BrandTiles({ api, s, root, go }) {
  const auto = s.mode !== 'manual';
  const top = useTopBrands(api, Math.max(3, Math.min(12, Number(s.limit) || 6)), auto);
  const pages = useBrandPages(api);
  const brands = auto ? top.map((name) => ({ name })) : (s.brands || []).filter((b) => b?.name);
  const id = useId();
  if (!brands.length) return null;
  return (
    <section style={wrap} aria-labelledby={s.title ? id : undefined} aria-label={s.title ? undefined : tNL("Merken")}>
      <SectionHead id={id} title={s.title} root={root} go={go} />
      <div className="shop-brands" style={{ '--tiles': Math.min(6, brands.length) }}>
        {brands.map((b) => <BrandTile key={b.name} api={api} brand={b} pages={pages} root={root} go={go} showName={s.show_name !== false} />)}
      </div>
    </section>
  );
}

// ── Campagneblok ─────────────────────────────────────────────────────────────
/** Tekstkleur bij een achtergrond: zwart op licht, wit op donker (WCAG-luminantie). */
export function inkOn(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return '#000000';
  const ch = [0, 2, 4].map((i) => Number.parseInt(m[1].slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  return (1.05 / (l + 0.05)) >= ((l + 0.05) / 0.05) ? '#ffffff' : '#000000';
}
function PromoText({ s, root, go, color, first, center }) {
  const H = first ? 'h1' : 'h2';
  const label = s.button_label || (s.link ? tNL("Shop nu") : null);
  return (
    <div style={{ color, textAlign: center ? 'center' : 'left', maxWidth: 560, margin: center ? '0 auto' : 0 }}>
      {s.eyebrow && <div className="shop-title" style={{ fontSize: 14, letterSpacing: '.12em', textTransform: 'uppercase', margin: '0 0 10px' }}>{s.eyebrow}</div>}
      {s.title && <H className="shop-title" style={{ fontSize: 'clamp(28px, 4.4vw, 46px)', lineHeight: 1.08, margin: '0 0 14px' }}>{s.title}</H>}
      {s.text && <p style={{ fontSize: 17, lineHeight: 1.5, margin: '0 0 20px' }}>{s.text}</p>}
      {label && linkHref(s.link) && <ThemeLink link={s.link} root={root} go={go} className="shop-btn">{label}</ThemeLink>}
    </div>
  );
}
function BrandStrip({ api, names, root, go }) {
  const pages = useBrandPages(api, names.length > 0);
  if (!names.length) return null;
  return (
    <ul aria-label={tNL("Merken in deze actie")} className="shop-tiles" style={{ '--tiles': names.length, listStyle: 'none', padding: 0, margin: '12px 0 0' }}>
      {names.map((n) => <li key={n}><BrandTile api={api} brand={{ name: n }} pages={pages} root={root} go={go} compact /></li>)}
    </ul>
  );
}
function Collage({ api, source }) {
  const [products] = useSourceProducts(api, source, 9);
  const imgs = [0, 1, 2].map((i) => firstImage(products, i)).filter(Boolean);
  if (!imgs.length) return null;
  return (
    <div className="shop-collage" aria-hidden="true">
      {imgs.map((u) => <div key={u} style={{ position: 'relative', aspectRatio: '3 / 4', overflow: 'hidden', background: 'var(--shop-bg, #fff)' }}><img src={u} alt="" loading="lazy" style={PRODUCT_IMG} /></div>)}
    </div>
  );
}
export function PromoBanner({ api, s, root, go, first = false }) {
  const img = safeImg(s.image);
  const bg = /^#[0-9a-f]{6}$/i.test(s.background || '') ? s.background : '#faf5ee';
  const ink = inkOn(bg);
  const brands = (s.brands || []).filter(Boolean).slice(0, 3);
  if (s.variant === 'split') {
    return (
      <section style={wrap} aria-label={s.title || s.eyebrow || tNL("Actie")}>
        <div className="shop-promo" style={{ background: bg }}>
          <div style={{ padding: 'clamp(24px, 5vw, 56px)', display: 'flex', alignItems: 'center' }}><PromoText s={s} root={root} go={go} color={ink} first={first} /></div>
          {img ? <img src={img} alt={s.image_alt || ''} loading={first ? 'eager' : 'lazy'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', minHeight: 300 }} />
            : <div style={{ display: 'flex', alignItems: 'center' }}><Collage api={api} source={s.source || { type: 'list', value: 'new' }} /></div>}
        </div>
        <BrandStrip api={api} names={brands} root={root} go={go} />
      </section>
    );
  }
  return (
    <section style={wrap} aria-label={s.title || s.eyebrow || tNL("Actie")}>
      <div className="shop-promo-full" style={{ background: img ? '#111' : bg }}>
        {img && <img src={img} alt={s.image_alt || ''} loading={first ? 'eager' : 'lazy'} fetchpriority={first ? 'high' : undefined} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        {img && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(0,0,0,.45), rgba(0,0,0,0) 70%)' }} />}
        <div style={{ position: 'relative', width: '100%', padding: 'clamp(24px, 5vw, 64px)' }}><PromoText s={s} root={root} go={go} color={img ? '#ffffff' : ink} first={first} center={!img} /></div>
      </div>
      <BrandStrip api={api} names={brands} root={root} go={go} />
    </section>
  );
}

// ── Productrij ───────────────────────────────────────────────────────────────
const LIST_TITLE = () => ({ new: tNL("Nieuw binnen"), sale: tNL("Sale"), bestsellers: tNL("Bestsellers"), trending: tNL("Trending"), top_rated: tNL("Best beoordeeld"),
  price_drops: tNL("Prijs verlaagd"), back_in_stock: tNL("Weer op voorraad"), recently_viewed: tNL("Recent bekeken"), personal: tNL("Voor jou") });
function sourceTitle(src) {
  if (!src) return null;
  if (src.type === 'list') return LIST_TITLE()[src.value] || null;
  if (src.type === 'category') return String(src.value || '').split('>').pop().trim();
  return src.value || null;
}
/**
 * Producten als één rij om door te scrollen (scroll-snap). Pijlknoppen, en met het toetsenbord: Tab naar de rij,
 * dan pijltjes links/rechts, Home en End. Op een telefoon swipen. De kaarten zijn de gewone productkaarten.
 */
export function ProductCarousel({ api, s, root, go, ProductGrid }) {
  const [products, ready] = useSourceProducts(api, s.source, Math.max(4, Math.min(24, Number(s.limit) || 12)));
  const id = useId();
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const scroller = () => track.current?.firstElementChild || null;
  const update = useCallback(() => {
    const el = scroller();
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    const el = scroller();
    if (!el) return undefined;
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-roledescription', tNL("productrij"));
    el.setAttribute('aria-label', tNL("Producten, scroll met de pijltjestoetsen"));
    el.id = `${id}-track`;
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { el.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [products.length, id, update]);
  const page = (dir) => { const el = scroller(); if (el) el.scrollBy({ left: dir * Math.max(200, el.clientWidth * 0.9), behavior: 'smooth' }); };
  const onKey = (e) => {
    const el = scroller();
    if (!el || e.target !== el) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); el.scrollBy({ left: el.clientWidth / 2 }); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); el.scrollBy({ left: -el.clientWidth / 2 }); }
    else if (e.key === 'Home') { e.preventDefault(); el.scrollTo({ left: 0 }); }
    else if (e.key === 'End') { e.preventDefault(); el.scrollTo({ left: el.scrollWidth }); }
  };
  if (ready && !products.length) return null;
  const title = s.title || sourceTitle(s.source);
  const more = s.show_link !== false ? (s.link || sourceLink(s.source)) : null;
  return (
    <section style={wrap} aria-labelledby={title ? `${id}-h` : undefined} aria-label={title ? undefined : tNL("Producten")}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}><SectionHead id={`${id}-h`} title={title} link={more} linkLabel={s.link_label} root={root} go={go} /></div>
        <div className="shop-desktop-only" style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
          <button type="button" className="shop-carousel-btn" aria-controls={`${id}-track`} aria-label={tNL("Vorige producten")} disabled={edge.start} onClick={() => page(-1)}>‹</button>
          <button type="button" className="shop-carousel-btn" aria-controls={`${id}-track`} aria-label={tNL("Volgende producten")} disabled={edge.end} onClick={() => page(1)}>›</button>
        </div>
      </div>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- de toetsen horen bij de scrollbare rij erin (tabindex 0) */}
      <div ref={track} className="shop-carousel-track" onKeyDown={onKey}>
        <ProductGrid items={products} go={go} />
      </div>
    </section>
  );
}

// ── Blogartikelen ────────────────────────────────────────────────────────────
export function BlogPosts({ api, s, root, go }) {
  const [posts, ready] = useBlogPosts(api);
  const id = useId();
  const tag = String(s.tag || '').toLowerCase();
  const list = posts.filter((p) => !tag || (p.tags || []).some((t) => String(t).toLowerCase() === tag)).slice(0, Math.max(2, Math.min(8, Number(s.limit) || 4)));
  if (!ready || !list.length) return null;
  const title = s.title || tNL("Inspiratie");
  return (
    <section style={wrap} aria-labelledby={id}>
      <SectionHead id={id} title={title} link={s.show_link !== false ? { type: 'blog' } : null} linkLabel={tNL("Alle artikelen")} root={root} go={go} />
      <div className="shop-blog-grid" style={{ '--tiles': Math.min(4, list.length) }}>
        {list.map((p) => <BlogCard key={p.slug} post={p} root={root} go={go} level={3} />)}
      </div>
    </section>
  );
}

/** Eén sectie van een warenhuissoort, of null bij een andere soort. */
export function renderStoreSection(sec, i, { api, root, go, ProductGrid, first }) {
  const s = sec.settings || {};
  const k = sec.id || `${sec.type}-${i}`;
  switch (sec.type) {
    case 'category_tiles': return <CategoryTiles key={k} api={api} s={s} root={root} go={go} />;
    case 'brand_tiles': return <BrandTiles key={k} api={api} s={s} root={root} go={go} />;
    case 'promo_banner': return <PromoBanner key={k} api={api} s={s} root={root} go={go} first={first} />;
    case 'product_carousel': return <ProductCarousel key={k} api={api} s={s} root={root} go={go} ProductGrid={ProductGrid} />;
    case 'blog_posts': return <BlogPosts key={k} api={api} s={s} root={root} go={go} />;
    default: return null;
  }
}
export const STORE_SECTION_TYPES = ['category_tiles', 'brand_tiles', 'promo_banner', 'product_carousel', 'blog_posts'];
