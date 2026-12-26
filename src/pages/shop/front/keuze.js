// Hoe heet de keuze op de productpagina? "Kies eerst een maat" klopt niet bij een opslag, inhoud of uitvoering.
// Een branchestijl geeft zijn eigen naam met keuzeNaam(maten) (front/stijl<Naam>.js).
import { tNL, tNLt } from '../../../i18n/tNL';

const KLEDINGMAAT = /^(xxs|xs|s|m|l|x{1,4}l|\d{1,3}([.,]5)?([/-]\d{1,3})?|one size)$/i;
/** Naam van de keuze zonder branchestijl: kleding- en schoenmaten heten Maat, al het andere Uitvoering. */
export function keuzeNaamVan(maten) {
  const lijst = (maten || []).map((x) => String(x || '').trim()).filter(Boolean);
  return lijst.length && lijst.every((x) => KLEDINGMAAT.test(x)) ? tNL("Maat") : tNL("Uitvoering");
}
/** Melding als er nog niets gekozen is. */
export const kiesMelding = (naam) => (!naam || naam === tNL("Maat") ? tNL("Kies eerst een maat.") : tNLt`Maak eerst een keuze bij ${naam}.`);
/** Filter op maat met de naam die de winkel op de productpagina gebruikt. Een eigen naam uit een filtersjabloon blijft. */
export function maatFilter(f, keuzeNaam) {
  if (f?.key !== 'size' || f.label !== 'Maat' || !keuzeNaam) return f;
  const namen = [...new Set((f.values || []).map((v) => keuzeNaam([v.value])))];
  return namen.length ? { ...f, label: namen.length === 1 ? namen[0] : tNL("Uitvoering") } : f;
}
