// Blog in de storefront: /blog als kaartenraster (uitgelicht artikel bovenaan, filter op trefwoord, "Meer artikelen")
// en de artikelpagina (/pagina/<slug> met kind "blog"): groot omslagbeeld, leesbare kolom (720px), datum, leestijd,
// auteur, trefwoorden, gekoppelde producten (productselectie van de CMS-pagina) en "Meer inspiratie" onderaan.
// De tekst is body_html van de server (veilige Markdown) via CmsHtml; de rest als tekst.

import React, { useEffect, useMemo, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { CmsHtml, PageProducts } from './CmsViews';
import { BlogCard, PostMeta } from './BlogCard';
import { safeImg } from './themeKit';
import { useBlogPosts, relatedPosts, longDate } from './storeData';

const SUB = 'var(--shop-muted, #6b7280)';
const LINE = 'var(--shop-border, #e5e7eb)';
const PAGE = 12;
const shopLang = () => { try { return window.localStorage.getItem('nimbi_language') || 'nl'; } catch { return 'nl'; } };
function PathLink({ to, root, go, children, style, className, ...rest }) {
  return <a href={`${root}${to}`} className={className} style={style} {...rest} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }}>{children}</a>;
}
/** Trefwoorden van alle artikelen, vaakst gebruikt eerst (hoogstens 12). */
export function tagCloud(posts) {
  const n = new Map();
  for (const p of posts || []) for (const t of p.tags || []) { const k = String(t).toLowerCase(); const e = n.get(k) || { tag: t, count: 0 }; e.count += 1; n.set(k, e); }
  return [...n.values()].sort((a, b) => b.count - a.count || String(a.tag).localeCompare(String(b.tag))).slice(0, 12).map((x) => x.tag);
}
const chip = (on) => ({ border: `1px solid ${on ? 'var(--shop-text, #111)' : LINE}`, background: on ? 'var(--shop-text, #111)' : 'var(--shop-bg, #fff)', color: on ? 'var(--shop-bg, #fff)' : 'var(--shop-text, #111)',
  padding: '7px 14px', fontSize: 13, cursor: 'pointer', borderRadius: 'var(--shop-radius, 0)', fontFamily: 'inherit' });

/** /blog: alle artikelen als kaarten. query: ?tag=… kiest een trefwoord. */
export function BlogIndex({ api, go, root, query }) {
  const [posts, ready] = useBlogPosts(api);
  const [tag, setTag] = useState(() => query?.get?.('tag') || '');
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { setTag(query?.get?.('tag') || ''); setShown(PAGE); }, [query]);
  useEffect(() => { document.title = tNL("Blog"); }, []);
  const tags = useMemo(() => tagCloud(posts), [posts]);
  const list = tag ? posts.filter((p) => (p.tags || []).some((t) => String(t).toLowerCase() === tag.toLowerCase())) : posts;
  const featured = !tag && list.length > 2 ? list[0] : null;
  const rest = featured ? list.slice(1) : list;
  const visible = rest.slice(0, shown);
  return (
    <div>
      <h1 className="shop-title" style={{ fontSize: 'clamp(26px, 3.4vw, 36px)', margin: '8px 0 6px' }}>{tNL("Blog")}</h1>
      <p style={{ color: SUB, margin: '0 0 20px', fontSize: 16 }}>{tNL("Tips en nieuws uit de winkel.")}</p>
      {tags.length > 0 && (
        <div role="group" aria-label={tNL("Filter op onderwerp")} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 24px' }}>
          <button type="button" aria-pressed={!tag} style={chip(!tag)} onClick={() => { setTag(''); setShown(PAGE); }}>{tNL("Alles")}</button>
          {tags.map((t) => <button key={t} type="button" aria-pressed={tag.toLowerCase() === String(t).toLowerCase()} style={chip(tag.toLowerCase() === String(t).toLowerCase())} onClick={() => { setTag(t); setShown(PAGE); }}>{t}</button>)}
        </div>
      )}
      {!ready && <div style={{ color: SUB }}>{tNL("Laden…")}</div>}
      {ready && !list.length && <div role="status" style={{ color: SUB }}>{tag ? tNL("Geen artikelen over dit onderwerp.") : tNL("Nog geen berichten.")}</div>}
      {featured && <div style={{ marginBottom: 36 }}><BlogCard post={featured} root={root} go={go} level={2} variant="wide" /></div>}
      {visible.length > 0 && (
        <div className="shop-blog-grid" style={{ '--tiles': 3 }}>
          {visible.map((p) => <BlogCard key={p.slug} post={p} root={root} go={go} level={2} />)}
        </div>
      )}
      {rest.length > shown && (
        <div style={{ textAlign: 'center', marginTop: 32 }}>
          <p style={{ color: SUB, fontSize: 13, margin: '0 0 10px' }} role="status">{tNLt`${visible.length} van ${rest.length} artikelen`}</p>
          <button type="button" className="shop-btn" onClick={() => setShown((n) => n + PAGE)}>{tNL("Meer artikelen")}</button>
        </div>
      )}
    </div>
  );
}

