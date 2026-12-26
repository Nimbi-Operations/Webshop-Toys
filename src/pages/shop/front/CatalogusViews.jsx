// Catalogus in de winkel: merkenoverzicht A-Z (/merken), sale-pagina per merk (/merk/<merk>/sale[/<categorie>]),
// aanmeldpagina voor winkeliers (eigen pad, standaard /verkopen) en de balk boven de resultaten van de keuzehulp.
// Gegevens via Storefront GraphQL (catalogusKit.gql); kop en canonical komen server-side (catalogus/seo.js).
import React, { useEffect, useMemo, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { useShopHead } from './ShopChrome';
import { rewriteInternalLinks } from './themeKit';
import { gql, keuzehulpOrigin } from './catalogusKit';

const INK = 'var(--shop-text, #111)'; const SUB = 'var(--shop-muted, #6b7280)'; const LINE = 'var(--shop-border, #e5e7eb)'; const BG = 'var(--shop-surface, #fafafa)';
const btn = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const ghostBtn = { background: 'none', border: `1px solid ${LINE}`, color: INK, borderRadius: 'var(--shop-radius, 0)', padding: '8px 14px', fontSize: 14, cursor: 'pointer' };
const input = { width: '100%', boxSizing: 'border-box', border: `1px solid ${LINE}`, padding: '10px 12px', fontSize: 16, background: 'var(--shop-bg, #fff)', color: INK };
const h1 = { fontSize: 28, margin: '0 0 12px', fontFamily: 'var(--shop-font-heading)' };
const errBox = { background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', padding: '10px 12px', margin: '12px 0', fontSize: 14 };

function PathLink({ to, root, go, children, style, className }) {
  return <a href={`${root}${to}`} className={className} style={{ color: INK, ...style }} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(to); }}>{children}</a>;
}
const NotFound = ({ root, go }) => (
  <div><h1 style={h1}>{tNL("Pagina niet gevonden")}</h1><PathLink to="/merken" root={root} go={go}>{tNL("Alle merken")}</PathLink></div>
);

/** Welke catalogus-pagina's de winkel heeft (voor footer en routes). undefined = nog laden, null = onbekend. */
export function useCatalogus(api) {
  const [info, setInfo] = useState(undefined);
  useEffect(() => {
    let alive = true;
    gql(api, '{ catalogus { brands brandsInFooter sale sell sellPath sellTitle sellInFooter } }')
      .then((d) => { if (alive) setInfo(d.catalogus || null); }).catch(() => { if (alive) setInfo(null); });
    return () => { alive = false; };
  }, [api]);
  return info;
}

// ── Merkenoverzicht ──────────────────────────────────────────────────────────
const BRANDS_Q = `{ brandIndex { total showCounts letters { letter count } groups { letter brands { name count saleUrl url } } popular { name count url } } }`;
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
const anchor = (letter) => `merken-${letter === '0-9' ? 'cijfers' : letter.toLowerCase()}`;

