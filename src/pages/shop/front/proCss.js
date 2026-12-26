// Vaste CSS voor de stijl High-end (layout 'pro', category_header 'hero', secties spotlight/brand_feature/
// category_finder/faq en de pro-varianten van USP-balk, nieuwsbrief en footer). Alleen klassen met shop-pro- of
// shop-cat-: winkels die deze stijl niet gebruiken merken er niets van. Kleuren, letters en hoeken komen uit de
// themavariabelen (--shop-*), zodat elke winkelier de stijl in zijn eigen kleuren kan gebruiken. Donkere vlakken
// gebruiken de knopkleur met de knoptekst: dat paar is altijd op contrast gecontroleerd (theme.js contrastReport).

const wrap = 'max-width:var(--shop-max,1180px);margin:0 auto;padding-left:var(--pro-pad);padding-right:var(--pro-pad);box-sizing:border-box;';
const onDark = (pct) => `color-mix(in srgb,var(--shop-button-text,#fff) ${pct}%,transparent)`;

export function proCss(s) {
  return [
    `${s}{--pro-r:calc(var(--shop-radius,0px) + 6px);--pro-r-lg:calc(var(--shop-radius,0px) + 10px);--pro-pad:clamp(16px,3vw,32px);--pro-ease:cubic-bezier(.22,1,.36,1);--pro-ok:#2f8f5b;--pro-low:#c9861a}`,
    `${s}:has(.shop-cat-hero){overflow-x:clip}`,
    `${s} .shop-pro-wrap{${wrap}}`,
    `${s} .shop-pro-eyebrow{display:block;font-size:11px;letter-spacing:.2em;text-transform:uppercase;font-weight:600;color:var(--shop-muted);margin:0}`,
    `${s} .shop-pro-display{font-family:var(--shop-font-heading);font-weight:500;letter-spacing:-.012em;line-height:1.02;margin:0;color:inherit}`,
    `${s} .shop-pro-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 22px;border-radius:var(--shop-radius,0);border:1px solid var(--shop-primary);`
      + `background:var(--shop-primary);color:var(--shop-button-text);font:inherit;font-size:14.5px;font-weight:600;text-decoration:none;white-space:nowrap;cursor:pointer;transition:filter .2s,transform .2s,background .2s,color .2s}`,
    `${s} .shop-pro-btn:hover{filter:brightness(1.18)}`,
    `${s} .shop-pro-btn--ghost{background:transparent;color:var(--shop-text);border-color:var(--shop-border)}${s} .shop-pro-btn--ghost:hover{filter:none;border-color:var(--shop-text)}`,
    `${s} .shop-pro-btn--light{background:var(--shop-button-text);color:var(--shop-primary);border-color:var(--shop-button-text)}`,
    `${s} .shop-pro-btn--outline-light{background:transparent;color:var(--shop-button-text);border-color:${onDark(35)}}${s} .shop-pro-btn--outline-light:hover{border-color:var(--shop-button-text);filter:none}`,
    `${s} .shop-pro-round{width:44px;height:44px;border-radius:50%;display:inline-grid;place-items:center;border:1px solid var(--shop-border);background:var(--shop-bg);color:var(--shop-text);cursor:pointer;`
      + `text-decoration:none;position:relative;transition:background .2s,color .2s,border-color .2s;padding:0}`,
    `${s} .shop-pro-round:hover{border-color:var(--shop-text)}`,
    `${s} .shop-pro-round--glass{background:color-mix(in srgb,var(--shop-bg) 82%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 6px 20px -8px rgba(0,0,0,.25)}`,
    `${s} .shop-pro-round--glass:hover{background:var(--shop-primary);color:var(--shop-button-text);border-color:var(--shop-primary)}`,
    `${s} .shop-pro-pill{display:inline-flex;align-items:center;align-self:flex-start;gap:6px;padding:5px 11px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.14em;`
      + `text-transform:uppercase;background:var(--shop-primary);color:var(--shop-button-text);line-height:1.2}`,
    `${s} .shop-pro-pill--light{background:var(--shop-bg);color:var(--shop-text)}${s} .shop-pro-pill--sale{background:var(--shop-sale);color:#fff}`,
    `${s} .shop-pro-checks{list-style:none;margin:0;padding:0;display:grid;gap:10px}`,
    `${s} .shop-pro-checks li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45}${s} .shop-pro-checks svg{color:var(--shop-accent);margin-top:1px}`,
    `${s} .shop-pro-stock{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--shop-muted)}`,
    `${s} .shop-pro-dot{width:8px;height:8px;border-radius:50%;background:var(--pro-ok);flex:none}${s} .shop-pro-dot[data-state="low"]{background:var(--pro-low)}${s} .shop-pro-dot[data-state="out"]{background:var(--shop-muted)}`,
    `${s} .shop-pro-old{color:var(--shop-muted);text-decoration:line-through;font-weight:400}`,
    `${s} .shop-pro-fade{animation:shop-pro-fade .55s var(--pro-ease) both}@keyframes shop-pro-fade{from{opacity:.35;transform:translateY(4px)}to{opacity:1;transform:none}}`,

    // ── Aankondiging (lopende tekst) en kop ─────────────────────────────────
    `${s} .shop-pro-ann{overflow:hidden;font-size:11.5px;font-weight:500;letter-spacing:.06em;position:relative}`,
    `${s} .shop-pro-ann-track{display:flex;width:max-content;animation:shop-pro-marquee var(--pro-dur,45s) linear infinite}`,
    `${s} .shop-pro-ann:hover .shop-pro-ann-track,${s} .shop-pro-ann:focus-within .shop-pro-ann-track,${s} .shop-pro-ann--paused .shop-pro-ann-track{animation-play-state:paused}`,
    `${s} .shop-pro-ann-group{display:flex;flex:none}${s} .shop-pro-ann-item{display:inline-flex;align-items:center;gap:28px;padding:9px 0 9px 28px;white-space:nowrap}`,
    `${s} .shop-pro-ann-item::after{content:"";width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.5}`,
    `${s} .shop-pro-ann a{color:inherit;text-decoration:underline;text-underline-offset:3px}`,
    `${s} .shop-pro-ann--static{text-align:center;padding:9px 16px}`,
    `@keyframes shop-pro-marquee{to{transform:translateX(-50%)}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-pro-ann-track{animation:none}${s} .shop-pro-ann-pause{display:none!important}${s} .shop-pro-ann-group[aria-hidden="true"]{display:none}}`,
    `${s} .shop-pro-bar{${wrap}display:flex;align-items:center;gap:clamp(12px,2.4vw,32px);padding-top:14px;padding-bottom:14px}`,
    `${s} .shop-pro-bar .shop-pro-search{flex:1 1 auto;max-width:720px;min-width:0;margin:0 auto}`,
    `${s} .shop-pro-search form{display:flex;align-items:center;gap:10px;height:48px;padding:0 5px 0 16px;border:1px solid var(--shop-border);border-radius:var(--pro-r);background:var(--shop-surface);`
      + `transition:border-color .2s,background .2s,box-shadow .2s;color:var(--shop-muted);box-sizing:border-box}`,
    `${s} .shop-pro-search form:focus-within{border-color:var(--shop-text);background:var(--shop-bg);box-shadow:0 0 0 3px color-mix(in srgb,var(--shop-accent) 22%,transparent)}`,
    `${s} .shop-pro-search input{flex:1;min-width:0;height:100%;border:0;background:transparent;font:inherit;font-size:16px;color:var(--shop-text);padding:0}`,
    `${s} .shop-pro-search input:focus-visible{outline:none}${s} .shop-pro-search input::-webkit-search-cancel-button{display:none}`,
    `${s} .shop-pro-search-btn{height:38px;padding:0 18px;border:0;border-radius:max(4px,calc(var(--pro-r) - 5px));background:var(--shop-primary);color:var(--shop-button-text);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}`,
    `${s} .shop-pro-icons{display:flex;align-items:center;gap:8px;margin-left:auto;flex:none}`,
    `${s} .shop-pro-cart{display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 8px 0 16px;border:1px solid var(--shop-border);border-radius:999px;color:var(--shop-text);`
      + `text-decoration:none;font-size:13.5px;font-weight:600;background:var(--shop-bg);transition:border-color .2s}${s} .shop-pro-cart:hover{border-color:var(--shop-text)}`,
    `${s} .shop-pro-count{min-width:26px;height:26px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:var(--shop-primary);color:var(--shop-button-text);font-size:12px;font-weight:700;display:inline-grid;place-items:center}`,
    `${s} .shop-pro-count[data-empty="1"]{background:var(--shop-surface);color:var(--shop-muted)}`,
    `${s} .shop-pro-round .shop-pro-count{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;font-size:12px}`,
    `${s} .shop-pro-nav{border-top:1px solid var(--shop-border)}`,
    `${s} .shop-pro-nav>ul{${wrap}list-style:none;display:flex;align-items:center;gap:clamp(18px,2.4vw,34px);min-height:46px;flex-wrap:wrap;margin-top:0;margin-bottom:0}`,
    `${s} .shop-pro-nav .shop-menu-item>a,${s} .shop-pro-nav .shop-menu-item>button{text-underline-offset:6px;text-decoration-thickness:1px}`,
    `${s} .shop-pro-nav .shop-menu-item>a:hover,${s} .shop-pro-nav .shop-menu-item>button:hover,${s} .shop-pro-nav .shop-menu-item>button[aria-expanded="true"]{text-decoration:underline}`,
    `@media (max-width:800px){${s} .shop-pro-bar{flex-wrap:wrap;gap:10px;padding-top:10px;padding-bottom:10px}${s} .shop-pro-bar .shop-pro-search{order:5;flex-basis:100%;max-width:none}`
      + `${s} .shop-pro-search form{height:44px}${s} .shop-pro-cart-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`
      + `${s} .shop-pro-cart{padding:0 6px 0 12px;gap:6px}${s} .shop-pro-icons .shop-pro-hide-sm{display:none}`
      // Telefoon: menu, logo en winkelwagen op één rij (account en verlanglijst staan in het menu), zoeken eronder.
      + `${s} .shop-pro-bar{flex-wrap:wrap;row-gap:10px}${s} .shop-pro-brandlink{flex:1 1 0;min-width:0;overflow:hidden}`
      + `${s} .shop-pro-brandlink img{height:auto!important;max-height:34px;max-width:100%;object-fit:contain;object-position:left center}`
      + `${s} .shop-pro-brandlink span{font-size:18px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${s} .shop-pro-icons{gap:6px}`
      + `${s} .shop-pro-icons .shop-pro-round{width:40px;height:40px}${s} .shop-pro-cart{height:40px}${s} .shop-pro-bar>.shop-pro-round{width:40px;height:40px;flex:none}`
      + `${s} .shop-pro-search-btn{padding:0 14px}}`,
    // Menu op de telefoon (stijl High-end): account en verlanglijst onderaan.
    `${s} .shop-pro-drawer-links{display:flex;flex-direction:column;gap:2px;padding-top:12px;margin-top:4px;border-top:1px solid var(--shop-border)}`
      + `${s} .shop-pro-drawer-links a{display:flex;align-items:center;gap:10px;padding:10px 0;color:var(--shop-text);text-decoration:none;font-size:15px;font-weight:500}`,

    // ── Homepage: spotlight met kolom, merk, categorieën ─────────────────────
    `${s} .shop-pro-hero{${wrap}display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;padding-top:16px;margin-bottom:28px}`,
    `${s} .shop-pro-hero-aside{display:flex;flex-direction:column;gap:16px;min-width:0}`,
    `${s} .shop-pro-section{${wrap}padding-top:16px;margin-bottom:48px}`,
    `${s} .shop-pro-spot{position:relative;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);min-height:clamp(500px,64vh,620px);border:1px solid var(--shop-border);`
      + `border-radius:var(--pro-r-lg);overflow:hidden;background:var(--shop-bg);height:100%;box-sizing:border-box}`,
    `${s} .shop-pro-spot-media{position:relative;background:var(--shop-surface);display:flex;align-items:center;justify-content:center;padding:clamp(24px,4vw,56px);min-width:0}`,
    `${s} .shop-pro-spot-media>a{display:contents}${s} .shop-pro-spot-media img{max-width:100%;max-height:min(500px,54vh);object-fit:contain;mix-blend-mode:multiply;display:block}`,
    `${s} .shop-pro-spot-badges{position:absolute;top:18px;left:18px;display:flex;gap:6px;z-index:2}`,
    `${s} .shop-pro-spot-prev,${s} .shop-pro-spot-next{position:absolute;top:50%;transform:translateY(-50%);z-index:3}${s} .shop-pro-spot-prev{left:16px}${s} .shop-pro-spot-next{right:16px}`,
    `${s} .shop-pro-spot-pause{position:absolute;right:16px;bottom:12px;z-index:3;width:32px;height:32px}`,
    `${s} .shop-pro-spot-dots{position:absolute;left:18px;bottom:16px;display:flex;align-items:center;gap:6px;z-index:2}`,
    `${s} .shop-pro-spot-dots button{width:22px;height:22px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}`,
    `${s} .shop-pro-spot-dots button::before{content:"";width:7px;height:7px;border-radius:999px;background:var(--shop-text);opacity:.22;transition:width .3s var(--pro-ease),opacity .3s}`,
    `${s} .shop-pro-spot-dots button[aria-current="true"]::before{width:20px;opacity:.9}`,
    `${s} .shop-pro-spot-info{display:flex;flex-direction:column;padding:clamp(22px,3vw,40px);border-left:1px solid var(--shop-border);min-width:0}`,
    `${s} .shop-pro-spot-body{display:flex;flex-direction:column;flex:1;min-height:0}`,
    `${s} .shop-pro-spot-title{font-size:clamp(30px,3.3vw,46px);margin-top:10px}${s} .shop-pro-spot-title a{color:inherit;text-decoration:none}`,
    `${s} .shop-pro-spot .shop-pro-checks{margin:auto 0;padding:24px 0}`,
    `${s} .shop-pro-spot-price{border-top:1px solid var(--shop-border);padding-top:20px;display:grid;gap:8px}`,
    `${s} .shop-pro-price{font-size:clamp(28px,2.7vw,36px);font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1}`,
    `${s} .shop-pro-price--sale{color:var(--shop-sale)}${s} .shop-pro-pricerow{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap}`,
    // Knop en tekstlink naast elkaar; te smal → de link eronder (knoppen breken nooit af).
    `${s} .shop-pro-spot-cta{display:flex;flex-wrap:wrap;align-items:center;gap:12px 22px;margin-top:18px}${s} .shop-pro-spot-cta .shop-pro-btn{flex:0 0 auto}`,
    `${s} .shop-pro-brand{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;min-height:230px;padding:22px;border-radius:var(--pro-r-lg);overflow:hidden;`
      + `text-decoration:none;color:var(--shop-text);background:var(--shop-surface);border:1px solid var(--shop-border);flex:4 1 auto;isolation:isolate;box-sizing:border-box}`,
    `${s} .shop-pro-brand--image{color:#fff;border-color:transparent;background:#141414}`,
    `${s} .shop-pro-brand-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform .9s var(--pro-ease)}`,
    `${s} .shop-pro-brand--image::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,.08) 70%)}`,
    `${s} .shop-pro-brand-prod{position:absolute;right:-2%;top:6%;height:88%;width:52%;object-fit:contain;mix-blend-mode:multiply;z-index:-1;transition:transform .9s var(--pro-ease)}`,
    `${s} .shop-pro-brand:hover .shop-pro-brand-img,${s} .shop-pro-brand:hover .shop-pro-brand-prod{transform:scale(1.04)}`,
    `${s} .shop-pro-brand .shop-pro-pill{position:absolute;top:18px;left:18px}`,
    `${s} .shop-pro-brand-name{font-size:clamp(34px,3.4vw,50px);max-width:62%}${s} .shop-pro-brand--image .shop-pro-brand-name{max-width:none}`,
    `${s} .shop-pro-brand-tag{font-size:14px;opacity:.82;max-width:60%}${s} .shop-pro-brand--image .shop-pro-brand-tag{max-width:none}`,
    `${s} .shop-pro-brand-from{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;margin-top:4px}`,
    `${s} .shop-pro-finder{padding:20px;border:1px solid var(--shop-border);border-radius:var(--pro-r-lg);background:var(--shop-bg);display:flex;flex-direction:column;flex:5 1 auto;box-sizing:border-box}`,
    `${s} .shop-pro-finder-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px}`,
    `${s} .shop-pro-finder-title{font-size:clamp(24px,2vw,30px);margin-top:4px}`,
    `${s} .shop-pro-more{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--shop-muted);text-decoration:none;white-space:nowrap}`,
    `${s} .shop-pro-more:hover{color:var(--shop-text)}`,
    `${s} .shop-pro-finder-list{list-style:none;margin:0;padding:0;display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));flex:1}`,
    `${s} .shop-pro-hero-aside .shop-pro-finder-list{grid-template-columns:1fr;grid-auto-rows:1fr}`,
    `${s} .shop-pro-finder-link{display:flex;align-items:center;justify-content:space-between;gap:10px;height:100%;min-height:48px;box-sizing:border-box;padding:0 14px;border-radius:var(--pro-r);`
      + `background:var(--shop-surface);border:1px solid var(--shop-border);color:var(--shop-text);text-decoration:none;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;transition:border-color .2s,background .2s}`,
    `${s} .shop-pro-finder-link:hover{border-color:var(--shop-text);background:var(--shop-bg)}`,
    `${s} .shop-pro-finder-count{font-size:11px;font-weight:500;color:var(--shop-muted);font-variant-numeric:tabular-nums;letter-spacing:0}`,
    `@media (max-width:1000px){${s} .shop-pro-hero{grid-template-columns:1fr}${s} .shop-pro-hero-aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}}`,
    `@media (max-width:760px){${s} .shop-pro-spot{grid-template-columns:1fr;min-height:0}${s} .shop-pro-spot-media{aspect-ratio:1/1}${s} .shop-pro-spot-media img{max-height:100%}${s} .shop-pro-spot-wacht{min-height:320px}`
      + `${s} .shop-pro-spot-info{border-left:0;border-top:1px solid var(--shop-border)}${s} .shop-pro-spot .shop-pro-checks{padding:18px 0}}`,

    // ── USP-balk, veelgestelde vragen, donkere nieuwsbrief ───────────────────
    `${s} .shop-pro-usp{border-top:1px solid var(--shop-border);border-bottom:1px solid var(--shop-border);margin:0 0 64px}`,
    `${s} .shop-pro-usp ul{${wrap}list-style:none;display:grid;grid-template-columns:repeat(var(--n,4),minmax(0,1fr));gap:20px;padding-top:18px;padding-bottom:18px;margin-top:0;margin-bottom:0}`,
    `${s} .shop-pro-usp li{display:flex;gap:12px;align-items:center;min-width:0}`,
    `${s} .shop-pro-usp-icon{flex:0 0 40px;height:40px;border-radius:50%;background:var(--shop-surface);display:grid;place-items:center;color:var(--shop-accent)}`,
    `${s} .shop-pro-usp b{display:block;font-size:13.5px;font-weight:600}${s} .shop-pro-usp small{display:block;font-size:12px;color:var(--shop-muted);margin-top:2px}`,
    `@media (max-width:900px){${s} .shop-pro-usp ul{grid-template-columns:repeat(2,minmax(0,1fr))}}`,
    `${s} .shop-pro-faq{${wrap}display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:clamp(32px,6vw,96px);padding-top:clamp(48px,7vw,96px);padding-bottom:clamp(48px,7vw,96px)}`,
    `${s} .shop-pro-faq-intro{position:sticky;top:150px;align-self:start}`,
    `${s} .shop-pro-faq-title{font-size:clamp(36px,4.2vw,58px);margin-top:14px}`,
    `${s} .shop-pro-faq-intro p{color:var(--shop-muted);line-height:1.7;margin:20px 0 0;max-width:36ch}`,
    `${s} .shop-pro-faq-intro .shop-pro-more{margin-top:22px;padding-top:16px;border-top:1px solid var(--shop-border);display:flex}`,
    `${s} .shop-pro-faq-list{border-top:2px solid var(--shop-text)}${s} .shop-pro-faq-item{border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-pro-faq-item h3{margin:0;font:inherit}`,
    `${s} .shop-pro-faq-q{width:100%;display:flex;justify-content:space-between;align-items:baseline;gap:24px;padding:22px 0;background:none;border:0;text-align:left;cursor:pointer;color:var(--shop-text);font:inherit}`,
    `${s} .shop-pro-faq-q > span:first-child{font-family:var(--shop-font-heading);font-size:clamp(19px,1.8vw,24px);font-weight:500;letter-spacing:-.005em;line-height:1.25}`,
    `${s} .shop-pro-faq-tag{font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:var(--shop-muted);flex:none}`,
    `${s} .shop-pro-faq-q:hover .shop-pro-faq-tag,${s} .shop-pro-faq-q[aria-expanded="true"] .shop-pro-faq-tag{color:var(--shop-text)}`,
    `${s} .shop-pro-faq-a{padding:0 0 24px;max-width:64ch;color:var(--shop-muted);line-height:1.75;font-size:15px;white-space:pre-line}`,
    `@media (max-width:860px){${s} .shop-pro-faq{grid-template-columns:1fr}${s} .shop-pro-faq-intro{position:static}}`,
    `${s} .shop-pro-news{background:var(--shop-primary);color:var(--shop-button-text);position:relative;overflow:hidden;isolation:isolate}`,
    `${s} .shop-pro-news::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 55% 90% at 88% 50%,color-mix(in srgb,var(--shop-accent) 38%,transparent),transparent 70%)}`,
    `${s} .shop-pro-news-inner{${wrap}display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:40px;align-items:center;padding-top:clamp(52px,7vw,96px);padding-bottom:clamp(52px,7vw,96px)}`,
    `${s} .shop-pro-news-title{font-size:clamp(36px,4.4vw,62px)}${s} .shop-pro-news-inner p{color:${onDark(76)};line-height:1.6;margin:16px 0 0;max-width:46ch}`,
    `${s} .shop-pro-news-field{display:flex;gap:8px}`,
    `${s} .shop-pro-news input[type="email"]{flex:1;min-width:0;height:56px;box-sizing:border-box;border-radius:999px;border:1px solid ${onDark(28)};padding:0 22px;font:inherit;font-size:15px;`
      + `background:${onDark(8)};color:var(--shop-button-text)}`,
    `${s} .shop-pro-news input[type="email"]::placeholder{color:${onDark(60)}}${s} .shop-pro-news input[type="email"]:focus-visible{outline:2px solid var(--shop-button-text);outline-offset:2px}`,
    `${s} .shop-pro-news button[type="submit"]{height:56px;padding:0 28px;border-radius:999px;border:0;background:var(--shop-button-text);color:var(--shop-primary);font:inherit;font-weight:600;font-size:15px;cursor:pointer}`,
    `${s} .shop-pro-news label.shop-pro-consent{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer;font-size:12.5px;line-height:1.5;color:${onDark(80)};margin-top:14px}`,
    `${s} .shop-pro-news input[type="checkbox"]{accent-color:var(--shop-button-text);margin-top:2px}`,
    `@media (max-width:860px){${s} .shop-pro-news-inner{grid-template-columns:1fr;gap:24px}}@media (max-width:480px){${s} .shop-pro-news-field{flex-direction:column}}`,

    // ── Productkaart ────────────────────────────────────────────────────────
    `${s} .shop-pro-card{position:relative;display:flex;flex-direction:column;min-width:0;background:var(--shop-bg);border:1px solid var(--shop-border);border-radius:var(--pro-r-lg);overflow:hidden;`
      + `color:var(--shop-text);text-decoration:none;transition:box-shadow .35s var(--pro-ease),border-color .35s}`,
    `${s} .shop-pro-card:hover{border-color:color-mix(in srgb,var(--shop-text) 22%,var(--shop-border));box-shadow:0 22px 44px -28px rgba(15,14,17,.38)}`,
    `${s} .shop-pro-card-media{position:relative;aspect-ratio:4/5;background:var(--shop-surface);overflow:hidden}`,
    `${s} .shop-pro-card-media img{position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;padding:12% 8% 8%;object-fit:contain;mix-blend-mode:multiply;transition:opacity .45s ease,transform .9s var(--pro-ease)}`,
    // Widgetrijen (Vergelijkbare producten, Net iets meer, ...): foto zoals op de productkaart, niet bijgesneden.
    `${s} .shop-wcard-media{position:relative;aspect-ratio:4/5!important;background:var(--shop-surface)!important;border-radius:var(--pro-r)}`,
    `${s} .shop-wcard-media img{position:absolute;inset:0;box-sizing:border-box;padding:12% 8% 8%;object-fit:contain!important;mix-blend-mode:multiply;transition:transform .9s var(--pro-ease)}`,
    `${s} .shop-wcard:hover .shop-wcard-media img{transform:scale(1.035)}`,
    `${s} .shop-pro-card:hover .shop-pro-card-img1{transform:scale(1.035)}${s} .shop-pro-card-img2{opacity:0}${s} .shop-pro-card:hover .shop-pro-card-img2{opacity:1}`,
    `${s} .shop-pro-card-badges{position:absolute;top:12px;left:12px;display:flex;gap:6px;flex-wrap:wrap;z-index:1}`,
    `${s} .shop-pro-card-body{display:flex;flex-direction:column;gap:8px;padding:16px 16px 18px;flex:1}`,
    `${s} .shop-pro-card-brand{font-size:12px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;color:var(--shop-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`,
    `${s} .shop-pro-card-title{font-size:14.5px;line-height:1.35;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:0;font-family:inherit}`,
    `${s} .shop-pro-chips{display:flex;flex-wrap:wrap;gap:6px}`,
    `${s} .shop-pro-chip{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;padding:4px 9px;border:1px solid var(--shop-border);border-radius:8px;background:var(--shop-surface);color:var(--shop-text);white-space:nowrap}`,
    `${s} .shop-pro-dots{display:inline-flex;padding-left:3px}${s} .shop-pro-dots i{width:10px;height:10px;border-radius:50%;border:1px solid rgba(0,0,0,.18);margin-left:-3px;box-sizing:border-box}`,
    `${s} .shop-pro-card-foot{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding-top:6px;container-type:inline-size}`,
    // Prijsregel: "vanaf", prijs en oude prijs naast elkaar, nooit afbreken (ook niet midden in "€ 270,00").
    `${s} .shop-pro-card-price{display:flex;flex-wrap:nowrap;align-items:baseline;gap:0 6px;white-space:nowrap;min-width:0;font-size:20px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.1}`
      + `${s} .shop-pro-card-price .shop-pro-old{font-size:13px}${s} .shop-pro-from{font-size:12px;font-weight:500;letter-spacing:0}${s} .shop-pro-amount{white-space:nowrap}`,
    // Smalle kaart (container = voet van de kaart): "vanaf" weg als er een oude prijs staat, bedragen iets kleiner.
    `@container (max-width:250px){${s} .shop-pro-from--sale{display:none}${s} .shop-pro-card-price{font-size:17px}${s} .shop-pro-card-price .shop-pro-old{font-size:12px}}`,
    `@container (max-width:190px){${s} .shop-pro-from{display:none}${s} .shop-pro-card-price{font-size:15px}${s} .shop-pro-card-price .shop-pro-old{font-size:11px}}`,
    `${s} .shop-pro-card-arrow{flex:0 0 40px;height:40px;border-radius:50%;background:var(--shop-primary);color:var(--shop-button-text);display:grid;place-items:center;transition:transform .35s var(--pro-ease)}`,
    `${s} .shop-pro-card:hover .shop-pro-card-arrow{transform:translateX(3px)}`,
    `@media (max-width:640px){${s} .shop-pro-grid{gap:12px}${s} .shop-pro-card-body{padding:12px 12px 14px;gap:6px}${s} .shop-pro-card-price{font-size:17px}`
      + `${s} .shop-pro-card-arrow{flex-basis:32px;height:32px}${s} .shop-pro-chips .shop-pro-chip+.shop-pro-chip{display:none}}`,

    // ── Categoriekop en sorteren ────────────────────────────────────────────
    `${s} .shop-cat-hero{margin:-24px calc(50% - 50vw) 28px;background:var(--shop-primary);color:var(--shop-button-text);position:relative;overflow:hidden;isolation:isolate}`,
    `${s} .shop-cat-hero::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 45% 70% at 12% 110%,color-mix(in srgb,var(--shop-accent) 42%,transparent),transparent 70%)}`,
    `${s} .shop-cat-hero-inner{${wrap}display:grid;grid-template-columns:minmax(0,1.7fr) minmax(240px,1fr);gap:clamp(24px,5vw,72px);padding-top:26px;padding-bottom:clamp(36px,5vw,64px)}`,
    `${s} .shop-cat-crumbs{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${onDark(62)}}`,
    `${s} .shop-cat-crumbs a{color:inherit;text-decoration:none}${s} .shop-cat-crumbs a:hover{color:var(--shop-button-text)}${s} .shop-cat-crumbs [aria-current]{color:var(--shop-button-text)}`,
    `${s} .shop-cat-eyebrow{display:flex;align-items:center;gap:14px;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:${onDark(72)}}`,
    `${s} .shop-cat-eyebrow::before{content:"";width:36px;height:1px;background:currentColor}`,
    `${s} .shop-cat-title{font-size:clamp(48px,8.4vw,120px);line-height:.92;margin:18px 0 0;overflow-wrap:anywhere}`,
    `${s} .shop-cat-desc{font-size:clamp(15px,1.3vw,17px);line-height:1.65;color:${onDark(78)};max-width:62ch;margin:22px 0 0}`,
    `${s} .shop-cat-cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:28px}${s} .shop-cat-cta .shop-pro-btn{border-radius:999px}`,
    `${s} .shop-cat-aside{border-left:1px solid ${onDark(18)};padding-left:clamp(20px,2.4vw,32px);align-self:start}`,
    `${s} .shop-cat-stat{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding:14px 0;border-bottom:1px solid ${onDark(14)}}`,
    `${s} .shop-cat-stat dt{font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${onDark(62)}}${s} .shop-cat-stat dd{margin:0;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}`,
    `${s} .shop-cat-stat small{display:block;font-size:12.5px;letter-spacing:0;text-transform:none;font-weight:400;margin-top:4px;color:${onDark(72)}}`,
    `${s} .shop-cat-brands{list-style:none;margin:0;padding:14px 0 0}${s} .shop-cat-brands button{width:100%;display:flex;justify-content:space-between;gap:12px;padding:7px 0;background:none;border:0;`
      + `color:var(--shop-button-text);font:inherit;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;text-align:left}`,
    `${s} .shop-cat-brands button:hover{text-decoration:underline;text-underline-offset:4px}${s} .shop-cat-brands span+span{opacity:.6;letter-spacing:0;font-weight:500}`,
    `${s} .shop-cat-usps{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:10px 24px;border-top:1px solid ${onDark(14)};padding-top:16px;margin-top:8px;font-size:12.5px;color:${onDark(84)}}`,
    `${s} .shop-cat-usps>span{display:inline-flex;align-items:center;gap:8px}${s} .shop-cat-usps svg{color:var(--shop-button-text);opacity:.8}`,
    `${s} .shop-cat-usps button{margin-left:auto;display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:inherit;font:inherit;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;cursor:pointer}`,
    `@media (max-width:900px){${s} .shop-cat-hero-inner{grid-template-columns:1fr}${s} .shop-cat-aside{border-left:0;padding-left:0;border-top:1px solid ${onDark(18)}}${s} .shop-cat-usps button{margin-left:0}`
      + `${s} .shop-cat-hero[data-laden]{min-height:100vh}${s} .shop-cat-hero[data-laden] :is(.shop-cat-aside,.shop-cat-usps){display:none}}`,
    `${s} .shop-pro-sortbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:0 0 16px;border-bottom:1px solid var(--shop-border);margin-bottom:20px}`,
    `${s} .shop-pro-sortlabel{font-size:12px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--shop-muted);margin-right:8px}`,
    `${s} .shop-pro-sort{height:34px;padding:0 14px;border-radius:999px;border:1px solid transparent;background:transparent;color:var(--shop-text);font:inherit;font-size:13.5px;cursor:pointer}`,
    `${s} .shop-pro-sort:hover{border-color:var(--shop-border)}${s} .shop-pro-sort[aria-pressed="true"]{background:var(--shop-primary);color:var(--shop-button-text)}`,
    `${s} .shop-pro-total{margin-left:auto;font-size:13px;color:var(--shop-muted);font-variant-numeric:tabular-nums}`,

    // ── Productpagina ───────────────────────────────────────────────────────
    `${s} .shop-pro-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--shop-muted);margin:0 0 18px}`,
    `${s} .shop-pro-crumbs a{color:inherit;text-decoration:none}${s} .shop-pro-crumbs a:hover{color:var(--shop-text)}${s} .shop-pro-crumbs [aria-current]{color:var(--shop-text);letter-spacing:.04em;text-transform:none}`,
    `${s} .shop-pro-pdp{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:clamp(28px,4vw,64px);align-items:start}`,
    `${s} .shop-pro-gallery-main{position:relative;aspect-ratio:4/5;background:var(--shop-surface);border-radius:var(--pro-r-lg);overflow:hidden;border:1px solid var(--shop-border)}`,
    `${s} .shop-pro-gallery-main>img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;mix-blend-mode:multiply}`,
    `${s} .shop-pro-gallery-badges{position:absolute;top:16px;left:16px;display:flex;gap:6px;z-index:1}`,
    `${s} .shop-pro-gallery-count{position:absolute;top:16px;right:16px;z-index:1}`,
    `${s} .shop-pro-gallery-main .shop-pro-round{position:absolute;top:50%;transform:translateY(-50%);z-index:1}`,
    `${s} .shop-pro-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:8px;margin-top:10px}`,
    `${s} .shop-pro-thumb{aspect-ratio:4/5;border-radius:max(4px,calc(var(--pro-r) - 2px));overflow:hidden;border:1px solid var(--shop-border);background:var(--shop-surface);padding:0;cursor:pointer}`,
    `${s} .shop-pro-thumb img{width:100%;height:100%;box-sizing:border-box;padding:8% 6%;object-fit:contain;display:block;mix-blend-mode:multiply}${s} .shop-pro-thumb[aria-current="true"]{border-color:var(--shop-text);box-shadow:0 0 0 1px var(--shop-text)}`,
    `${s} .shop-pro-buy{display:grid;gap:18px;min-width:0}`,
    `${s} .shop-pro-buy h1{font-size:clamp(32px,3.4vw,50px);margin-top:10px}`,
    `${s} .shop-pro-lead{color:var(--shop-muted);line-height:1.65;font-size:15px;margin:0}${s} .shop-pro-lead a{color:var(--shop-text);text-decoration:underline;text-underline-offset:2px}`,
    `${s} .shop-pro-inline-checks{display:flex;flex-wrap:wrap;gap:8px 18px;list-style:none;margin:0;padding:0;font-size:13px}`,
    `${s} .shop-pro-inline-checks li{display:inline-flex;gap:6px;align-items:center}${s} .shop-pro-inline-checks svg{color:var(--shop-accent)}`,
    `${s} .shop-pro-keyattrs{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:14px;padding:16px 0;margin:0;border-top:1px solid var(--shop-border);border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-pro-keyattrs dt{font-size:10px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--shop-muted)}${s} .shop-pro-keyattrs dd{margin:4px 0 0;font-size:14px;font-weight:600}`,
    `${s} .shop-pro-pdp-price{font-size:clamp(32px,3vw,42px);font-weight:600;letter-spacing:-.02em;line-height:1}`,
    `${s} .shop-pro-label{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin:0 0 10px}`,
    `${s} .shop-pro-variants{display:flex;flex-wrap:wrap;gap:8px}`,
    `${s} .shop-pro-variant{min-width:52px;height:44px;padding:0 14px;border-radius:var(--pro-r);border:1px solid var(--shop-border);background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:14px;`
      + `cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:border-color .2s,background .2s}`,
    `${s} .shop-pro-variant:hover:not(:disabled){border-color:var(--shop-text)}${s} .shop-pro-variant[aria-pressed="true"]{background:var(--shop-primary);color:var(--shop-button-text);border-color:var(--shop-primary)}`,
    `${s} .shop-pro-variant:disabled{opacity:.4;text-decoration:line-through;cursor:not-allowed}${s} .shop-pro-variant[data-preorder="1"]{opacity:.75}`,
    // Kleurkeuze (kleurvarianten van één model): fotootje of bolletje met de naam eronder.
    `${s} .shop-pro-colorways{display:flex;flex-wrap:wrap;gap:8px}${s} .shop-pro-colorway-current{font-weight:500;letter-spacing:.04em;text-transform:none}`,
    `${s} .shop-pro-colorway{display:inline-flex;flex-direction:column;align-items:center;gap:6px;width:76px;padding:4px 4px 6px;border-radius:var(--pro-r);border:1px solid var(--shop-border);`
      + `background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:12px;cursor:pointer;transition:border-color .2s}`,
    `${s} .shop-pro-colorway img{width:100%;height:auto;aspect-ratio:4/5;box-sizing:border-box;padding:8% 6%;object-fit:contain;mix-blend-mode:multiply;border-radius:calc(var(--pro-r) - 3px);display:block}`,
    `${s} .shop-pro-colorway>span:has(>img){background:var(--shop-surface);border-radius:calc(var(--pro-r) - 3px)}`,
    `${s} .shop-pro-colorway-dot{width:30px;height:30px;margin:10px 0;border-radius:50%;border:1px solid rgba(0,0,0,.18)}`,
    `${s} .shop-pro-colorway-name{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`,
    `${s} .shop-pro-colorway:hover{border-color:var(--shop-text)}${s} .shop-pro-colorway[aria-pressed="true"]{border-color:var(--shop-text);box-shadow:inset 0 0 0 1px var(--shop-text);font-weight:600}`,
    // Uitverkocht: alleen de foto of het kleurbolletje vervaagt; de naam blijft op contrast (WCAG 1.4.3).
    `${s} .shop-pro-colorway[data-out="1"]>span:not(.shop-pro-colorway-name){opacity:.55}`,
    `${s} .shop-pro-addrow{display:flex;gap:8px;align-items:stretch}`,
    `${s} .shop-pro-addrow select{height:56px;border-radius:var(--shop-radius,0);border:1px solid var(--shop-border);background:var(--shop-bg);color:var(--shop-text);padding:0 12px;font:inherit;min-width:76px}`,
    `${s} .shop-pro-add{flex:1;min-height:56px;border:0;border-radius:var(--shop-radius,0);background:var(--shop-primary);color:var(--shop-button-text);font:inherit;font-weight:600;font-size:15.5px;`
      + `display:inline-flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;transition:filter .2s}${s} .shop-pro-add:hover{filter:brightness(1.18)}`,
    `${s} .shop-pro-add-price{opacity:.75;font-weight:500}`,
    `${s} .shop-pro-secondary{display:flex;gap:8px;flex-wrap:wrap;align-items:center}`,
    `${s} .shop-pro-iconrow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;border-top:1px solid var(--shop-border);padding-top:18px;margin:0;list-style:none;padding-left:0}`,
    `${s} .shop-pro-iconrow li{display:flex;gap:10px;align-items:center;min-width:0}`,
    `${s} .shop-pro-iconrow .shop-pro-usp-icon{flex-basis:36px;height:36px}${s} .shop-pro-iconrow b{display:block;font-size:12.5px}${s} .shop-pro-iconrow small{display:block;font-size:11.5px;color:var(--shop-muted)}`,
    `${s} .shop-pro-info{margin-top:clamp(40px,6vw,72px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:clamp(24px,5vw,72px);border-top:2px solid var(--shop-text);padding-top:28px}`,
    `${s} .shop-pro-info h2{font-size:clamp(28px,2.6vw,38px)}${s} .shop-pro-info dl{display:grid;grid-template-columns:max-content 1fr;gap:8px 24px;font-size:14px;margin:20px 0 0}`,
    `${s} .shop-pro-info dt{color:var(--shop-muted)}${s} .shop-pro-info dd{margin:0}`,
    `@media (max-width:900px){${s} .shop-pro-pdp,${s} .shop-pro-info{grid-template-columns:1fr}${s} .shop-pro-iconrow{grid-template-columns:repeat(2,minmax(0,1fr))}}`,

    // ── Footer ──────────────────────────────────────────────────────────────
    `${s} .shop-pro-footer{background:var(--shop-bg);border-top:1px solid var(--shop-border);color:var(--shop-text);margin-top:32px}`,
    `${s} .shop-pro-footer-main{${wrap}display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,2.75fr);gap:clamp(32px,5vw,64px);padding-top:56px;padding-bottom:44px}`,
    `${s} .shop-pro-footer-name{font-size:clamp(30px,3vw,42px);margin-top:10px}`,
    `${s} .shop-pro-footer-about{color:var(--shop-muted);font-size:14px;line-height:1.65;margin:14px 0 0;white-space:pre-line;max-width:42ch}`,
    `${s} .shop-pro-footer-contact{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:22px;font-style:normal;font-size:13px;line-height:1.55}`,
    `${s} .shop-pro-footer-contact a{color:var(--shop-text);font-weight:600;text-decoration:none}${s} .shop-pro-footer-contact a:hover{text-decoration:underline}`,
    `${s} .shop-pro-footer-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:28px}`,
    `${s} .shop-pro-footer-h{font-family:var(--shop-font-body);font-size:13px;font-weight:700;letter-spacing:.02em;padding:0 0 10px;margin:0 0 4px;border-bottom:2px solid var(--shop-text)}`,
    `${s} .shop-pro-footer-cols ul{list-style:none;margin:0;padding:0}${s} .shop-pro-footer-cols li{border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-pro-footer-cols a{display:block;padding:8px 0;font-size:13.5px;color:var(--shop-text);text-decoration:none}${s} .shop-pro-footer-cols a:hover{color:var(--shop-accent)}`,
    `${s} .shop-pro-footer-bottom{border-top:1px solid var(--shop-border)}`,
    `${s} .shop-pro-footer-bottom>div{${wrap}display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 24px;padding-top:18px;padding-bottom:22px}`,
    `${s} .shop-pro-pay{list-style:none;margin:0;padding:0;display:flex;gap:6px;flex-wrap:wrap}`,
    `${s} .shop-pro-pay li{height:30px;min-width:44px;padding:0 9px;box-sizing:border-box;border:1px solid var(--shop-border);border-radius:7px;background:#fff;display:grid;place-items:center;font-size:11px;font-weight:700;color:#1a1a1a;letter-spacing:.01em}`,
    `${s} .shop-pro-legal{display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--shop-muted)}`,
    `${s} .shop-pro-legal a,${s} .shop-pro-legal button{color:inherit;text-decoration:none;background:none;border:0;padding:0;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}`,
    `${s} .shop-pro-legal a:hover,${s} .shop-pro-legal button:hover{color:var(--shop-text)}`,
    `${s} .shop-pro-footer-settings{display:flex;gap:8px;align-items:center;flex-wrap:wrap}${s} .shop-pro-footer-settings select,${s} .shop-pro-footer-settings .shop-donker-knop{border-radius:8px}`,
    `@media (max-width:900px){${s} .shop-pro-footer-main{grid-template-columns:1fr}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-pro-fade{animation:none}${s} .shop-pro-card *,${s} .shop-pro-brand *{transition:none!important}}`,
    // Links in de aankondigingsbalk: groter klikvlak zonder dat de balk hoger wordt; op een telefoon is de balk 44px.
    `${s} .shop-pro-ann-item .shop-tap{padding:9px 0;margin:-9px 0}`,
    `@media (pointer:coarse),(max-width:760px){${s} .shop-pro-ann-item{min-height:44px;padding-top:0;padding-bottom:0;box-sizing:border-box}${s} .shop-pro-ann--static{padding-top:0;padding-bottom:0}`
      + `${s} .shop-pro-ann-item .shop-tap{padding:0;margin:0}`
      // Tikdoelen op een telefoon: kruimels, tekstlinks, stippen en de kleine lettertjes in de voettekst.
      + `${s} .shop-pro-crumbs,${s} .shop-cat-crumbs{align-items:center;gap:0 8px}`
      + `${s} .shop-pro-crumbs a,${s} .shop-cat-crumbs a,${s} .shop-pro-more,${s} .shop-pro-legal a,${s} .shop-pro-legal button,${s} .shop-pro-footer-contact a,${s} .shop-cat-usps button{display:inline-flex;align-items:center;min-height:44px}`
      + `${s} .shop-pro-brandlink{min-height:40px}${s} .shop-cat-brands button{min-height:44px;align-items:center}${s} .shop-pro-sort{height:44px}`
      + `${s} .shop-pro-spot-dots{left:10px;bottom:6px;gap:0}${s} .shop-pro-spot-dots button{width:28px;height:44px}${s} .shop-pro-spot-pause{width:44px;height:44px;bottom:6px}`
      + `${s} .shop-pro-more,${s} .shop-pro-faq-tag,${s} .shop-pro-pill,${s} .shop-pro-eyebrow.shop-pro-vat{font-size:12px}}`,
  ].join('');
}

