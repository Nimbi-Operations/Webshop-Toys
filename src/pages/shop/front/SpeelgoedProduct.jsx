// Productpagina in de stijl Speelgoed en baby (layout.product_page = 'speelgoed'). Alleen de weergave: staat en
// handelingen komen uit Product in ShopPage (zelfde props als ProProductView), zodat varianten, voorbestellen,
// personalisatie, verlanglijst, vergelijken, reviews en aanbevelingen werken zoals altijd.
// Eigen vorm: links een grote afgeronde foto met miniaturen; rechts merk, titel, prijs en de leeftijdsliniaal
// (0 tot 12 jaar, de leeftijd van het product gekleurd) met de leeftijdswaarschuwing er direct onder, dan Speelwaarde
// (wat het oefent, aantal spelers, speelduur: de kenmerken die het product heeft). Daaronder "Goed om te weten"
// (materiaal, afmetingen, batterijen: wat de feed heeft) en onder de foto's een eigen blok Veiligheid (waarschuwingen
// open, fabrikant en documenten via ProductSafety). Na "In winkelwagen" opent het mandje als lade (SpeelgoedCart).

import React, { useContext, useEffect, useRef, useState } from 'react';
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
import { tShop } from './shopTexts';
import { deliveryText as estimateText, returnCheckText } from '../levering';
import { productAlt } from '../legal/a11y';
import { ReportLink } from '../legal/LegalPages';
import UgcGallery from './UgcGallery';
import ProductSafety from './ProductSafety';
import { shortText, shownAttributes, attrLabel, attrValue, deliveryText } from './ProProduct';
import { ageValue, ageText, ageSteps, AGE_STEPS, playValue, isPlayKey, sized } from './speelgoedKit';
import { openMandje } from './SpeelgoedCart';

const enc = encodeURIComponent;
const nav = (go, to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); };
const isAgeKey = (k) => ageValue({ [k]: 'x' }) != null;
// Keurmerk (CE) staat in het veiligheidsblok, niet ook bij de kenmerken.
const isMarkKey = (k) => /^(keurmerk|ce|ce_markering|certificering)$/i.test(String(k).split(/[.:/]/).pop().trim());
// Kledingmaat, lengte of leeftijdsmaat: dan heet de keuze Maat, anders Uitvoering ("Klein, 7 bogen", "Naturel").
const SIZE_LIKE = /^(\d{2,3}(\/\d{2,3})?|x{0,3}[sml]|x{1,3}l|one size|\d+([.,]\d+)?\s*(cm|mm|m)|\d+\s*(tot|-)\s*\d+\s*(maanden|jaar))$/i;
export const variantLabel = (variants) => (variants.some((v) => v.size) && variants.every((v) => !v.size || SIZE_LIKE.test(String(v.size).trim())) ? tNL("Maat") : tNL("Uitvoering"));
/** Zelfde naam, uit een lijst maten (melding en filter). */
export const keuzeNaam = (maten) => variantLabel((maten || []).map((size) => ({ size })));

/** Leeftijdsliniaal: 0 tot 12 jaar in stappen, de stappen van dit product gekleurd. */
export function AgeRuler({ value, warning = null }) {
  const on = new Set(ageSteps(value));
  if (!value) return null;
  return (
    <div className="shop-sg-ruler">
      <div className="shop-sg-ruler-head"><span className="shop-sg-muted">{tNL("Leeftijd")}</span><b>{ageText(value)}</b></div>
      {on.size > 0 && (
        <ol aria-hidden="true">
          {AGE_STEPS.map((n, i) => <li key={n} data-on={on.has(n) ? '1' : '0'}><span />{i === AGE_STEPS.length - 1 ? `${n}+` : n}</li>)}
        </ol>
      )}
      {warning && <p className="shop-sg-ruler-warn"><ProIcon name="alert" size={16} />{warning}</p>}
    </div>
  );
}

