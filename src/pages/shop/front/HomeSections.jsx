// Homepage van de winkel uit secties die de winkelier zelf ordent (Winkelinrichting > Huisstijl en homepage):
// openingsbanner, beeldbanner, uitgelichte collectie/categorie, collectietegels, tekst met afbeelding, USP-balk,
// nieuwsbrief, productlijsten uit Widgets (geen eigen kopie: dezelfde instellingen en lijsten), tekstblok en
// de catalogus met filters. Alle tekst als tekst (React escapet); links via linkHref. SectionList: dezelfde
// secties op CMS-pagina's (landingspagina, deal, merkpagina; front/CmsViews.jsx).
// Warenhuisstijl (categorie- en merktegels, campagneblok, productrij, blogartikelen): front/StoreSections.jsx.

import React, { useContext, useEffect, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { WidgetRows } from '../ShopWidgets';
import { ThemeLink } from './ShopChrome';
import { EditDeel, useEditorStand } from './EditorBrug';
import { safeImg, linkHref } from './themeKit';
import { renderStoreSection } from './StoreSections';
import { renderProSection, ProUspBar, DarkNewsletter } from './ProSections';
import { groupHeroSections } from './proKit';
import { ProIcon } from './ProIcons';
import { stijl, useStijlen } from './stijlen'; // stijlen per branche, los geladen
import { ShopLook } from './proKit';
import { withSeasonUsp } from '../levering';
import Keuzehulp from './Keuzehulp';
import PromoTrack from '../growth/PromoTrack';
import { useShopMarketing, InterestChoice } from '../marketing/ShopMarketing';
import { shopSlug } from '../checkout/ui';
import { promoId, promoName } from '../growth/promoTracking';
import UgcGallery from './UgcGallery';

const wrap = { maxWidth: 'var(--shop-max, 1180px)', margin: '0 auto 36px', padding: '0 16px' };
const h2 = { fontSize: 24, margin: '0 0 16px', fontFamily: 'var(--shop-font-heading)' };
const T = 'shop-title'; // sectiekop: hoofdletters als het thema dat zegt (themeKit .shop-title)

/** Simpele opmaak zonder HTML: ## kop, - opsomming, **vet**, [tekst](https://… of /pad). */
function Inline({ text, root, go }) {
  const parts = []; const re = /(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https:\/\/[^\s)]+|\/[^\s)]*)\))/g; let last = 0; let m;
  const s = String(text || '');
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) parts.push(<b key={m.index}>{t.slice(2, -2)}</b>);
    else {
      const mm = t.match(/^\[([^\]]+)\]\((.+)\)$/);
      parts.push(<ThemeLink key={m.index} link={{ type: 'url', value: mm[2] }} root={root} go={go} style={{ color: 'var(--shop-accent, #b91c1c)' }}>{mm[1]}</ThemeLink>);
    }
    last = m.index + t.length;
  }
  if (last < s.length) parts.push(s.slice(last));
  return <>{parts}</>;
}
export function RichText({ text, root, go, align = 'left' }) {
  const blocks = String(text || '').split(/\n{2,}/);
  return (
    <div style={{ textAlign: align, lineHeight: 1.7 }}>
      {blocks.map((b, i) => {
        const t = b.trim();
        if (t.startsWith('### ')) return <h3 key={i} style={{ fontSize: 18 }}><Inline text={t.slice(4)} root={root} go={go} /></h3>;
        if (t.startsWith('## ')) return <h3 key={i} style={{ fontSize: 20 }}><Inline text={t.slice(3)} root={root} go={go} /></h3>;
        if (t.split('\n').every((l) => l.trim().startsWith('- '))) return <ul key={i} style={{ display: 'inline-block', textAlign: 'left' }}>{t.split('\n').map((l, k) => <li key={k}><Inline text={l.trim().slice(2)} root={root} go={go} /></li>)}</ul>;
        return <p key={i} style={{ whiteSpace: 'pre-line', margin: '0 0 12px' }}><Inline text={t} root={root} go={go} /></p>;
      })}
    </div>
  );
}

