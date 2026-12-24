// Productpagina in de stijl High-end (layout.product_page = 'pro'). Alleen de weergave: de staat (product, variant,
// aantal, personalisatie) en de handelingen (in winkelwagen, nu kopen, valideren) komen uit Product in ShopPage,
// zodat alles werkt zoals op de gewone productpagina: varianten, voorbestellen, beschikbaarheid in de winkel,
// personalisatie, snel afrekenen, verlanglijst, vergelijken, vragen, reviews en aanbevelingen.
// Links: grote afgeronde galerij. Rechts: merk, titel, korte omschrijving, vinkjes (verzending, bedenktijd, levertijd),
// kernkenmerken, prijsblok, maat/kleur, brede knop met de prijs en een rij met bezorging, voorraad, retour en betalen.

import React, { useContext, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ProductExtras, Reviews, Questions, WidgetRows, MerchantScore } from '../ShopWidgets';
import { ProductVideo, VideoThumb, videoMode, SizeChart, Personalisation, PreorderNotice, swatchColor } from '../checkout/ProductPlus';
import { BuyNowButton, ExpressPayButtons } from '../checkout/ExpressButtons';
import { StoreAvailability } from '../omni/OmniStorefront';
import { ProductQuestionLink } from '../service/ShopService';
import { CmsBlocks, BrandTeaser } from './CmsViews';
import { ShopLook } from './proKit';
import { ProIcon } from './ProIcons';
import { merchantHidden } from '../merchantVisibility';
import { ColorwayChoice } from './ColorwayChoice';
import { tShop } from './shopTexts'; // categorienamen in de taal van de bezoeker
import { deliveryText as estimateText, returnCheckText } from '../levering';
import { productAlt } from '../legal/a11y';
import { ReportLink } from '../legal/LegalPages';
import { SizeAdviceNote } from '../sizing/SizeAdvice'; // maatadvies
import UgcGallery from './UgcGallery';
import ProductSafety from './ProductSafety'; // productveiligheid (GPSR)

