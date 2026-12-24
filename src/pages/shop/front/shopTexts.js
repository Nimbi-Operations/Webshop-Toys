// Winkelteksten in de taal van de bezoeker. Het thema heeft per taal een woordenlijst (theme.translations:
// { de: { "Nederlandse tekst": "vertaling" } }), in te vullen in Winkelinrichting > Vertalingen. Hier staat welke
// velden van het thema tekst zijn, en hoe het thema en de categorieboom vertaald worden. Ontbreekt een tekst in
// de woordenlijst, dan probeert de winkel de zinnenlijst van het platform (tNL) en anders blijft de eigen tekst staan.
import { tNL } from '../../../i18n/tNL';
import { taalKeten, intlLocale } from '../../../i18n/talen';

/** Talen van de winkel (zelfde als in Nimbi zelf). short = wat de taalkeuze in de footer toont. */
export const SHOP_LANGUAGES = Object.freeze([
  { code: 'nl', short: 'NL', name: 'Nederlands' },
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'de', short: 'DE', name: 'Deutsch' },
  { code: 'fr', short: 'FR', name: 'Français' },
  { code: 'es-ES', short: 'ES', name: 'Español (España)' },
  { code: 'es-419', short: 'LA', name: 'Español (Latinoamérica)' },
]);
/** Talen waarvoor de winkelier vertalingen invult (Nederlands is de bron). */
export const TEXT_LANGUAGES = SHOP_LANGUAGES.filter((l) => l.code !== 'nl');
const CODES = new Set(SHOP_LANGUAGES.map((l) => l.code));

/** ?lang=… of een opgeslagen keuze → taal van de winkel; es = Spanje, onbekend = null. */
export function shopLanguageCode(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  const low = s.toLowerCase().replace('_', '-');
  if (low === 'es' || low === 'es-es') return 'es-ES';
  if (low === 'es-419' || low === 'es-la') return 'es-419';
  return CODES.has(low) ? low : null;
}

// Velden in het thema die tekst voor de bezoeker zijn (zelfde namen als text() in backend storefront/theme.js).
// Alles anders (links, bronnen, kleuren, merknamen in filters, blogtags) blijft zoals het is.
const TEXT_KEYS = new Set(['title', 'text', 'image_alt', 'eyebrow', 'button_label', 'link_label', 'label', 'question', 'answer', 'detail',
  'tagline', 'badge', 'copyright', 'about', 'logo_alt', 'hours', 'subtitle', 'description', 'heading']);
const LIST_KEYS = new Set(['highlights']);
const SKIP_KEYS = new Set(['translations', 'colors', 'typography', 'buttons', 'layout', 'source', 'font_css', 'font_css_all', 'fonts']);

function walk(v, key, fn, keys = TEXT_KEYS) {
  if (typeof v === 'string') return keys.has(key) ? fn(v) : v;
  if (Array.isArray(v)) return v.map((x) => (typeof x === 'string' ? (LIST_KEYS.has(key) ? fn(x) : x) : walk(x, null, fn, keys)));
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = SKIP_KEYS.has(k) ? x : walk(x, k, fn, keys);
    return o;
  }
  return v;
}

/** Woordenlijst voor een taal: eigen taal boven de terugvaltaal (es-ES → es-419 → en), zoals in Nimbi zelf. */
export function shopDict(theme, lang) {
  const all = theme?.translations;
  if (!lang || lang === 'nl' || !all || typeof all !== 'object') return null;
  const keten = taalKeten(lang).filter((c) => all[c] && typeof all[c] === 'object');
  if (!keten.length) return null;
  return Object.assign({}, ...keten.reverse().map((c) => all[c]));
}

/** Eén tekst: woordenlijst van de winkel, anders de zinnenlijst van het platform, anders de tekst zelf. */
export function shopText(dict, s) {
  if (typeof s !== 'string' || !s) return s;
  const hit = dict ? dict[s] ?? dict[s.trim()] : undefined;
  return typeof hit === 'string' && hit ? hit : tNL(s);
}

/** Het thema met vertaalde teksten (Nederlands: ongewijzigd). */
export function translateTheme(theme, dict, lang) {
  if (!theme || !lang || lang === 'nl') return theme;
  return walk(theme, null, (s) => shopText(dict, s));
}

/**
 * Categorieboom (uit /categories) met vertaalde namen. Pad en adres blijven Nederlands (die zijn de sleutel);
 * name_nl houdt de eigen naam vast voor code die op de naam kiest (doelgroep Dames/Heren/Kinderen in de titel).
 */
export function translateTree(tree, dict, lang) {
  if (!Array.isArray(tree) || !lang || lang === 'nl') return tree;
  const map = (nodes) => (nodes || []).map((n) => ({ ...n, name_nl: n.name, name: shopText(dict, n.name), children: map(n.children) }));
  return map(tree);
}

/** Alle teksten die vertaald kunnen worden: uit het thema, de namen in de categorieboom en losse teksten
 * (widgetinstellingen, retourtekst bij het afrekenen), elk één keer. */
export function collectShopTexts(theme, tree = [], extra = []) {
  const seen = new Set();
  const add = (s) => { const t = typeof s === 'string' ? s.trim() : ''; if (t && /\p{L}/u.test(t)) seen.add(t); return s; };
  walk(theme || {}, null, add);
  const names = (nodes) => { for (const n of nodes || []) { add(n?.name); names(n?.children); } };
  names(tree);
  for (const s of extra || []) add(s);
  return [...seen];
}

// Huidige woordenlijst voor plekken buiten het thema (bijv. een categorienaam in het kruimelpad of de titel).
// ShopPage zet hem bij elke weergave, vóór de onderdelen die hem gebruiken.
let current = null;
let currentLang = 'nl';
export function setShopTexts(dict, lang = 'nl') { current = dict; currentLang = lang || 'nl'; }
export function tShop(s) { return currentLang === 'nl' ? s : shopText(current, s); }
export const shopTextsKey = () => `${currentLang}:${current ? Object.keys(current).length : 0}`;

/** Locale voor datums en getallen in de winkel: de taal van de bezoeker (Nederlands: nl-NL). */
export const shopLocale = () => intlLocale(currentLang || 'nl');
/** Landnaam in de taal van de bezoeker (NL → Nederland, Netherlands, Niederlande). */
export function countryName(code) {
  if (!code) return '';
  try { return new Intl.DisplayNames([shopLocale()], { type: 'region' }).of(code) || code; } catch { return code; }
}

// Teksten in de widgetinstellingen (/widgets/config): nieuwsbrief, assistent, reviewuitleg, klantfoto's.
const CONFIG_KEYS = new Set(['title', 'text', 'verification_text', 'consent_text', 'greeting', 'name']);
export function translateWidgetConfig(cfg) {
  if (!cfg || currentLang === 'nl') return cfg;
  return walk(cfg, null, (s) => shopText(current, s), CONFIG_KEYS);
}
/** De teksten uit de widgetinstellingen, voor de lijst in Winkelinrichting > Vertalingen. */
export function collectConfigTexts(cfg) {
  const out = [];
  walk(cfg || {}, null, (s) => { out.push(s); return s; }, CONFIG_KEYS);
  return out;
}