/**
 * Bestaande secties in de stijl High-end (alleen als het thema een pro-variant gebruikt): grotere serif sectiekoppen,
 * "Shop alles" als kleine kapitalen, ronde pijlknoppen, afgeronde tegels en zachte velden.
 */
export function proRefineCss(s) {
  return [
    // Rooster van de pro-kaarten (alleen met card_style 'pro'; zelfde kolommen als de gewone kaarten).
    `${s} .shop-pro-grid{display:grid;grid-template-columns:var(--shop-grid,repeat(auto-fill,minmax(220px,1fr)));gap:20px}`,
    `${s} h2.shop-title{font-size:clamp(28px,2.8vw,40px)!important;font-weight:500;letter-spacing:-.012em;line-height:1.05}`,
    `${s} .shop-link-arrow{font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:var(--shop-muted)}${s} .shop-link-arrow:hover{color:var(--shop-text);text-decoration:none}`,
    `${s} .shop-carousel-btn{width:44px;height:44px;border-radius:50%}${s} .shop-carousel-btn:hover:not(:disabled){background:var(--shop-primary);color:var(--shop-button-text);border-color:var(--shop-primary)}`,
    `${s} .shop-tile>div{border-radius:var(--pro-r-lg)}${s} .shop-tile .shop-tile-label{border-radius:999px}`,
    `${s} .shop-tiles,${s} .shop-brands{gap:16px}`,
    `${s} .shop-promo,${s} .shop-promo-full{border-radius:var(--pro-r-lg);overflow:hidden}`,
    `${s} .shop-btn{border-radius:var(--shop-radius,0)}`,
  ].join('');
}
