// Productveiligheid (EU-verordening 2023/988, GPSR) op de productpagina: fabrikant, verantwoordelijke persoon in de EU,
// waarschuwingen, leeftijd en documenten. Inklapbaar (<details>), alleen wat er is; zonder gegevens niets.
// Gegevens: p.safety uit GET /products/:ref (backend productsafety/service.js storefrontSafety).

import React from 'react';
import { tNL } from '../../../i18n/tNL';
import { ProIcon } from './ProIcons';

const lang = () => (typeof document !== 'undefined' && document.documentElement.lang) || 'nl';

export function countryLabel(cc) {
  if (!cc) return '';
  try { return new Intl.DisplayNames([lang()], { type: 'region' }).of(String(cc).toUpperCase()) || cc; } catch { return cc; }
}

/** Adresregel van een partij: één regel uit de feed, anders straat, postcode plaats, land. */
export function partyAddress(p) {
  if (!p) return '';
  if (p.address) return p.address;
  return [p.street, [p.postcode, p.city].filter(Boolean).join(' '), countryLabel(p.country)].filter(Boolean).join(', ');
}

const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? u : null);

function Party({ label, party }) {
  if (!party?.name && !partyAddress(party)) return null;
  const url = safeUrl(party.url);
  return (
    <div className="shop-safety-party" style={{ marginBottom: 10 }}>
      <div style={{ color: 'var(--shop-muted, #6b7280)', fontSize: 13 }}>{label}</div>
      {party.name && <div style={{ fontWeight: 600 }}>{party.name}</div>}
      {partyAddress(party) && <div>{partyAddress(party)}</div>}
      {party.email && <div><a href={`mailto:${party.email}`} style={{ color: 'inherit' }}>{party.email}</a></div>}
      {url && <div><a href={url} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'inherit' }}>{url.replace(/^https?:\/\//i, '').replace(/\/$/, '')}</a></div>}
      {party.phone && <div>{party.phone}</div>}
      {!party.email && !url && party.contact && <div>{party.contact}</div>}
    </div>
  );
}

export default function ProductSafety({ safety, style }) {
  if (!safety) return null;
  const docs = (safety.documents || []).filter((d) => safeUrl(d?.url));
  const hasParty = (x) => x && (x.name || partyAddress(x));
  if (!hasParty(safety.manufacturer) && !hasParty(safety.responsible) && !safety.warnings && !safety.age_warning && !docs.length) return null;
  return (
    <details className="shop-safety" style={{ borderTop: '1px solid var(--shop-border, #e5e7eb)', paddingTop: 12, marginTop: 16, fontSize: 14, lineHeight: 1.55, ...style }}>
      <summary className="shop-tap" style={{ cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
        <ProIcon name="shield" size={16} />{tNL("Productveiligheid")}
      </summary>
      <div style={{ paddingTop: 10 }}>
        <Party label={tNL("Fabrikant")} party={safety.manufacturer} />
        <Party label={tNL("Verantwoordelijke persoon in de EU")} party={safety.responsible} />
        {safety.warnings && <div style={{ marginBottom: 10 }}><div style={{ color: 'var(--shop-muted, #6b7280)', fontSize: 13 }}>{tNL("Waarschuwingen")}</div><div style={{ whiteSpace: 'pre-line' }}>{safety.warnings}</div></div>}
        {safety.age_warning && <div style={{ marginBottom: 10 }}><div style={{ color: 'var(--shop-muted, #6b7280)', fontSize: 13 }}>{tNL("Leeftijd")}</div><div>{safety.age_warning}</div></div>}
        {docs.length > 0 && (
          <div><div style={{ color: 'var(--shop-muted, #6b7280)', fontSize: 13 }}>{tNL("Documenten")}</div>
            <ul style={{ margin: '2px 0 0', paddingLeft: 18 }}>
              {docs.map((d, i) => <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer nofollow" style={{ color: 'inherit' }}>{d.label || `${tNL("Document")} ${i + 1}`}</a></li>)}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
