// Klantfoto's en social in de winkel (Webshop > Marketplace > Klantfoto's en social): een galerij met foto's van
// klanten en berichten van Instagram/TikTok, met de getagde producten erop (hotspots).
// Privacy: standaard alleen de foto van de winkel zelf (eigen opslag) en een gewone link naar het bericht. Het bericht
// zelf (iframe van de dienst) alleen als de winkel dat aanzette én de bezoeker marketingcookies toestond
// (checkout/consent.js); nooit een script van de dienst. Foto's laden lui, er speelt niets vanzelf af.
// Gegevens: GET /api/store/<slug>/ugc?placement=gallery|product&ref=&limit=.

import React, { useContext, useEffect, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ShopLook } from './proKit';
import { productPath } from '../productPath';
import { getConsent, onConsentChange, openCookieSettings } from '../checkout/consent';
import { embedState, hotspotPos, postLink, NETWORK_LABEL } from './ugcGate';
import { useDialog } from '../legal/a11y';

const MUTED = 'var(--shop-muted, #4b5563)';
const LINE = 'var(--shop-line, #e5e7eb)';
const wrapStyle = { maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto 36px', padding: '0 16px' };
const h2Style = { fontSize: 24, margin: '0 0 6px', fontFamily: 'var(--shop-font-heading)' };

function useConsent() {
  const [c, setC] = useState(() => getConsent());
  useEffect(() => onConsentChange(() => setC(getConsent())), []);
  return c;
}

function Dot({ h, i, onOpen }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(h); }} aria-label={tNLt`Product ${i + 1}: ${h.product.title}`}
      style={{ position: 'absolute', ...hotspotPos(h), transform: 'translate(-50%, -50%)', width: 26, height: 26, borderRadius: '50%', border: '2px solid #fff',
        background: 'rgba(17,24,39,.72)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', padding: 0, boxShadow: '0 1px 4px rgba(0,0,0,.35)' }}>
      {i + 1}
    </button>
  );
}

function ProductRow({ h, root, go, onPick }) {
  const { money } = useContext(ShopLook);
  const p = h.product;
  const href = `${root}${productPath({ ref: h.ref, slug: p.slug })}`;
  return (
    <a href={href} onClick={(e) => { if (go) { e.preventDefault(); onPick?.(); go(productPath({ ref: h.ref, slug: p.slug })); } }}
      style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'inherit', textDecoration: 'none', padding: '8px 0', borderTop: `1px solid ${LINE}` }}>
      {p.image && <img src={p.image} alt="" loading="lazy" style={{ width: 48, height: 60, objectFit: 'cover', flex: 'none' }} />}
      <span style={{ minWidth: 0 }}>
        {p.brand && <span style={{ display: 'block', fontSize: 12, color: MUTED }}>{p.brand}</span>}
        <span style={{ display: 'block', fontSize: 14 }}>{p.title}</span>
        {p.price != null && <span style={{ fontSize: 14, fontWeight: 600 }}>{money(p.price)}</span>}
        {!p.in_stock && <span style={{ fontSize: 12, color: MUTED, marginLeft: 8 }}>{tNL("Uitverkocht")}</span>}
      </span>
    </a>
  );
}

