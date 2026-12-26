// Wettelijke pagina's van de storefront op één plek, zodat ShopPage.jsx alleen een paar regels nodig heeft:
//  /herroepen        Overeenkomst herroepen (herroepknop, Withdrawal.jsx)
//  /melden           Illegale inhoud melden (DSA art. 16, NoticeForm.jsx)
//  /sortering        Hoe we zoekresultaten sorteren (InfoPages.jsx)
//  /toegankelijkheid Toegankelijkheidsverklaring (InfoPages.jsx)
// Plus: vaste footerlinks, de link "Naar de inhoud", de link "Melden" op product- en winkelierpagina's en de link
// naar de sorteeruitleg naast Sorteren.

import React from 'react';
import { tNL } from '../../../i18n/tNL';
import { luiePagina } from '../front/luiePagina';

const Withdrawal = luiePagina(() => import('./Withdrawal'));
const NoticeForm = luiePagina(() => import('./NoticeForm'));
const RankingInfo = luiePagina(() => import('./InfoPages').then((m) => ({ default: m.RankingInfo })));
const AccessibilityStatement = luiePagina(() => import('./InfoPages').then((m) => ({ default: m.AccessibilityStatement })));

export const LEGAL_PATHS = ['/herroepen', '/melden', '/sortering', '/toegankelijkheid'];
export const MAIN_ID = 'shop-main';

/** Vaste links in de footer (de herroepknop moet altijd bereikbaar zijn, ook zonder inloggen). */
export function legalFooterLinks() {
  return [
    { id: 'herroepen', label: tNL("Overeenkomst herroepen"), link: { type: 'url', value: '/herroepen' } },
    { id: 'melden', label: tNL("Illegale inhoud melden"), link: { type: 'url', value: '/melden' } },
    { id: 'sortering', label: tNL("Hoe we zoekresultaten sorteren"), link: { type: 'url', value: '/sortering' } },
    { id: 'toegankelijkheid', label: tNL("Toegankelijkheid"), link: { type: 'url', value: '/toegankelijkheid' } },
  ];
}

export function LegalRoutes({ path, api, token, account, query, go }) {
  if (path === '/herroepen') return <Withdrawal api={api} token={token} account={account} query={query} go={go} />;
  if (path === '/melden') return <NoticeForm api={api} query={query} />;
  if (path === '/sortering') return <RankingInfo api={api} />;
  if (path === '/toegankelijkheid') return <AccessibilityStatement api={api} />;
  return null;
}

/** Eerste element van de pagina: wordt zichtbaar bij toetsenbordfocus en springt naar de hoofdinhoud. */
export function SkipLink() {
  const jump = (e) => {
    const main = document.getElementById(MAIN_ID);
    if (!main) return;
    e.preventDefault();
    main.focus();
    main.scrollIntoView?.({ block: 'start' });
  };
  return <a className="shop-skip" href={`#${MAIN_ID}`} onClick={jump}>{tNL("Naar de inhoud")}</a>;
}

const small = { background: 'none', border: 0, padding: 0, color: 'var(--shop-muted, #6b7280)', textDecoration: 'underline', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' };

/** Link naar het meldformulier met het product en de huidige pagina al ingevuld. */
export function ReportLink({ go, root = '', refId = null, label = null, style = null }) {
  const params = new URLSearchParams();
  if (refId) params.set('ref', refId);
  try { params.set('url', window.location.href); } catch { /* geen adres */ }
  const to = `/melden?${params.toString()}`;
  return (
    <a href={`${root}${to}`} onClick={(e) => { if (go) { e.preventDefault(); go(to); } }} className="shop-tap" style={{ ...small, ...(style || {}) }}>
      {label || tNL("Dit product melden")}
    </a>
  );
}

/** Kleine link naast Sorteren naar de uitleg over de volgorde. */
export function RankingNote({ go, root = '' }) {
  return (
    <a href={`${root}/sortering`} onClick={(e) => { if (go) { e.preventDefault(); go('/sortering'); } }} className="shop-tap" style={small}>
      {tNL("Hoe we zoekresultaten sorteren")}
    </a>
  );
}
