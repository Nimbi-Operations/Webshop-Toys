// Winkelier tonen aan klanten (Widgets > Productpagina en winkelwagen). Uit: de winkel verkoopt onder eigen naam en de
// klant ziet nergens welke winkelier erachter zit. De backend haalt de namen ook uit de API; dit verbergt de regels
// ("Verkocht en verzonden door", verzending per winkel, zending per winkel) die dan geen zin meer hebben.
let hidden = false;
export const setMerchantHidden = (v) => { hidden = !!v; };
export const merchantHidden = () => hidden;
/** Widgetconfig zoals de winkel hem gebruikt: met verborgen winkelier ook geen winkelier-reviews en andere aanbieders. */
export function withMerchantPrivacy(cfg) {
  if (!cfg || cfg.show_merchant?.enabled !== false) return cfg;
  return { ...cfg, reviews: { ...(cfg.reviews || {}), merchant_reviews: false }, other_sellers: { enabled: false } };
}
