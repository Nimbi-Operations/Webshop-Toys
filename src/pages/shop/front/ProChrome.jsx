// Kop en footer in de stijl High-end (layout.header = 'pro', layout.footer = 'pro'): smalle donkere aankondigingsbalk
// met lopende berichten, ronde knoppen voor verlanglijst en account, winkelwagen als pil met aantal, en een footer
// met kolomkoppen boven zware lijnen, contactblok en betaalmethoden. ThemeLink komt als prop binnen (Link) zodat dit
// bestand ShopChrome niet hoeft te importeren. Opmaak: front/proCss.js.

import React from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { linkHref } from './themeKit';
import { ProIcon } from './ProIcons';
import { returnCheckText } from '../levering';

// ── Aankondiging ─────────────────────────────────────────────────────────────
/**
 * Alle berichten (tekst + extra berichten) als lopende band; één bericht staat stil in het midden. De band pauzeert bij
 * aanwijzen/focus, met de pauzeknop (WCAG 2.2.2) en staat stil bij "minder beweging" (dan alleen de eerste reeks).
 * Kopieën zijn aria-hidden.
 */
export function ProAnnouncement({ an, root, go, Link, onHide = null }) {
  const [paused, setPaused] = React.useState(false);
  const msgs = [{ text: an.text, link: an.link }, ...(an.more || [])].filter((m) => m?.text);
  if (!msgs.length) return null;
  const item = (m, k, hidden) => (
    <span key={k} className="shop-pro-ann-item" aria-hidden={hidden ? 'true' : undefined}>
      {m.link && linkHref(m.link) && !hidden ? <Link link={m.link} root={root} go={go} className="shop-tap">{m.text}</Link> : m.text}
    </span>
  );
  const style = { background: an.background, color: an.color };
  const close = onHide && (
    <button type="button" onClick={onHide} aria-label={tNL("Aankondiging sluiten")}
      style={{ position: 'absolute', right: 0, top: 0, bottom: 0, minWidth: 44, padding: '0 12px', background: an.background, border: 0, color: an.color, fontSize: 16, cursor: 'pointer', lineHeight: 1 }}>×</button>
  );
  if (msgs.length === 1) {
    return <div role="region" aria-label={tNL("Aankondiging")} className="shop-pro-ann shop-pro-ann--static" style={style}>{item(msgs[0], 0, false)}{close}</div>;
  }
  // Genoeg herhalingen om ook een breed scherm te vullen; de tweede helft is een kopie voor de naadloze lus.
  const reps = Math.max(1, Math.ceil(6 / msgs.length));
  const group = Array.from({ length: reps }, () => msgs).flat();
  const pause = (
    <button type="button" className="shop-pro-ann-pause" onClick={() => setPaused((x) => !x)} aria-label={paused ? tNL("Afspelen") : tNL("Pauzeren")}
      style={{ position: 'absolute', left: 0, top: 0, bottom: 0, minWidth: 32, padding: '0 10px', background: an.background, border: 0, color: an.color, cursor: 'pointer', lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{paused ? <path d="M7 4.5v15l12-7.5z" /> : <><rect x="6" y="4.5" width="4" height="15" /><rect x="14" y="4.5" width="4" height="15" /></>}</svg>
    </button>
  );
  return (
    <div role="region" aria-label={tNL("Aankondiging")} className={`shop-pro-ann${paused ? ' shop-pro-ann--paused' : ''}`} style={style}>
      <div className="shop-pro-ann-track" style={{ '--pro-dur': `${group.length * 7}s` }}>
        <div className="shop-pro-ann-group">{group.map((m, k) => item(m, k, k >= msgs.length))}</div>
        <div className="shop-pro-ann-group" aria-hidden="true">{group.map((m, k) => item(m, k, true))}</div>
      </div>
      {pause}
      {close}
    </div>
  );
}

// ── Knoppen rechts in de kop ─────────────────────────────────────────────────
function go2(go, to) {
  return (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); };
}
/** Verlanglijst en account als ronde knop, winkelwagen als pil met het aantal artikelen (op een telefoon compact). */
export function ProHeaderIcons({ root, go, wishCount = 0, cartCount = 0, accountLabel = null }) {
  return (
    <nav aria-label={tNL("Mijn winkel")} className="shop-pro-icons">
      <a href={`${root}/verlanglijst`} className="shop-pro-round shop-pro-hide-sm" onClick={go2(go, '/verlanglijst')}
        aria-label={wishCount > 0 ? tNLt`Verlanglijst, ${wishCount} producten` : tNL("Verlanglijst")} title={tNL("Verlanglijst")}>
        <ProIcon name="heart" />{wishCount > 0 && <span className="shop-pro-count" aria-hidden="true">{wishCount > 99 ? '99+' : wishCount}</span>}
      </a>
      <a href={`${root}/account`} className="shop-pro-round shop-pro-hide-sm" onClick={go2(go, '/account')} aria-label={accountLabel || tNL("Inloggen")} title={accountLabel || tNL("Inloggen")}>
        <ProIcon name="user" />
      </a>
      <a href={`${root}/winkelwagen`} className="shop-pro-cart" onClick={go2(go, '/winkelwagen')} aria-label={tNLt`Winkelwagen, ${cartCount} artikelen`}>
        <ProIcon name="bag" /><span className="shop-pro-cart-label">{tNL("Winkelwagen")}</span>
        <span className="shop-pro-count" data-empty={cartCount > 0 ? '0' : '1'} aria-hidden="true">{cartCount > 99 ? '99+' : cartCount}</span>
      </a>
    </nav>
  );
}

/** Onderaan het menu op een telefoon: account en verlanglijst (in de kop staat daar alleen de winkelwagen). */
export function ProDrawerLinks({ root, go, close, accountLabel = null }) {
  const open = (to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); close?.(); go(to); };
  return (
    <div className="shop-pro-drawer-links">
      <a href={`${root}/account`} onClick={open('/account')}><ProIcon name="user" />{accountLabel || tNL("Inloggen")}</a>
      <a href={`${root}/verlanglijst`} onClick={open('/verlanglijst')}><ProIcon name="heart" />{tNL("Verlanglijst")}</a>
    </div>
  );
}

