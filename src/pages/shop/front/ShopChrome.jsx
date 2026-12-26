// Winkelinrichting in de storefront: thema laden (ook het concept via een
// voorbeeldlink en live vanuit de editor), aankondigingsbalk, kop met (groot) menu, footer, wachtwoordpagina
// en de <head> bij navigeren. Teksten van de winkelier gaan als tekst de pagina in (React escapet); links
// alleen via linkHref (geen javascript:).

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { mergeTheme, themeCss, fontCssList, linkHref, isExternal, safeImg, announcementActive, nodeSlug, setAccess, takePreviewFromUrl, stopPreview, winkelStart } from './themeKit';
import { useAutoFooterColumns } from './StoreChrome';
import { ProAnnouncement, ProFooter, ProDrawerLinks } from './ProChrome'; // stijl High-end (layout.header/footer = 'pro')
import { ProIcon } from './ProIcons';
import { uitStijl } from './stijlen'; // stijlen per branche, los geladen
import { returnCheckText } from '../levering';

const SpeelgoedHeader = uitStijl('speelgoed', 'SpeelgoedHeader');
const SpeelgoedFooter = uitStijl('speelgoed', 'SpeelgoedFooter');

// ── Thema laden ──────────────────────────────────────────────────────────────
/**
 * { theme, locked, passwordPage, preview, draft, ready, reload, unlocked }. Met een voorbeeldsleutel (?preview=…)
 * het concept; in de live preview van de editor (iframe, zelfde origin) komt het thema per wijziging via postMessage.
 */
export function useShopTheme(api, slug) {
  const [state, setState] = useState(() => {
    const start = winkelStart(slug); // stond al in de pagina: meteen tekenen, /theme hieronder geeft de laatste stand
    return { ready: !!start, bron: start ? JSON.stringify(start.theme) : null, theme: mergeTheme(start?.theme || null), locked: false, passwordPage: null, preview: false, draft: false, changes: null };
  });
  const [live, setLive] = useState(null);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => { takePreviewFromUrl(slug); }, [slug]);
  useEffect(() => {
    let alive = true;
    api('/theme').then((d) => {
      if (!alive) return;
      const bron = JSON.stringify(d.theme);
      setState((s) => (s.ready && s.bron === bron && !s.locked && !s.preview && !d.locked && !d.preview ? s // niets nieuws: niet opnieuw tekenen
        : { ready: true, bron, theme: mergeTheme(d.theme), locked: !!d.locked, passwordPage: d.password_page, preview: !!d.preview, draft: !!d.draft, changes: d.changes || null }));
    }).catch(() => { if (alive) setState((s) => ({ ...s, ready: true })); });
    return () => { alive = false; };
  }, [api, tick]);
  // Live preview: alleen berichten van de eigen origin, alleen in een iframe met voorbeeldsleutel.
  useEffect(() => {
    if (!state.preview || window.parent === window) return undefined;
    const on = (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type === 'nimbi-shop-theme' && e.data.theme && typeof e.data.theme === 'object') setLive(mergeTheme(e.data.theme));
    };
    window.addEventListener('message', on);
    try { window.parent.postMessage({ type: 'nimbi-shop-ready' }, window.location.origin); } catch { /* geen ouder */ }
    return () => window.removeEventListener('message', on);
  }, [state.preview]);
  const unlocked = useCallback((token) => { setAccess(slug, token); reload(); }, [slug, reload]);
  return { ...state, theme: live || state.theme, live: !!live, reload, unlocked };
}

