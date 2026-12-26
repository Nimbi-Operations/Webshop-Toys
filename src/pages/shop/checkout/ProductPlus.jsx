// Productpagina-extra's (F10): video (YouTube/Vimeo pas na een klik, zonder cookies vooraf; of een
// eigen MP4/WebM met poster, ook pas na een klik), maattabel, kleurstalen uit de instellingen van de winkel, personalisatievelden met
// meerprijs, pre-order/nabestelling. Gegevens: GET /checkout-plus/products/:ref.

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { SUB, LINE, BG, input, label, linkBtn, eurText } from './ui';
import { useDialog } from '../legal/a11y';

export function useProductExtras(api, ref) {
  const [x, setX] = useState(null);
  useEffect(() => { setX(null); if (ref) api(`/checkout-plus/products/${encodeURIComponent(ref)}`).then(setX).catch(() => setX({})); }, [api, ref]);
  return x;
}

/** Kleur van een kleurnaam: eerst de tabel van de winkel, dan de ingebouwde (fallback). */
export function swatchColor(name, swatches, fallback = () => null) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  if (swatches?.[n]) return swatches[n];
  const word = n.split(/[\s/-]+/).find((w) => swatches?.[w]);
  return word ? swatches[word] : fallback(name);
}

// Afspeelknop (eigen SVG, geen pictogramlettertype of externe bron).
function PlayMark({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <circle cx="28" cy="28" r="27" fill="rgba(17,24,39,.72)" stroke="#fff" strokeWidth="2" />
      <path d="M23 18.5v19l15-9.5z" fill="#fff" />
    </svg>
  );
}

/** Mag dit een video zijn die we zelf afspelen (bestand) of een speler van YouTube/Vimeo (alleen hun privacy-adressen)? */
export function videoMode(video) {
  if (!video) return null;
  if (typeof video.url === 'string' && /^(https:\/\/|\/api\/files\/)/.test(video.url) && ['mp4', 'webm'].includes(video.kind)) return 'file';
  if (typeof video.embed_url === 'string' && /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/.test(video.embed_url)) return 'embed';
  return null;
}

/**
 * Productvideo als gevel: eerst alleen de poster (eigen foto van de winkel) met een afspeelknop. Pas na de klik laadt
 * het videobestand of de speler van YouTube (youtube-nocookie) of Vimeo (dnt); daarvoor gaat er niets naar die diensten.
 * Nooit vanzelf: alleen na een klik van de bezoeker. start: meteen spelen (de bezoeker klikte al op de videoknop in de galerij).
 */
export function ProductVideo({ video, start = false, style = null }) {
  const [play, setPlay] = useState(!!start);
  const key = video ? (video.url || video.embed_url) : '';
  useEffect(() => { setPlay(!!start); }, [key, start]);
  const mode = videoMode(video);
  if (!mode) return null;
  const title = video.title || tNL("Productvideo");
  const box = { position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000', marginTop: 12, overflow: 'hidden', ...style };
  if (play && mode === 'file') {
    return (
      <div style={box}>
        <video controls autoPlay playsInline preload="metadata" poster={video.poster || undefined} aria-label={title}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000' }}>
          <source src={video.url} type={video.type || (video.kind === 'webm' ? 'video/webm' : 'video/mp4')} />
        </video>
      </div>
    );
  }
  if (play) {
    return (
      <div style={box}>
        <iframe src={video.embed_url} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />
      </div>
    );
  }
  return (
    <div style={box}>
      <button type="button" onClick={() => setPlay(true)} aria-label={tNLt`Video afspelen: ${title}`}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', padding: 0, border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {video.poster && <img src={video.poster} alt="" loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        <span style={{ position: 'relative' }}><PlayMark /></span>
        {video.title && <span style={{ position: 'absolute', left: 12, bottom: 10, right: 12, color: '#fff', fontSize: 14, fontWeight: 600, textAlign: 'left', textShadow: '0 1px 3px rgba(0,0,0,.7)' }}>{video.title}</span>}
      </button>
      {mode === 'embed' && (
        <p style={{ position: 'absolute', left: 0, right: 0, top: 0, margin: 0, padding: '6px 10px', fontSize: 11, color: '#fff', background: 'rgba(0,0,0,.55)', pointerEvents: 'none' }}>
          {tNLt`De video komt van ${video.provider}. Pas als je op afspelen klikt, maken we verbinding en kan ${video.provider} gegevens verwerken.`}
        </p>
      )}
    </div>
  );
}

/** Miniatuur in de rij foto's van de productgalerij: de poster met een kleine afspeelknop. */
export function VideoThumb({ video, active = false, onClick, className, style = null, size = 28 }) {
  if (!videoMode(video)) return null;
  return (
    <button type="button" className={className} onClick={onClick} aria-label={tNL("Productvideo bekijken")} aria-current={active ? 'true' : undefined}
      style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111827', cursor: 'pointer', overflow: 'hidden', ...style }}>
      {video.poster && <img src={video.poster} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }} />}
      <span style={{ position: 'relative' }}><PlayMark size={size} /></span>
    </button>
  );
}