const enc = encodeURIComponent;
/** Eerste stuk tekst tot een zinseinde rond max tekens. */
export function shortText(text, max = 220) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return end > max * 0.5 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : max)}…`;
}
// Interne kenmerken uit een feed die niets zeggen voor een klant (producttype van de webwinkel).
const NOISE = { type: ['normal', 'simple', 'variable', 'grouped', 'external', 'configurable', 'child', 'parent', 'variation', 'variant'] };
/** Kenmerken om te tonen: geen lege waarden, geen objecten, geen interne regels zoals type = simple of nimbi_* (eigen velden van Nimbi). */
// Kortingspercentage uit de feed: de prijs (en oude prijs) staat al op de pagina, een los getal als -50 zegt niets.
const HIDDEN_KEYS = new Set(['discount', 'korting', 'discount_percentage', 'kortingspercentage']);
export function shownAttributes(attrs) {
  return Object.entries(attrs || {}).filter(([k, v]) => v != null && v !== '' && typeof v !== 'object' && !/^nimbi[\s_.-]/i.test(String(k))
    && !HIDDEN_KEYS.has(String(k).toLowerCase().split(/[.:/]/).pop().trim())
    && !(NOISE[String(k).toLowerCase()] || []).includes(String(v).trim().toLowerCase()));
}
// Engelse standaardwaarden uit feeds (gender = female, pasvorm = normal) in de taal van de winkel; andere waarden blijven zoals ze zijn.
const VALUE_WORDS = {
  female: () => tNL("Dames"), women: () => tNL("Dames"), woman: () => tNL("Dames"), ladies: () => tNL("Dames"),
  male: () => tNL("Heren"), men: () => tNL("Heren"), man: () => tNL("Heren"),
  kids: () => tNL("Kinderen"), children: () => tNL("Kinderen"), unisex: () => tNL("Unisex"),
  normal: () => tNL("Normaal"), regular: () => tNL("Normaal"), wide: () => tNL("Breed"), narrow: () => tNL("Smal"),
};
export function attrValue(v) {
  const t = String(v ?? '').trim();
  const f = VALUE_WORDS[t.toLowerCase()];
  return f ? f() : tShop(t); // een Nederlands woord uit de feed ("Normaal") in de taal van de bezoeker
}
/**
 * Nette naam van een kenmerk uit een feed: "additional.materiaal" → "Materiaal", "pasvorm_type" → "Pasvorm type".
 * Daarna via tNL, zodat een bekend woord vertaald wordt.
 */
export function attrLabel(key) {
  const last = String(key || '').split(/[.:/]/).map((x) => x.trim()).filter(Boolean).pop() || String(key || '');
  const words = last.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return words ? tNL(words.charAt(0).toUpperCase() + words.slice(1)) : '';
}
/** Hoogstens 4 korte kenmerken voor de rij onder de titel (materiaal, kleur, pasvorm…: wat de feed heeft). */
export function keyAttributes(attrs, n = 4) {
  return shownAttributes(attrs).filter(([k, v]) => String(v).length <= 28 && attrLabel(k).length <= 24).slice(0, n);
}
/** Levertijd van een winkel: een getal of reeks ("1", "1-2") wordt werkdagen, andere tekst blijft zoals hij is. */
export function deliveryText(v) {
  const t = String(v ?? '').trim();
  if (!t) return null;
  if (t === '1') return tNL("1 werkdag");
  return /^\d+(\s*[-–]\s*\d+)?$/.test(t) ? tNLt`${t.replace(/\s*[-–]\s*/, '–')} werkdagen` : t;
}

function nav(go, to) { return (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); }; }

export function ProProductView(props) {
  const { p, img, setImg, variant, setVariant, qty, setQty, msg, err, setErr, ins, setIns, extras, plus = {}, pers, setPers, missing, preorder, add, ready, lineFor,
    api, go, token, wish, compare, wcfg, root = '', eur, swatchOf, textOnly, Err } = props;
  // Kleurvarianten (uit Product in ShopPage): kleurkeuze, foto's/maten/prijs van de gekozen kleur. Zonder: zoals voorheen.
  const colorways = Array.isArray(props.colorways) ? props.colorways : [];
  const pickColorway = props.pickColorway || (() => {});
  const sizeVariants = Array.isArray(props.sizeVariants) ? props.sizeVariants : p.variants;
  const base = props.baseVariant !== undefined ? props.baseVariant : p.variants[0];
  const { info } = useContext(ShopLook);
  // Overvloeien alleen bij een andere foto, niet bij het openen (dan staat alles meteen helder in beeld).
  const firstImg = useRef(img);
  // Video in de galerij: pas na een klik op de videominiatuur (ProductVideo laadt dan pas de video of speler).
  const [showVideo, setShowVideo] = useState(false);
  const hasVideo = !!videoMode(extras?.video);
  const images = Array.isArray(props.images) ? props.images : (p.images || []);
  const n = images.length;
  const cur = images[img] || images[0];
  const price = variant?.price ?? base?.price;
  const list = variant ? variant.list_price : base?.list_price;
  const onSale = list != null && price != null && Number(list) > Number(price) + 0.004;
  const pct = onSale ? Math.round((1 - Number(price) / Number(list)) * 100) : 0;
  const desc = textOnly(p.description);
  const lead = desc ? shortText(desc) : null;
  const parts = String(p.category || '').split('>').map((x) => x.trim()).filter(Boolean);
  const m = p.merchant || {};
  // Concrete leverdatum (server: levertijd van product of winkelier, feestdagen, besteltijd); alleen als er iets op voorraad is.
  const estimate = sizeVariants.some((v) => v.in_stock) ? estimateText(p.delivery) : null;
  const returnText = returnCheckText(info);
  const checks = [
    m.free_shipping_from != null ? (Number(m.free_shipping_from) === 0 ? tNL("Gratis verzending") : tNLt`Gratis verzending vanaf ${eur(m.free_shipping_from)}`) : null,
    returnText,
    !estimate && m.shipping_days ? tNLt`Levertijd ${deliveryText(m.shipping_days)}` : null,
  ].filter(Boolean);
  const attrs = keyAttributes(p.attributes);
  const allAttrs = shownAttributes(p.attributes).slice(0, 20);
  const anyStock = sizeVariants.some((v) => v.in_stock);
  const stockText = !variant ? (anyStock ? tNL("Op voorraad") : preorder ? tNL("Vooruitbestellen") : tNL("Uitverkocht"))
    : !variant.in_stock ? (preorder ? tNL("Vooruitbestellen") : tNL("Uitverkocht"))
      : variant.stock != null && variant.stock <= 5 ? tNLt`Nog ${variant.stock} op voorraad` : tNL("Op voorraad");
  const icons = [
    { icon: 'truck', title: tNL("Bezorging"), sub: estimate || deliveryText(m.shipping_days) || tNL("Snel in huis") },
    { icon: 'box', title: tNL("Voorraad"), sub: stockText },
    { icon: 'return', title: tNL("Retour"), sub: returnText || tNL("Eenvoudig retourneren") },
    { icon: 'lock', title: tNL("Veilig betalen"), sub: tNL("Versleuteld afrekenen") },
  ];
  const step = (d) => setImg((i) => ((Number(i) || 0) + d + n) % n);
  const maxQty = Math.max(1, Math.min(10, variant && !variant.in_stock && preorder ? 10 : variant?.stock ?? 10));
  return (
    <>
      <nav aria-label={tNL("Kruimelpad")} className="shop-pro-crumbs">
        <a href={root || '/'} onClick={nav(go, '/')}>{tNL("Home")}</a>
        {parts.map((part, i) => {
          const path = parts.slice(0, i + 1).join(' > ');
          return <React.Fragment key={path}><span aria-hidden="true">›</span><a href={`${root}/?categorie=${enc(path)}`} onClick={nav(go, `/?categorie=${enc(path)}`)}>{tShop(part)}</a></React.Fragment>;
        })}
        <span aria-hidden="true">›</span><span aria-current="page">{p.title}</span>
      </nav>
      <div className="shop-pro-pdp">
        <div style={{ minWidth: 0 }}>
          {showVideo && hasVideo ? <ProductVideo video={extras.video} start style={{ marginTop: 0 }} /> : <div className="shop-pro-gallery-main">
            {cur && <img key={cur} className={img !== firstImg.current ? 'shop-pro-fade' : undefined} src={cur} alt={p.image_alt?.[cur] || productAlt(p, colorways.find((c) => c.key === props.colorway)?.label || null)} />}
            {onSale && <div className="shop-pro-gallery-badges"><span className="shop-pro-pill shop-pro-pill--sale">−{pct}%</span></div>}
            {n > 1 && <span className="shop-pro-pill shop-pro-pill--light shop-pro-gallery-count" aria-hidden="true">{(images.indexOf(cur) + 1) || 1} / {n}</span>}
            {n > 1 && <>
              <button type="button" className="shop-pro-round shop-pro-round--glass" style={{ left: 14 }} aria-label={tNL("Vorige foto")} onClick={() => step(-1)}><ProIcon name="left" /></button>
              <button type="button" className="shop-pro-round shop-pro-round--glass" style={{ right: 14 }} aria-label={tNL("Volgende foto")} onClick={() => step(1)}><ProIcon name="right" /></button>
            </>}
          </div>}
          {(n > 1 || hasVideo) && (
            <div className="shop-pro-thumbs">
              {images.slice(0, hasVideo ? 9 : 10).map((u, i) => (
                <button key={u} type="button" className="shop-pro-thumb" aria-label={tNLt`Foto ${i + 1} van ${n}`} aria-current={u === cur && !showVideo ? 'true' : undefined} onClick={() => { setShowVideo(false); setImg(i); }}>
                  <img src={u} alt="" loading="lazy" />
                </button>
              ))}
              {hasVideo && <VideoThumb video={extras.video} className="shop-pro-thumb" active={showVideo} onClick={() => setShowVideo(true)} />}
            </div>
          )}
        </div>
        <div className="shop-pro-buy">
          <div>
            {p.brand && <a className="shop-pro-eyebrow shop-tap" href={`${root}/?merk=${enc(p.brand)}`} onClick={nav(go, `/?merk=${enc(p.brand)}`)} style={{ textDecoration: 'none' }}>{p.brand}</a>}
            <h1 className="shop-pro-display">{p.title}</h1>
          </div>
          {lead && <p className="shop-pro-lead">{lead}{lead.length < desc.length && <> <a href="#shop-pro-info">{tNL("Lees meer")}</a></>}</p>}
          {checks.length > 0 && <ul className="shop-pro-inline-checks">{checks.map((c) => <li key={c}><ProIcon name="check" size={14} />{c}</li>)}</ul>}
          {p.brand && <BrandTeaser api={api} brand={p.brand} root={root} go={go} />}
          {attrs.length > 0 && (
            <dl className="shop-pro-keyattrs">
              {attrs.map(([k, v]) => <div key={k}><dt>{attrLabel(k)}</dt><dd>{attrValue(v)}</dd></div>)}
            </dl>
          )}
          <div>
            <div className="shop-pro-pricerow">
              <span className={`shop-pro-pdp-price${onSale ? ' shop-pro-price--sale' : ''}`}>{eur(price)}</span>
              {onSale && <s className="shop-pro-old" style={{ fontSize: 17 }}><span className="shop-sr-only">{tNL("Oude prijs")} </span>{eur(list)}</s>}
              {onSale && <span className="shop-pro-pill shop-pro-pill--sale">−{pct}%</span>}
            </div>
            <span className="shop-pro-eyebrow shop-pro-vat" style={{ letterSpacing: '.08em', marginTop: 8, textTransform: 'none' }}>{tNL("Inclusief btw")}</span>
          </div>
          <ProductExtras api={api} refId={p.ref} variant={variant} product={p} go={go} onData={setIns} hideDelivery={!!estimate}
            icon={(name) => <ProIcon name={name} size={15} style={{ display: 'inline-block', verticalAlign: '-2px' }} />} />
          <ColorwayChoice pro colorways={colorways} value={props.colorway ?? null} onPick={pickColorway} dotOf={(c) => swatchColor(c, plus.swatches, swatchOf)} />
          <div>
            <div className="shop-pro-label"><span>{tNL("Maat")}</span><SizeChart chart={extras?.size_chart} /></div>
            <div className="shop-pro-variants">
              {sizeVariants.map((v) => {
                const orderable = v.in_stock || !!preorder;
                const dot = v.color && !colorways.length ? swatchColor(v.color, plus.swatches, swatchOf) : null;
                return (
                  <button key={v.sku_ref} type="button" className="shop-pro-variant" disabled={!orderable} aria-pressed={variant?.sku_ref === v.sku_ref}
                    data-preorder={!v.in_stock && preorder ? '1' : '0'} title={!v.in_stock && preorder ? preorder.text : undefined} onClick={() => { setVariant(v); setErr(null); }}>
                    {dot && <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 999, background: dot, border: '1px solid rgba(0,0,0,.18)' }} />}
                    {[v.size, colorways.length ? null : v.color].filter(Boolean).join(' · ') || tNL("Standaard")}
                  </button>
                );
              })}
            </div>
          </div>
          <SizeAdviceNote api={api} product={p} sizes={sizeVariants.map((v) => v.size).filter(Boolean)} token={token} selected={variant?.size || null} hideGuest={!!ins?.fit} go={go}
            onPick={(size) => { const v = sizeVariants.find((x) => x.size === size && (x.in_stock || !!preorder)); if (v) { setVariant(v); setErr(null); } }} />
          <PreorderNotice preorder={preorder} variant={variant} />
          <StoreAvailability api={api} refId={p.ref} variant={variant} />
          <Personalisation fields={extras?.personalisation} values={pers} onChange={setPers} missing={missing} />
          {props.typeBox || null}
          <div className="shop-pro-addrow">
            <select aria-label={tNL("Aantal")} value={qty} onChange={(e) => setQty(Number(e.target.value))}>
              {Array.from({ length: maxQty }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
            </select>
            <button type="button" className="shop-pro-add" onClick={add}>
              <ProIcon name="bag" />{tNL("In winkelwagen")}{price != null && <span className="shop-pro-add-price">· {eur(Number(price) * qty)}</span>}
            </button>
          </div>
          {estimate && <div className="shop-pro-delivery" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: '#166534', marginTop: -4 }}>
            <ProIcon name="truck" size={16} />{estimate}</div>}
          {(plus.express?.buy_now || wish || compare) && (
            <div className="shop-pro-secondary">
              {plus.express?.buy_now && <BuyNowButton className="shop-pro-btn shop-pro-btn--ghost" api={api} go={go} line={lineFor} validate={ready} onError={setErr} />}
              {wish && <button type="button" className="shop-pro-btn shop-pro-btn--ghost" aria-pressed={wish.refs.includes(p.ref)} onClick={() => wish.toggle(p.ref)}>
                <ProIcon name="heart" />{wish.refs.includes(p.ref) ? tNL("Op je verlanglijst") : tNL("Op verlanglijst")}</button>}
              {compare && <button type="button" className="shop-pro-btn shop-pro-btn--ghost" aria-pressed={compare.refs.includes(p.ref)} onClick={() => compare.toggle(p.ref)}>
                {compare.refs.includes(p.ref) ? tNL("Niet vergelijken") : tNL("Vergelijken")}</button>}
            </div>
          )}
          {(plus.express?.apple_pay || plus.express?.google_pay) && <div style={{ maxWidth: 420 }}><ExpressPayButtons api={api} go={go} plus={plus} token={token} root={root} express validate={ready}
            estimate={(price ?? 0) * qty} getCart={async () => { const c = await api('/cart', { method: 'POST', body: { lines: [lineFor()] } }); if (c.unavailable?.length || !c.quote?.parts?.length) throw new Error(tNL("Dit artikel is nu niet leverbaar.")); return c; }} /></div>}
          <Err text={err} />
          {msg && <div role="status" style={{ fontSize: 14, color: '#166534' }}>{msg} <a href={`${root}/winkelwagen`} onClick={nav(go, '/winkelwagen')} style={{ color: 'var(--shop-text)', fontWeight: 600 }}>{tNL("Naar winkelwagen")}</a></div>}
          <ul className="shop-pro-iconrow">
            {icons.map((x) => <li key={x.icon}><span className="shop-pro-usp-icon"><ProIcon name={x.icon} size={17} /></span><span style={{ minWidth: 0 }}><b>{x.title}</b><small>{x.sub}</small></span></li>)}
          </ul>
          <ProductQuestionLink api={api} go={go} refId={p.ref} />
          {p.merchant && !merchantHidden() && <div style={{ fontSize: 13.5, color: 'var(--shop-muted)' }}>{tNL("Verkocht en verzonden door")} <b style={{ color: 'var(--shop-text)' }}>{p.merchant.name}</b>{wcfg?.reviews?.merchant_reviews !== false && <MerchantScore api={api} slug={p.merchant.slug} />}</div>}
          <ReportLink go={go} root={root} refId={p.ref} />
        </div>
      </div>
      {(desc || allAttrs.length > 0) && (
        <section id="shop-pro-info" className="shop-pro-info" aria-labelledby="shop-pro-info-h">
          <div><p className="shop-pro-eyebrow">{p.brand || tNL("Product")}</p><h2 id="shop-pro-info-h" className="shop-pro-display" style={{ marginTop: 10 }}>{tNL("Productinformatie")}</h2></div>
          <div style={{ minWidth: 0 }}>
            {desc && <div style={{ fontSize: 15, lineHeight: 1.75, whiteSpace: 'pre-line' }}>{desc}</div>}
            <CmsBlocks api={api} placement="product_info" brand={p.brand || null} category={p.category || null} root={root} go={go} style={{ marginTop: 16 }} />
            {allAttrs.length > 0 && (
              <dl>{allAttrs.map(([k, v]) => <React.Fragment key={k}><dt>{attrLabel(k)}</dt><dd>{attrValue(v)}</dd></React.Fragment>)}</dl>
            )}
            <ProductSafety safety={p.safety} />
          </div>
        </section>
      )}
      {!desc && !allAttrs.length && <CmsBlocks api={api} placement="product_info" brand={p.brand || null} category={p.category || null} root={root} go={go} style={{ marginTop: 32 }} />}
      {!desc && !allAttrs.length && p.safety && <div className="shop-pro-info-safety" style={{ maxWidth: 720, marginTop: 24 }}><ProductSafety safety={p.safety} /></div>}
      <Reviews api={api} refId={p.ref} token={token} cfg={wcfg} summary={ins?.review_summary || null} />
      {wcfg?.ugc?.enabled && wcfg?.ugc?.product?.enabled !== false && <UgcGallery api={api} go={go} root={root} placement="product" refId={p.ref} />}
      {wcfg?.reviews?.questions !== false && <Questions api={api} refId={p.ref} />}
      <WidgetRows api={api} page="product" refId={p.ref} go={go} token={token} />
    </>
  );
}