/** <style> met de themavariabelen, lettertype-stylesheet (eigen server) en favicon. */
export function ThemeStyle({ theme }) {
  const css = useMemo(() => themeCss(theme), [theme]);
  // Letters: de proxy (/api/fonts) en/of zelf gehoste bestanden (/fonts/…); één <link> per stylesheet.
  const fonts = fontCssList(theme.typography).join('|');
  const fav = safeImg(theme.brand?.favicon);
  useEffect(() => {
    if (!fonts) return undefined;
    fonts.split('|').forEach((href, i) => {
      const key = String(i + 1);
      let l = document.querySelector(`link[data-shop-font="${key}"]`);
      if (!l) { l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-shop-font', key); document.head.appendChild(l); }
      if (l.getAttribute('href') !== href) l.setAttribute('href', href);
    });
    return undefined;
  }, [fonts]);
  useEffect(() => {
    if (!fav) return;
    document.querySelectorAll('link[rel~="icon"]:not([data-shop-favicon]), link[rel="apple-touch-icon"]').forEach((n) => n.remove());
    let l = document.querySelector('link[data-shop-favicon]');
    if (!l) { l = document.createElement('link'); l.rel = 'icon'; l.setAttribute('data-shop-favicon', '1'); document.head.appendChild(l); }
    l.setAttribute('href', fav);
  }, [fav]);
  return <style>{css}</style>;
}

/**
 * <head> bij navigeren: de server-side kop (data-nimbi-ssr) hoort bij de eerste pagina; na de eerste klik gaat hij
 * weg en zet de SPA titel en robots zelf. Dubbele Product-JSON-LD voorkomen: zodra de productwidget de zijne zet,
 * verdwijnt die van de server.
 */
export function useShopHead(path, { title, noindex = false } = {}) {
  const [first] = useState(path);
  useEffect(() => {
    if (path === first) return;
    document.querySelectorAll('[data-nimbi-ssr]').forEach((n) => n.remove());
  }, [path, first]);
  useEffect(() => { if (title) document.title = title; }, [title]);
  useEffect(() => {
    let m = document.querySelector('meta[name="robots"][data-shop-robots]');
    if (!noindex) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; m.setAttribute('data-shop-robots', '1'); document.head.appendChild(m); }
    m.content = 'noindex, nofollow';
  }, [noindex]);
  useEffect(() => {
    const ssr = () => document.querySelector('script[data-nimbi-ssr="product"]');
    if (!ssr() || typeof MutationObserver === 'undefined') return undefined;
    const ob = new MutationObserver(() => { if (document.querySelector('script[data-nimbi="product"]')) { ssr()?.remove(); ob.disconnect(); } });
    ob.observe(document.head, { childList: true });
    return () => ob.disconnect();
  }, []);
}

