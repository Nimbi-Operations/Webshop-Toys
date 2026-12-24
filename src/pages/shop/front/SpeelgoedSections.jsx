// Homepage-secties en categoriekop in de stijl Speelgoed en baby (layout.header = 'speelgoed'). Zelfde soorten en
// instellingen als de andere stijlen (Winkelinrichting > Homepage), alleen een andere vorm:
// - de eerste hero op de homepage is de cadeauzoeker: leeftijd, budget en soort spel, dan vier cadeaus en een link
//   naar de hele lijst (titel en tekst uit de hero; leeftijden uit het eerste blok "Snel naar een categorie");
//   een latere hero en een hero op een CMS-pagina blijven een kop met foto;
// - category_finder met leeftijden (kenmerklinks): grote ronde vlakken met een productfoto van die leeftijd;
//   andere category_finder: grote gekleurde blokken;
// - category_tiles met eigen tegels: de thema's als boogvormige tegels; automatisch: afgeronde categorietegels;
// - text_image (zoals het verlanglijstje): foto als polaroid naast een gekleurd tekstvlak;
// - usp_bar en faq in dezelfde ronde, rustige vorm.
// Andere soorten (productrij, nieuwsbrief) rendert HomeSections zoals altijd; de kaarten en CSS passen zich aan.
// Alles als tekst (React escapet), links via ThemeLink/linkHref, beelden alleen via safeImg.