/** Speelwaarde: wat het oefent, met hoeveel spelers en hoe lang (alleen wat het product heeft), of niets. */
export function PlayValue({ attributes }) {
  const v = playValue(attributes);
  if (!v) return null;
  const rows = [
    v.oefent && [tNL("Wat het oefent"), v.oefent],
    v.spelers && [tNL("Spelers"), v.spelers],
    v.speelduur && [tNL("Speelduur"), v.speelduur],
  ].filter(Boolean);
  return (
    <div className="shop-sg-speelwaarde">
      <h2>{tNL("Speelwaarde")}</h2>
      <dl>{rows.map(([k, val], i) => <div key={k} data-wide={rows.length === 1 || (i === 0 && v.oefent) ? '1' : '0'}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
    </div>
  );
}

/** Nog geen uitvoering gekozen en de prijzen lopen uiteen: de laagste prijs (getoond met "vanaf", zoals op de kaart). Anders null. */
export function fromPriceOf(variants, chosen) {
  if (chosen) return null;
  const prices = (variants || []).map((v) => Number(v.price)).filter((x) => Number.isFinite(x));
  return prices.length > 1 && Math.max(...prices) > Math.min(...prices) + 0.004 ? Math.min(...prices) : null;
}

export function SpeelgoedProductView(props) {
  const { p, img, setImg, variant, setVariant, qty, setQty, msg, err, setErr, ins, setIns, extras, plus = {}, pers, setPers, missing, preorder, add, ready, lineFor,
    api, go, token, wish, compare, wcfg, root = '', eur, swatchOf, textOnly, Err } = props;
  const colorways = Array.isArray(props.colorways) ? props.colorways : [];
  const pickColorway = props.pickColorway || (() => {});
  const sizeVariants = Array.isArray(props.sizeVariants) ? props.sizeVariants : p.variants;
  const base = props.baseVariant !== undefined ? props.baseVariant : p.variants[0];
  const { info } = useContext(ShopLook);
  const [showVideo, setShowVideo] = useState(false);
  // Koopbalk onderin op de telefoon (duimbereik): zichtbaar zolang de gewone knop niet in beeld is.
  const addRef = useRef(null);
  const [barOn, setBarOn] = useState(false);
  useEffect(() => {
    const el = addRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // Toevoegen: klopt de keuze, dan opent de lade meteen (ook op een trage verbinding zie je direct dat er iets gebeurt).
  const addNow = () => {
    if (ready && !ready()) return;
    const lade = openMandje({ adding: true });
    Promise.resolve(add()).finally(() => { if (lade) openMandje({ done: true }); });
  };
  const hasVideo = !!videoMode(extras?.video);
  const images = Array.isArray(props.images) ? props.images : (p.images || []);
  const n = images.length;
  const cur = images[img] || images[0];
  const fromPrice = fromPriceOf(sizeVariants, variant);
  const price = fromPrice ?? variant?.price ?? base?.price;
  const list = fromPrice != null ? null : (variant ? variant.list_price : base?.list_price);
  const onSale = list != null && price != null && Number(list) > Number(price) + 0.004;
  const desc = textOnly(p.description);
  const lead = desc ? shortText(desc, 180) : null;
  const parts = String(p.category || '').split('>').map((x) => x.trim()).filter(Boolean);
  const m = p.merchant || {};
  const estimate = sizeVariants.some((v) => v.in_stock) ? estimateText(p.delivery) : null;
  const returnText = returnCheckText(info);
  const checks = [
    estimate || (m.shipping_days ? tNLt`Levertijd ${deliveryText(m.shipping_days)}` : null),
    m.free_shipping_from != null ? (Number(m.free_shipping_from) === 0 ? tNL("Gratis verzending") : tNLt`Gratis verzending vanaf ${eur(m.free_shipping_from)}`) : null,
    returnText,
  ].filter(Boolean);
  const age = ageValue(p.attributes);
  const safety = p.safety || null;
  const ageWarning = safety?.age_warning || null;
  const all = shownAttributes(p.attributes);
  const facts = all.filter(([k, v]) => !isAgeKey(k) && !isMarkKey(k) && !isPlayKey(k) && String(v).length <= 40).slice(0, 6);
  const mark = all.find(([k]) => isMarkKey(k));
  const specs = all.filter(([k]) => !isAgeKey(k) && !isMarkKey(k)); // leeftijd en keurmerk staan bij Veiligheid
  const anyStock = sizeVariants.some((v) => v.in_stock);
  const stockText = !variant ? (anyStock ? tNL("Op voorraad") : preorder ? tNL("Vooruitbestellen") : tNL("Uitverkocht"))
    : !variant.in_stock ? (preorder ? tNL("Vooruitbestellen") : tNL("Uitverkocht"))
      : variant.stock != null && variant.stock <= 5 ? tNLt`Nog ${variant.stock} op voorraad` : tNL("Op voorraad");
  const maxQty = Math.max(1, Math.min(10, variant && !variant.in_stock && preorder ? 10 : variant?.stock ?? 10));
  const onlyStandard = sizeVariants.length === 1 && !sizeVariants[0].size && !sizeVariants[0].color;
  const hasSafety = !!(safety && (safety.warnings || safety.age_warning || safety.manufacturer || safety.responsible || (safety.documents || []).length)) || !!mark;
  return (
    <>
      <nav aria-label={tNL("Kruimelpad")} className="shop-sg-crumbs">
        <a href={root || '/'} onClick={nav(go, '/')}>{tNL("Home")}</a>
        {parts.map((part, i) => {
          const path = parts.slice(0, i + 1).join(' > ');
          return <React.Fragment key={path}><span aria-hidden="true">/</span><a href={`${root}/?categorie=${enc(path)}`} onClick={nav(go, `/?categorie=${enc(path)}`)}>{tShop(part)}</a></React.Fragment>;
        })}
      </nav>
      <div className="shop-sg-pdp">
        <div className="shop-sg-gallery">
          {showVideo && hasVideo ? <ProductVideo video={extras.video} start style={{ marginTop: 0 }} /> : (
            <div className="shop-sg-gallery-main">
              {cur && <img key={cur} {...sized(cur, '(max-width:900px) 100vw, 640px', 1280, 960)} width="800" height="800" alt={p.image_alt?.[cur] || productAlt(p, colorways.find((c) => c.key === props.colorway)?.label || null)} />}
              {onSale && <span className="shop-sg-tag" data-kind="sale">{tNL("Aanbieding")}</span>}
            </div>
          )}
          {(n > 1 || hasVideo) && (
            <div className="shop-sg-thumbs">
              {images.slice(0, hasVideo ? 7 : 8).map((u, i) => (
                <button key={u} type="button" aria-label={tNLt`Foto ${i + 1} van ${n}`} aria-current={u === cur && !showVideo ? 'true' : undefined} onClick={() => { setShowVideo(false); setImg(i); }}>
                  <img {...sized(u, '80px', 320, 160)} alt="" loading="lazy" width="80" height="80" />
                </button>
              ))}
              {hasVideo && <VideoThumb video={extras.video} active={showVideo} onClick={() => setShowVideo(true)} />}
            </div>
          )}
        </div>
        <div className="shop-sg-buy">
          {p.brand && <a className="shop-sg-brand" href={`${root}/?merk=${enc(p.brand)}`} onClick={nav(go, `/?merk=${enc(p.brand)}`)}>{p.brand}</a>}
          <h1 className="shop-sg-display shop-sg-pdp-title">{p.title}</h1>
          <div className="shop-sg-pricerow">
            <span className={onSale ? 'shop-sg-price--sale' : undefined}>{fromPrice != null && <span className="shop-sg-from">{tNL("vanaf")} </span>}{eur(price)}</span>
            {onSale && <s className="shop-sg-old"><span className="shop-sr-only">{tNL("Oude prijs")} </span>{eur(list)}</s>}
            <small className="shop-sg-muted">{tNL("Inclusief btw")}</small>
          </div>
          {lead && <p className="shop-sg-lead">{lead}{lead.length < desc.length && <> <a href="#shop-sg-info">{tNL("Lees meer")}</a></>}</p>}
          <AgeRuler value={age} warning={ageWarning} />
          <PlayValue attributes={p.attributes} />
          {p.brand && <BrandTeaser api={api} brand={p.brand} root={root} go={go} />}
          <ProductExtras api={api} refId={p.ref} variant={variant} product={p} go={go} onData={setIns} hideDelivery={!!estimate}
            icon={(name) => <ProIcon name={name} size={15} style={{ display: 'inline-block', verticalAlign: '-2px' }} />} />
          <ColorwayChoice pro colorways={colorways} value={props.colorway ?? null} onPick={pickColorway} dotOf={(c) => swatchColor(c, plus.swatches, swatchOf)} />
          {!onlyStandard && (
            <div>
              <div className="shop-sg-label"><span>{variantLabel(sizeVariants)}</span><SizeChart chart={extras?.size_chart} /></div>
              <div className="shop-sg-variants" id="shop-sg-keuze">
                {sizeVariants.map((v) => {
                  const orderable = v.in_stock || !!preorder;
                  const dot = v.color && !colorways.length ? swatchColor(v.color, plus.swatches, swatchOf) : null;
                  return (
                    <button key={v.sku_ref} type="button" disabled={!orderable} aria-pressed={variant?.sku_ref === v.sku_ref} title={!v.in_stock && preorder ? preorder.text : undefined}
                      onClick={() => { setVariant(v); setErr(null); }}>
                      {dot && <i aria-hidden="true" style={{ background: dot }} />}
                      {[v.size, colorways.length ? null : v.color].filter(Boolean).join(', ') || tNL("Standaard")}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <PreorderNotice preorder={preorder} variant={variant} />
          <StoreAvailability api={api} refId={p.ref} variant={variant} />
          <Personalisation fields={extras?.personalisation} values={pers} onChange={setPers} missing={missing} />
          {props.typeBox || null}
          <div className="shop-sg-addrow">
            <select aria-label={tNL("Aantal")} value={qty} onChange={(e) => setQty(Number(e.target.value))}>
              {Array.from({ length: maxQty }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
            </select>
            <button ref={addRef} type="button" className="shop-sg-add" onClick={addNow}>{tNL("In winkelwagen")}</button>
            {wish && <button type="button" className="shop-sg-wish" aria-pressed={wish.refs.includes(p.ref)} aria-label={wish.refs.includes(p.ref) ? tNL("Op je verlanglijst") : tNL("Op verlanglijst")}
              onClick={() => wish.toggle(p.ref)}><ProIcon name="heart" style={wish.refs.includes(p.ref) ? { fill: 'currentColor' } : undefined} /></button>}
          </div>
          <span className="shop-sg-stock" data-out={anyStock ? '0' : '1'}>{stockText}</span>
          {(plus.express?.buy_now || compare) && (
            <div className="shop-sg-secondary">
              {plus.express?.buy_now && <BuyNowButton className="shop-sg-ghost" api={api} go={go} line={lineFor} validate={ready} onError={setErr} />}
              {compare && <button type="button" className="shop-sg-ghost" aria-pressed={compare.refs.includes(p.ref)} onClick={() => compare.toggle(p.ref)}>
                {compare.refs.includes(p.ref) ? tNL("Niet vergelijken") : tNL("Vergelijken")}</button>}
            </div>
          )}
          {(plus.express?.apple_pay || plus.express?.google_pay) && <div style={{ maxWidth: 420 }}><ExpressPayButtons api={api} go={go} plus={plus} token={token} root={root} express validate={ready}
            estimate={(price ?? 0) * qty} getCart={async () => { const c = await api('/cart', { method: 'POST', body: { lines: [lineFor()] } }); if (c.unavailable?.length || !c.quote?.parts?.length) throw new Error(tNL("Dit artikel is nu niet leverbaar.")); return c; }} /></div>}
          <Err text={err} />
          {msg && <div role="status" className="shop-sg-added">{msg} <a href={`${root}/winkelwagen`} onClick={nav(go, '/winkelwagen')}>{tNL("Naar winkelwagen")}</a></div>}
          {checks.length > 0 && <ul className="shop-sg-checks">{checks.map((c) => <li key={c}><ProIcon name="check" size={15} />{c}</li>)}</ul>}
          {facts.length > 0 && (
            <div className="shop-sg-facts">
              <h2>{tNL("Goed om te weten")}</h2>
              <dl>{facts.map(([k, v]) => <div key={k}><dt>{attrLabel(k)}</dt><dd>{attrValue(v)}</dd></div>)}</dl>
            </div>
          )}
          <ProductQuestionLink api={api} go={go} refId={p.ref} />
          {p.merchant && !merchantHidden() && <div className="shop-sg-muted" style={{ fontSize: 13.5 }}>{tNL("Verkocht en verzonden door")} <b>{p.merchant.name}</b>{wcfg?.reviews?.merchant_reviews !== false && <MerchantScore api={api} slug={p.merchant.slug} />}</div>}
          <ReportLink go={go} root={root} refId={p.ref} />
        </div>
      </div>
      <section id="shop-sg-info" className="shop-sg-info">
        <div>
          <h2 className="shop-sg-h2">{tNL("Over dit product")}</h2>
          {desc && (!lead || lead.length < desc.length) && <div className="shop-sg-desc">{desc}</div>}
          <CmsBlocks api={api} placement="product_info" brand={p.brand || null} category={p.category || null} root={root} go={go} style={{ marginTop: 16 }} />
          {specs.length > 0 && (
            <dl className="shop-sg-specs">{specs.slice(0, 20).map(([k, v]) => <React.Fragment key={k}><dt>{attrLabel(k)}</dt><dd>{attrValue(v)}</dd></React.Fragment>)}</dl>
          )}
        </div>
        {hasSafety && (
          <aside className="shop-sg-safety" aria-labelledby="shop-sg-safety-h">
            <h2 id="shop-sg-safety-h"><ProIcon name="shield" size={20} />{tNL("Veiligheid")}</h2>
            {mark && <p><span className="shop-sg-muted">{tNL("Keurmerk")}</span><b>{attrValue(mark[1])}</b></p>}
            {age && <p><span className="shop-sg-muted">{tNL("Leeftijd")}</span><b>{ageText(age)}</b></p>}
            {safety?.warnings && <div className="shop-sg-safety-warn"><span className="shop-sg-muted">{tNL("Waarschuwingen")}</span><p>{safety.warnings}</p></div>}
            <ProductSafety safety={safety ? { ...safety, warnings: null } : null} />
          </aside>
        )}
      </section>
      <Reviews api={api} refId={p.ref} token={token} cfg={wcfg} summary={ins?.review_summary || null} />
      {wcfg?.ugc?.enabled && wcfg?.ugc?.product?.enabled !== false && <UgcGallery api={api} go={go} root={root} placement="product" refId={p.ref} />}
      {wcfg?.reviews?.questions !== false && <Questions api={api} refId={p.ref} />}
      <WidgetRows api={api} page="product" refId={p.ref} go={go} token={token} />
      <div className="shop-sg-buybar" data-on={barOn ? '1' : '0'} aria-hidden={!barOn}>
        <div><strong>{p.title}</strong><span>{fromPrice != null && `${tNL("vanaf")} `}{eur(price)}</span></div>
        <button type="button" className="shop-sg-add" tabIndex={barOn ? 0 : -1}
          onClick={() => { if (!onlyStandard && !variant) document.getElementById('shop-sg-keuze')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); addNow(); }}>{tNL("In winkelwagen")}</button>
      </div>
    </>
  );
}
