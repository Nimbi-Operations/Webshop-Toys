// Kop en footer in de stijl Speelgoed en baby (layout.header/footer = 'speelgoed').
// Kop: geen aankondigingsbalk en geen menubalk. Links het woordmerk (of het logo van de winkel), in het midden het
// zoekveld, rechts ronde knoppen en een grote ronde menuknop. Het menu is een paneel met de leeftijden (de blokken
// uit het eerste blok "Snel naar een categorie" op de homepage), de thema's (de eigen tegels uit "Categorietegels"),
// de categorieën en de eigen menu-items. Het mandje opent als lade (SpeelgoedCart); op de telefoon staat het als
// ronde knop rechtsonder, dus niet in de kop. Footer: afgerond vlak in de knopkleur met de knoptekst (dat paar is
// altijd op contrast gecontroleerd); contact via het contactformulier van de winkel, geen mailadres.
// Opmaak: front/speelgoedCss.js. ThemeLink komt als prop binnen (Link), zodat dit bestand ShopChrome niet importeert.

import React, { useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { linkHref, safeImg } from './themeKit';
import { tintAt, sized } from './speelgoedKit';
import { ProIcon } from './ProIcons';
import { openMandje } from './SpeelgoedCart';
import { returnCheckText } from '../levering';

/** Leeftijden voor het menu en de homepage: de items van het eerste handmatige category_finder-blok op de homepage. */
export function ageBarItems(theme) {
  const sec = (theme?.home?.sections || []).find((x) => x?.type === 'category_finder' && x.enabled !== false && x.settings?.mode === 'manual');
  return (sec?.settings?.items || []).filter((x) => x?.label && linkHref(x.link)).slice(0, 8).map((x) => ({ ...x, title: sec.settings.title || null }));
}
/** Thema's voor het menu: de eigen tegels van het eerste handmatige category_tiles-blok op de homepage. */
export function themeItems(theme) {
  const sec = (theme?.home?.sections || []).find((x) => x?.type === 'category_tiles' && x.enabled !== false && x.settings?.mode === 'manual');
  return (sec?.settings?.tiles || []).filter((x) => x?.label && linkHref(x.link)).slice(0, 6).map((x) => ({ ...x, title: sec.settings.title || null }));
}

const nav = (go, to, after) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); after?.(); go(to); };

/** Woordmerk: drie speelblokjes (rond, vierkant, driehoek) en de winkelnaam. Met een eigen logo alleen het logo. */
function Brand({ theme, shop, root, go, close }) {
  const logo = safeImg(theme.brand?.logo);
  return (
    <a href={root || '/'} className="shop-sg-logo" onClick={nav(go, '/', close)} aria-label={logo ? undefined : shop.name}>
      {logo ? <img data-shop-logo src={logo} alt={theme.brand.logo_alt || shop.name} height="40" /> : (
        <>
          <svg className="shop-sg-mark" viewBox="0 0 44 36" width="44" height="36" aria-hidden="true" focusable="false">
            <circle cx="10" cy="25" r="9" fill="var(--shop-accent)" />
            <rect x="17" y="3" width="15" height="15" rx="3" fill="var(--shop-primary)" transform="rotate(8 24.5 10.5)" />
            <path d="M27 34 35.5 19 44 34z" fill="#e8b74a" />
          </svg>
          <span className="shop-sg-wordmark" aria-hidden="true">{shop.name}</span>
        </>
      )}
    </a>
  );
}

function MenuCats({ items, root, go, close, Link }) {
  return (
    <ul className="shop-sg-menu-cats">
      {items.map((it) => (
        <li key={it.id || it.label}>
          {(it.children || []).length ? (
            <details>
              <summary>{it.label}</summary>
              <ul>
                {it.link && <li><Link link={it.link} root={root} go={go} onClick={close}>{tNLt`Alles in ${it.label}`}</Link></li>}
                {it.children.map((c) => <li key={c.id || c.label}><Link link={c.link} root={root} go={go} onClick={close}>{c.label}</Link></li>)}
              </ul>
            </details>
          ) : <Link link={it.link} root={root} go={go} onClick={close} className={it.highlight ? 'shop-sg-menu-hl' : undefined}>{it.label}</Link>}
        </li>
      ))}
    </ul>
  );
}

/**
 * Kop van deze stijl. counts: { cartCount, wishCount, accountLabel } (dezelfde gegevens als de pictogrammen van de
 * andere koppen); menu: de menu-items van de winkel (useMenuItems).
 */
