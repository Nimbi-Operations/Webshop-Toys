// Twee informatiepagina's die uit de echte instellingen van de winkel komen:
//  - /sortering "Hoe we zoekresultaten sorteren" (Omnibus: belangrijkste parameters voor de volgorde), uit
//    search/merch.js (gewichten, standaardvolgorde, actieve regels). Geen betaalde plaatsingen in Nimbi.
//  - /toegankelijkheid: toegankelijkheidsverklaring (European Accessibility Act, WCAG 2.1 AA), standaard plus de
//    eigen teksten van de eigenaar (Webshop > Instellingen > Juridische teksten).
// De backend geeft codes; de teksten staan hier (vertaalbaar via tNL).

import React, { useEffect, useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { SUB, card, page, Err, day } from './legalUi';

function useLegal(api, path) {
  const [data, setData] = useState(null); const [err, setErr] = useState(null);
  useEffect(() => { let on = true; api(path).then((d) => { if (on) setData(d); }).catch((e) => { if (on) setErr(e); }); return () => { on = false; }; }, [api, path]);
  return { data, err };
}

export const FACTOR_LABELS = {
  relevance: () => tNL("Hoe goed het product past bij je zoekwoorden: naam, merk, categorie en omschrijving"),
  popularity: () => tNL("Hoe vaak het product de afgelopen tijd is bekeken en gekocht"),
  in_stock: () => tNL("Of het product op voorraad is"),
  new: () => tNL("Hoe recent het product aan de winkel is toegevoegd"),
  sale: () => tNL("Of het product in de aanbieding is"),
};
export const LEVEL_LABELS = { high: () => tNL("weegt zwaar"), medium: () => tNL("weegt gemiddeld"), low: () => tNL("weegt licht") };
export const BOOST_LABELS = {
  brand: () => tNL("bepaalde merken"), category: () => tNL("bepaalde categorieën"), merchant: () => tNL("bepaalde verkopers"),
  sale: () => tNL("aanbiedingen"), new: () => tNL("nieuwe producten"), in_stock: () => tNL("producten op voorraad"),
  price_below: () => tNL("producten onder een bepaalde prijs"), price_above: () => tNL("producten boven een bepaalde prijs"),
};
export const SORT_LABELS = {
  relevance: () => tNL("Relevantie"), popular: () => tNL("Populariteit"), newest: () => tNL("Nieuwste eerst"),
  price_asc: () => tNL("Prijs laag naar hoog"), price_desc: () => tNL("Prijs hoog naar laag"), title: () => tNL("Naam"),
};
const label = (map, k) => (map[k] ? map[k]() : k);
const list = (keys, map) => keys.map((k) => label(map, k)).join(', ');

export function RankingInfo({ api }) {
  const { data, err } = useLegal(api, '/legal/ranking');
  return (
    <div style={page}>
      <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>{tNL("Hoe we zoekresultaten sorteren")}</h1>
      <Err text={err?.message} />
      {!data && !err && <p style={{ color: SUB }}>{tNL("Laden…")}</p>}
      {data && (
        <>
          <p style={{ fontSize: 15 }}>{tNLt`Als je zoekt of een categorie bekijkt, staan de producten standaard op ${label(SORT_LABELS, data.default_sort)}. Je kunt de volgorde zelf wijzigen met de keuzelijst Sorteren.`}</p>
          {data.factors?.length > 0 && (
            <section style={card}>
              <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Wat de volgorde bepaalt")}</h2>
              <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
                {data.factors.map((f) => <li key={f.key}>{label(FACTOR_LABELS, f.key)}: {label(LEVEL_LABELS, f.level)}</li>)}
              </ul>
            </section>
          )}
          <section style={card}>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Wat de winkel daarnaast doet")}</h2>
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
              {data.sold_out_last && <li>{tNL("Uitverkochte producten staan achteraan.")}</li>}
              {data.rules?.pinned && <li>{tNL("Bij sommige zoekwoorden of categorieën zet de winkel bepaalde producten bovenaan.")}</li>}
              {data.rules?.hidden && <li>{tNL("Bij sommige zoekwoorden of categorieën laat de winkel bepaalde producten niet zien.")}</li>}
              {data.rules?.boosted_up?.length > 0 && <li>{tNLt`De winkel zet deze producten hoger: ${list(data.rules.boosted_up, BOOST_LABELS)}.`}</li>}
              {data.rules?.boosted_down?.length > 0 && <li>{tNLt`De winkel zet deze producten lager: ${list(data.rules.boosted_down, BOOST_LABELS)}.`}</li>}
              {data.merchant_boost && <li>{tNL("De voorkeur voor bepaalde verkopers is een keuze van de winkel en geen betaalde plaatsing.")}</li>}
              {!data.paid && <li>{tNL("We tonen geen betaalde plaatsingen in de zoekresultaten.")}</li>}
            </ul>
          </section>
          {data.sorts?.length > 0 && <p style={{ fontSize: 14, color: SUB }}>{tNLt`Andere volgordes die je kunt kiezen: ${list(data.sorts.filter((s) => s !== data.default_sort), SORT_LABELS)}.`}</p>}
          {data.extra && <section style={card}><p style={{ margin: 0, whiteSpace: 'pre-line' }}>{data.extra}</p></section>}
        </>
      )}
    </div>
  );
}

export const MEASURE_LABELS = {
  skip_link: () => tNL("Een link Naar de inhoud als eerste element, zodat je het menu kunt overslaan."),
  focus_visible: () => tNL("Een zichtbare rand rond het element dat de toetsenbordfocus heeft."),
  keyboard_menu: () => tNL("Menu's en keuzelijsten werken met het toetsenbord en sluiten met Escape."),
  aria_labels: () => tNL("Knoppen met alleen een pictogram hebben een naam voor schermlezers."),
  form_labels: () => tNL("Elk invoerveld heeft een zichtbare naam."),
  error_messages: () => tNL("Foutmeldingen staan bij het veld en worden door schermlezers voorgelezen."),
  alt_text: () => tNL("Productfoto's hebben een beschrijving met de productnaam en de kleur."),
  lang: () => tNL("De taal van de pagina is ingesteld, zodat schermlezers de juiste uitspraak gebruiken."),
  dialogs: () => tNL("Vensters houden de focus vast, sluiten met Escape en zetten de focus daarna terug."),
  contrast_check: () => tNL("De kleuren van de winkel worden gecontroleerd op voldoende contrast."),
  zoom: () => tNL("De pagina's passen zich aan bij inzoomen en op kleine schermen."),
};
export const LIMITATION_LABELS = {
  merchant_content: () => tNL("Foto's en omschrijvingen van verkopers hebben niet altijd een volledige beschrijving."),
  pdf: () => tNL("Pdf-bestanden, zoals facturen, zijn mogelijk niet volledig toegankelijk."),
  third_party: () => tNL("Onderdelen van andere partijen, zoals betaalpagina's en kaarten, vallen buiten onze controle."),
  video_captions: () => tNL("Video's hebben niet altijd ondertiteling."),
};
const STATUS = {
  full: () => tNL("Deze winkel voldoet volgens onze eigen controle aan WCAG 2.1 niveau AA."),
  partial: () => tNL("Deze winkel voldoet gedeeltelijk aan WCAG 2.1 niveau AA. Hieronder staat wat we doen en wat nog niet goed werkt."),
  none: () => tNL("Deze winkel voldoet nog niet aan WCAG 2.1 niveau AA. We werken eraan. Hieronder staat wat we al doen."),
};

export function AccessibilityStatement({ api }) {
  const { data, err } = useLegal(api, '/legal/accessibility');
  return (
    <div style={page}>
      <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>{tNL("Toegankelijkheidsverklaring")}</h1>
      <Err text={err?.message} />
      {!data && !err && <p style={{ color: SUB }}>{tNL("Laden…")}</p>}
      {data && (
        <>
          <p style={{ fontSize: 15 }}>{data.intro || tNLt`We willen dat iedereen ${data.shop || tNL("deze winkel")} kan gebruiken, ook met een schermlezer, alleen een toetsenbord of vergroting.`}</p>
          <p style={{ fontSize: 15 }}>{(STATUS[data.status] || STATUS.partial)()}</p>
          <section style={card}>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Wat we doen")}</h2>
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
              {(data.measures || []).map((m) => (MEASURE_LABELS[m] ? <li key={m}>{MEASURE_LABELS[m]()}</li> : null))}
            </ul>
            {data.measures_extra && <p style={{ marginBottom: 0, whiteSpace: 'pre-line' }}>{data.measures_extra}</p>}
          </section>
          <section style={card}>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Wat nog niet goed werkt")}</h2>
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
              {(data.limitations || []).map((m) => (LIMITATION_LABELS[m] ? <li key={m}>{LIMITATION_LABELS[m]()}</li> : null))}
            </ul>
            {data.limitations_extra && <p style={{ marginBottom: 0, whiteSpace: 'pre-line' }}>{data.limitations_extra}</p>}
          </section>
          <section style={card}>
            <h2 style={{ fontSize: 17, marginTop: 0 }}>{tNL("Iets werkt niet voor jou?")}</h2>
            <p style={{ marginTop: 0 }}>{tNL("Laat het ons weten. We zoeken samen met je naar een oplossing en passen de winkel waar mogelijk aan.")}</p>
            {data.contact?.email && <p style={{ margin: '4px 0' }}>{tNL("E-mail")}: <a href={`mailto:${data.contact.email}`}>{data.contact.email}</a></p>}
            {data.contact?.phone && <p style={{ margin: '4px 0' }}>{tNL("Telefoon")}: <a href={`tel:${String(data.contact.phone).replace(/[^+\d]/g, '')}`}>{data.contact.phone}</a></p>}
          </section>
          <p style={{ fontSize: 13, color: SUB }}>
            {tNLt`Norm: ${data.standard}.`}{' '}
            {data.reviewed_at ? tNLt`Laatst gecontroleerd op ${day(data.reviewed_at)}.` : tNLt`Opgesteld op ${day(data.generated_at)}.`}
          </p>
        </>
      )}
    </div>
  );
}
