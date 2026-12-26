// Adresvelden met postcodecheck (F6). Nederland + postcodecheck aan: eerst postcode en huisnummer,
// straat en plaats vullen zich (via onze server en PDOK; het IP-adres van de klant gaat niet naar
// derden) en blijven aanpasbaar. Lukt het niet of een ander land: gewoon zelf invullen.
// prefix: het deel vóór de veldnaam in foutmeldingen van de API (bijv. shipping_address.), zie formFields.jsx.
// value/onChange: { street, houseNr, houseNrExt, postcode, city } (zelfde velden als het afrekenen).

import React, { useEffect, useRef, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { SUB, OK, input, Field } from './ui';

const g3 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12 };
const NL_PC = /^[1-9][0-9]{3}\s?[A-Za-z]{2}$/;

export default function AddressFields({ api, lookup = false, country = 'NL', value, onChange, prefix = '' }) {
  const v = value || {};
  const set = (k) => (e) => onChange({ ...v, [k]: e.target.value });
  const [status, setStatus] = useState(null); // null | 'busy' | 'found' | 'none' | 'error'
  const [adds, setAdds] = useState([]);
  const last = useRef('');
  const on = lookup && country === 'NL';
  useEffect(() => {
    if (!on) { setStatus(null); return undefined; }
    const pc = String(v.postcode || '').trim(); const nr = String(v.houseNr || '').trim();
    if (!NL_PC.test(pc) || !/^[0-9]{1,5}$/.test(nr)) { setStatus(null); return undefined; }
    const key = `${pc.replace(/\s+/g, '').toUpperCase()}|${nr}`;
    if (key === last.current) return undefined;
    const t = setTimeout(() => {
      last.current = key; setStatus('busy');
      api(`/address-lookup?country=NL&postcode=${encodeURIComponent(pc)}&house_number=${encodeURIComponent(nr)}`)
        .then((d) => {
          if (!d?.found) { setStatus('none'); setAdds([]); return; }
          setStatus('found'); setAdds(d.additions || []);
          onChange({ ...v, street: d.street || v.street, city: d.city || v.city, postcode: d.postcode ? `${d.postcode.slice(0, 4)} ${d.postcode.slice(4)}` : v.postcode });
        })
        .catch(() => setStatus('error'));
    }, 350);
    return () => clearTimeout(t);
  }, [on, v.postcode, v.houseNr]); // eslint-disable-line react-hooks/exhaustive-deps
  const hint = status === 'busy' ? tNL("Adres zoeken…") : status === 'found' ? tNL("Adres gevonden. Klopt het niet? Pas het gerust aan.")
    : status === 'none' ? tNL("We vinden dit adres niet. Vul straat en plaats zelf in.") : status === 'error' ? tNL("Adres zoeken lukt nu niet. Vul je adres zelf in.") : null;
  const pcField = <Field name={tNL("Postcode")} field={`${prefix}postcode`}><input style={input} required value={v.postcode || ''} onChange={set('postcode')} autoComplete="postal-code" /></Field>;
  const nrField = <Field name={tNL("Huisnummer")} field={`${prefix}houseNr`}><input style={input} required={country === 'NL' || country === 'BE'} value={v.houseNr || ''} onChange={set('houseNr')} inputMode="numeric" autoComplete="address-line2" /></Field>;
  const extField = adds.length > 0
    ? <Field name={tNL("Toevoeging")}><select style={input} value={v.houseNrExt || ''} onChange={set('houseNrExt')}><option value="">-</option>{adds.map((a) => <option key={a} value={a}>{a}</option>)}</select></Field>
    : <Field name={tNL("Toevoeging")}><input style={input} value={v.houseNrExt || ''} onChange={set('houseNrExt')} /></Field>;
  const streetField = <Field name={tNL("Straat")} field={`${prefix}street`}><input style={input} required value={v.street || ''} onChange={set('street')} autoComplete="address-line1" /></Field>;
  const cityField = <Field name={tNL("Plaats")} field={`${prefix}city`}><input style={input} required value={v.city || ''} onChange={set('city')} autoComplete="address-level2" /></Field>;
  if (on) {
    return (
      <div>
        <div style={g3}>{pcField}{nrField}{extField}</div>
        {hint && <div role="status" style={{ fontSize: 13, color: status === 'found' ? OK : SUB, margin: '-4px 0 10px' }}>{hint}</div>}
        <div style={g3}>{streetField}{cityField}</div>
      </div>
    );
  }
  return (
    <div>
      <div style={g3}>{streetField}{nrField}{extField}</div>
      <div style={g3}>{pcField}{cityField}</div>
    </div>
  );
}
