// Debugweergave voor de winkelier (Externe diensten > Pixels > testen): open de winkel met
// ?nimbi_pixels=debug achter het adres. Een klein paneel rechtsonder laat zien welke toestemming er is,
// welke pixelscripts geladen zijn en welke events afgaan. ?nimbi_pixels=uit zet het weer uit.
// Laadt zelf niets extra's en stuurt niets weg; alleen in deze browser, deze sessie.

import React, { useEffect, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { getPixelDebug, onPixelDebug, onConsentChange, isPixelDebug } from './consent';

const panel = { position: 'fixed', right: 12, bottom: 12, zIndex: 80, width: 340, maxHeight: '50vh', overflow: 'auto', background: '#111', color: '#f9fafb',
  font: '12px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace', padding: 10, boxShadow: '0 6px 24px rgba(0,0,0,.3)' };

export default function PixelDebug() {
  const [on] = useState(() => isPixelDebug());
  const [snap, setSnap] = useState(() => (on ? getPixelDebug() : null));
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    const upd = () => setSnap(getPixelDebug());
    const a = onPixelDebug(upd); const b = onConsentChange(upd);
    const t = setInterval(upd, 2000);
    return () => { a(); b(); clearInterval(t); };
  }, [on]);
  if (!on || !snap || closed) return null;
  const c = snap.consent;
  return (
    <div style={panel} role="log" aria-label={tNL("Pixels testen")}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <b>{tNL("Pixels testen")}</b>
        <button type="button" onClick={() => setClosed(true)} style={{ background: 'none', border: 0, color: '#f9fafb', cursor: 'pointer' }} aria-label={tNL("Sluiten")}>×</button>
      </div>
      <div>{tNL("Toestemming")}: {c.decided ? `${tNL("statistieken")} ${c.analytics ? '✓' : '–'} · ${tNL("marketing")} ${c.marketing ? '✓' : '–'}` : tNL("nog niet gekozen")}</div>
      <div>{tNL("Ingesteld")}: {snap.pixels.join(', ') || '–'}</div>
      <div>{tNL("Geladen")}: {snap.loaded.join(', ') || '–'}</div>
      <div style={{ marginTop: 6, borderTop: '1px solid #374151', paddingTop: 6 }}>
        {snap.log.length === 0 && <div style={{ color: '#9ca3af' }}>{tNL("Nog niets gebeurd. Zonder toestemming laadt er ook niets.")}</div>}
        {snap.log.slice().reverse().map((r, i) => (
          <div key={`${r.at}-${i}`} style={{ wordBreak: 'break-all' }}><span style={{ color: '#9ca3af' }}>{r.at.slice(11, 19)}</span> {r.kind} <b>{r.name}</b>{r.detail ? ` ${JSON.stringify(r.detail)}` : ''}</div>
        ))}
      </div>
    </div>
  );
}