const HEIGHT = { small: 260, medium: 400, large: 560 };
function Hero({ s, root, go, first }) {
  const img = safeImg(s.image);
  const center = s.align !== 'left';
  return (
    <section style={{ position: 'relative', minHeight: HEIGHT[s.height] || 400, display: 'flex', alignItems: 'center', background: img ? '#111' : 'var(--shop-surface, #fafafa)', marginBottom: 36, overflow: 'hidden' }}>
      {img && <img src={img} alt={s.image_alt || ''} fetchpriority={first ? 'high' : undefined} loading={first ? 'eager' : 'lazy'} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
      {img && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${Math.max(0, Math.min(80, Number(s.overlay ?? 30))) / 100})` }} />}
      <div style={{ ...wrap, margin: '0 auto', position: 'relative', width: '100%', textAlign: center ? 'center' : 'left', color: img ? '#fff' : 'var(--shop-text, #111)', padding: '40px 16px' }}>
        {s.title && (first ? <h1 style={{ fontSize: 'clamp(28px, 5vw, 48px)', margin: '0 0 12px' }}>{s.title}</h1> : <h2 style={{ fontSize: 'clamp(26px, 4vw, 40px)', margin: '0 0 12px' }}>{s.title}</h2>)}
        {s.text && <p style={{ fontSize: 18, maxWidth: 640, margin: center ? '0 auto 20px' : '0 0 20px', lineHeight: 1.5 }}>{s.text}</p>}
        {s.button_label && linkHref(s.button_link) && <ThemeLink link={s.button_link} root={root} go={go} className="shop-btn">{s.button_label}</ThemeLink>}
      </div>
    </section>
  );
}
function ImageBanner({ s, root, go }) {
  const img = safeImg(s.image);
  const body = (
    <div style={{ position: 'relative' }}>
      {img && <img src={img} alt={s.image_alt || ''} loading="lazy" style={{ width: '100%', maxHeight: 420, objectFit: 'cover', display: 'block' }} />}
      {(s.title || s.text || s.button_label) && (
        <div style={{ padding: '16px 0' }}>
          {s.title && <h2 className={T} style={{ ...h2, marginBottom: 6 }}>{s.title}</h2>}
          {s.text && <p style={{ margin: '0 0 10px', color: 'var(--shop-muted, #4b5563)' }}>{s.text}</p>}
          {s.button_label && <span className="shop-btn">{s.button_label}</span>}
        </div>
      )}
    </div>
  );
  return <section style={wrap}>{linkHref(s.link) ? <ThemeLink link={s.link} root={root} go={go} style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}>{body}</ThemeLink> : body}</section>;
}
function ProductSection({ api, s, go, root, ProductGrid, source }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let alive = true;
    const url = source === 'collection' ? `/collections/${encodeURIComponent(s.collection)}?limit=${s.limit || 8}`
      : `/products?limit=${s.limit || 8}&categories=${encodeURIComponent(s.category)}`;
    api(url).then((x) => { if (alive) setD(x); }).catch(() => { if (alive) setD({ products: [] }); });
    return () => { alive = false; };
  }, [api, s.collection, s.category, s.limit, source]);
  if (!d || !d.products?.length) return null;
  const title = s.title || d.collection?.title || String(s.category || '').split('>').pop().trim();
  const more = source === 'collection' ? { type: 'collection', value: s.collection } : { type: 'category', value: s.category };
  return (
    <section style={wrap}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <h2 className={T} style={h2}>{title}</h2>
        {s.show_link !== false && <ThemeLink link={more} root={root} go={go} style={{ color: 'var(--shop-text, #111)', fontSize: 14 }}>{tNL("Bekijk alles")}</ThemeLink>}
      </div>
      <ProductGrid items={d.products.slice(0, s.limit || 8)} go={go} />
    </section>
  );
}
function CollectionsList({ api, s, go, root }) {
  const [cols, setCols] = useState([]);
  useEffect(() => { api('/collections').then(setCols).catch(() => setCols([])); }, [api]);
  const list = s.handles?.length ? s.handles.map((h) => cols.find((c) => c.handle === h)).filter(Boolean) : cols;
  if (!list.length) return null;
  return (
    <section style={wrap}>
      {s.title && <h2 className={T} style={h2}>{s.title}</h2>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
        {list.map((c) => (
          <ThemeLink key={c.handle} link={{ type: 'collection', value: c.handle }} root={root} go={go} style={{ color: 'var(--shop-text, #111)', textDecoration: 'none', border: '1px solid var(--shop-border, #e5e7eb)', display: 'block' }}>
            {safeImg(c.image) ? <img src={c.image} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} /> : <div style={{ aspectRatio: '4 / 3', background: 'var(--shop-surface, #fafafa)' }} />}
            <div style={{ padding: '10px 12px', fontWeight: 700 }}>{c.title}</div>
          </ThemeLink>
        ))}
      </div>
    </section>
  );
}
function TextImage({ s, root, go }) {
  const img = safeImg(s.image);
  return (
    <section style={{ ...wrap, display: 'flex', gap: 32, alignItems: 'center', flexWrap: 'wrap', flexDirection: s.image_position === 'right' ? 'row-reverse' : 'row' }}>
      {img && <img src={img} alt={s.image_alt || ''} loading="lazy" style={{ flex: '1 1 320px', maxWidth: '100%', minWidth: 0, objectFit: 'cover', maxHeight: 460 }} />}
      <div style={{ flex: '1 1 320px', minWidth: 0 }}>
        {s.title && <h2 className={T} style={h2}>{s.title}</h2>}
        {s.text && <RichText text={s.text} root={root} go={go} />}
        {s.button_label && linkHref(s.link) && <ThemeLink link={s.link} root={root} go={go} className="shop-btn">{s.button_label}</ThemeLink>}
      </div>
    </section>
  );
}
function UspBar({ s }) {
  const { info } = useContext(ShopLook) || {};
  return (
    <section aria-label={tNL("Voordelen")} style={{ background: 'var(--shop-surface, #fafafa)', borderTop: '1px solid var(--shop-border, #e5e7eb)', borderBottom: '1px solid var(--shop-border, #e5e7eb)', marginBottom: 36 }}>
      <ul style={{ ...wrap, margin: '0 auto', listStyle: 'none', display: 'flex', gap: 24, justifyContent: 'center', flexWrap: 'wrap', padding: '12px 16px' }}>
        {withSeasonUsp(s.items, info).map((it, i) => <li key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, fontWeight: 600 }}><ProIcon name={it.icon || 'check'} size={18} />{it.text}</li>)}
      </ul>
    </section>
  );
}
function Newsletter({ api, s, cfg }) {
  const [mail, setMail] = useState(''); const [consent, setConsent] = useState(false); const [msg, setMsg] = useState(null); const [err, setErr] = useState(false);
  const mk = useShopMarketing(api, shopSlug()); const [interests, setInterests] = useState([]); // voorkeuren (alleen als de winkel ze vraagt)
  if (!cfg?.newsletter) return null; // de sectie is de keuze; toestemmingstekst: Widgets > Nieuwsbrief (de pop-up staat daar los aan/uit)
  const submit = async (e) => {
    e.preventDefault(); setMsg(null); setErr(false);
    try { const d = await api('/newsletter', { method: 'POST', body: { email: mail, consent, source: 'homepage', ...(interests.length ? { interests } : {}) } }); setMsg(d.message); setMail(''); setConsent(false); }
    catch (x) { setErr(true); setMsg(x.message); }
  };
  return (
    <section style={{ ...wrap, textAlign: 'center', padding: '32px 16px', background: 'var(--shop-surface, #fafafa)', border: '1px solid var(--shop-border, #e5e7eb)' }}>
      <h2 className={T} style={{ ...h2, marginBottom: 8 }}>{s.title || tNL("Blijf op de hoogte")}</h2>
      {s.text && <p style={{ color: 'var(--shop-muted, #4b5563)', marginTop: 0 }}>{s.text}</p>}
      <form onSubmit={submit} style={{ maxWidth: 460, margin: '0 auto', textAlign: 'left' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <label style={{ flex: 1 }}><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{tNL("E-mailadres")}</span>
            <input type="email" required autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} placeholder={tNL("Je e-mailadres")}
              style={{ width: '100%', boxSizing: 'border-box', border: '1px solid var(--shop-border, #e5e7eb)', padding: '10px 12px', fontSize: 16, background: 'var(--shop-bg, #fff)', color: 'var(--shop-text, #111)' }} /></label>
          <button type="submit" className="shop-btn">{tNL("Aanmelden")}</button>
        </div>
        <InterestChoice cfg={mk} value={interests} onChange={setInterests} />
        <label style={{ display: 'flex', gap: 10, fontSize: 13, marginTop: 10, alignItems: 'center', minHeight: 44, cursor: 'pointer' }}><input type="checkbox" style={{ width: 20, height: 20, flexShrink: 0, margin: 0 }} checked={consent} onChange={(e) => setConsent(e.target.checked)} required />{cfg.newsletter.consent_text}</label>
        {msg && <p role={err ? 'alert' : 'status'} style={{ fontSize: 14, color: err ? '#991b1b' : 'inherit' }}>{msg}</p>}
      </form>
    </section>
  );
}
function SingleList({ api, s, go, ProductGrid }) {
  const [d, setD] = useState(null);
  useEffect(() => {
    let alive = true;
    api(`/widgets/list/${encodeURIComponent(s.list)}?limit=${s.limit || 8}${s.title ? `&title=${encodeURIComponent(s.title)}` : ''}`).then((x) => { if (alive) setD(x); }).catch(() => { if (alive) setD(null); });
    return () => { alive = false; };
  }, [api, s.list, s.limit, s.title]);
  if (!d?.products?.length) return null;
  return <section style={wrap}><h2 className={T} style={h2}>{s.title || d.title}</h2><ProductGrid items={d.products} go={go} /></section>;
}

/**
 * Een lijst secties (homepage, en ook landingspagina's, deals en merkpagina's uit Webshop > CMS: zelfde soorten en
 * instellingen). allowH1: mag een openingsbanner bovenaan de h1 zijn (niet op een CMS-pagina met een eigen titel).
 * renderCatalog: de catalogus met filters (uit ShopPage); zonder wordt een catalogus-sectie overgeslagen.
 */
export function SectionList({ sections, api, go, root, wcfg, ProductGrid, renderCatalog = null, allowH1 = true, beforeTail = null, scope = 'home' }) {
  const sgLook = useContext(ShopLook).theme?.layout?.header === 'speelgoed'; // stijl Speelgoed en baby: eigen vorm voor een deel van de secties
  // Spotlight met merk-/categorieblok erna → één rij (stijl High-end, proKit.groupHeroSections).
  const list = groupHeroSections((sections || []).filter((s) => s && s.enabled !== false));
  const klaar = useStijlen([sgLook && 'speelgoed'].filter(Boolean));
  const firstHero = list.findIndex((s) => s.type === 'hero');
  // beforeTail (bv. de knop "Alle producten"): vóór de nieuwsbrief(en) onderaan, anders helemaal aan het eind.
  let tailAt = list.length;
  while (tailAt > 0 && list[tailAt - 1].type === 'newsletter') tailAt -= 1;
  // Banner-meting (growth/promoTracking.js): elke sectie met een stabiele id; nieuwsbrief en catalogus niet.
  // In de visuele editor krijgt elke homepage-sectie een merkteken om op te klikken (EditorBrug.jsx); anders niets extra.
  const editor = useEditorStand().aan && scope === 'home';
  const renderOne = (sec, i) => {
    const el = gemeten(sec, i);
    // Een rij met blokken ernaast (sec.main) zet zijn merktekens zelf, per blok (ProHeroRow).
    return editor && !sec.main ? <EditDeel key={sec.id || `${sec.type}-${i}`} id={sec.id}>{el}</EditDeel> : el;
  };
  const gemeten = (sec, i) => {
    const el = renderSection(sec, i);
    if (!el || sec.type === 'newsletter' || sec.type === 'catalog') return el;
    return <PromoTrack key={sec.id || `${sec.type}-${i}`} id={promoId(scope, sec, i)} name={promoName(sec)}>{el}</PromoTrack>;
  };
  const renderSection = (sec, i) => {
        const s = sec.settings || {};
        const k = sec.id || `${sec.type}-${i}`;
        const sg = sgLook ? stijl('speelgoed').renderSpeelgoedSection(sec, i, { api, root, go, first: allowH1 && i === firstHero && i === 0, prev: list[i - 1]?.type, prevImage: !!safeImg(list[i - 1]?.settings?.image), finder: scope === 'home' && i === firstHero, prevFinder: scope === 'home' && i - 1 === firstHero, sections: list }) : undefined;
        if (sg !== undefined) return sg;
        const own = undefined;
        if (own !== undefined) return own;
        switch (sec.type) {
          case 'hero': return <Hero key={k} s={s} root={root} go={go} first={allowH1 && i === firstHero && i === 0} />;
          case 'image_banner': return safeImg(s.image) ? <ImageBanner key={k} s={s} root={root} go={go} /> : null;
          case 'featured_collection': return s.collection ? <ProductSection key={k} api={api} s={s} go={go} root={root} ProductGrid={ProductGrid} source="collection" /> : null;
          case 'featured_category': return s.category ? <ProductSection key={k} api={api} s={s} go={go} root={root} ProductGrid={ProductGrid} source="category" /> : null;
          case 'collections_list': return <CollectionsList key={k} api={api} s={s} go={go} root={root} />;
          case 'text_image': return <TextImage key={k} s={s} root={root} go={go} />;
          case 'usp_bar': return s.items?.length ? (s.style === 'pro' ? <ProUspBar key={k} s={s} /> : <UspBar key={k} s={s} />) : null;
          case 'newsletter': return s.style === 'dark' ? <DarkNewsletter key={k} api={api} s={s} cfg={wcfg} /> : <Newsletter key={k} api={api} s={s} cfg={wcfg} />;
          case '__pro_hero': case 'spotlight': case 'brand_feature': case 'category_finder': case 'faq':
            return renderProSection(sec, i, { api, root, go });
          case 'widgets': return s.source === 'list' && s.list
            ? <SingleList key={k} api={api} s={s} go={go} ProductGrid={ProductGrid} />
            : <section key={k} style={wrap}>{s.title && <h2 className={T} style={h2}>{s.title}</h2>}<WidgetRows api={api} page="home" go={go} /></section>;
          case 'rich_text': return <section key={k} style={{ ...wrap, maxWidth: 760 }}>{s.title && <h2 className={T} style={{ ...h2, textAlign: s.align || 'left' }}>{s.title}</h2>}<RichText text={s.text} root={root} go={go} align={s.align} /></section>;
          case 'category_tiles': case 'brand_tiles': case 'promo_banner': case 'product_carousel': case 'blog_posts':
            return renderStoreSection(sec, i, { api, root, go, ProductGrid, first: allowH1 && i === 0 && sec.type === 'promo_banner' && !list.some((x) => x.type === 'hero') });
          case 'keuzehulp': return <Keuzehulp key={k} s={s} api={api} go={go} />;
          case 'ugc_gallery': return <UgcGallery key={k} api={api} go={go} root={root} placement="gallery" title={s.title || null} text={s.text || null} limit={s.limit || null} layout={s.layout} />;
          case 'catalog': return renderCatalog ? <section key={k} style={wrap}>{s.title && <h2 className={T} style={h2}>{s.title}</h2>}{renderCatalog({ embedded: list.length > 1 })}</section> : null;
          default: return null;
        }
  };
  if (!klaar) return null;
  return (
    <>
      {list.map((sec, i) => (beforeTail && i === tailAt
        ? <React.Fragment key={`tail-${sec.id || i}`}>{beforeTail}{renderOne(sec, i)}</React.Fragment>
        : renderOne(sec, i)))}
      {beforeTail && tailAt === list.length && beforeTail}
    </>
  );
}

/**
 * Alle secties van de homepage. renderCatalog: de catalogus met filters (uit ShopPage); ProductGrid: de productkaarten.
 * wcfg: widgetinstellingen (nieuwsbrief aan/uit en toestemmingstekst).
 */
export default function HomeSections({ sections, api, go, root, wcfg, ProductGrid, renderCatalog, title = null }) {
  const list = (sections || []).filter((s) => s && s.enabled !== false);
  // Eén h1 per pagina: de eerste openingsbanner of het eerste campagneblok met een titel, anders (onzichtbaar) de winkelnaam.
  const top = list[0];
  const hasH1 = !!top?.settings?.title && (top.type === 'hero' || (top.type === 'promo_banner' && !list.some((x) => x.type === 'hero')));
  return (
    <div>
      {!hasH1 && title && <h1 className="shop-sr-only">{title}</h1>}
      <SectionList sections={list} api={api} go={go} root={root} wcfg={wcfg} ProductGrid={ProductGrid} renderCatalog={renderCatalog}
        beforeTail={!list.some((s) => s.type === 'catalog') && (
          <div key="alle-producten" className="shop-home-all" style={{ textAlign: 'center', margin: '8px 0 40px' }}><ThemeLink link={{ type: 'all' }} root={root} go={go} className="shop-btn">{tNL("Alle producten")}</ThemeLink></div>
        )} />
      {list.length === 0 && <p style={{ ...wrap, color: 'var(--shop-muted, #4b5563)' }}>{tNL('Welkom')}</p>}
    </div>
  );
}