import React, { useId, useRef, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { ThemeLink } from './ShopChrome';
import { safeImg, linkHref, nodeSlug } from './themeKit';
import { useAutoImage, useTopCategories, linkSource, useLoad } from './storeData';
import { ProIcon } from './ProIcons';
import { splitLabel, tintAt, ageAttr, ageValue, kenmerkOf, BUDGETS, finderQuery, sized } from './speelgoedKit';
import { productImg } from './proKit';
import { SpeelgoedGrid } from './SpeelgoedCards';
import { ageBarItems } from './SpeelgoedChrome';

const Paras = ({ text }) => String(text || '').split(/\n{2,}/).map((t) => t.trim()).filter(Boolean).map((t, i) => <p key={i}>{t}</p>);

function Hero({ s, root, go, first }) {
  const img = safeImg(s.image);
  const H = first ? 'h1' : 'h2';
  return (
    <section className="shop-sg-hero" data-image={img ? '1' : '0'}>
      <div className="shop-sg-hero-text">
        {s.title && <H className="shop-sg-display">{s.title}</H>}
        {(s.text || (s.button_label && linkHref(s.button_link))) && (
          <div className="shop-sg-hero-side">
            {s.text && <p>{s.text}</p>}
            {s.button_label && linkHref(s.button_link) && <ThemeLink link={s.button_link} root={root} go={go} className="shop-btn">{s.button_label}</ThemeLink>}
          </div>
        )}
      </div>
      {img && <div className="shop-sg-hero-media"><img {...sized(img, '(max-width:900px) 100vw, 50vw', 1280, 960)} alt={s.image_alt || ''} fetchpriority={first ? 'high' : undefined} loading={first ? 'eager' : 'lazy'} /></div>}
    </section>
  );
}

// ── Cadeauzoeker ─────────────────────────────────────────────────────────────
const BUDGET_LABEL = { b15: () => tNL("Tot 15 euro"), b30: () => tNL("15 tot 30 euro"), b60: () => tNL("30 tot 60 euro"), b60p: () => tNL("Vanaf 60 euro") };
const ANY = 'any';

/** Ronde keuzeknop: het getal groot, het woord klein (zelfde opdeling als de leeftijdsblokken). */
function Choice({ label, on, i, onPick }) {
  const l = splitLabel(label);
  return (
    <li style={{ '--i': i }}>
      <button type="button" className="shop-sg-keuze" aria-pressed={on} style={{ '--tint': tintAt(i) }} onClick={onPick}>
        {l.before && <span className="shop-sg-keuze-voor">{l.before}</span>}
        <span className="shop-sg-keuze-groot" data-lang={l.big.length > 6 ? '1' : '0'}>{l.big}</span>
        {l.small && <span className="shop-sg-keuze-klein">{l.small}</span>}
      </button>
    </li>
  );
}

/**
 * De eerste hero op de homepage: in drie vragen naar vier cadeaus. Stappen: leeftijd (als de winkel leeftijden in het
 * eerste blok "Snel naar een categorie" heeft), budget, soort spel (de hoofdcategorieën), dan het resultaat uit
 * /products met dezelfde filters als de catalogus (kenmerk, prijs, categorie) en een link naar de hele lijst.
 */
export function GiftFinder({ api, s, root, go, first, sections = [] }) {
  const id = useId();
  const H = first ? 'h1' : 'h2';
  const ages = ageBarItems({ home: { sections } }).map((x) => ({ label: x.label, attr: kenmerkOf(x.link) })).filter((x) => x.attr);
  const steps = [...(ages.length ? ['age'] : []), 'budget', 'kind', 'result'];
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState({ age: undefined, budget: undefined, kind: undefined });
  const q = useRef(null);
  const cats = useTopCategories(api, 6, steps[step] === 'kind' || steps[step] === 'result');
  const query = finderQuery({ age: pick.age || null, budget: pick.budget || null, category: pick.kind || null });
  const [res, ready] = useLoad(api, steps[step] === 'result' ? `sg-cadeau|${query.api}` : null, () => api(query.api).catch(() => ({ products: [], total: 0 })));
  const goStep = (n) => { setStep(n); requestAnimationFrame(() => q.current?.focus({ preventScroll: true })); };
  const choose = (field, value) => { setPick((x) => ({ ...x, [field]: value })); goStep(step + 1); };
  const cur = steps[step];
  const LABEL = { age: tNL("Voor wie"), budget: tNL("Budget"), kind: tNL("Soort spel"), result: tNL("Cadeaus") };
  const chosen = {
    age: pick.age === undefined ? null : (pick.age ? ages.find((a) => a.attr.value === pick.age.value)?.label : tNL("Elke leeftijd")),
    budget: pick.budget === undefined ? null : (pick.budget ? BUDGET_LABEL[pick.budget.id]() : tNL("Elk budget")),
    kind: pick.kind === undefined ? null : (pick.kind ? cats.find((c) => c.path === pick.kind)?.name || pick.kind : tNL("Alles mag")),
  };
  const list = res?.products || [];
  const total = Number(res?.total ?? list.length) || 0;
  const open = (to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); };
  return (
    <section className="shop-sg-finder" id="cadeauzoeker" aria-labelledby={id}>
      <div className="shop-sg-finder-in">
        <div className="shop-sg-finder-kop">
          <H id={id} className="shop-sg-display">{s.title || tNL("Een cadeau zoeken")}</H>
          {s.text && <p>{s.text}</p>}
        </div>
        <ol className="shop-sg-stappen" aria-label={tNL("Stappen")}>
          {steps.map((k, i) => (
            <li key={k} data-state={i < step ? 'klaar' : i === step ? 'nu' : 'later'} aria-current={i === step ? 'step' : undefined}>
              {i < step && k !== 'result'
                ? <button type="button" onClick={() => goStep(i)}><span>{LABEL[k]}</span><b>{chosen[k]}</b></button>
                : <span className="shop-sg-stap"><span>{LABEL[k]}</span>{i === step && k !== 'result' && <b>{tNL("Kies hieronder")}</b>}</span>}
            </li>
          ))}
        </ol>
        <div className="shop-sg-vraag">
          {cur === 'age' && (
            <>
              <h3 ref={q} tabIndex={-1}>{tNL("Hoe oud is het kind?")}</h3>
              <ul className="shop-sg-keuzes">
                {ages.map((a, i) => <Choice key={a.label} label={a.label} i={i} on={pick.age?.value === a.attr.value} onPick={() => choose('age', a.attr)} />)}
                <Choice label={tNL("Weet ik niet")} i={ages.length} on={pick.age === null} onPick={() => choose('age', null)} />
              </ul>
            </>
          )}
          {cur === 'budget' && (
            <>
              <h3 ref={q} tabIndex={-1}>{tNL("Hoeveel wil je uitgeven?")}</h3>
              <ul className="shop-sg-keuzes">
                {BUDGETS.map((b, i) => <Choice key={b.id} label={BUDGET_LABEL[b.id]()} i={i + 1} on={pick.budget?.id === b.id} onPick={() => choose('budget', b)} />)}
                <Choice label={tNL("Maakt niet uit")} i={BUDGETS.length + 1} on={pick.budget === null} onPick={() => choose('budget', null)} />
              </ul>
            </>
          )}
          {cur === 'kind' && (
            <>
              <h3 ref={q} tabIndex={-1}>{tNL("Waar speelt het kind graag mee?")}</h3>
              <ul className="shop-sg-keuzes shop-sg-keuzes--woord">
                {cats.map((c, i) => <Choice key={c.path} label={c.name} i={i + 2} on={pick.kind === c.path} onPick={() => choose('kind', c.path)} />)}
                <Choice label={tNL("Alles mag")} i={cats.length + 2} on={pick.kind === null} onPick={() => choose('kind', null)} />
              </ul>
            </>
          )}
          {cur === 'result' && (
            <div className="shop-sg-uitslag" aria-busy={!ready}>
              <h3 ref={q} tabIndex={-1}>{!ready ? tNL("Cadeaus zoeken") : total === 0 ? tNL("Hier hebben we nu niets voor") : total === 1 ? tNL("1 cadeau dat past") : tNLt`${total} cadeaus die passen`}</h3>
              {ready && total === 0 && <p className="shop-sg-muted">{tNL("Kies een ander budget of een andere soort spel.")}</p>}
              {list.length > 0 && <SpeelgoedGrid items={list.slice(0, 4)} go={go} />}
              {!ready && <div className="shop-sg-uitslag-leeg" aria-hidden="true" />}
              <div className="shop-sg-uitslag-knoppen">
                {total > list.slice(0, 4).length && <a href={`${root}${query.shop}`} className="shop-btn" onClick={open(query.shop)}>{tNLt`Alle ${total} bekijken`}</a>}
                <button type="button" className="shop-sg-ghost" onClick={() => { setPick({ age: undefined, budget: undefined, kind: undefined }); goStep(0); }}>{tNL("Opnieuw zoeken")}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ── Leeftijden als ronde vlakken ─────────────────────────────────────────────
/** Per leeftijd een productfoto: uit één lijst producten de eerste met die leeftijd op de kaart (card.attrs). */
function useAgePhotos(api, values) {
  const [d] = useLoad(api, values.length ? 'sg-leeftijdfotos' : null, () => api('/products?limit=48').catch(() => ({ products: [] })));
  const used = new Set();
  return values.map((v) => {
    const p = (d?.products || []).find((x) => ageValue(x.attrs) === v && productImg(x.image) && !used.has(productImg(x.image)));
    if (!p) return null;
    used.add(productImg(p.image));
    return productImg(p.image);
  });
}
function AgeCircles({ api, s, root, go }) {
  const id = useId();
  const items = (s.items || []).filter((x) => x?.label && linkHref(x.link));
  const imgs = useAgePhotos(api, items.map((x) => kenmerkOf(x.link)?.value || ''));
  if (!items.length) return null;
  return (
    <section className="shop-sg-section shop-sg-leeftijden" aria-labelledby={s.title ? id : undefined} aria-label={s.title ? undefined : tNL("Op leeftijd")}>
      {s.title && <h2 id={id} className="shop-sg-h2">{s.title}</h2>}
      <ul className="shop-sg-rondjes">
        {items.map((x, i) => {
          const l = splitLabel(x.label);
          return (
            <li key={`${x.label}-${i}`}>
              <ThemeLink link={x.link} root={root} go={go} className="shop-sg-rondje" style={{ '--tint': tintAt(i) }}>
                <span className="shop-sg-rondje-foto">{imgs[i] && <img {...sized(imgs[i], '130px', 480, 320)} alt="" loading="lazy" width="200" height="200" />}</span>
                <span className="shop-sg-rondje-label"><b>{l.before ? `${l.before} ${l.big}` : l.big}</b>{l.small && <span>{l.small}</span>}</span>
              </ThemeLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ── Thema's: boogvormige tegels ──────────────────────────────────────────────
function ThemeTile({ api, tile, i, root, go }) {
  const own = safeImg(tile.image);
  const auto = useAutoImage(api, linkSource(tile.link), !own);
  const img = own || auto;
  return (
    <li>
      <ThemeLink link={tile.link} root={root} go={go} className="shop-sg-thema" style={{ '--tint': tintAt(i + 1) }}>
        <span className="shop-sg-thema-foto">{img && <img {...sized(img, '(max-width:640px) 46vw, 320px', 640, 480)} alt={own ? (tile.image_alt || '') : ''} loading="lazy" width="400" height="500" />}</span>
        <span className="shop-sg-thema-naam">{tile.label}<ProIcon name="arrow" size={18} /></span>
      </ThemeLink>
    </li>
  );
}
function ThemeTiles({ api, s, root, go }) {
  const id = useId();
  const tiles = (s.tiles || []).filter((t) => t?.label && linkHref(t.link));
  if (!tiles.length) return null;
  return (
    <section className="shop-sg-section" aria-labelledby={s.title ? id : undefined} aria-label={s.title ? undefined : tNL("Thema's")}>
      {s.title && <h2 id={id} className="shop-sg-h2">{s.title}</h2>}
      <ul className="shop-sg-themas" style={{ '--n': tiles.length }}>
        {tiles.map((t, i) => <ThemeTile key={`${t.label}-${i}`} api={api} tile={t} i={i} root={root} go={go} />)}
      </ul>
    </section>
  );
}

/** Rij grote blokken (leeftijd, prijs of categorie). overlap: over de onderrand van de foto erboven. */
export function Blocks({ s, root, go, overlap = false }) {
  const id = useId();
  const items = (s.items || []).filter((x) => x?.label && linkHref(x.link));
  if (!items.length) return null;
  return (
    <section className="shop-sg-blocks" data-overlap={overlap ? '1' : '0'} aria-labelledby={s.title ? id : undefined} aria-label={s.title ? undefined : tNL("Snel naar")}>
      <div className="shop-sg-blocks-panel">
        {s.title && <h2 id={id} className="shop-sg-blocks-h">{s.title}</h2>}
        <ul className="shop-sg-blocks-row">
          {items.map((x, i) => {
            const l = splitLabel(x.label);
            return (
              <li key={`${x.label}-${i}`} style={{ '--i': i }}>
                <ThemeLink link={x.link} root={root} go={go} className="shop-sg-block" style={{ background: tintAt(i) }}>
                  {l.before && <span className="shop-sg-block-before">{l.before}</span>}
                  <span className="shop-sg-block-big">{l.big}</span>
                  {l.small && <span className="shop-sg-block-small">{l.small}</span>}
                </ThemeLink>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
/** Automatisch: de hoofdcategorieën als blokken (zelfde vorm, zonder getal). */
function AutoBlocks({ api, s, root, go, overlap }) {
  const cats = useTopCategories(api, Math.max(2, Math.min(8, Number(s.limit) || 4)));
  const items = cats.map((c) => ({ label: c.name, link: { type: 'category', value: c.path, slug: nodeSlug(c) } }));
  return <Blocks s={{ ...s, items }} root={root} go={go} overlap={overlap} />;
}

function CatTile({ api, tile, root, go }) {
  const own = safeImg(tile.image);
  const auto = useAutoImage(api, linkSource(tile.link), !own);
  const img = own || auto;
  return (
    <ThemeLink link={tile.link} root={root} go={go} className="shop-sg-cat">
      <span className="shop-sg-cat-media">{img && <img {...sized(img, '(max-width:640px) 46vw, 320px', 640, 480)} alt={own ? (tile.image_alt || '') : ''} loading="lazy" />}</span>
      <span className="shop-sg-cat-label">{tile.label}</span>
    </ThemeLink>
  );
}
function CatTiles({ api, s, root, go }) {
  const id = useId();
  const auto = s.mode === 'auto';
  const cats = useTopCategories(api, Math.max(2, Math.min(6, Number(s.limit) || 6)), auto);
  const tiles = auto ? cats.map((c) => ({ label: c.name, link: { type: 'category', value: c.path, slug: nodeSlug(c) } })) : (s.tiles || []).filter((t) => t?.label && linkHref(t.link));
  if (!tiles.length) return null;
  return (
    <section className="shop-sg-section" aria-labelledby={s.title ? id : undefined} aria-label={s.title ? undefined : tNL("Categorieën")}>
      {s.title && <h2 id={id} className="shop-sg-h2">{s.title}</h2>}
      <div className="shop-sg-cats" style={{ '--n': tiles.length }}>
        {tiles.map((t, i) => <CatTile key={`${t.label}-${i}`} api={api} tile={t} root={root} go={go} />)}
      </div>
    </section>
  );
}

function Story({ s, root, go }) {
  const img = safeImg(s.image);
  return (
    <section className="shop-sg-section shop-sg-story" data-side={s.image_position === 'right' ? 'right' : 'left'} data-image={img ? '1' : '0'}>
      {img && <div className="shop-sg-story-media"><img {...sized(img, '(max-width:640px) 240px, 45vw', 960, 640)} alt={s.image_alt || ''} loading="lazy" /></div>}
      <div className="shop-sg-story-text">
        {s.title && <h2 className="shop-sg-h2">{s.title}</h2>}
        <Paras text={s.text} />
        {s.button_label && linkHref(s.link) && <ThemeLink link={s.link} root={root} go={go} className="shop-btn">{s.button_label}</ThemeLink>}
      </div>
    </section>
  );
}

function Usps({ s }) {
  return (
    <section className="shop-sg-section" aria-label={tNL("Voordelen")}>
      <ul className="shop-sg-usps">
        {(s.items || []).map((x, i) => (
          <li key={`${x.text}-${i}`}><span className="shop-sg-usp-icon" style={{ background: tintAt(i) }}><ProIcon name={x.icon} size={18} /></span>
            <span><b>{x.text}</b>{x.detail && <small>{x.detail}</small>}</span></li>
        ))}
      </ul>
    </section>
  );
}

function Faq({ s, root, go }) {
  const id = useId();
  return (
    <section className="shop-sg-section shop-sg-faq" aria-labelledby={id}>
      <div>
        <h2 id={id} className="shop-sg-h2">{s.title || tNL("Veelgestelde vragen")}</h2>
        {s.text && <p className="shop-sg-muted">{s.text}</p>}
        {s.link_label && linkHref(s.link) && <ThemeLink link={s.link} root={root} go={go} className="shop-btn">{s.link_label}</ThemeLink>}
      </div>
      <div className="shop-sg-faq-list">
        {(s.items || []).map((x, i) => (
          <details key={`${x.question}-${i}`}>
            <summary>{x.question}<span className="shop-sg-faq-mark" aria-hidden="true" /></summary>
            <p>{x.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Sectie in deze stijl, of undefined als de soort hier geen eigen vorm heeft (dan rendert HomeSections hem zelf).
 * ctx: { api, root, go, first (mag de h1 zijn), prev (soort van de sectie ervoor), prevImage (had die een foto),
 *   finder (deze hero is de cadeauzoeker: de eerste hero op de homepage), prevFinder (de sectie ervoor was dat),
 *   sections (alle secties van de pagina, voor de leeftijden in de cadeauzoeker) }.
 */
export function renderSpeelgoedSection(sec, i, ctx) {
  const s = sec.settings || {};
  const k = sec.id || `${sec.type}-${i}`;
  const { api, root, go } = ctx;
  switch (sec.type) {
    case 'hero': return ctx.finder
      ? <GiftFinder key={k} api={api} s={s} root={root} go={go} first={!!ctx.first} sections={ctx.sections || []} />
      : <Hero key={k} s={s} root={root} go={go} first={!!ctx.first} />;
    case 'category_finder': {
      const overlap = ctx.prev === 'hero' && !!ctx.prevImage && !ctx.prevFinder;
      if (s.mode === 'manual' && (s.items || []).length && s.items.every((x) => kenmerkOf(x?.link))) return <AgeCircles key={k} api={api} s={s} root={root} go={go} />;
      return s.mode === 'manual' ? <Blocks key={k} s={s} root={root} go={go} overlap={overlap} /> : <AutoBlocks key={k} api={api} s={s} root={root} go={go} overlap={overlap} />;
    }
    case 'category_tiles': return s.mode === 'manual' ? <ThemeTiles key={k} api={api} s={s} root={root} go={go} /> : <CatTiles key={k} api={api} s={s} root={root} go={go} />;
    case 'text_image': return <Story key={k} s={s} root={root} go={go} />;
    case 'usp_bar': return s.items?.length ? <Usps key={k} s={s} /> : null;
    case 'faq': return s.items?.length ? <Faq key={k} s={s} root={root} go={go} /> : null;
    default: return undefined;
  }
}

// ── Categoriekop ─────────────────────────────────────────────────────────────
/**
 * Kop van een categorie- of overzichtspagina (layout.category_header = 'speelgoed'): kruimelpad, titel met aantal,
 * de leeftijden als filterknoppen (kenmerk leeftijd, één tegelijk; nog een klik = uit) en de subcategorieën.
 * attrs: /attributes van de winkel; attr: gekozen kenmerk "sleutel=waarde"; onAttr(nieuwe waarde of '').
 */
export function SpeelgoedCategoryHead({ crumbs = [], title, total = null, kids = [], attrs = [], attr = '', onAttr, root = '', go }) {
  const age = ageAttr(attrs);
  const [ak, av] = String(attr || '').split('=');
  const open = (to) => (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); go(to); };
  const values = age ? [...age.values].map((v) => (typeof v === 'object' ? v.value : v)).filter(Boolean) : [];
  values.sort((a, b) => (Number(String(a).match(/\d+/)?.[0] || 0) * (/maand/i.test(a) ? 1 / 12 : 1)) - (Number(String(b).match(/\d+/)?.[0] || 0) * (/maand/i.test(b) ? 1 / 12 : 1)));
  return (
    <div className="shop-sg-cathead">
      {crumbs.length > 1 && (
        <nav aria-label={tNL("Kruimelpad")} className="shop-sg-crumbs">
          {crumbs.map((c, i) => (i === crumbs.length - 1
            ? <span key={c.to} aria-current="page">{c.label}</span>
            : <React.Fragment key={c.to}><a href={`${root}${c.to}`} onClick={open(c.to)}>{c.label}</a><span aria-hidden="true">/</span></React.Fragment>))}
        </nav>
      )}
      <div className="shop-sg-cathead-title">
        <h1 className="shop-sg-display">{title}</h1>
        {/* Regel staat er al tijdens het laden, zodat de knoppen eronder niet verspringen. */}
        <span className="shop-sg-muted">{total == null ? '\u00a0' : (total === 1 ? tNL("1 product") : tNLt`${total} producten`)}</span>
      </div>
      {/* Tijdens het laden (nog geen aantal of nog geen kenmerken) een lege leeftijdsrij van dezelfde hoogte. */}
      {values.length === 0 && onAttr && (total == null || !attrs.length) && <div className="shop-sg-agefilter" aria-hidden="true" />}
      {values.length > 0 && onAttr && (
        <div className="shop-sg-agefilter" role="group" aria-label={age.label || tNL("Leeftijd")}>
          <span className="shop-sg-agefilter-label">{age.label || tNL("Leeftijd")}</span>
          {values.map((v, i) => {
            const on = ak === age.key && av === v;
            return <button key={v} type="button" aria-pressed={on} className="shop-sg-agechip" style={on ? undefined : { background: tintAt(i) }} onClick={() => onAttr(on ? '' : `${age.key}=${v}`)}>{v}</button>;
          })}
        </div>
      )}
      {kids == null && <div className="shop-sg-subcats" aria-hidden="true" />}
      {kids?.length > 0 && (
        <ul className="shop-sg-subcats" aria-label={tNL("Categorieën")}>
          {kids.map((n) => <li key={n.path}><a href={`${root}/categorie/${nodeSlug(n)}`} onClick={open(`/categorie/${nodeSlug(n)}`)}>{n.name}{n.count != null && <small>{n.count}</small>}</a></li>)}
        </ul>
      )}
    </div>
  );
}