export function BrandIndex({ api, go, root }) {
  const [data, setData] = useState(undefined);
  const [q, setQ] = useState('');
  useShopHead('/merken', { title: tNL("Alle merken") });
  useEffect(() => {
    let alive = true;
    gql(api, BRANDS_Q).then((d) => { if (alive) setData(d.brandIndex || null); }).catch(() => { if (alive) setData(null); });
    return () => { alive = false; };
  }, [api]);
  const groups = useMemo(() => {
    if (!data) return [];
    const n = norm(q.trim());
    return n ? data.groups.map((g) => ({ ...g, brands: g.brands.filter((b) => norm(b.name).includes(n)) })).filter((g) => g.brands.length) : data.groups;
  }, [data, q]);
  if (data === undefined) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  if (!data) return <NotFound root={root} go={go} />;
  const count = (n) => (data.showCounts ? <span style={{ color: SUB, fontSize: 13 }}> {n}</span> : null);
  const jump = (letter) => { const el = document.getElementById(anchor(letter)); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  return (
    <div>
      <h1 style={h1}>{tNL("Alle merken")}</h1>
      <nav aria-label={tNL("Merken op beginletter")} style={{ display: 'flex', flexWrap: 'wrap', gap: 4, margin: '0 0 16px' }}>
        {data.letters.map((l) => (
          <button key={l.letter} type="button" disabled={!l.count || !!q} onClick={() => jump(l.letter)} aria-label={tNLt`Merken met ${l.letter}`}
            style={{ minWidth: 34, height: 34, border: `1px solid ${LINE}`, background: 'var(--shop-bg, #fff)', color: l.count ? INK : SUB, opacity: l.count ? 1 : 0.45, cursor: l.count ? 'pointer' : 'default', fontWeight: 600 }}>
            {l.letter}</button>
        ))}
      </nav>
      <label style={{ display: 'block', maxWidth: 420, marginBottom: 24 }}>
        <span style={{ display: 'block', fontSize: 14, marginBottom: 4 }}>{tNL("Zoek een merk")}</span>
        <input type="search" style={input} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      </label>
      {!q && data.popular.length > 0 && (
        <section aria-labelledby="merken-populair" style={{ marginBottom: 28 }}>
          <h2 id="merken-populair" style={{ fontSize: 20, margin: '0 0 10px' }}>{tNL("Populaire merken")}</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {data.popular.map((b) => <PathLink key={b.name} to={b.url} root={root} go={go} style={{ border: `1px solid ${LINE}`, background: BG, padding: '8px 12px', textDecoration: 'none' }}>{b.name}{count(b.count)}</PathLink>)}
          </div>
        </section>
      )}
      {q && !groups.length && <p style={{ color: SUB }}>{tNL("Geen merk gevonden.")}</p>}
      {groups.map((g) => (
        <section key={g.letter} id={anchor(g.letter)} aria-labelledby={`${anchor(g.letter)}-kop`} style={{ marginBottom: 24, scrollMarginTop: 80 }}>
          <h2 id={`${anchor(g.letter)}-kop`} style={{ fontSize: 22, margin: '0 0 8px', borderBottom: `1px solid ${LINE}`, paddingBottom: 4 }}>{g.letter}</h2>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, columns: '220px', columnGap: 24 }}>
            {g.brands.map((b) => (
              <li key={b.name} style={{ breakInside: 'avoid', padding: '4px 0' }}>
                <PathLink to={b.url} root={root} go={go} style={{ textDecoration: 'none' }}>{b.name}</PathLink>{count(b.count)}
                {b.saleUrl && <> <PathLink to={b.saleUrl} root={root} go={go} style={{ fontSize: 12, color: 'var(--shop-sale, #b91c1c)', fontWeight: 600 }}>{tNL("Sale")}</PathLink></>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ── Sale per merk ────────────────────────────────────────────────────────────
const SALE_Q = `query($brand: String!, $category: String, $offset: Int) { brandSale(brand: $brand, category: $category, first: 24, offset: $offset) {
  brand brandUrl saleUrl path h1 intro title indexable totalCount offset category { label } categories { label url count }
  nodes { ref path title brand image price listPrice salePct inStock } } }`;
const cardOf = (p) => ({ ...p, slug: (String(p.path || '').match(/^\/p\/([a-z0-9-]+)--/) || [])[1] || '', list_price: p.listPrice, sale_pct: p.salePct, in_stock: p.inStock });

export function BrandSalePage({ api, go, root, segment, category = null, ProductGrid }) {
  const [data, setData] = useState(undefined);
  const [items, setItems] = useState([]);
  const [offset, setOffset] = useState(0);
  const path = `/merk/${segment}/sale${category ? `/${category}` : ''}`;
  useShopHead(path, { title: data?.title || null, noindex: !!data && !data.indexable });
  useEffect(() => { setOffset(0); setItems([]); setData(undefined); }, [segment, category]);
  useEffect(() => {
    let alive = true;
    gql(api, SALE_Q, { brand: segment, category, offset }).then((d) => {
      if (!alive) return;
      const s = d.brandSale || null;
      setData(s);
      if (s) setItems((x) => (offset ? [...x, ...s.nodes.map(cardOf)] : s.nodes.map(cardOf)));
    }).catch(() => { if (alive) setData(null); });
    return () => { alive = false; };
  }, [api, segment, category, offset]);
  if (data === undefined && !items.length) return <div style={{ color: SUB, minHeight: '100vh' }}>{tNL("Laden…")}</div>;
  if (!data) return <NotFound root={root} go={go} />;
  return (
    <div>
      <nav aria-label={tNL("Kruimelpad")} style={{ fontSize: 13, color: SUB, marginBottom: 10, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <PathLink className="shop-tap" to="/merken" root={root} go={go} style={{ color: SUB }}>{tNL("Merken")}</PathLink><span aria-hidden="true">/</span>
        <PathLink className="shop-tap" to={data.brandUrl} root={root} go={go} style={{ color: SUB }}>{data.brand}</PathLink><span aria-hidden="true">/</span>
        {data.category ? <><PathLink className="shop-tap" to={data.saleUrl} root={root} go={go} style={{ color: SUB }}>{tNL("Sale")}</PathLink><span aria-hidden="true">/</span><span>{data.category.label}</span></> : <span>{tNL("Sale")}</span>}
      </nav>
      <h1 style={h1}>{data.h1}</h1>
      {data.intro && <p style={{ color: SUB, maxWidth: 760, margin: '0 0 16px' }}>{data.intro}</p>}
      {data.categories.length > 0 && (
        <nav aria-label={tNL("Sale per categorie")} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {data.categories.map((c) => <PathLink key={c.url} className="shop-tap" to={c.url} root={root} go={go} style={{ border: `1px solid ${LINE}`, padding: '6px 12px', fontSize: 14, textDecoration: 'none' }}>{c.label} <span style={{ color: SUB }}>{c.count}</span></PathLink>)}
        </nav>
      )}
      {!items.length && <p style={{ color: SUB }}>{tNL("Er zijn op dit moment geen artikelen van dit merk in de aanbieding.")}</p>}
      {items.length > 0 && <ProductGrid items={items} go={go} />}
      {items.length < data.totalCount && (
        <div style={{ textAlign: 'center', marginTop: 24 }}><button type="button" style={{ ...ghostBtn, minHeight: 44 }} onClick={() => setOffset(items.length)}>{tNL("Meer laden")}</button></div>
      )}
      <p style={{ marginTop: 28 }}><PathLink to={data.brandUrl} root={root} go={go}>{tNLt`Alles van ${data.brand}`}</PathLink></p>
    </div>
  );
}

// ── Aanmelden als winkelier ──────────────────────────────────────────────────
const SELL_Q = '{ sellPage { path title introHtml termsUrl form } }';
const APPLY_M = `mutation($input: MerchantApplicationInput!) { merchantApply(input: $input) { ok message userErrors { code message field } } }`;
const FIELDS = [
  ['companyName', 'company_name', () => tNL("Bedrijfsnaam"), { required: true, autoComplete: 'organization' }],
  ['kvk', 'kvk', () => tNL("KvK-nummer"), { inputMode: 'numeric' }],
  ['vatNumber', 'vat_number', () => tNL("Btw-nummer"), {}],
  ['contactName', 'contact_name', () => tNL("Contactpersoon"), { required: true, autoComplete: 'name' }],
  ['email', 'email', () => tNL("E-mailadres"), { required: true, type: 'email', autoComplete: 'email' }],
  ['phone', 'phone', () => tNL("Telefoon"), { type: 'tel', autoComplete: 'tel' }],
  ['website', 'website', () => tNL("Website"), { type: 'url', placeholder: 'https://' }],
  ['articleCount', 'article_count', () => tNL("Aantal artikelen"), { inputMode: 'numeric' }],
  ['feedUrl', 'feed_url', () => tNL("Productfeed, optioneel"), { type: 'url', placeholder: 'https://' }],
];

export function SellPage({ api, go, root, path }) {
  const [page, setPage] = useState(undefined);
  const [form, setForm] = useState({ categories: '', message: '', acceptTerms: false, fax: '' });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  useShopHead(path, { title: page?.title || null });
  useEffect(() => {
    let alive = true;
    gql(api, SELL_Q).then((d) => { if (alive) setPage(d.sellPage || null); }).catch(() => { if (alive) setPage(null); });
    return () => { alive = false; };
  }, [api]);
  if (page === undefined) return <div style={{ color: SUB }}>{tNL("Laden…")}</div>;
  if (!page) return <div><h1 style={h1}>{tNL("Pagina niet gevonden")}</h1></div>;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({}); setMsg(null);
    const count = String(form.articleCount || '').replace(/[.\s]/g, '');
    const input2 = { ...form, articleCount: count ? Number(count) : null, form: page.form };
    for (const k of Object.keys(input2)) if (input2[k] === '') input2[k] = k === 'fax' ? '' : null;
    try {
      const d = await gql(api, APPLY_M, { input: { ...input2, companyName: input2.companyName || '', contactName: input2.contactName || '', email: input2.email || '' } });
      const r = d.merchantApply;
      if (r?.userErrors?.length) {
        const byField = {};
        for (const x of r.userErrors) if (x.field) byField[x.field] = x.message;
        setErrors(byField);
        setMsg(r.userErrors.find((x) => !x.field)?.message || (Object.keys(byField).length ? tNL("Controleer de gemarkeerde velden.") : null));
      } else setDone(r?.message || tNL("We hebben je aanmelding ontvangen. Je krijgt een bevestiging per e-mail."));
    } catch (err) { setMsg(err.message || tNL("Versturen lukte niet. Probeer het later opnieuw.")); }
    setBusy(false);
  };
  const label = { display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 4 };
  const fieldErr = (k) => (errors[k] ? <div id={`sell-${k}-fout`} style={{ color: '#991b1b', fontSize: 13, marginTop: 4 }}>{errors[k]}</div> : null);
  return (
    <div style={{ maxWidth: 760 }}>
      <h1 style={h1}>{page.title}</h1>
      {page.introHtml && <div className="shop-cms-body" style={{ lineHeight: 1.6, marginBottom: 20 }} dangerouslySetInnerHTML={{ __html: rewriteInternalLinks(page.introHtml, root) }} />}
      {done ? <div role="status" style={{ border: `1px solid ${LINE}`, background: BG, padding: 16 }}>{done}</div> : (
        <form onSubmit={submit} noValidate style={{ border: `1px solid ${LINE}`, padding: 20 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 14px' }}>{tNL("Meld je bedrijf aan")}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
            {FIELDS.map(([k, field, lab, o]) => (
              <div key={k}>
                <label htmlFor={`sell-${k}`} style={label}>{lab()}{o.required ? ' *' : ''}</label>
                <input id={`sell-${k}`} style={{ ...input, ...(errors[field] ? { border: '1px solid #b91c1c' } : {}) }} value={form[k] || ''} onChange={set(k)} type={o.type || 'text'}
                  inputMode={o.inputMode} autoComplete={o.autoComplete} placeholder={o.placeholder} required={!!o.required}
                  aria-invalid={errors[field] ? 'true' : undefined} aria-describedby={errors[field] ? `sell-${field}-fout` : undefined} />
                {fieldErr(field)}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14 }}>
            <label htmlFor="sell-categories" style={label}>{tNL("Categorieën en merken die je verkoopt")}</label>
            <textarea id="sell-categories" style={{ ...input, minHeight: 70 }} value={form.categories} onChange={set('categories')} />
          </div>
          <div style={{ marginTop: 14 }}>
            <label htmlFor="sell-message" style={label}>{tNL("Toelichting")}</label>
            <textarea id="sell-message" style={{ ...input, minHeight: 90 }} value={form.message} onChange={set('message')} />
          </div>
          {/* Honeypot: mensen zien dit veld niet, eenvoudige bots vullen het in. */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="sell-fax">Fax</label><input id="sell-fax" tabIndex={-1} autoComplete="off" value={form.fax} onChange={set('fax')} />
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 16, fontSize: 14 }}>
            <input type="checkbox" checked={form.acceptTerms} onChange={set('acceptTerms')} aria-invalid={errors.accept_terms ? 'true' : undefined} />
            <span>{page.termsUrl
              ? <>{tNL("Ik ga akkoord met de")} <a href={/^https:/.test(page.termsUrl) ? page.termsUrl : `${root}${page.termsUrl}`} target={/^https:/.test(page.termsUrl) ? '_blank' : undefined} rel="noopener noreferrer" style={{ color: INK }}>{tNL("voorwaarden voor winkeliers")}</a></>
              : tNL("Ik ga akkoord met de voorwaarden voor winkeliers")} *</span>
          </label>
          {fieldErr('accept_terms')}
          {msg && <div role="alert" style={errBox}>{msg}</div>}
          <button type="submit" style={{ ...btn, marginTop: 16 }} disabled={busy}>{busy ? tNL("Versturen…") : tNL("Aanmelding versturen")}</button>
        </form>
      )}
    </div>
  );
}

// ── Keuzehulp: balk boven de resultaten ──────────────────────────────────────
export function KeuzehulpResultBar({ quiz, go }) {
  if (!quiz) return null;
  const again = () => go(keuzehulpOrigin(quiz) || '/');
  return (
    <div role="region" aria-label={tNL("Keuzehulp")} style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', border: `1px solid ${LINE}`, background: BG, padding: '10px 14px', marginBottom: 16 }}>
      <span style={{ fontSize: 14 }}>{tNL("Resultaten op basis van je antwoorden in de keuzehulp.")}</span>
      <button type="button" style={ghostBtn} onClick={again}>{tNL("Opnieuw")}</button>
    </div>
  );
}