/** Eén blogartikel (CmsPageView geeft het door als kind "blog"). */
export function BlogArticle({ p, api, go, root, ProductGrid }) {
  const [posts] = useBlogPosts(api);
  const img = safeImg(p.image);
  const more = relatedPosts(posts, p, 3);
  const col = { maxWidth: 720, margin: '0 auto' };
  const date = longDate(p.published_at, shopLang());
  return (
    <article>
      <header style={{ ...col, textAlign: 'center', margin: '8px auto 24px' }}>
        <nav aria-label={tNL("Kruimelpad")} style={{ fontSize: 13, marginBottom: 14 }}>
          <PathLink className="shop-tap" to="/blog" root={root} go={go} style={{ color: SUB, textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '.08em', fontWeight: 600 }}>{tNL("Blog")}</PathLink>
          {p.tags?.[0] && <><span aria-hidden="true" style={{ color: SUB }}> / </span><PathLink className="shop-tap" to={`/blog?tag=${encodeURIComponent(p.tags[0])}`} root={root} go={go} style={{ color: SUB, textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '.08em', fontWeight: 600 }}>{p.tags[0]}</PathLink></>}
        </nav>
        <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.12, margin: '0 0 14px', fontFamily: 'var(--shop-font-heading)' }}>{p.title}</h1>
        <div style={{ color: SUB, fontSize: 14, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {date && <time dateTime={String(p.published_at)}>{date}</time>}
          {p.reading_minutes ? <><span aria-hidden="true">·</span><span>{tNLt`${p.reading_minutes} min lezen`}</span></> : null}
          {p.author ? <><span aria-hidden="true">·</span><span>{tNLt`Door ${p.author}`}</span></> : null}
        </div>
      </header>
      {img && (
        <figure style={{ margin: '0 0 32px' }}>
          <img src={img} alt={p.image_alt || ''} fetchpriority="high" style={{ width: '100%', maxHeight: 560, aspectRatio: '16 / 8', objectFit: 'cover', display: 'block' }} />
        </figure>
      )}
      <div style={col}>
        {p.excerpt && <p style={{ fontSize: 19, lineHeight: 1.6, margin: '0 0 22px', fontWeight: 600 }}>{p.excerpt}</p>}
        <CmsHtml html={p.body_html} root={root} go={go} style={{ fontSize: 17, lineHeight: 1.75 }} />
        {p.tags?.length > 0 && (
          <ul aria-label={tNL("Onderwerpen")} style={{ listStyle: 'none', padding: 0, margin: '28px 0 0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {p.tags.map((t) => <li key={t}><PathLink to={`/blog?tag=${encodeURIComponent(t)}`} root={root} go={go} style={{ ...chip(false), display: 'inline-block', textDecoration: 'none' }}>{t}</PathLink></li>)}
          </ul>
        )}
      </div>
      {p.has_products && (
        <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 40 }}>
          <PageProducts key={p.slug} api={api} pageSlug={p.slug} title={p.products_title || tNL("Shop de producten uit dit artikel")} go={go} ProductGrid={ProductGrid} sortable={false} />
        </div>
      )}
      {more.length > 0 && (
        <section aria-labelledby="blog-more" style={{ borderTop: `1px solid ${LINE}`, marginTop: 40, paddingTop: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 16 }}>
            <h2 id="blog-more" className="shop-title" style={{ fontSize: 22, margin: 0 }}>{tNL("Meer inspiratie")}</h2>
            <PathLink to="/blog" root={root} go={go} className="shop-link-arrow">{tNL("Alle artikelen")}</PathLink>
          </div>
          <div className="shop-blog-grid" style={{ '--tiles': 3 }}>
            {more.map((x) => <BlogCard key={x.slug} post={x} root={root} go={go} level={3} />)}
          </div>
        </section>
      )}
    </article>
  );
}

export { PostMeta };
