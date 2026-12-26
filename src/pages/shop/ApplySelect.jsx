// Keuzelijst die de hele pagina verandert (taal, valuta, bezorgland). WCAG 3.2.2: kiezen alleen verandert nog niets;
// zodra de keuze afwijkt verschijnt de knop Toepassen. Na de klik gaat de focus terug naar de lijst, want de knop verdwijnt.

import React, { useEffect, useRef, useState } from 'react';
import { tNL } from '../../i18n/tNL';

export default function ApplySelect({ label, value, onApply, style = null, children }) {
  const current = String(value ?? '');
  const [draft, setDraft] = useState(current);
  const ref = useRef(null);
  useEffect(() => { setDraft(current); }, [current]);
  const apply = () => { ref.current?.focus(); onApply(draft); };
  return (
    <span className="shop-apply" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
      <select ref={ref} aria-label={label} style={style} value={draft} onChange={(e) => setDraft(e.target.value)}>{children}</select>
      {draft !== current && (
        <button type="button" className="shop-tap" aria-label={`${tNL("Toepassen")}: ${label}`} onClick={apply}
          style={{ background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '4px 10px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>{tNL("Toepassen")}</button>
      )}
    </span>
  );
}