/** Groot bekijken: de foto met stippen, of (met toestemming) het bericht zelf; daarnaast de producten. */
function PostDialog({ post, embeds, root, go, onClose }) {
  const consent = useConsent();
  const state = embedState(post, { embeds, consent });
  const link = postLink(post);
  const closeRef = useRef(null);
  const [active, setActive] = useState(null);
  // Focus op Sluiten, Tab blijft in het venster, Escape sluit en de focus gaat terug naar de foto (WCAG 2.4.3).
  const dialogRef = useDialog(true, onClose);
  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={post.alt || tNL("Klantfoto")} onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--shop-bg, #fff)', color: 'var(--shop-ink, #111827)', maxWidth: 980, width: '100%', maxHeight: '92vh', overflow: 'auto',
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 0, position: 'relative' }}>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={tNL("Sluiten")}
          style={{ position: 'absolute', top: 8, right: 8, zIndex: 2, width: 32, height: 32, borderRadius: '50%', border: 0, background: 'rgba(255,255,255,.9)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
        <div style={{ position: 'relative', background: '#f3f4f6', minHeight: 260 }}>
          {state === 'embed' ? (
            <iframe src={post.embed_url} title={tNLt`Bericht op ${NETWORK_LABEL[post.network] || tNL("social media")}`} loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerPolicy="strict-origin-when-cross-origin"
              style={{ width: '100%', height: '70vh', minHeight: 480, border: 0, display: 'block' }} />
          ) : (
            <div style={{ position: 'relative' }}>
              <img src={post.image} alt={post.alt || ''} style={{ width: '100%', display: 'block' }} />
              {post.hotspots.map((h, i) => <Dot key={`${h.ref}-${i}`} h={h} i={i} onOpen={() => setActive(i)} />)}
            </div>
          )}
        </div>
        <div style={{ padding: 20 }}>
          {post.author && <div style={{ fontWeight: 600 }}>{post.author}</div>}
          {post.caption && <p style={{ fontSize: 14, margin: '6px 0 12px', whiteSpace: 'pre-line' }}>{post.caption}</p>}
          {post.hotspots.length > 0 && <div style={{ fontSize: 13, color: MUTED, margin: '12px 0 4px' }}>{tNL("Producten op deze foto")}</div>}
          {post.hotspots.map((h, i) => (
            <div key={`${h.ref}-${i}`} style={{ outline: active === i ? '2px solid currentColor' : 'none', outlineOffset: 2 }}>
              <ProductRow h={h} root={root} go={go} onPick={onClose} />
            </div>
          ))}
          {state === 'ask' && (
            <p style={{ fontSize: 13, color: MUTED, marginTop: 16 }}>
              {tNLt`Wil je het bericht zelf op ${NETWORK_LABEL[post.network] || tNL("social media")} zien? Dat kan als je marketingcookies toestaat.`}{' '}
              <button type="button" onClick={openCookieSettings} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }}>{tNL("Cookie-instellingen")}</button>
            </p>
          )}
          {link && <p style={{ marginTop: 12 }}><a href={link} target="_blank" rel="noopener noreferrer nofollow" style={{ fontSize: 14, color: 'inherit' }}>{tNLt`Bekijk op ${NETWORK_LABEL[post.network]}`}</a></p>}
          {post.from_review && <p style={{ fontSize: 12, color: MUTED, marginTop: 12 }}>{tNL("Foto uit een review, gedeeld met toestemming van de klant.")}</p>}
        </div>
      </div>
    </div>
  );
}

/**
 * Galerij. placement 'product' (refId: foto's met dit product erop) of 'gallery' (home, CMS-sectie).
 * title/text/limit/layout: van de CMS-sectie; zonder komt de titel uit de instellingen van de winkel.
 * Niets te tonen (uit, geen foto's): niets.
 */
export default function UgcGallery({ api, go, root = '', placement = 'gallery', refId = null, title = null, text = null, limit = null, layout = 'grid', style = null }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    let live = true;
    const q = new URLSearchParams({ placement });
    if (refId) q.set('ref', refId);
    if (limit) q.set('limit', String(limit));
    api(`/ugc?${q}`).then((d) => { if (live) setData(d); }).catch(() => { if (live) setData(null); });
    return () => { live = false; };
  }, [api, placement, refId, limit]);
  const posts = Array.isArray(data?.posts) ? data.posts : [];
  if (!posts.length) return null;
  const heading = title || data.title || tNL("Zo dragen klanten het");
  const row = layout === 'row';
  return (
    <section style={{ ...wrapStyle, ...(placement === 'product' ? { padding: 0, margin: '40px 0 0' } : null), ...style }} aria-label={heading}>
      <h2 className="shop-title" style={h2Style}>{heading}</h2>
      {text && <p style={{ color: MUTED, margin: '0 0 14px' }}>{text}</p>}
      <div style={row
        ? { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(180px, 24%)', gap: 10, overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: 6 }
        : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
        {posts.map((p) => (
          <button key={p.id} type="button" onClick={() => setOpen(p)} aria-label={p.alt ? tNLt`Bekijk foto: ${p.alt}` : tNL("Bekijk foto")}
            style={{ position: 'relative', padding: 0, border: 0, background: '#f3f4f6', cursor: 'pointer', aspectRatio: '4 / 5', overflow: 'hidden', scrollSnapAlign: 'start' }}>
            <img src={p.image} alt="" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            {(p.network || p.hotspots.length > 0) && (
              <span style={{ position: 'absolute', left: 8, bottom: 8, background: 'rgba(17,24,39,.72)', color: '#fff', fontSize: 11, padding: '3px 7px', borderRadius: 3 }}>
                {p.network ? NETWORK_LABEL[p.network] : p.hotspots.length === 1 ? tNL("1 product") : tNLt`${p.hotspots.length} producten`}
              </span>
            )}
          </button>
        ))}
      </div>
      {open && <PostDialog post={open} embeds={!!data.embeds} root={root} go={go} onClose={() => setOpen(null)} />}
    </section>
  );
}
