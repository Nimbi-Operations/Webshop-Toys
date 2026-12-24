// Kop en footer in warenhuisstijl (thema: layout.header = 'store', footer.auto): pictogrammen met naam rechts in
// de kop (verlanglijst, account, winkelwagen) en automatische footerkolommen (merken, categorieën, inspiratie).
// Gegevens alleen via de Storefront-API (front/storeData.js).

import React from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { useTopBrands, useTopCategories, useBrandPages, brandLink, sortPosts } from './storeData';

const svg = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };
export const ICONS = {
  heart: <svg {...svg}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>,
  user: <svg {...svg}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>,
  bag: <svg {...svg}><path d="M5 8h14l-1 13H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>,
};

function IconLink({ to, root, go, icon, label, count = 0, countLabel }) {
  return (
    <a href={`${root}${to}`} className="shop-icon-link" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }}>
      {ICONS[icon]}
      <span className="shop-icon-label">{label}</span>
      {count > 0 && <span className="shop-icon-badge" aria-hidden="true">{count}</span>}
      {count > 0 && <span className="shop-sr-only">{countLabel}</span>}
    </a>
  );
}

/** Pictogrammen rechts in de kop: verlanglijst, account (naam of "Inloggen"), winkelwagen met aantal. */
export function StoreIcons({ root, go, wishCount = 0, accountLabel, cartCount = 0 }) {
  return (
    <nav aria-label={tNL("Mijn winkel")} style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
      <IconLink to="/verlanglijst" root={root} go={go} icon="heart" label={tNL("Verlanglijst")} count={wishCount} countLabel={tNLt`${wishCount} op je verlanglijst`} />
      <IconLink to="/account" root={root} go={go} icon="user" label={accountLabel || tNL("Inloggen")} />
      <IconLink to="/winkelwagen" root={root} go={go} icon="bag" label={tNL("Winkelwagen")} count={cartCount} countLabel={tNLt`${cartCount} artikelen in je winkelwagen`} />
    </nav>
  );
}

/**
 * Automatische footerkolommen uit het thema (footer.auto): merken (populairste of een eigen lijst), hoofdcategorieën
 * en de laatste blogartikelen. Kolommen in hetzelfde formaat als footer.columns ({ title, links }).
 */
export function useAutoFooterColumns(api, theme, pages) {
  const au = theme?.footer?.auto || {};
  const brandsOn = !!api && (au.brands === 'auto' || au.brands === 'manual');
  const top = useTopBrands(api, 8, !!api && au.brands === 'auto');
  const brandPages = useBrandPages(api, brandsOn);
  const cats = useTopCategories(api, 8, !!api && au.categories === true);
  const cols = [];
  const names = au.brands === 'manual' ? (au.brand_list || []) : au.brands === 'auto' ? top : [];
  if (brandsOn && names.length) cols.push({ title: tNL("Merken"), links: names.slice(0, 8).map((n) => ({ id: `b-${n}`, label: n, link: brandLink(n, brandPages) })) });
  if (au.categories && cats.length) cols.push({ title: tNL("Categorieën"), links: cats.map((c) => ({ id: `c-${c.path}`, label: c.name, link: { type: 'category', value: c.path } })) });
  const posts = sortPosts(pages?.blog || []).slice(0, 5);
  if (au.blog && posts.length) {
    cols.push({ title: tNL("Inspiratie"), links: [...posts.map((p) => ({ id: `i-${p.slug}`, label: p.title, link: { type: 'url', value: typeof p.url === 'string' && p.url.startsWith('/pagina/') ? p.url : `/pagina/${encodeURIComponent(p.slug)}` } })),
      { id: 'i-all', label: tNL("Alle artikelen"), link: { type: 'blog' } }] });
  }
  return cols;
}