export function SpeelgoedHeader({ theme, shop, root, go, menu = [], search, counts = {}, Link }) {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const panel = useRef(null);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    window.addEventListener('keydown', esc);
    panel.current?.focus();
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  const ages = ageBarItems(theme);
  const themes = themeItems(theme);
  const cats = menu.filter((m) => m.mega);
  const more = menu.filter((m) => !m.mega);
  const { cartCount = 0, wishCount = 0, accountLabel = null } = counts;
  const toCart = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); if (!openMandje()) go('/winkelwagen'); };
  return (
    <header className="shop-sg-header" style={{ position: theme.layout?.sticky_header ? 'sticky' : 'static', top: 0, zIndex: 30 }}>
      <div className="shop-sg-kop">
        <Brand theme={theme} shop={shop} root={root} go={go} close={close} />
        <div className="shop-sg-zoek shop-pro-search">{search}</div>
        <nav aria-label={tNL("Mijn winkel")} className="shop-sg-knoppen">
          <a href={`${root}/verlanglijst`} className="shop-sg-rond shop-sg-alleen-groot" onClick={nav(go, '/verlanglijst')}
            aria-label={wishCount > 0 ? tNLt`Verlanglijst, ${wishCount} producten` : tNL("Verlanglijst")} title={tNL("Verlanglijst")}>
            <ProIcon name="heart" size={20} />{wishCount > 0 && <span className="shop-sg-teller" aria-hidden="true">{wishCount > 99 ? '99+' : wishCount}</span>}
          </a>
          <a href={`${root}/account`} className="shop-sg-rond shop-sg-alleen-groot" onClick={nav(go, '/account')} aria-label={accountLabel || tNL("Inloggen")} title={accountLabel || tNL("Inloggen")}>
            <ProIcon name="user" size={20} />
          </a>
          <a href={`${root}/winkelwagen`} className="shop-sg-rond shop-sg-alleen-groot" onClick={toCart} aria-label={tNLt`Mandje, ${cartCount} artikelen`} title={tNL("Mandje")}>
            <ProIcon name="bag" size={20} />{cartCount > 0 && <span className="shop-sg-teller" aria-hidden="true">{cartCount > 99 ? '99+' : cartCount}</span>}
          </a>
          <button ref={btn} type="button" className="shop-sg-menuknop" aria-expanded={open} aria-controls="shop-drawer" aria-label={open ? tNL("Menu sluiten") : tNL("Menu openen")}
            onClick={() => setOpen((x) => !x)}>
            <ProIcon name={open ? 'close' : 'menu'} size={22} stroke={2} />
          </button>
        </nav>
      </div>
      {open && <div className="shop-sg-menu-achter" onClick={close} aria-hidden="true" />}
      {open && (
        <nav id="shop-drawer" ref={panel} tabIndex={-1} aria-label={tNL("Menu")} className="shop-sg-menu">
          {ages.length > 0 && (
            <div className="shop-sg-menu-blok">
              <p className="shop-sg-menu-kop">{ages[0].title || tNL("Op leeftijd")}</p>
              <ul className="shop-sg-menu-chips">
                {ages.map((x, i) => <li key={`${x.label}-${i}`}><Link link={x.link} root={root} go={go} onClick={close} className="shop-sg-agechip" style={{ background: tintAt(i) }}>{x.label}</Link></li>)}
              </ul>
            </div>
          )}
          {themes.length > 0 && (
            <div className="shop-sg-menu-blok">
              <p className="shop-sg-menu-kop">{themes[0].title || tNL("Thema's")}</p>
              <ul className="shop-sg-menu-themas">
                {themes.map((x, i) => (
                  <li key={`${x.label}-${i}`}><Link link={x.link} root={root} go={go} onClick={close}>
                    <span className="shop-sg-menu-stip" style={{ background: tintAt(i + 2) }}>{safeImg(x.image) && <img {...sized(safeImg(x.image), '40px', 160, 160)} alt="" loading="lazy" width="40" height="40" />}</span>{x.label}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {cats.length > 0 && (
            <div className="shop-sg-menu-blok">
              <p className="shop-sg-menu-kop">{tNL("Categorieën")}</p>
              <MenuCats items={cats} root={root} go={go} close={close} Link={Link} />
            </div>
          )}
          <div className="shop-sg-menu-blok shop-sg-menu-meer">
            {more.length > 0 && <MenuCats items={more} root={root} go={go} close={close} Link={Link} />}
            <ul className="shop-sg-menu-cats">
              <li><a href={`${root}/verlanglijst`} onClick={nav(go, '/verlanglijst', close)}>{tNL("Verlanglijst")}{wishCount > 0 && <small>{wishCount}</small>}</a></li>
              <li><a href={`${root}/account`} onClick={nav(go, '/account', close)}>{accountLabel || tNL("Inloggen")}</a></li>
              <li><a href={`${root}/contact`} onClick={nav(go, '/contact', close)}>{tNL("Contact")}</a></li>
            </ul>
          </div>
        </nav>
      )}
    </header>
  );
}

/**
 * Footer: links de winkelnaam, het verhaal en het contact, rechts de kolommen; onderaan betaalmethoden, juridische regel
 * en land/taal/valuta. Zelfde gegevens als de gewone footer (ShopFooter rekent ze uit). Geen mailadres: een vraag gaat
 * via het contactformulier van de winkel (/contact), dan komt hij bij de klantenservice in Nimbi binnen.
 */
export function SpeelgoedFooter({ f, shop, info, cols, legal, ct, socialCol, root, go, before = null, settings = null, Link, payLabel = {}, socialLabel = {} }) {
  return (
    <footer className="shop-sg-footer">
      {before && <div className="shop-sg-footer-before">{before}</div>}
      <div className="shop-sg-footer-main">
        <div className="shop-sg-footer-about">
          <p className="shop-sg-footer-name">{shop.name}</p>
          {f.about && <p>{f.about}</p>}
          <address>
            <a href={`${root}/contact`} onClick={nav(go, '/contact')}>{tNL("Stuur ons een bericht")}</a>
            {ct.phone && <a href={`tel:${String(ct.phone).replace(/[^0-9+]/g, '')}`}>{ct.phone}</a>}
            {ct.hours && <span>{ct.hours}</span>}
            {ct.address && <span style={{ whiteSpace: 'pre-line' }}>{ct.address}</span>}
          </address>
        </div>
        <div className="shop-sg-footer-cols">
          {cols.map((c, i) => (
            <nav key={`${c.title}-${i}`} aria-label={c.title || tNL("Links")}>
              {c.title && <h2>{c.title}</h2>}
              <ul>{(c.links || []).map((l) => <li key={l.id || l.label}>{l.href ? <a href={l.href}>{l.label}</a> : <Link link={l.link} root={root} go={go}>{l.label}</Link>}</li>)}</ul>
            </nav>
          ))}
          {socialCol && (
            <nav aria-label={tNL("Volg ons")}>
              <h2>{tNL("Volg ons")}</h2>
              <ul>{f.social.map((s) => <li key={s.network}><a href={s.url} target="_blank" rel="noopener noreferrer">{socialLabel[s.network] || s.network}</a></li>)}</ul>
            </nav>
          )}
        </div>
      </div>
      <div className="shop-sg-footer-bottom">
        {f.payment_icons?.length > 0 && <ul aria-label={tNL("Betaalmethoden")} className="shop-sg-pay">{f.payment_icons.map((p) => <li key={p}>{payLabel[p] || p}</li>)}</ul>}
        <div className="shop-sg-legal">
          <span>{f.copyright || `© ${new Date().getFullYear()} ${shop.name}`}</span>
          {ct.kvk && <span>{tNL("KvK")} {ct.kvk}</span>}
          {ct.vat && <span>{tNL("Btw")} {ct.vat}</span>}
          {legal.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          {(f.legal?.extra || []).map((l) => <Link key={l.id || l.label} link={l.link} root={root} go={go}>{l.label}</Link>)}
          {f.legal?.returns && returnCheckText(info) ? <span>{returnCheckText(info)}</span> : null}
          <button type="button" onClick={() => window.dispatchEvent(new Event('nimbi:cookie-settings'))}>{tNL("Cookie-instellingen")}</button>
          {f.social?.length > 0 && !socialCol && f.social.map((s) => <a key={s.network} href={s.url} target="_blank" rel="noopener noreferrer">{socialLabel[s.network] || s.network}</a>)}
        </div>
        {settings && <div role="group" aria-label={tNL("Land, taal en valuta")} className="shop-sg-footer-settings">{settings}</div>}
      </div>
    </footer>
  );
}