// ── Footer ───────────────────────────────────────────────────────────────────
/**
 * Footer in de stijl High-end. Krijgt dezelfde gegevens als de gewone footer (ShopFooter rekent ze uit):
 * cols ({ title, links }), legal (voorwaarden/privacy), ct (contact), socialCol, before (bijv. winkelbeoordeling), settings.
 */
export function ProFooter({ f, shop, info, cols, legal, ct, socialCol, root, go, before = null, settings = null, Link, payLabel = {}, socialLabel = {} }) {
  const contact = [
    ct.email && { label: tNL("E-mail"), node: <a href={`mailto:${ct.email}`}>{ct.email}</a> },
    ct.phone && { label: tNL("Telefoon"), node: <a href={`tel:${String(ct.phone).replace(/[^0-9+]/g, '')}`}>{ct.phone}</a> },
    ct.hours && { label: tNL("Bereikbaar"), node: <span>{ct.hours}</span> },
    ct.address && { label: tNL("Adres"), node: <span style={{ whiteSpace: 'pre-line' }}>{ct.address}</span> },
  ].filter(Boolean);
  return (
    <footer className="shop-pro-footer">
      {before}
      <div className="shop-pro-footer-main">
        <div>
          <p className="shop-pro-eyebrow">{tNL("Over ons")}</p>
          <p className="shop-pro-display shop-pro-footer-name">{shop.name}</p>
          {f.about && <p className="shop-pro-footer-about">{f.about}</p>}
          {contact.length > 0 && (
            <address className="shop-pro-footer-contact">
              {contact.map((c) => <div key={c.label}><span className="shop-pro-eyebrow" style={{ marginBottom: 4 }}>{c.label}</span>{c.node}</div>)}
            </address>
          )}
        </div>
        <div className="shop-pro-footer-cols">
          {cols.map((c, i) => (
            <nav key={`${c.title}-${i}`} aria-label={c.title || tNL("Links")}>
              {c.title && <h2 className="shop-pro-footer-h">{c.title}</h2>}
              <ul>
                {(c.links || []).map((l) => <li key={l.id || l.label}>{l.href ? <a href={l.href}>{l.label}</a> : <Link link={l.link} root={root} go={go}>{l.label}</Link>}</li>)}
              </ul>
            </nav>
          ))}
          {socialCol && (
            <nav aria-label={tNL("Volg ons")}>
              <h2 className="shop-pro-footer-h">{tNL("Volg ons")}</h2>
              <ul>{f.social.map((s) => <li key={s.network}><a href={s.url} target="_blank" rel="noopener noreferrer">{socialLabel[s.network] || s.network}</a></li>)}</ul>
            </nav>
          )}
        </div>
      </div>
      <div className="shop-pro-footer-bottom">
        <div>
          {f.payment_icons?.length > 0 && (
            <ul aria-label={tNL("Betaalmethoden")} className="shop-pro-pay">{f.payment_icons.map((p) => <li key={p}>{payLabel[p] || p}</li>)}</ul>
          )}
          <div className="shop-pro-legal">
            <span>{f.copyright || `© ${new Date().getFullYear()} ${shop.name}`}</span>
            {ct.kvk && <span>{tNL("KvK")} {ct.kvk}</span>}
            {ct.vat && <span>{tNL("Btw")} {ct.vat}</span>}
            {legal.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            {(f.legal?.extra || []).map((l) => <Link key={l.id || l.label} link={l.link} root={root} go={go}>{l.label}</Link>)}
            {f.legal?.returns && returnCheckText(info) ? <span>{returnCheckText(info)}</span> : null}
            <button type="button" onClick={() => window.dispatchEvent(new Event('nimbi:cookie-settings'))}>{tNL("Cookie-instellingen")}</button>
            {f.social?.length > 0 && !socialCol && f.social.map((s) => <a key={s.network} href={s.url} target="_blank" rel="noopener noreferrer">{socialLabel[s.network] || s.network}</a>)}
          </div>
          {settings && <div role="group" aria-label={tNL("Land, taal en valuta")} className="shop-pro-footer-settings">{settings}</div>}
        </div>
      </div>
    </footer>
  );
}