// ── Links ────────────────────────────────────────────────────────────────────
/** Link uit het thema: intern via go (SPA), extern gewoon (nieuw tabblad voor https). */
export function ThemeLink({ link, root, go, children, style, className, onClick }) {
  const href = linkHref(link);
  if (!href) return <span style={style} className={className}>{children}</span>;
  if (isExternal(href)) return <a href={href} style={style} className={className} {...(/^https:/i.test(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
  return <a href={`${root}${href === '/' ? '' : href}` || '/'} style={style} className={className} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onClick?.(); go(href); }}>{children}</a>;
}

// ── Aankondigingsbalk ────────────────────────────────────────────────────────
export function AnnouncementBar({ theme, root, go, slug }) {
  const an = theme.announcement;
  const key = `nimbi-shop-ann:${slug}:${an?.text || ''}`;
  const [hidden, setHidden] = useState(() => { try { return window.sessionStorage.getItem(key) === '1'; } catch { return false; } });
  if (theme.layout?.header === 'speelgoed') return null; // stijl Speelgoed en baby: geen balk, de tekst staat onder in het mandje (SpeelgoedCart)
  if (!announcementActive(an) || hidden) return null;
  const hide = () => { try { window.sessionStorage.setItem(key, '1'); } catch { /* geen opslag */ } setHidden(true); };
  // Stijl High-end: smalle balk waarin alle berichten doorlopen.
  if (theme.layout?.header === 'pro') return <ProAnnouncement an={an} root={root} go={go} Link={ThemeLink} onHide={an.dismissible ? hide : null} />;
  return (
    <div role="region" aria-label={tNL("Aankondiging")} className={`shop-ann${an.dismissible ? ' shop-ann--x' : ''}`} style={{ background: an.background, color: an.color, fontSize: 14, textAlign: 'center', padding: '0 48px', position: 'relative' }}>
      {an.link ? <ThemeLink link={an.link} root={root} go={go} className="shop-tap" style={{ color: an.color, textDecoration: 'underline' }}>{an.text}</ThemeLink> : an.text}
      {(an.more || []).filter((m) => m?.text).slice(0, 2).map((m, i) => (
        <span key={i} className="shop-desktop-only" style={{ marginLeft: 32 }}>
          {m.link && linkHref(m.link) ? <ThemeLink link={m.link} root={root} go={go} className="shop-tap" style={{ color: an.color, textDecoration: 'underline' }}>{m.text}</ThemeLink> : m.text}
        </span>
      ))}
      {an.dismissible && <button type="button" onClick={hide} aria-label={tNL("Aankondiging sluiten")} style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', width: 44, height: 44, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 0, color: an.color, fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button>}
    </div>
  );
}

// ── Kop met menu ─────────────────────────────────────────────────────────────
const MENU_LINK = { color: 'var(--shop-text, #111)', textDecoration: 'none', fontSize: 15, fontWeight: 600 };
const MENU_TIK = { display: 'block', padding: '13px 0' }; // menu op een telefoon: de hele regel is het tikdoel (44px)
const PRO_MENU_LINK = { color: 'var(--shop-text, #111)', textDecoration: 'none', fontSize: 14, fontWeight: 500, letterSpacing: '.01em' };
function MegaPanel({ item, root, go, close, mega }) {
  const kids = item.children || [];
  return (
    <div className="shop-mega" data-open={item.__open ? '1' : '0'} style={{ position: 'absolute', top: '100%', left: mega ? 0 : 'auto', right: mega ? 0 : 'auto', zIndex: 20, background: 'var(--shop-bg, #fff)',
      borderTop: '1px solid var(--shop-border, #e5e7eb)', borderBottom: '1px solid var(--shop-border, #e5e7eb)', boxShadow: '0 12px 24px rgba(0,0,0,.08)', padding: mega ? '20px 0' : 12, minWidth: mega ? 0 : 220 }}>
      <div style={mega ? { maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '0 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 20 } : {}}>
        {kids.map((k) => (
          <div key={k.id || k.label} style={{ marginBottom: mega ? 0 : 6 }}>
            {mega && k.image && safeImg(k.image) && <ThemeLink link={k.link} root={root} go={go} onClick={close} style={{ display: 'block', marginBottom: 8 }}><img src={safeImg(k.image)} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} /></ThemeLink>}
            <ThemeLink link={k.link} root={root} go={go} onClick={close} style={{ ...MENU_LINK, fontSize: 14, fontWeight: mega ? 700 : 500 }}>{k.label}</ThemeLink>
            {mega && (k.children || []).length > 0 && (
              <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }}>
                {k.children.map((g) => <li key={g.id || g.label} style={{ margin: '4px 0' }}><ThemeLink link={g.link} root={root} go={go} onClick={close} style={{ ...MENU_LINK, fontSize: 14, fontWeight: 400, color: 'var(--shop-muted, #4b5563)' }}>{g.label}</ThemeLink></li>)}
              </ul>
            )}
          </div>
        ))}
        {item.link && mega && <div><ThemeLink link={item.link} root={root} go={go} onClick={close} style={{ ...MENU_LINK, fontSize: 14, textDecoration: 'underline' }}>{tNLt`Alles in ${item.label}`}</ThemeLink></div>}
      </div>
    </div>
  );
}

/** Link naar een CMS-pagina: het eigen pad van de server (/pagina/…, /deal/…, /merk/…), anders /pagina/<slug>. */
const pageLink = (pg) => (typeof pg.url === 'string' && /^\/(pagina|deal|merk)\/[^/\s]+$/.test(pg.url) ? { type: 'url', value: pg.url } : { type: 'page', value: pg.slug });

/** Menu-items: die van het thema, plus (instelbaar) een groot categoriemenu, de pagina's met "in menu" en de blog. */
export function useMenuItems(theme, { pages, categories }) {
  return useMemo(() => {
    const items = [...(theme.menus.header || [])];
    if (theme.menus.mega_categories && categories?.length) {
      // Zoals een modewinkel: elke hoofdcategorie in de menubalk (Dames, Heren, Kinderen, …); het grote menu toont de
      // afdelingen (Kleding, Schoenen, Sport, …) met hun soorten.
      // Eigen categorieboom: "in menu" uit = niet in de menubalk, "in groot menu" uit = niet in het uitklapmenu.
      const link = (n, children = []) => ({ id: `c-${n.path}`, label: n.name, image: n.image || null, link: { type: 'category', value: n.path, slug: nodeSlug(n) }, children });
      const inMenu = (n) => n.menu !== false;
      const inMega = (n) => n.menu !== false && n.mega !== false;
      items.unshift(...categories.filter((c) => c.name !== 'Overig' && inMenu(c)).slice(0, 8).map((c) => ({
        ...link(c, (c.mega === false ? [] : (c.children || []).filter(inMega).slice(0, 12)).map((g) => link(g, (g.children || []).filter(inMega).slice(0, 12).map((h) => link(h))))), mega: true })));
    }
    if (theme.menus.show_pages !== false) for (const pg of pages?.menu || []) items.push({ id: `p-${pg.slug}`, label: pg.title, link: pageLink(pg), children: [] });
    if (theme.menus.show_blog !== false && pages?.blog?.length) items.push({ id: 'blog', label: tNL("Blog"), link: { type: 'blog' }, children: [] });
    return items;
  }, [theme, pages, categories]);
}

/**
 * Kop van de winkel. layout.header: classic (logo links), centered, of store (warenhuis): smalle regel met de
 * hulplinks (tools) rechtsboven, daaronder logo, groot zoekveld en pictogrammen met naam (icons), en het hoofdmenu.
 */
export function ShopHeader({ theme, shop, root, go, menu, search, tools, icons = null, accountLabel = null }) {
  const [open, setOpen] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const logo = safeImg(theme.brand.logo);
  // Menu: één paneel tegelijk, alleen via deze state. Met de muis opent een item na een korte pauze (niet bij
  // overvegen) en wisselt direct als er al een open is; het paneel sluit pas als de muis het menu even verlaat.
  // Een klik zet een met de muis geopend paneel vast (tweede klik sluit), op touch werkt klikken als openen/sluiten.
  const timer = useRef(null);
  const viaHover = useRef(false);
  const stopTimer = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const close = () => { stopTimer(); viaHover.current = false; setOpen(null); setDrawer(false); };
  const hoverItem = (e, id) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    stopTimer();
    if (open === id) return;
    const toon = () => { viaHover.current = !!id; setOpen(id); };
    if (open) toon();
    else if (id) timer.current = setTimeout(toon, 120);
  };
  const leaveMenu = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    stopTimer();
    if (!open) return;
    timer.current = setTimeout(() => { viaHover.current = false; setOpen(null); }, 250);
  };
  const clickItem = (id) => {
    stopTimer();
    if (open === id && viaHover.current) { viaHover.current = false; return; }
    viaHover.current = false;
    setOpen(open === id ? null : id);
  };
  useEffect(() => stopTimer, []);
  // Laatste close via een ref: de Escape-luisteraar hoeft niet bij elke render opnieuw.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open && !drawer) return undefined;
    const esc = (e) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, drawer]);
  // Stijl Speelgoed en baby: eigen kop (woordmerk, zoekveld, ronde menuknop met paneel; mandje als lade). icons geeft de aantallen mee.
  if (theme.layout.header === 'speelgoed' && icons) return <SpeelgoedHeader theme={theme} shop={shop} root={root} go={go} menu={menu} search={search} counts={icons.props} Link={ThemeLink} />;
  const brand = (
    <a href={root || '/'} onClick={(e) => { e.preventDefault(); close(); go('/'); }} className={!icons ? undefined : theme.layout.header === 'pro' ? 'shop-pro-brandlink' : theme.layout.header === 'store' ? 'shop-store-brand' : undefined}
      style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--shop-text, #111)', textDecoration: 'none' }}>
      {logo && <img data-shop-logo src={logo} alt={theme.brand.logo_alt || shop.name} style={{ height: Number(theme.brand.logo_height) || 36, width: 'auto', display: 'block' }} />}
      {(!logo || theme.brand.show_name) && <span style={{ fontSize: 20, fontWeight: 800, fontFamily: 'var(--shop-font-heading)' }}>{shop.name}</span>}
    </a>
  );
  const centered = theme.layout.header === 'centered';
  const store = theme.layout.header === 'store' && !!icons;
  // Stijl High-end: logo, breed zoekveld met knop, ronde knoppen en winkelwagen als pil (icons), menu eronder.
  const pro = theme.layout.header === 'pro' && !!icons;
  const menuBtn = menu.length > 0 && (pro
    ? <button type="button" className="shop-mobile-only shop-pro-round" aria-expanded={drawer} aria-controls="shop-drawer" aria-label={drawer ? tNL("Menu sluiten") : tNL("Menu openen")}
      onClick={() => setDrawer((x) => !x)}><ProIcon name={drawer ? 'close' : 'menu'} /></button>
    : <button type="button" className="shop-mobile-only" aria-expanded={drawer} aria-controls="shop-drawer" onClick={() => setDrawer((x) => !x)}
      style={{ background: 'none', border: '1px solid var(--shop-border, #e5e7eb)', padding: '6px 10px', minHeight: 44, cursor: 'pointer', color: 'var(--shop-text, #111)' }}>{drawer ? tNL("Sluiten") : tNL("Menu")}</button>);
  const linkLook = pro ? PRO_MENU_LINK : MENU_LINK;
  return (
    <header className={pro ? 'shop-pro-header' : undefined} style={{ borderBottom: '1px solid var(--shop-border, #e5e7eb)', position: theme.layout.sticky_header ? 'sticky' : 'static', top: 0, background: 'var(--shop-bg, #fff)', zIndex: 5 }}>
      {pro ? (
        <div className="shop-pro-bar">
          {menuBtn}
          {brand}
          <div className="shop-pro-search">{search}</div>
          {icons}
        </div>
      ) : store ? (
        <>
          {tools && <div className="shop-desktop-only" style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '6px 16px 0', display: 'flex', justifyContent: 'flex-end', fontSize: 13 }}>{tools}</div>}
          <div className="shop-store-bar" style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '10px 16px 12px', display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            {menuBtn}
            {brand}
            <div className="shop-store-search">{search}</div>
            <div className="shop-store-icons" style={{ marginLeft: 'auto' }}>{icons}</div>
          </div>
        </>
      ) : (
        <div style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '14px 16px', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', ...(centered ? { justifyContent: 'center' } : {}) }}>
          {menuBtn}
          {centered ? <div style={{ flexBasis: '100%', display: 'flex', justifyContent: 'center' }}>{brand}</div> : brand}
          {search}
          {tools}
        </div>
      )}
      {menu.length > 0 && (
        <nav aria-label={tNL("Hoofdmenu")} className={`shop-desktop-only${pro ? ' shop-pro-nav' : ''}`} style={{ position: 'relative' }} onPointerLeave={leaveMenu}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) { stopTimer(); setOpen(null); } }}>
          <ul style={pro ? undefined : { listStyle: 'none', margin: '0 auto', padding: store ? '0 16px 6px' : '0 16px 10px', maxWidth: 'var(--shop-max, 1180px)', display: 'flex', gap: store ? 28 : 22, flexWrap: 'wrap', justifyContent: centered ? 'center' : 'flex-start' }}>
            {menu.map((it) => {
              const kids = (it.children || []).length > 0;
              const isOpen = open === it.id;
              // Uitgelicht (bijv. Sale): in de kortingskleur.
              const look = it.highlight ? { ...linkLook, color: 'var(--shop-sale, #b91c1c)', fontWeight: 600 } : linkLook;
              return (
                <li key={it.id || it.label} className="shop-menu-item" style={{ position: it.mega ? 'static' : 'relative', padding: '4px 0' }}
                  onPointerEnter={(e) => hoverItem(e, kids ? it.id : null)}>
                  {kids ? (
                    <button type="button" aria-expanded={isOpen} aria-haspopup="true" onClick={() => clickItem(it.id)}
                      onFocus={() => { if (open && open !== it.id) { stopTimer(); viaHover.current = false; setOpen(it.id); } }}
                      style={{ ...look, background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit', ...(pro ? { display: 'inline-flex', alignItems: 'center', gap: 4 } : {}) }}>
                      {it.label}{pro ? <ProIcon name="chevron" size={13} /> : store ? null : <> <span aria-hidden="true">▾</span></>}</button>
                  ) : <ThemeLink link={it.link} root={root} go={go} onClick={close} style={look}>{it.label}</ThemeLink>}
                  {kids && <MegaPanel item={{ ...it, __open: isOpen }} root={root} go={go} close={close} mega={!!it.mega} />}
                </li>
              );
            })}
          </ul>
        </nav>
      )}
      {drawer && (
        <nav id="shop-drawer" aria-label={tNL("Menu")} className="shop-mobile-only" style={{ borderTop: '1px solid var(--shop-border, #e5e7eb)', padding: '8px 16px 16px', maxHeight: '70vh', overflowY: 'auto' }}>
          <MobileMenu items={menu} root={root} go={go} close={close} />
          {store && tools && <div style={{ paddingTop: 12, fontSize: 14 }}>{tools}</div>}
          {pro && <ProDrawerLinks root={root} go={go} close={close} accountLabel={accountLabel} />}
        </nav>
      )}
    </header>
  );
}
function MobileMenu({ items, root, go, close, depth = 0 }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: depth ? '0 0 0 14px' : 0 }}>
      {items.map((it) => (
        <li key={it.id || it.label} style={{ borderBottom: depth ? 0 : '1px solid var(--shop-border, #e5e7eb)' }}>
          {(it.children || []).length ? (
            <details>
              <summary style={{ ...MENU_LINK, cursor: 'pointer', padding: '13px 0' }}>{it.label}</summary>
              {it.link && <div style={{ padding: '0 0 0 14px' }}><ThemeLink link={it.link} root={root} go={go} onClick={close} style={{ ...MENU_LINK, ...MENU_TIK, fontWeight: 400 }}>{tNLt`Alles in ${it.label}`}</ThemeLink></div>}
              <MobileMenu items={it.children} root={root} go={go} close={close} depth={depth + 1} />
            </details>
          ) : <ThemeLink link={it.link} root={root} go={go} onClick={close} style={{ ...MENU_LINK, ...MENU_TIK, fontWeight: depth ? 400 : 600, ...(it.highlight ? { color: 'var(--shop-sale, #b91c1c)' } : {}) }}>{it.label}</ThemeLink>}
        </li>
      ))}
    </ul>
  );
}

