// Language register of the storefront: which languages exist, which Intl locale they use for dates
// and amounts, and which languages they fall back on when a sentence has no translation.
// Regional variant: es-ES (Spain) falls back on es-419 (Latin American Spanish).
// Per language: woorden = storefront phrases (src/i18n/phrases), fouten = server messages (src/i18n/errors).
// Times are always 24-hour (-u-hc-h23 for es-419). euro: locale for euro amounts when it differs from intl.
// No React: safe at module level.

export const TALEN = {
  nl: { intl: 'nl-NL', keten: [], live: true },
  en: {
    intl: 'en-GB', keten: [], live: true,
    woorden: () => import('./phrases/en.json'),
    fouten: () => import('./errors/en.json'),
  },
  'es-419': {
    intl: 'es-419-u-hc-h23', euro: 'es-ES', keten: ['en'], live: true,
    woorden: () => import('./phrases/es-419.json'),
    fouten: () => import('./errors/es-419.json'),
  },
  'es-ES': {
    intl: 'es-ES', keten: ['es-419', 'en'], live: true,
    woorden: () => import('./phrases/es-ES.json'),
    fouten: () => import('./errors/es-ES.json'),
  },
  de: {
    intl: 'de-DE', keten: ['en'], live: true,
    woorden: () => import('./phrases/de.json'),
    fouten: () => import('./errors/de.json'),
  },
  fr: {
    intl: 'fr-FR', keten: ['en'], live: true,
    woorden: () => import('./phrases/fr.json'),
    fouten: () => import('./errors/fr.json'),
  },
};

// Een kale taalcode zonder eigen regel: welke registertaal hij bedoelt.
// Ook voluit geschreven taalnamen (een taalmodel geeft soms 'english' door).
const ALIAS = {
  es: 'es-419', spanish: 'es-419', espanol: 'es-419', 'español': 'es-419',
  en: 'en', eng: 'en', english: 'en', engels: 'en',
  nl: 'nl', nld: 'nl', dutch: 'nl', nederlands: 'nl',
  de: 'de', deu: 'de', ger: 'de', german: 'de', deutsch: 'de', duits: 'de',
  fr: 'fr', fra: 'fr', fre: 'fr', french: 'fr', francais: 'fr', 'français': 'fr', frans: 'fr',
};

const baseCode = (v) => String(v).split(/[-_]/)[0].toLowerCase();

// 'es-co', 'es_CO', 'ES-co' -> 'es-CO'; onbekend -> null.
function registerCode(code) {
  const laag = String(code).replace('_', '-').toLowerCase();
  return Object.keys(TALEN).find((k) => k.toLowerCase() === laag) || null;
}

/**
 * Zet een taalcode uit localStorage, user.locale of companies.locale om naar
 * een registertaal: exact ('es-CO'), alias ('es' -> 'es-419'), basis ('nl-NL'
 * -> 'nl', 'es-MX' -> 'es-419'). Een taal die het register niet kent houdt
 * haar basiscode ('de-DE' -> 'de'), zoals voorheen.
 */
export function normaliseerTaal(code) {
  // Een Accept-Language-waarde ("en,nl;q=0.9"): alleen de eerste taal telt.
  code = String(code || '').split(/[,;]/)[0].trim();
  if (!code || code.length < 2) return null;
  const exact = registerCode(code);
  if (exact) return exact;
  const basis = baseCode(code);
  if (ALIAS[basis]) return ALIAS[basis];
  return registerCode(basis) || basis;
}

/** Of de taal voor gebruikers en bedrijven aan mag (zie live hierboven). */
export function isLiveTaal(code) {
  return !!TALEN[code]?.live;
}

/** De taal plus haar terugvaltalen, in zoekvolgorde. Nederlands (de bron) hoort er niet in. */
export function taalKeten(code) {
  if (!code || code === 'nl') return [];
  return [code, ...(TALEN[code]?.keten || [])];
}

/** BCP-47-locale voor Intl/toLocaleString. */
export function intlLocale(code) {
  if (TALEN[code]) return TALEN[code].intl;
  const l = baseCode(code || 'nl');
  return `${l}-${l.toUpperCase()}`;
}

/**
 * Locale voor eurobedragen bij een taalcode: de euronotatie uit het register
 * (es-419: "42,00 €"), anders intlLocale(). Voor pagina's met een eigen taal-
 * parameter; in de app zelf euroLocale() uit tNL.js.
 */
export function euroIntlLocale(code) {
  const c = normaliseerTaal(code) || code;
  return TALEN[c]?.euro || intlLocale(c);
}

/**
 * Voegt de woordenlijsten van een keten samen tot één opzoeklijst: de eerste
 * taal wint, een lege vertaling telt niet (dan geldt de volgende taal).
 * Eén lijst: geen kopie, dezelfde lijst terug.
 */
export function voegKetenSamen(lijsten) {
  const echt = lijsten.filter(Boolean);
  if (echt.length <= 1) return echt[0] || {};
  const uit = {};
  for (let i = echt.length - 1; i >= 0; i--) {
    for (const [k, v] of Object.entries(echt[i])) {
      if (v !== '' && v !== undefined && v !== null) uit[k] = v;
    }
  }
  return uit;
}
