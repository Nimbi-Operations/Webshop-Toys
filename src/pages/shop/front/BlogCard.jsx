// Kaart van een blogartikel (homepage-sectie "Blogartikelen", /blog en "Meer inspiratie" onder een artikel):
// omslag, trefwoord, datum, leestijd, titel, korte intro en "Lees meer". De hele kaart is één link; de omslag is
// decoratief (de titel zegt waar de link heen gaat). Losse module zonder CmsViews, zodat de homepage-secties hem
// kunnen gebruiken zonder kringverwijzing.

import React from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { safeImg } from './themeKit';
import { longDate } from './storeData';

const SUB = 'var(--shop-muted, #6b7280)';
const shopLang = () => { try { return window.localStorage.getItem('nimbi_language') || 'nl'; } catch { return 'nl'; } };
/** Pad van een artikel in de winkel. */
export const postPath = (p) => (typeof p?.url === 'string' && /^\/pagina\/[^/\s]+$/.test(p.url) ? p.url : `/pagina/${encodeURIComponent(p?.slug || '')}`);

export function PostMeta({ post, withTag = true, style }) {
  const parts = [];
  const tag = withTag && post.tags?.[0];
  const date = longDate(post.published_at, shopLang());
  if (date) parts.push(<time key="d" dateTime={String(post.published_at)}>{date}</time>);
  if (post.reading_minutes) parts.push(<span key="r">{tNLt`${post.reading_minutes} min lezen`}</span>);
  return (
    <div style={{ fontSize: 12, color: SUB, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', ...style }}>
      {tag && <span style={{ textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700, color: 'var(--shop-text, #111)' }}>{tag}</span>}
      {parts.map((x, i) => <React.Fragment key={i}>{(i > 0 || tag) && <span aria-hidden="true">·</span>}{x}</React.Fragment>)}
    </div>
  );
}

/** variant: 'card' (beeld boven) of 'wide' (uitgelicht: beeld links, tekst rechts). level: kopniveau van de titel. */
export function BlogCard({ post, root, go, level = 3, variant = 'card' }) {
  const H = `h${Math.min(6, Math.max(2, level))}`;
  const img = safeImg(post.image);
  const to = postPath(post);
  const wide = variant === 'wide';
  return (
    <a href={`${root}${to}`} className="shop-tile" data-blog-card={post.slug}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }}
      style={wide ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, alignItems: 'center' } : { display: 'flex', flexDirection: 'column' }}>
      <div style={{ overflow: 'hidden', background: 'var(--shop-surface, #fafafa)', aspectRatio: wide ? '16 / 10' : '4 / 3' }}>
        {img && <img className="shop-tile-img" src={img} alt="" loading="lazy" style={{ width: '100%', height: '100%' }} />}
      </div>
      <div style={{ padding: wide ? 0 : '12px 0 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <PostMeta post={post} />
        <H className="shop-tile-label" style={{ fontSize: wide ? 'clamp(22px, 3vw, 30px)' : 18, lineHeight: 1.25, margin: 0, fontFamily: 'var(--shop-font-heading)' }}>{post.title}</H>
        {post.excerpt && <p style={{ margin: 0, color: SUB, fontSize: wide ? 16 : 14, lineHeight: 1.55, display: '-webkit-box', WebkitLineClamp: wide ? 4 : 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{post.excerpt}</p>}
        <span aria-hidden="true" style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', marginTop: 2 }}>{tNL("Lees meer")} →</span>
      </div>
    </a>
  );
}

export default BlogCard;