// ── Footer ───────────────────────────────────────────────────────────────────
const SOCIAL_LABEL = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', pinterest: 'Pinterest', linkedin: 'LinkedIn', x: 'X', whatsapp: 'WhatsApp' };
const PAY_LABEL = { ideal: 'iDEAL', bancontact: 'Bancontact', visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', paypal: 'PayPal', klarna: 'Klarna', applepay: 'Apple Pay',
  googlepay: 'Google Pay', sepa: 'SEPA', in3: 'in3', riverty: 'Riverty', giftcard: tNL("Cadeaubon") };
const footLink = { color: 'var(--shop-muted, #4b5563)', textDecoration: 'none', fontSize: 14 };
export function ShopFooter({ theme, shop, info, pages, root, go, before = null, extraLinks = [], settings = null, api = null }) {
  const f = theme.footer;
  const autoCols = useAutoFooterColumns(api, theme, pages);
  const socialCol = !!f.auto?.social_column && f.social?.length > 0;
  const ct = { ...(f.contact || {}), email: f.contact?.email || shop.support_email || null };
  const legal = [
    f.legal?.terms && info?.terms?.termsUrl && { label: tNL("Algemene voorwaarden"), href: info.terms.termsUrl },
    f.legal?.privacy && info?.terms?.privacyUrl && { label: tNL("Privacy"), href: info.terms.privacyUrl },
  ].filter(Boolean);
  const pageLinks = (pages?.footer || []).map((pg) => ({ id: `p-${pg.slug}`, label: pg.title, link: pageLink(pg) }));
  const cols = [...(f.columns || [])];
  // Warenhuisstijl: Klantenservice vooraan, dan de eigen kolommen (bijv. Populaire links) en de automatische.
  const service = pageLinks.length || extraLinks.length ? { title: tNL("Klantenservice"), links: [...pageLinks, ...extraLinks] } : null;
  if (service && autoCols.length) cols.unshift(service); else if (service) cols.push(service);
  cols.push(...autoCols);
  if (theme.layout?.footer === 'speelgoed') {
    return <SpeelgoedFooter f={f} shop={shop} info={info} cols={cols} legal={legal} ct={ct} socialCol={socialCol} root={root} go={go} before={before} settings={settings}
      Link={ThemeLink} payLabel={PAY_LABEL} socialLabel={SOCIAL_LABEL} />;
  }
  // Stijl High-end: kolomkoppen boven zware lijnen, contactblok, betaalmethoden en juridische regel onderaan.
  if (theme.layout?.footer === 'pro') {
    return <ProFooter f={f} shop={shop} info={info} cols={cols} legal={legal} ct={ct} socialCol={socialCol} root={root} go={go} before={before} settings={settings}
      Link={ThemeLink} payLabel={PAY_LABEL} socialLabel={SOCIAL_LABEL} />;
  }
  return (
    <footer className="shop-foot" style={{ borderTop: '1px solid var(--shop-border, #e5e7eb)', background: 'var(--shop-surface, #fafafa)', color: 'var(--shop-text, #111)', marginTop: 32 }}>
      {before}
      <div style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '32px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 28 }}>
        {(f.about || ct.email || ct.phone || ct.address) && (
          <div>
            <div style={{ fontWeight: 700, marginBottom: 10 }}>{shop.name}</div>
            {f.about && <p style={{ ...footLink, lineHeight: 1.6, whiteSpace: 'pre-line', marginTop: 0 }}>{f.about}</p>}
            <address style={{ fontStyle: 'normal', ...footLink, lineHeight: 1.7 }}>
              {ct.address && <div style={{ whiteSpace: 'pre-line' }}>{ct.address}</div>}
              {ct.email && <div><a className="shop-tap" href={`mailto:${ct.email}`} style={footLink}>{ct.email}</a></div>}
              {ct.phone && <div><a className="shop-tap" href={`tel:${String(ct.phone).replace(/[^0-9+]/g, '')}`} style={footLink}>{ct.phone}</a></div>}
              {ct.hours && <div>{ct.hours}</div>}
              {ct.kvk && <div>{tNL("KvK")} {ct.kvk}</div>}
              {ct.vat && <div>{tNL("Btw")} {ct.vat}</div>}
            </address>
          </div>
        )}
        {cols.map((c, i) => (
          <nav key={`${c.title}-${i}`} aria-label={c.title || tNL("Links")}>
            {c.title && <div className="shop-title" style={{ fontWeight: 700, marginBottom: 10, fontSize: 14 }}>{c.title}</div>}
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {(c.links || []).map((l) => <li key={l.id || l.label} style={{ margin: '2px 0' }}>{l.href ? <a className="shop-tap" href={l.href} style={footLink}>{l.label}</a> : <ThemeLink link={l.link} root={root} go={go} className="shop-tap" style={footLink}>{l.label}</ThemeLink>}</li>)}
            </ul>
          </nav>
        ))}
        {socialCol && (
          <nav aria-label={tNL("Volg ons")}>
            <div className="shop-title" style={{ fontWeight: 700, marginBottom: 10, fontSize: 14 }}>{tNL("Volg ons")}</div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {f.social.map((s) => <li key={s.network} style={{ margin: '2px 0' }}><a className="shop-tap" href={s.url} target="_blank" rel="noopener noreferrer" style={footLink}>{SOCIAL_LABEL[s.network] || s.network}</a></li>)}
            </ul>
          </nav>
        )}
      </div>
      <div style={{ maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto', padding: '0 16px 28px', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, color: 'var(--shop-muted, #4b5563)' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span>{f.copyright || `© ${new Date().getFullYear()} ${shop.name}`}</span>
          {legal.map((l) => <a key={l.href} className="shop-tap" href={l.href} style={{ ...footLink, fontSize: 13 }}>{l.label}</a>)}
          {(f.legal?.extra || []).map((l) => <ThemeLink key={l.id || l.label} link={l.link} root={root} go={go} className="shop-tap" style={{ ...footLink, fontSize: 13 }}>{l.label}</ThemeLink>)}
          {f.legal?.returns && returnCheckText(info) ? <span>{returnCheckText(info)}</span> : null}
          {/* Cookietoestemming opnieuw openen: de banner luistert naar dit event. */}
          <button type="button" className="shop-tap" onClick={() => window.dispatchEvent(new Event('nimbi:cookie-settings'))}
            style={{ ...footLink, fontSize: 13, background: 'none', border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit' }}>{tNL("Cookie-instellingen")}</button>
        </div>
        {settings && <div role="group" aria-label={tNL("Land, taal en valuta")} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>{settings}</div>}
        {f.social?.length > 0 && !socialCol && (
          <ul aria-label={tNL("Volg ons")} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: 12 }}>
            {f.social.map((s) => <li key={s.network}><a className="shop-tap" href={s.url} target="_blank" rel="noopener noreferrer" style={{ ...footLink, fontSize: 13 }}>{SOCIAL_LABEL[s.network] || s.network}</a></li>)}
          </ul>
        )}
        {f.payment_icons?.length > 0 && (
          <ul aria-label={tNL("Betaalmethoden")} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {f.payment_icons.map((p) => <li key={p} style={{ border: '1px solid var(--shop-border, #e5e7eb)', background: 'var(--shop-bg, #fff)', padding: '3px 8px', fontSize: 12, fontWeight: 600, color: 'var(--shop-text, #111)' }}>{PAY_LABEL[p] || p}</li>)}
          </ul>
        )}
      </div>
    </footer>
  );
}

// ── Wachtwoordpagina en voorbeeld ────────────────────────────────────────────
export function PasswordPage({ api, theme, shop, page, onUnlocked, newsletter }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mail, setMail] = useState(''); const [consent, setConsent] = useState(false); const [msg, setMsg] = useState(null);
  const logo = safeImg(theme.brand.logo);
  const submit = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try { const d = await api('/unlock', { method: 'POST', body: { password: pw } }); if (d?.token) onUnlocked(d.token); else onUnlocked(null); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const signup = async (e) => {
    e.preventDefault(); setMsg(null);
    try { const d = await api('/newsletter', { method: 'POST', body: { email: mail, consent, source: 'binnenkort' } }); setMsg(d.message); setMail(''); }
    catch (x) { setMsg(x.message); }
  };
  const inp = { width: '100%', boxSizing: 'border-box', border: '1px solid var(--shop-border, #e5e7eb)', padding: '10px 12px', fontSize: 16, background: 'var(--shop-bg, #fff)', color: 'var(--shop-text, #111)' };
  return (
    <main style={{ minHeight: '80vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ maxWidth: 440, width: '100%', textAlign: 'center' }}>
        {logo ? <img data-shop-logo src={logo} alt={theme.brand.logo_alt || shop.name} style={{ height: 56, width: 'auto', marginBottom: 16 }} /> : <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>{shop.name}</div>}
        <h1 style={{ fontSize: 28, margin: '0 0 10px' }}>{page?.title || tNL("Binnenkort open")}</h1>
        {page?.text && <p style={{ color: 'var(--shop-muted, #4b5563)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>{page.text}</p>}
        {page?.opens_at && <p style={{ fontWeight: 600 }}>{tNLt`We openen op ${new Date(page.opens_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}.`}</p>}
        {page?.show_newsletter && newsletter?.enabled && (
          <form onSubmit={signup} style={{ textAlign: 'left', margin: '24px 0', padding: 16, border: '1px solid var(--shop-border, #e5e7eb)' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }} htmlFor="shop-soon-mail">{tNL("Laat het me weten als de winkel open is")}</label>
            <input id="shop-soon-mail" type="email" required autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} style={inp} />
            <label style={{ display: 'flex', gap: 8, fontSize: 13, margin: '10px 0', alignItems: 'flex-start' }}><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />{newsletter.consent_text}</label>
            <button type="submit" className="shop-btn">{tNL("Aanmelden")}</button>
            {msg && <p role="status" style={{ fontSize: 14 }}>{msg}</p>}
          </form>
        )}
        <form onSubmit={submit} style={{ textAlign: 'left', marginTop: 24 }}>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }} htmlFor="shop-pw">{tNL("Wachtwoord van de winkel")}</label>
          <input id="shop-pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} style={inp} />
          {err && <div role="alert" style={{ color: '#991b1b', fontSize: 14, marginTop: 8 }}>{err}</div>}
          <button type="submit" className="shop-btn" disabled={busy || !pw} style={{ marginTop: 12, width: '100%' }}>{busy ? tNL("Bezig…") : tNL("Naar binnen")}</button>
        </form>
      </div>
    </main>
  );
}

/** Wat er in dit voorbeeld afwijkt van live, in gewone woorden (voorbeeldwinkel). */
export function previewChangeText(changes) {
  if (!changes) return '';
  const parts = [];
  if (changes.theme) parts.push(tNL("ontwerp"));
  if (changes.categories) parts.push(tNL("winkelcategorieën"));
  if (changes.pages) parts.push(changes.pages === 1 ? tNL("1 pagina") : tNLt`${changes.pages} pagina's`);
  if (changes.new_pages) parts.push(changes.new_pages === 1 ? tNL("1 nieuwe pagina") : tNLt`${changes.new_pages} nieuwe pagina's`);
  if (changes.blocks) parts.push(changes.blocks === 1 ? tNL("1 blok") : tNLt`${changes.blocks} blokken`);
  if (changes.new_blocks) parts.push(changes.new_blocks === 1 ? tNL("1 nieuw blok") : tNLt`${changes.new_blocks} nieuwe blokken`);
  return parts.length ? tNLt`Anders dan live: ${parts.join(', ')}.` : tNL("Er zijn geen concepten: dit is gelijk aan live.");
}

export function PreviewBanner({ draft, live, slug, changes = null }) {
  if (window.parent !== window) return null; // in de editor zelf geen balk
  const stop = () => { stopPreview(slug); window.location.reload(); };
  const showsConcepts = !!(changes || draft || live);
  return (
    <div role="status" style={{ background: '#1e3a8a', color: '#fff', fontSize: 13, textAlign: 'center', padding: 6 }}>
      {showsConcepts
        ? <><b>{tNL("Voorbeeld: dit is nog niet live.")}</b>{' '}{changes ? previewChangeText(changes) : tNL("Bezoekers zien de gepubliceerde versie.")}</>
        : tNL("Voorbeeldweergave: de wachtwoordpagina wordt overgeslagen.")}
      {' '}<button type="button" onClick={stop} style={{ background: 'none', border: 0, color: '#fff', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }}>{tNL("Voorbeeld sluiten")}</button>
    </div>
  );
}

/** Categoriepad uit een net adres (/categorie/dames/jassen) via de boom. */
export function categoryFromSlug(tree, slugPath) {
  const want = String(slugPath || '').replace(/^\/+|\/+$/g, '');
  const walk = (nodes) => { for (const n of nodes || []) { if (nodeSlug(n) === want) return n; const f = walk(n.children); if (f) return f; } return null; };
  return walk(tree);
}
