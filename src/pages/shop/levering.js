// Verwachte levering en retourtermijn in de winkel: teksten uit de losse velden van de server
// (backend shipping/levertijd.js en marketplace/returnRules.js), vertaald met tNL.
//   Voor 16:00 besteld, morgen in huis · Bezorgd op do 10 dec · Bezorgd tussen do 10 en ma 14 dec
// kind 'text': de eigen tekst van de leverancier (geen datums bekend), zoals hij is.

import { tNL, tNLt, datumLocale } from '../../i18n/tNL';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const fmt = (iso, opts) => {
  try { return new Date(`${iso}T12:00:00Z`).toLocaleDateString(datumLocale(), { timeZone: 'UTC', ...opts }).replace(/\./g, '').replace(/,/g, ''); } catch { return iso; }
};
/** "do 10 dec" */
export const shortDay = (iso) => (DAY.test(String(iso || '')) ? fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }) : '');
/** "do 10" (eerste dag van een reeks binnen dezelfde maand) */
const dayOnly = (iso) => fmt(iso, { weekday: 'short', day: 'numeric' });

/** Eén regel tekst bij een levering-uitkomst ({ kind, from, until, cutoff, order_within_minutes, text }), of null. */
export function deliveryText(e) {
  if (!e || typeof e !== 'object') return null;
  if (e.kind === 'text') return e.text ? String(e.text) : null;
  if (!DAY.test(String(e.from || ''))) return e.text || null;
  const early = e.cutoff && e.order_within_minutes != null;
  if (e.kind === 'today') return early ? tNLt`Voor ${e.cutoff} besteld, vandaag in huis` : tNL('Vandaag in huis');
  if (e.kind === 'tomorrow') return early ? tNLt`Voor ${e.cutoff} besteld, morgen in huis` : tNL('Morgen in huis');
  if (e.kind === 'range' && DAY.test(String(e.until || '')) && e.until !== e.from) {
    const first = e.from.slice(0, 7) === e.until.slice(0, 7) ? dayOnly(e.from) : shortDay(e.from);
    return tNLt`Bezorgd tussen ${first} en ${shortDay(e.until)}`;
  }
  return tNLt`Bezorgd op ${shortDay(e.from)}`;
}

/** Leveringen per winkelier uit een offerte (quote.parts[].delivery) als [{ key, name, text }]. */
export function partDeliveries(parts = []) {
  return (parts || []).map((p, i) => ({ key: p.merchant?.slug || p.merchant?.name || i, name: p.merchant?.name || null, text: deliveryText(p.delivery) }))
    .filter((x) => x.text);
}

/** Bedenktijd voor het vinkje op de productpagina: seizoensregel gaat voor, anders "X dagen bedenktijd". */
export function returnCheckText(info) {
  const rp = info?.return_policy;
  if (rp?.season?.usp && rp.season.return_until) return tNLt`Retourneren tot ${longDay(rp.season.return_until)}`;
  const days = rp?.days ?? info?.return_days;
  return days ? tNLt`${days} dagen bedenktijd` : null;
}
/** Tekst voor USP-balk en aankondiging als er een seizoensregel geldt, anders null. */
export function seasonUsp(info) {
  const s = info?.return_policy?.season;
  return s?.usp && s.return_until ? tNLt`Nu besteld, retourneren tot ${longDay(s.return_until)}` : null;
}
export function seasonAnnouncement(info) {
  const s = info?.return_policy?.season;
  return s?.announce && s.return_until ? tNLt`Nu besteld, retourneren tot ${longDay(s.return_until)}` : null;
}
/** "31 januari" (met jaar als het niet dit jaar is). */
export function longDay(iso) {
  if (!DAY.test(String(iso || ''))) return '';
  const thisYear = String(new Date().getFullYear()) === iso.slice(0, 4);
  return fmt(iso, { day: 'numeric', month: 'long', ...(thisYear ? {} : { year: 'numeric' }) });
}
/**
 * USP-items met de seizoensregel: het retour-item (icoon return, of tekst over retour/bedenktijd) krijgt de tekst
 * "Nu besteld, retourneren tot ..."; zonder retour-item komt hij vooraan. Geen regel actief: de items zoals ingesteld.
 */
export function withSeasonUsp(items, info) {
  const text = seasonUsp(info);
  const list = Array.isArray(items) ? items : [];
  if (!text) return list;
  const i = list.findIndex((x) => x?.icon === 'return' || /retour|bedenktijd/i.test(String(x?.text || '')));
  if (i < 0) return [{ icon: 'return', text }, ...list];
  return list.map((x, k) => (k === i ? { ...x, text, detail: undefined } : x));
}
const euro = (v) => `€ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
/**
 * Uitleg retourneren en herroepen (afrekenen, retourpagina): bedenktijd, de regel voor dit land en een
 * seizoensregel die nu geldt. Feitelijk; de zinnen staan vertaald in de woordenlijsten.
 */
export function returnPolicyLines(info, country = null) {
  const rp = info?.return_policy;
  if (!rp) return [];
  const cc = String(country || '').toUpperCase();
  const c = cc ? rp.countries?.[cc] : null;
  const days = c?.days ?? rp.days;
  const out = [];
  if (days != null) out.push(tNLt`Je hebt ${days} dagen bedenktijd.`);
  if (c?.cost === 'free') out.push(tNL("Retourneren is gratis."));
  else if (c?.cost === 'fixed') out.push(tNLt`Een retourlabel kost ${euro(c.amount)}.`);
  else if (c?.cost === 'customer') out.push(tNL("Je stuurt zelf terug en betaalt de verzending."));
  const s = rp.season;
  if (s?.ordered_from && s?.ordered_until && s?.return_until) {
    out.push(tNLt`Besteld van ${longDay(s.ordered_from)} tot en met ${longDay(s.ordered_until)}: retourneren kan tot en met ${longDay(s.return_until)}.`);
  }
  return out;
}