export function SizeChart({ chart }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useDialog(open && !!chart, () => setOpen(false)); // focus vast in het venster, Escape sluit
  if (!chart) return null;
  const cell = { padding: '6px 10px', borderBottom: `1px solid ${LINE}`, textAlign: 'left', fontSize: 14 };
  return (
    <>
      <button type="button" style={{ ...linkBtn, fontSize: 13, marginLeft: 8 }} onClick={() => setOpen(true)} aria-haspopup="dialog">{tNL("Maattabel")}</button>
      {open && (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={chart.name} onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--shop-bg, #fff)', maxWidth: 640, width: '100%', maxHeight: '85vh', overflow: 'auto', padding: 20, position: 'relative' }}>
            <button type="button" aria-label={tNL("Sluiten")} onClick={() => setOpen(false)} style={{ position: 'absolute', right: 10, top: 6, background: 'none', border: 0, fontSize: 22, cursor: 'pointer' }}>×</button>
            <h2 style={{ marginTop: 0, fontSize: 19 }}>{chart.name}</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead><tr>{chart.columns.map((c) => <th key={c} style={{ ...cell, fontWeight: 700, background: BG }}>{c}</th>)}</tr></thead>
                <tbody>{chart.rows.map((r, i) => <tr key={i}>{r.map((v, k) => <td key={k} style={cell}>{v}</td>)}</tr>)}</tbody>
              </table>
            </div>
            {chart.note && <p style={{ fontSize: 13, color: SUB }}>{chart.note}</p>}
          </div>
        </div>
      )}
    </>
  );
}

/** Personalisatievelden. values: { key: tekst }. */
export function Personalisation({ fields, values, onChange, missing = [] }) {
  if (!fields?.length) return null;
  return (
    <fieldset style={{ border: `1px solid ${LINE}`, padding: '10px 12px', margin: '0 0 14px' }}>
      <legend style={{ fontSize: 13, fontWeight: 600 }}>{tNL("Personaliseren")}</legend>
      {fields.map((f) => (
        <label key={f.key} style={{ display: 'block', marginBottom: 10 }}>
          <span style={label}>{f.label}{f.required ? ' *' : ''}{f.surcharge_eur > 0 ? <span style={{ color: SUB, fontWeight: 400 }}> · + {eurText(f.surcharge_eur)}</span> : null}</span>
          <input style={{ ...input, borderColor: missing.includes(f.key) ? '#dc2626' : LINE }} maxLength={f.max_length} value={values[f.key] || ''}
            onChange={(e) => onChange({ ...values, [f.key]: e.target.value })} aria-invalid={missing.includes(f.key) || undefined} />
          <span style={{ fontSize: 12, color: SUB }}>{tNLt`${(values[f.key] || '').length} van ${f.max_length} tekens`}</span>
        </label>
      ))}
    </fieldset>
  );
}
/** Puur: welke verplichte velden leeg zijn; en de eigenschappen zoals ze naar de winkelwagen gaan. */
export function personalisationState(fields, values) {
  const missing = (fields || []).filter((f) => f.required && !String(values[f.key] || '').trim()).map((f) => f.key);
  const props = Object.fromEntries((fields || []).map((f) => [f.key, String(values[f.key] || '').trim().slice(0, f.max_length)]).filter(([, v]) => v));
  return { missing, properties: Object.keys(props).length ? props : null };
}

export function PreorderNotice({ preorder, variant }) {
  if (!preorder) return null;
  const short = variant && variant.in_stock === false;
  if (preorder.mode === 'backorder' && !short) return null;
  return <div role="note" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: '8px 12px', fontSize: 14, marginBottom: 12 }}>{preorder.text}{preorder.note ? ` · ${preorder.note}` : ''}</div>;
}
