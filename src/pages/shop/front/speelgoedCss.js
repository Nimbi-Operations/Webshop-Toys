// Vaste CSS voor de stijl Speelgoed en baby (layout 'speelgoed'). Alleen als het thema de stijl gebruikt
// (themeKit.themeCss, usesSpeelgoed), alleen klassen met shop-sg-, plus een paar aanpassingen aan de kop en de
// warenhuissecties die dan op de pagina staan. Kleuren, letters en hoeken komen uit de themavariabelen (--shop-*);
// alleen de zachte tinten van de leeftijdsblokken zijn vast (speelgoedKit.TINTS). Donkere vlakken gebruiken de
// knopkleur met de knoptekst: dat paar is altijd op contrast gecontroleerd (theme.js contrastReport).

const wrap = 'max-width:var(--shop-max,1180px);margin-left:auto;margin-right:auto;padding-left:var(--sg-pad);padding-right:var(--sg-pad);box-sizing:border-box;';
const onDark = (pct) => `color-mix(in srgb,var(--shop-button-text,#fff) ${pct}%,transparent)`;
const ink = (pct) => `color-mix(in srgb,var(--shop-text,#111) ${pct}%,transparent)`;

export function speelgoedCss(s) {
  return [
    // overflow-x:clip: niets (open animatie, rij die scrolt) maakt de pagina breder dan het scherm; geen scrollcontainer, de kop blijft sticky.
    `${s}{overflow-x:clip}`,
    `${s}{--sg-r:calc(var(--shop-radius,0px) * .75 + 4px);--sg-r-lg:calc(var(--shop-radius,0px) + 8px);--sg-pad:clamp(16px,3vw,36px);--sg-ease:cubic-bezier(.2,.8,.2,1);--sg-bounce:cubic-bezier(.3,1.35,.5,1)}`,
    `${s} h1,${s} h2,${s} h3{letter-spacing:-.02em}`,
    `${s} .shop-title{letter-spacing:-.015em}`,
    `${s} .shop-btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 24px;box-sizing:border-box;font-size:15px;transition:filter .2s,transform .2s var(--sg-ease)}`,
    `${s} .shop-btn:hover{filter:brightness(1.12)}${s} .shop-btn:active{transform:translateY(1px)}`,
    `${s} .shop-sg-display{font-family:var(--shop-font-heading);font-weight:700;letter-spacing:-.025em;line-height:1;margin:0;text-wrap:balance}`,
    `${s} .shop-sg-h2{font-family:var(--shop-font-heading);font-weight:700;font-size:clamp(24px,2.6vw,34px);letter-spacing:-.03em;line-height:1.05;margin:0 0 20px;text-wrap:balance}`,
    `${s} .shop-sg-muted{color:var(--shop-muted)}`,
    `${s} .shop-sg-section{${wrap}margin-bottom:clamp(48px,6vw,88px)}`,
    // Productrijen, merken en de andere warenhuissecties: zelfde breedte, ronde beelden, rustige kop.
    `${s} main section h2.shop-title{font-size:clamp(24px,2.6vw,34px);font-weight:700;letter-spacing:-.03em}`,
    `${s} .shop-tile>div{border-radius:var(--sg-r)}${s} .shop-carousel-btn{border-radius:50%;width:44px;height:44px}`,
    `${s} .shop-link-arrow{color:var(--shop-text);text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}`,

    // ── Kop: woordmerk, zoekveld, ronde knoppen en de grote ronde menuknop ──
    `${s} .shop-sg-header{background:var(--shop-bg)}`,
    `${s} .shop-sg-kop{${wrap}display:flex;align-items:center;gap:clamp(12px,2vw,28px);padding-top:14px;padding-bottom:14px;min-height:88px}`,
    `${s} .shop-sg-logo{display:inline-flex;align-items:center;gap:10px;flex:none;min-width:0;min-height:44px;color:var(--shop-text);text-decoration:none}`,
    `${s} .shop-sg-logo img{height:40px;width:auto;display:block}`,
    `${s} .shop-sg-mark{flex:none;transition:transform .45s var(--sg-bounce)}${s} .shop-sg-logo:hover .shop-sg-mark{transform:rotate(-9deg) translateY(-2px)}`,
    `${s} .shop-sg-wordmark{font-family:var(--shop-font-heading);font-weight:800;font-size:26px;letter-spacing:-.045em;line-height:1;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}`,
    `${s} .shop-sg-zoek{flex:1;min-width:0;max-width:660px;margin:0 auto}`,
    `${s} .shop-sg-zoek form{border-radius:999px;background:var(--shop-surface);border:2px solid transparent;height:54px;padding-left:20px;box-sizing:border-box}`,
    `${s} .shop-sg-zoek form:focus-within{background:var(--shop-bg);border-color:var(--shop-primary);box-shadow:none}`,
    `${s} .shop-sg-zoek .shop-pro-search-btn{border-radius:999px;height:46px;padding:0 20px;margin-right:2px}${s} .shop-sg-zoek input{height:46px}`,
    `${s} .shop-sg-knoppen{display:flex;align-items:center;gap:8px;flex:none}`,
    `${s} .shop-sg-rond{position:relative;display:grid;place-items:center;width:48px;height:48px;flex:none;border-radius:50%;border:0;background:var(--shop-surface);color:var(--shop-text);cursor:pointer;text-decoration:none;transition:transform .3s var(--sg-bounce)}`,
    `${s} .shop-sg-rond:hover{transform:translateY(-2px)}`,
    `${s} .shop-sg-teller{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:var(--shop-accent);color:#fff;font-size:11.5px;font-weight:700;line-height:20px;text-align:center}`,
    `${s} .shop-sg-menuknop{position:relative;z-index:3;display:grid;place-items:center;width:60px;height:60px;flex:none;margin-left:4px;border-radius:50%;border:0;background:var(--shop-primary);color:var(--shop-button-text);cursor:pointer;`
      + `box-shadow:0 12px 24px -12px color-mix(in srgb,var(--shop-primary) 85%,transparent),inset 0 -4px 0 rgba(0,0,0,.14);transition:transform .35s var(--sg-bounce),background .2s}`,
    `${s} .shop-sg-menuknop:hover{transform:translateY(-3px) rotate(-8deg)}${s} .shop-sg-menuknop[aria-expanded="true"]{background:var(--shop-accent);transform:rotate(90deg)}`,
    // Menu: paneel onder de knop (op de telefoon een vel van onderen), achter het paneel een zachte waas.
    `${s} .shop-sg-menu-achter{position:fixed;inset:0;z-index:1;background:${ink(28)};animation:sg-fadein .2s both}@keyframes sg-fadein{from{opacity:0}to{opacity:1}}`,
    `${s} .shop-sg-menu{position:absolute;z-index:2;top:calc(100% - 10px);right:var(--sg-pad);width:min(640px,calc(100vw - 2 * var(--sg-pad)));max-height:calc(100dvh - 130px);overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;`
      + `background:var(--shop-bg);border-radius:30px;padding:24px 26px 12px;display:grid;gap:20px;box-shadow:0 32px 64px -28px ${ink(55)};animation:sg-pop .3s var(--sg-bounce) both;transform-origin:top right;outline:none}`,
    `@keyframes sg-pop{from{opacity:0;transform:scale(.94) translateY(-8px)}to{opacity:1;transform:none}}`,
    `${s} .shop-sg-menu-kop{font-family:var(--shop-font-heading);font-size:18px;font-weight:700;letter-spacing:-.02em;margin:0 0 10px}`,
    `${s} .shop-sg-menu-chips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}${s} .shop-sg-menu .shop-sg-agechip{height:44px;padding:0 18px;font-size:15px}`,
    `${s} .shop-sg-menu-themas{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}`,
    `${s} .shop-sg-menu-themas a{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 14px 8px 8px;box-sizing:border-box;border-radius:999px;background:var(--shop-surface);color:var(--shop-text);text-decoration:none;font-weight:600;font-size:15.5px}`,
    `${s} .shop-sg-menu-themas a:hover{background:var(--shop-border)}`,
    `${s} .shop-sg-menu-stip{width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none}${s} .shop-sg-menu-stip img{width:100%;height:100%;object-fit:cover;display:block}`,
    `${s} .shop-sg-menu-cats{list-style:none;margin:0;padding:0}${s} .shop-sg-menu-cats>li{border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-sg-menu-cats a,${s} .shop-sg-menu-cats summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;color:var(--shop-text);text-decoration:none;font-weight:600;font-size:16px;cursor:pointer;list-style:none}`,
    `${s} .shop-sg-menu-cats summary::-webkit-details-marker{display:none}`,
    `${s} .shop-sg-menu-cats summary::after{content:"";width:8px;height:8px;margin-right:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg) translateY(-3px);transition:transform .2s}`,
    `${s} .shop-sg-menu-cats details[open]>summary::after{transform:rotate(-135deg) translateY(-3px)}`,
    `${s} .shop-sg-menu-cats details ul{list-style:none;margin:0 0 10px;padding:0 0 0 14px}${s} .shop-sg-menu-cats details a{font-weight:400;min-height:44px;font-size:15px}`,
    `${s} .shop-sg-menu-cats a:hover{text-decoration:underline;text-underline-offset:4px}${s} .shop-sg-menu-hl{color:var(--shop-sale)!important}`,
    `${s} .shop-sg-menu-cats small{min-width:24px;height:24px;padding:0 7px;box-sizing:border-box;border-radius:999px;background:var(--shop-surface);font-size:12.5px;display:grid;place-items:center}`,
    `${s} .shop-sg-menu-meer{gap:0}${s} .shop-sg-menu-meer>ul:last-child>li:last-child{border-bottom:0}`,
    `@media (max-width:800px){${s} .shop-sg-kop{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px 12px;min-height:0;padding-top:10px;padding-bottom:12px}`
      + `${s} .shop-sg-zoek{order:3;grid-column:1/-1;max-width:none;margin:0}${s} .shop-sg-zoek form{height:52px;padding-left:16px}${s} .shop-sg-zoek .shop-pro-search-btn{height:44px;padding:0 16px}${s} .shop-sg-zoek input{height:44px}`
      + `${s} .shop-sg-alleen-groot{display:none!important}${s} .shop-sg-knoppen{margin-left:auto}${s} .shop-sg-menuknop{width:54px;height:54px}`
      + `${s} .shop-sg-wordmark{font-size:22px}${s} .shop-sg-mark{width:38px;height:31px}`
      + `${s} .shop-sg-menu{position:fixed;top:auto;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));width:auto;max-height:calc(100dvh - 96px);padding:20px 18px 6px;border-radius:28px;transform-origin:bottom center}`
      + `${s} .shop-sg-menu-themas{grid-template-columns:1fr 1fr}${s} .shop-sg-menu-themas a{font-size:15px;padding-right:10px}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-sg-menu,${s} .shop-sg-menu-achter{animation:none}${s} .shop-sg-menuknop,${s} .shop-sg-mark{transition:none}}`,
    `${s} .shop-sg-agechip{display:inline-flex;align-items:center;height:44px;padding:0 15px;border-radius:999px;border:0;color:var(--shop-text);font:inherit;font-size:14px;font-weight:600;`
      + `text-decoration:none;white-space:nowrap;cursor:pointer;box-shadow:inset 0 -2px 0 ${ink(7)};transition:transform .25s var(--sg-bounce),box-shadow .2s}`,
    `${s} .shop-sg-agechip:hover{transform:translateY(-2px);box-shadow:inset 0 -2px 0 ${ink(7)},0 6px 12px -8px ${ink(45)}}`,
    `${s} .shop-sg-agechip[aria-pressed="true"]{background:var(--shop-primary);color:var(--shop-button-text);box-shadow:none}`,

    // ── Opening ─────────────────────────────────────────────────────────────
    `${s} .shop-sg-hero{padding-top:clamp(24px,4vw,56px);margin-bottom:clamp(40px,6vw,80px)}`,
    `${s} .shop-sg-hero-text{${wrap}display:grid;grid-template-columns:minmax(0,7fr) minmax(0,4fr);gap:clamp(24px,4vw,64px);align-items:end;margin-bottom:clamp(24px,3vw,40px)}`,
    `${s} .shop-sg-hero h1,${s} .shop-sg-hero h2{font-size:clamp(40px,6.2vw,92px);max-width:13ch}`,
    `${s} .shop-sg-hero-side p{font-size:17.5px;line-height:1.55;color:var(--shop-muted);margin:0 0 22px;max-width:44ch}`,
    `${s} .shop-sg-hero-media{${wrap}}`,
    `${s} .shop-sg-hero-media img{display:block;width:100%;aspect-ratio:21/9;object-fit:cover;border-radius:var(--sg-r-lg);background:var(--shop-surface);animation:sg-open 1.1s var(--sg-ease) both}`,
    `@keyframes sg-open{from{clip-path:inset(7% 9% 7% 9% round 48px);transform:scale(1.035)}to{clip-path:inset(0 0 0 0 round 0);transform:none}}`,
    `${s} .shop-sg-hero-text>*{animation:sg-rise .8s var(--sg-ease) both}${s} .shop-sg-hero-side{animation-delay:.12s!important}`,
    `@keyframes sg-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}`,
    `@media (max-width:800px){${s} .shop-sg-hero-text{grid-template-columns:1fr;gap:14px}${s} .shop-sg-hero h1,${s} .shop-sg-hero h2{font-size:clamp(34px,10vw,48px)}`
      + `${s} .shop-sg-hero-side p{font-size:16px;margin-bottom:16px}${s} .shop-sg-hero-media img{aspect-ratio:4/3}}`,

    // ── Cadeauzoeker (eerste hero op de homepage) ───────────────────────────
    `${s} .shop-sg-finder{${wrap}padding-top:clamp(12px,2.4vw,32px);margin-bottom:clamp(48px,6vw,88px)}`,
    `${s} .shop-sg-finder-in{position:relative;overflow:hidden;isolation:isolate;background:var(--shop-primary);color:var(--shop-button-text);border-radius:clamp(28px,4vw,52px);padding:clamp(24px,4.4vw,60px);min-height:clamp(420px,42vw,560px);box-sizing:border-box}`,
    // Twee speelvormen in de hoeken: een terracotta bol en een geel blok, achter de inhoud.
    `${s} .shop-sg-finder-in::before{content:"";position:absolute;z-index:-1;width:clamp(200px,26vw,380px);aspect-ratio:1;border-radius:50%;background:var(--shop-accent);right:clamp(-150px,-9vw,-80px);top:clamp(-170px,-10vw,-90px)}`,
    `${s} .shop-sg-finder-in::after{content:"";position:absolute;z-index:-1;width:clamp(90px,10vw,150px);aspect-ratio:1;border-radius:22px;background:#e8b74a;left:clamp(-60px,-3vw,-30px);bottom:clamp(-70px,-4vw,-40px);transform:rotate(16deg)}`,
    `${s} .shop-sg-finder-kop{max-width:820px;margin-bottom:clamp(18px,2.4vw,30px)}`,
    `${s} .shop-sg-finder h1,${s} .shop-sg-finder-kop h2{font-size:clamp(38px,5.6vw,80px);color:var(--shop-button-text);max-width:14ch}`,
    `${s} .shop-sg-finder-kop p{font-size:17.5px;line-height:1.55;color:${onDark(84)};margin:14px 0 0;max-width:56ch}`,
    `${s} .shop-sg-stappen{list-style:none;margin:0 0 24px;padding:0;display:flex;gap:8px;flex-wrap:wrap}`,
    `${s} .shop-sg-stappen li>*{display:inline-flex;flex-direction:column;justify-content:center;min-height:52px;padding:6px 20px;box-sizing:border-box;border-radius:999px;border:0;font:inherit;font-size:12.5px;text-align:left;line-height:1.25}`,
    `${s} .shop-sg-stappen b{font-size:15px;font-weight:700}`,
    `${s} .shop-sg-stappen li[data-state="nu"]>*{background:var(--shop-button-text);color:var(--shop-primary)}`,
    `${s} .shop-sg-stappen li[data-state="klaar"]>button{background:${onDark(14)};color:var(--shop-button-text);cursor:pointer}${s} .shop-sg-stappen li[data-state="klaar"]>button:hover{background:${onDark(24)}}`,
    `${s} .shop-sg-stappen li[data-state="later"]>*{color:${onDark(70)};box-shadow:inset 0 0 0 1.5px ${onDark(30)}}`,
    `${s} .shop-sg-vraag h3{font-family:var(--shop-font-heading);font-size:clamp(22px,2.4vw,30px);font-weight:700;letter-spacing:-.02em;margin:0 0 18px;outline:none;color:var(--shop-button-text)}`,
    `${s} .shop-sg-keuzes{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:clamp(10px,1.4vw,18px)}`,
    `${s} .shop-sg-keuzes>li{animation:sg-drop .55s var(--sg-bounce) both;animation-delay:calc(var(--i,0) * 45ms)}`,
    `${s} .shop-sg-keuze{width:clamp(112px,10.5vw,148px);aspect-ratio:1;border-radius:50%;border:0;background:var(--tint);color:var(--shop-text);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;`
      + `font:inherit;cursor:pointer;box-shadow:inset 0 -6px 0 ${ink(9)};transition:transform .3s var(--sg-bounce),box-shadow .2s}`,
    `${s} .shop-sg-keuze:hover{transform:translateY(-4px) rotate(-4deg)}${s} .shop-sg-keuze[aria-pressed="true"]{box-shadow:0 0 0 4px var(--shop-button-text),inset 0 -6px 0 ${ink(9)}}`,
    `${s} .shop-sg-keuze-groot{font-family:var(--shop-font-heading);font-weight:800;font-size:clamp(30px,3vw,42px);letter-spacing:-.045em;line-height:1}`,
    `${s} .shop-sg-keuze-groot[data-lang="1"]{font-size:clamp(17px,1.5vw,20px);letter-spacing:-.02em;line-height:1.12;padding:0 14px;text-align:center}`,
    `${s} .shop-sg-keuze-klein,${s} .shop-sg-keuze-voor{font-size:14px;font-weight:600}`,
    `${s} .shop-sg-keuzes--woord .shop-sg-keuze{width:auto;aspect-ratio:auto;min-height:64px;padding:0 26px;border-radius:999px}`,
    `${s} .shop-sg-keuzes--woord .shop-sg-keuze-groot,${s} .shop-sg-keuzes--woord .shop-sg-keuze-groot[data-lang="1"]{font-size:18px;letter-spacing:-.01em;padding:0}`,
    `${s} .shop-sg-uitslag{--shop-grid:repeat(4,minmax(0,1fr))}${s} .shop-sg-uitslag .shop-sg-grid{margin-top:8px}${s} .shop-sg-uitslag .shop-sg-muted{color:${onDark(80)};margin:-6px 0 0}`,
    `${s} .shop-sg-uitslag-leeg{min-height:320px}`,
    `${s} .shop-sg-uitslag-knoppen{display:flex;gap:10px;flex-wrap:wrap;margin-top:26px}`,
    `${s} .shop-sg-finder .shop-btn{background:var(--shop-button-text)!important;color:var(--shop-primary)!important;border-color:var(--shop-button-text)!important}`,
    `${s} .shop-sg-finder .shop-sg-ghost{color:var(--shop-button-text);border-color:${onDark(40)};min-height:48px}`,
    `${s} .shop-sg-uitslag-knoppen>*{display:inline-flex!important;align-items:center;justify-content:center;text-align:center;min-height:48px;box-sizing:border-box}`,
    `@media (max-width:800px){${s} .shop-sg-finder{padding-left:10px;padding-right:10px}${s} .shop-sg-finder-in{min-height:0;padding:26px 18px 24px;border-radius:30px}`
      + `${s} .shop-sg-finder h1,${s} .shop-sg-finder-kop h2{font-size:clamp(34px,10vw,46px)}${s} .shop-sg-finder-kop p{font-size:16px}`
      + `${s} .shop-sg-stappen{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -18px 20px;padding:0 18px}${s} .shop-sg-stappen::-webkit-scrollbar{display:none}${s} .shop-sg-stappen li{flex:none}`
      + `${s} .shop-sg-stappen li>*{min-height:46px;padding:4px 16px}`
      + `${s} .shop-sg-keuzes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}${s} .shop-sg-keuze{width:100%}${s} .shop-sg-keuze-groot{font-size:clamp(26px,8vw,34px)}`
      + `${s} .shop-sg-keuze-groot[data-lang="1"]{font-size:15px;padding:0 8px}${s} .shop-sg-keuze-klein,${s} .shop-sg-keuze-voor{font-size:13px}`
      + `${s} .shop-sg-keuzes--woord{grid-template-columns:1fr 1fr}${s} .shop-sg-keuzes--woord .shop-sg-keuze{min-height:56px;padding:0 14px;width:100%}${s} .shop-sg-keuzes--woord .shop-sg-keuze-groot{font-size:15.5px!important}`
      + `${s} .shop-sg-uitslag{--shop-grid:repeat(2,minmax(0,1fr))}${s} .shop-sg-uitslag-knoppen>*{flex:1 1 100%}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-sg-keuzes>li{animation:none}${s} .shop-sg-keuze{transition:none}}`,

    // ── Leeftijden als ronde vlakken met een productfoto ─────────────────────
    `${s} .shop-sg-rondjes{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:clamp(14px,2vw,30px)}`,
    `${s} .shop-sg-rondje{display:flex;flex-direction:column;align-items:center;gap:12px;color:var(--shop-text);text-decoration:none}`,
    `${s} .shop-sg-rondje-foto{display:block;overflow:hidden;width:100%;aspect-ratio:1;box-sizing:border-box;border-radius:50%;padding:12px;background:var(--tint);box-shadow:inset 0 -8px 0 ${ink(7)};transition:transform .35s var(--sg-bounce)}`,
    `${s} .shop-sg-rondje-foto img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%;background:var(--shop-surface)}`,
    `${s} .shop-sg-rondje:hover .shop-sg-rondje-foto{transform:translateY(-5px) rotate(-4deg)}`,
    `${s} .shop-sg-rondje-label{display:flex;align-items:baseline;gap:6px}${s} .shop-sg-rondje-label b{font-family:var(--shop-font-heading);font-weight:800;font-size:clamp(28px,2.6vw,38px);letter-spacing:-.045em;line-height:1}`,
    `${s} .shop-sg-rondje-label span{font-size:15px;font-weight:600;color:${ink(72)}}`,
    `@media (max-width:640px){${s} .shop-sg-rondjes{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin:0 calc(-1 * var(--sg-pad));padding:4px var(--sg-pad) 8px;scroll-padding-inline:var(--sg-pad);gap:14px}`
      + `${s} .shop-sg-rondjes::-webkit-scrollbar{display:none}${s} .shop-sg-rondjes>li{flex:0 0 36%;scroll-snap-align:start}${s} .shop-sg-rondje-foto{padding:8px}${s} .shop-sg-rondje-label b{font-size:26px}}`,

    // ── Thema's: boogvormige tegels ──────────────────────────────────────────
    `${s} .shop-sg-themas{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(min(var(--n,4),4),minmax(0,1fr));gap:clamp(12px,1.8vw,24px)}`,
    `${s} .shop-sg-thema{display:flex;flex-direction:column;color:var(--shop-text);text-decoration:none;background:var(--tint);border-radius:999px 999px var(--sg-r-lg) var(--sg-r-lg);padding:12px 12px 0;box-shadow:inset 0 -6px 0 ${ink(7)}}`,
    `${s} .shop-sg-thema-foto{display:block;aspect-ratio:4/5;border-radius:999px 999px 18px 18px;overflow:hidden;background:var(--shop-surface)}`,
    `${s} .shop-sg-thema-foto img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s var(--sg-ease)}${s} .shop-sg-thema:hover .shop-sg-thema-foto img{transform:scale(1.06)}`,
    `${s} .shop-sg-thema-naam{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:14px 8px 18px;font-family:var(--shop-font-heading);font-weight:700;font-size:clamp(19px,1.9vw,26px);letter-spacing:-.025em}`,
    `${s} .shop-sg-thema-naam svg{flex:none;transition:transform .3s var(--sg-bounce)}${s} .shop-sg-thema:hover .shop-sg-thema-naam svg{transform:translateX(4px)}`,
    `@media (max-width:800px){${s} .shop-sg-themas{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}${s} .shop-sg-thema{padding:8px 8px 0}${s} .shop-sg-thema-naam{padding:10px 6px 14px;font-size:17px}}`,

    // ── Blokken (leeftijd, prijs) ────────────────────────────────────────────
    `${s} .shop-sg-blocks{${wrap}margin-bottom:clamp(48px,6vw,88px);position:relative;z-index:1}`,
    `${s} .shop-sg-blocks[data-overlap="1"]{margin-top:calc(-1 * clamp(56px,8vw,120px))}`,
    `${s} .shop-sg-blocks[data-overlap="1"] .shop-sg-blocks-panel{background:var(--shop-bg);border-radius:var(--sg-r-lg);padding:clamp(16px,2vw,24px);margin:0 clamp(0px,3vw,40px);box-shadow:0 24px 48px -32px ${ink(45)}}`,
    `${s} .shop-sg-blocks-h{font-family:var(--shop-font-heading);font-size:clamp(20px,1.8vw,24px);font-weight:700;letter-spacing:-.025em;margin:0 0 14px}`,
    `${s} .shop-sg-blocks-row{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}`,
    `${s} .shop-sg-blocks-row>li{animation:sg-drop .7s var(--sg-bounce) both;animation-delay:calc(var(--i,0) * 70ms + .25s)}`,
    `@keyframes sg-drop{from{opacity:0;transform:translateY(-18px)}to{opacity:1;transform:none}}`,
    `${s} .shop-sg-block{display:flex;flex-direction:column;justify-content:flex-end;min-height:clamp(112px,10vw,148px);padding:16px 18px 15px;box-sizing:border-box;border-radius:var(--sg-r);`
      + `color:var(--shop-text);text-decoration:none;box-shadow:inset 0 -5px 0 ${ink(7)},inset 0 1px 0 rgba(255,255,255,.55);transition:transform .3s var(--sg-bounce),box-shadow .3s}`,
    `${s} .shop-sg-block:hover{transform:translateY(-4px);box-shadow:inset 0 -5px 0 ${ink(7)},inset 0 1px 0 rgba(255,255,255,.55),0 14px 22px -14px ${ink(50)}}`,
    `${s} .shop-sg-block-before{font-size:14px;font-weight:600;margin-bottom:2px}`,
    `${s} .shop-sg-block-big{font-family:var(--shop-font-heading);font-weight:800;font-size:clamp(36px,3.8vw,56px);line-height:.92;letter-spacing:-.05em}`,
    `${s} .shop-sg-block-small{font-size:15px;font-weight:600;margin-top:6px;color:${ink(72)}}`,
    `@media (max-width:640px){${s} .shop-sg-blocks-row{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:var(--sg-pad);scrollbar-width:none;margin:0 calc(-1 * var(--sg-pad));padding:4px var(--sg-pad) 8px}`
      + `${s} .shop-sg-blocks-row::-webkit-scrollbar{display:none}${s} .shop-sg-blocks-row>li{flex:0 0 38%;scroll-snap-align:start}`
      + `${s} .shop-sg-blocks[data-overlap="1"]{margin-top:-40px}${s} .shop-sg-blocks[data-overlap="1"] .shop-sg-blocks-panel{margin:0;padding:16px 0 8px}`
      + `${s} .shop-sg-blocks[data-overlap="1"] .shop-sg-blocks-h{padding:0 16px}${s} .shop-sg-blocks[data-overlap="1"] .shop-sg-blocks-row{margin:0;padding:4px 16px 8px;scroll-padding-inline:16px}}`,

    // ── Categorietegels ─────────────────────────────────────────────────────
    `${s} .shop-sg-cats{display:grid;grid-template-columns:repeat(min(var(--n,6),6),minmax(0,1fr));gap:clamp(12px,1.6vw,20px)}`,
    `${s} .shop-sg-cat{display:block;color:var(--shop-text);text-decoration:none}`,
    `${s} .shop-sg-cat-media{display:block;aspect-ratio:1;border-radius:var(--sg-r-lg);overflow:hidden;background:var(--shop-surface)}`,
    `${s} .shop-sg-cat-media img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s var(--sg-ease)}`,
    `${s} .shop-sg-cat:hover .shop-sg-cat-media img{transform:scale(1.05)}`,
    `${s} .shop-sg-cat-label{display:block;padding-top:12px;font-weight:600;font-size:16px;text-align:center}${s} .shop-sg-cat:hover .shop-sg-cat-label{text-decoration:underline;text-underline-offset:4px}`,
    `@media (max-width:1000px){${s} .shop-sg-cats{grid-template-columns:repeat(3,minmax(0,1fr))}}`,
    `@media (max-width:560px){${s} .shop-sg-cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px}${s} .shop-sg-cat-label{font-size:15px;padding-top:8px}}`,

    // ── Productkaarten: polaroid ────────────────────────────────────────────
    `${s} .shop-sg-grid{display:grid;grid-template-columns:var(--shop-grid,repeat(auto-fill,minmax(200px,1fr)));gap:clamp(26px,3vw,40px) clamp(14px,2vw,26px);padding-top:10px}`,
    // position:relative: ook de verborgen tekst "Oude prijs" (shop-sr-only, absoluut) blijft binnen de kaart en de scrollende rij, anders wordt de pagina breder.
    `${s} .shop-sg-card{position:relative;display:flex;flex-direction:column;min-width:0;background:#fff;color:#1d2624;text-decoration:none;padding:10px 10px 14px;border-radius:4px;`
      + `box-shadow:0 1px 2px rgba(60,40,20,.10),0 12px 26px -16px rgba(60,40,20,.5);transform:rotate(var(--tilt,0deg));transition:transform .4s var(--sg-bounce),box-shadow .3s}`,
    `${s} .shop-sg-card:hover{transform:rotate(0deg) translateY(-5px);box-shadow:0 2px 4px rgba(60,40,20,.10),0 22px 36px -18px rgba(60,40,20,.55)}`,
    `${s} .shop-sg-card-media{position:relative;aspect-ratio:1;border-radius:2px;overflow:hidden;background:#f1ece3}`,
    `${s} .shop-sg-card-media img{width:100%;height:100%;object-fit:cover;display:block}`,
    `${s} .shop-sg-card[data-out="1"] .shop-sg-card-media img{opacity:.55}`,
    `${s} .shop-sg-card-tags{position:absolute;left:8px;bottom:8px;display:flex;gap:6px}`,
    `${s} .shop-sg-tag{display:inline-flex;align-items:center;height:26px;padding:0 11px;border-radius:999px;font-size:12.5px;font-weight:700;background:var(--shop-bg);color:var(--shop-text)}`,
    `${s} .shop-sg-tag[data-kind="sale"]{background:var(--shop-sale);color:#fff}`,
    // Leeftijd als stukje plakband over de bovenrand van de foto.
    `${s} .shop-sg-age{display:inline-flex;align-items:center;height:24px;padding:0 12px;font-size:12.5px;font-weight:700;color:#1d2624;white-space:nowrap;border-radius:2px;box-shadow:0 1px 2px rgba(0,0,0,.12)}`,
    `${s} .shop-sg-card>.shop-sg-age{position:absolute;z-index:2;top:-9px;left:50%;transform:translateX(-50%) rotate(-3deg);max-width:calc(100% - 24px);overflow:hidden;text-overflow:ellipsis}`,
    `${s} .shop-sg-card-body{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:12px 4px 0;min-width:0}`,
    `${s} .shop-sg-card-brand{font-size:12.5px;color:#56605c}`,
    `${s} .shop-sg-card-title{font-size:15px;font-weight:600;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}`,
    `${s} .shop-sg-card:hover .shop-sg-card-title{text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}`,
    `${s} .shop-sg-card-price{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;font-size:16.5px;font-weight:700;margin-top:4px;white-space:nowrap}`,
    `${s} .shop-sg-price--sale{color:var(--shop-sale)}${s} .shop-sg-old{color:var(--shop-muted);font-weight:400;font-size:14px}${s} .shop-sg-from{font-weight:400;font-size:13.5px;color:var(--shop-muted)}`,
    `${s} .shop-sg-card-stock{font-size:13px;color:#56605c}`,
    // Productrij: ruimte boven en onder, anders snijdt de scrollende rij het plakband en de schaduw af.
    `${s} .shop-carousel-track:has(.shop-sg-card){padding-top:14px!important;padding-bottom:22px!important}`,
    `@media (max-width:640px){${s} .shop-sg-card{padding:7px 7px 11px}${s} .shop-sg-card-title{font-size:14px}${s} .shop-sg-card-price{font-size:15.5px}${s} .shop-sg-card>.shop-sg-age{font-size:12px;height:22px;padding:0 9px}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-sg-card{transition:none}${s} .shop-sg-card:hover{transform:rotate(var(--tilt,0deg))}}`,

    // Nieuwsbrief (gewone sectie uit HomeSections, inline opgemaakt): afgerond vlak, ronde invoer.
    `${s} section:has(>form input[type="email"]){border:0!important;border-radius:var(--sg-r-lg);width:calc(100% - 2 * var(--sg-pad));max-width:calc(var(--shop-max,1180px) - 2 * var(--sg-pad));box-sizing:border-box;padding:clamp(28px,4vw,52px) clamp(18px,3vw,40px)!important;margin-bottom:clamp(40px,6vw,72px)!important}`,
    `${s} section:has(>form input[type="email"]) h2{font-family:var(--shop-font-heading);font-size:clamp(24px,2.6vw,34px);letter-spacing:-.03em}`,
    `${s} section:has(>form input[type="email"]) input[type="email"]{border-radius:999px;padding:12px 18px!important;min-height:46px}`,
    // ── Verhaal, voordelen, vragen ──────────────────────────────────────────
    `${s} .shop-sg-story{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(24px,5vw,80px);align-items:center;background:#f2e1a9;border-radius:var(--sg-r-lg);padding:clamp(28px,4.4vw,64px);box-sizing:border-box}`,
    `${s} .shop-sg-story[data-image="0"]{grid-template-columns:1fr}`,
    `${s} .shop-sg-story[data-side="right"]{grid-template-columns:minmax(0,7fr) minmax(0,5fr)}${s} .shop-sg-story[data-side="right"] .shop-sg-story-media{order:2;transform:rotate(2.5deg)}`,
    `${s} .shop-sg-story-media{background:#fff;padding:12px 12px 46px;border-radius:4px;box-shadow:0 18px 36px -20px rgba(60,40,20,.6);transform:rotate(-2.5deg);max-width:440px;width:100%;justify-self:center;box-sizing:border-box}`,
    `${s} .shop-sg-story-media img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block;border-radius:2px}`,
    `${s} .shop-sg-story-text{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;color:#1d2624}`,
    `${s} .shop-sg-story-text .shop-sg-h2{font-size:clamp(28px,3.4vw,46px)}`,
    `${s} .shop-sg-story-text p{font-size:17px;line-height:1.65;margin:0 0 14px;max-width:52ch}${s} .shop-sg-story-text .shop-btn{margin-top:10px}`,
    `@media (max-width:800px){${s} .shop-sg-story,${s} .shop-sg-story[data-side="right"]{grid-template-columns:1fr;padding:22px 20px 28px}${s} .shop-sg-story[data-side="right"] .shop-sg-story-media{order:0}`
      + `${s} .shop-sg-story-media{max-width:240px;padding:8px 8px 30px}${s} .shop-sg-story-text p{font-size:16px}}`,
    `${s} .shop-sg-usps{list-style:none;margin:0;padding:22px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px 28px;border-top:1px solid var(--shop-border);border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-sg-usps li{display:flex;align-items:center;gap:12px;font-size:15px}${s} .shop-sg-usps b{font-weight:600}${s} .shop-sg-usps small{display:block;color:var(--shop-muted);font-size:13.5px;margin-top:2px}`,
    `${s} .shop-sg-usp-icon{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none;color:var(--shop-text)}`,
    `${s} .shop-sg-faq{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(24px,5vw,80px);align-items:start}`,
    `${s} .shop-sg-faq .shop-sg-muted{font-size:16px;line-height:1.6;margin:0 0 20px;max-width:40ch}`,
    `${s} .shop-sg-faq-list details{border-bottom:1px solid var(--shop-border)}${s} .shop-sg-faq-list details:first-child{border-top:1px solid var(--shop-border)}`,
    `${s} .shop-sg-faq-list summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:16px;padding:20px 0;font-size:17px;font-weight:600}`,
    `${s} .shop-sg-faq-list summary::-webkit-details-marker{display:none}`,
    `${s} .shop-sg-faq-mark{width:30px;height:30px;border-radius:50%;background:var(--shop-surface);flex:none;position:relative;transition:transform .3s var(--sg-ease),background .2s}`,
    `${s} .shop-sg-faq-mark::before,${s} .shop-sg-faq-mark::after{content:"";position:absolute;left:50%;top:50%;width:12px;height:2px;margin:-1px 0 0 -6px;background:var(--shop-text);border-radius:2px}`,
    `${s} .shop-sg-faq-mark::after{transform:rotate(90deg);transition:transform .3s var(--sg-ease)}`,
    `${s} .shop-sg-faq-list details[open] .shop-sg-faq-mark{background:var(--shop-primary)}${s} .shop-sg-faq-list details[open] .shop-sg-faq-mark::before,${s} .shop-sg-faq-list details[open] .shop-sg-faq-mark::after{background:var(--shop-button-text)}`,
    `${s} .shop-sg-faq-list details[open] .shop-sg-faq-mark::after{transform:rotate(0)}`,
    `${s} .shop-sg-faq-list details p{margin:0 0 20px;line-height:1.65;color:var(--shop-muted);max-width:62ch}`,
    `@media (max-width:800px){${s} .shop-sg-faq{grid-template-columns:1fr}}`,

    // ── Categoriekop ────────────────────────────────────────────────────────
    `${s} .shop-sg-cathead{margin:4px 0 26px}`,
    `${s} .shop-sg-crumbs{display:flex;flex-wrap:wrap;gap:6px 8px;font-size:13.5px;color:var(--shop-muted);margin:0 0 14px}${s} .shop-sg-crumbs a{color:var(--shop-muted);text-decoration:none;display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px}${s} .shop-sg-crumbs{align-items:center}`,
    `${s} .shop-sg-crumbs a:hover{text-decoration:underline}${s} .shop-sg-crumbs [aria-current]{color:var(--shop-text)}`,
    `${s} .shop-sg-cathead-title{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 16px;margin-bottom:20px}${s} .shop-sg-cathead h1{font-size:clamp(34px,4.6vw,60px)}`,
    `${s} .shop-sg-agefilter{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px}`,
    `${s} .shop-sg-agefilter-label{font-size:14px;font-weight:600;margin-right:6px}`,
    `${s} .shop-sg-subcats{list-style:none;margin:0;padding:0;display:flex;gap:8px;flex-wrap:wrap}`,
    `${s} .shop-sg-subcats a{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px;border:1px solid var(--shop-border);border-radius:999px;color:var(--shop-text);text-decoration:none;font-size:14.5px;font-weight:500;background:var(--shop-bg)}`,
    `${s} .shop-sg-subcats a:hover{border-color:var(--shop-text)}${s} .shop-sg-subcats small{color:var(--shop-muted);font-size:12.5px}`,
    `@media (max-width:640px){${s} .shop-sg-agefilter,${s} .shop-sg-subcats{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:-16px;margin-right:-16px;padding:0 16px 4px}`
      + `${s} .shop-sg-agefilter::-webkit-scrollbar,${s} .shop-sg-subcats::-webkit-scrollbar{display:none}${s} .shop-sg-agefilter-label{display:none}${s} .shop-sg-subcats li{flex:none}}`,

    // ── Productpagina ───────────────────────────────────────────────────────
    `${s} .shop-sg-pdp{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(24px,4vw,64px);align-items:start;margin-bottom:clamp(48px,6vw,80px)}`,
    `${s} .shop-sg-gallery{position:sticky;top:150px;min-width:0}`,
    `${s} .shop-sg-gallery-main{position:relative;aspect-ratio:1;border-radius:var(--sg-r-lg);overflow:hidden;background:var(--shop-surface)}`,
    `${s} .shop-sg-gallery-main img{width:100%;height:100%;object-fit:cover;display:block;animation:sg-fade .45s var(--sg-ease) both}@keyframes sg-fade{from{opacity:.4}to{opacity:1}}`,
    `${s} .shop-sg-gallery-main .shop-sg-tag{position:absolute;left:14px;top:14px}`,
    `${s} .shop-sg-thumbs{display:flex;gap:10px;margin-top:12px;overflow-x:auto;scrollbar-width:none}`,
    `${s} .shop-sg-thumbs button{flex:none;width:76px;height:76px;padding:0;border:2px solid transparent;border-radius:var(--sg-r);overflow:hidden;cursor:pointer;background:var(--shop-surface)}`,
    `${s} .shop-sg-thumbs button[aria-current="true"]{border-color:var(--shop-text)}${s} .shop-sg-thumbs img{width:100%;height:100%;object-fit:cover;display:block}`,
    `${s} .shop-sg-buy{display:flex;flex-direction:column;gap:18px;min-width:0}`,
    `${s} .shop-sg-brand{color:var(--shop-muted);font-size:14.5px;font-weight:600;text-decoration:none;margin-bottom:-10px}${s} .shop-sg-brand:hover{text-decoration:underline}`,
    `${s} .shop-sg-pdp-title{font-size:clamp(30px,3.2vw,46px)}`,
    `${s} .shop-sg-pricerow{display:flex;align-items:baseline;gap:6px 12px;flex-wrap:wrap;font-size:28px;font-weight:800;letter-spacing:-.02em}${s} .shop-sg-pricerow small{font-size:13px;font-weight:400;letter-spacing:0}`,
    `${s} .shop-sg-pricerow .shop-sg-old{font-size:18px}`,
    `${s} .shop-sg-pricerow .shop-sg-from{font-size:15px;font-weight:500;color:var(--shop-muted);letter-spacing:0}`,
    // Koopbalk onderin (alleen telefoon en kleine tablet): titel, prijs en de knop binnen duimbereik.
    `${s} .shop-sg-buybar{display:none}`,
    `@media (max-width:800px){${s} .shop-sg-buybar{display:flex;align-items:center;gap:12px;position:fixed;left:0;right:0;bottom:0;z-index:40;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--shop-bg);border-top:1px solid var(--shop-border);transform:translateY(110%);transition:transform .25s var(--sg-ease)}`
      + `${s} .shop-sg-buybar[data-on="1"]{transform:none}${s} .shop-sg-buybar>div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}`
      + `${s} .shop-sg-buybar strong{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}${s} .shop-sg-buybar span{font-size:16px;font-weight:800}`
      + `${s} .shop-sg-buybar .shop-sg-add{flex:none;width:auto;min-height:48px;padding:0 22px}${s}:has(.shop-sg-buybar){padding-bottom:72px}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-sg-buybar{transition:none}}`,
    // Productrijen uit de widgets (aanvullen, vergelijkbaar): zelfde vorm als de kaarten, foto vullend, één rustig label.
    `${s} .shop-wcard-media{aspect-ratio:1!important;border-radius:var(--sg-r)!important}${s} .shop-wcard-media img{padding:0!important;object-fit:cover!important;mix-blend-mode:normal!important}`,
    `${s} .shop-wcard-media+div span{border-radius:999px;padding:3px 10px!important;font-size:12px!important;background:var(--shop-surface)!important;color:var(--shop-text)!important}${s} .shop-wcard-media+div span+span{display:none}`,
    `${s} .shop-wcard [style*="uppercase"]{text-transform:none!important;letter-spacing:0!important;font-weight:600}`,
    // Invoervelden zonder eigen vorm (mandje, kortingscode) krijgen de ronde hoeken van de template; :where houdt de voorrang laag.
    `${s} :where(input:not([type="checkbox"]):not([type="radio"]),select,textarea){border-radius:12px}`,
    `${s} .shop-sg-lead{font-size:16px;line-height:1.6;margin:0;color:var(--shop-muted)}${s} .shop-sg-lead a{color:var(--shop-text)}`,
    `${s} .shop-sg-ruler{background:var(--shop-surface);border-radius:var(--sg-r);padding:16px 18px}`,
    `${s} .shop-sg-ruler-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:14px;margin-bottom:12px}${s} .shop-sg-ruler-head b{font-size:16px}`,
    `${s} .shop-sg-ruler ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:4px;font-size:12px;color:var(--shop-muted);text-align:center;font-variant-numeric:tabular-nums}`,
    `${s} .shop-sg-ruler li span{display:block;height:12px;border-radius:4px;background:${ink(9)};margin-bottom:6px}`,
    `${s} .shop-sg-ruler li[data-on="1"]{color:var(--shop-text);font-weight:700}${s} .shop-sg-ruler li[data-on="1"] span{background:var(--shop-accent)}`,
    `${s} .shop-sg-ruler-warn{display:flex;gap:8px;align-items:flex-start;margin:14px 0 0;padding-top:12px;border-top:1px solid ${ink(10)};font-size:14px;line-height:1.5}${s} .shop-sg-ruler-warn svg{color:var(--shop-accent);margin-top:2px}`,
    `${s} .shop-sg-label{display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:600;margin-bottom:10px}`,
    `${s} .shop-sg-variants{display:flex;flex-wrap:wrap;gap:8px}`,
    `${s} .shop-sg-variants button{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border:1px solid var(--shop-border);border-radius:999px;background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:14.5px;cursor:pointer}`,
    `${s} .shop-sg-variants button[aria-pressed="true"]{border-color:var(--shop-text);box-shadow:inset 0 0 0 1px var(--shop-text);font-weight:600}${s} .shop-sg-variants button:disabled{opacity:.4;text-decoration:line-through;cursor:default}`,
    `${s} .shop-sg-variants i{width:14px;height:14px;border-radius:50%;border:1px solid ${ink(18)}}`,
    `${s} .shop-sg-addrow{display:flex;gap:10px;align-items:stretch}`,
    `${s} .shop-sg-addrow select{width:76px;border:1px solid var(--shop-border);border-radius:999px;background:var(--shop-bg);color:var(--shop-text);font:inherit;padding:0 14px;min-height:54px}`,
    `${s} .shop-sg-add{flex:1;min-height:54px;border:0;border-radius:999px;background:var(--shop-primary);color:var(--shop-button-text);font:inherit;font-size:16px;font-weight:700;cursor:pointer;transition:filter .2s,transform .2s var(--sg-ease)}`,
    `${s} .shop-sg-add:hover{filter:brightness(1.14)}${s} .shop-sg-add:active{transform:scale(.985)}`,
    `${s} .shop-sg-wish{width:54px;flex:none;display:grid;place-items:center;border:1px solid var(--shop-border);border-radius:50%;background:var(--shop-bg);color:var(--shop-text);cursor:pointer}`,
    `${s} .shop-sg-wish[aria-pressed="true"]{color:var(--shop-sale);border-color:currentColor}`,
    `${s} .shop-sg-stock{font-size:14px;font-weight:600;color:#2f7a4f;margin-top:-8px}${s} .shop-sg-stock[data-out="1"]{color:var(--shop-muted)}`,
    `${s} .shop-sg-secondary{display:flex;gap:8px;flex-wrap:wrap}`,
    `${s} .shop-sg-ghost{min-height:44px;padding:0 18px;border:1px solid var(--shop-border);border-radius:999px;background:transparent;color:var(--shop-text);font:inherit;font-size:14px;font-weight:600;cursor:pointer}`,
    `${s} .shop-sg-ghost:hover{border-color:var(--shop-text)}`,
    `${s} .shop-sg-added{font-size:14px}${s} .shop-sg-added a{color:var(--shop-text);font-weight:600}`,
    `${s} .shop-sg-checks{list-style:none;margin:0;padding:0;display:grid;gap:8px;font-size:14.5px}${s} .shop-sg-checks li{display:flex;gap:10px;align-items:center}${s} .shop-sg-checks svg{color:var(--shop-accent)}`,
    `${s} .shop-sg-facts h2{font-size:17px;font-weight:700;margin:0 0 10px;letter-spacing:-.01em}`,
    `${s} .shop-sg-facts dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}`,
    `${s} .shop-sg-facts dl>div{border:1px solid var(--shop-border);border-radius:var(--sg-r);padding:10px 14px}${s} .shop-sg-facts dt{font-size:12.5px;color:var(--shop-muted)}${s} .shop-sg-facts dd{margin:2px 0 0;font-weight:600;font-size:14.5px}`,
    `${s} .shop-sg-info{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(24px,4vw,64px);align-items:start;margin-bottom:clamp(40px,5vw,72px)}`,
    `${s} .shop-sg-desc{font-size:16px;line-height:1.75;white-space:pre-line;max-width:68ch}`,
    `${s} .shop-sg-specs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);margin:24px 0 0;font-size:14.5px}${s} .shop-sg-specs dt,${s} .shop-sg-specs dd{margin:0;padding:11px 0;border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-sg-specs dt{color:var(--shop-muted)}${s} .shop-sg-specs dd{font-weight:500}`,
    `${s} .shop-sg-safety{background:var(--shop-surface);border-radius:var(--sg-r-lg);padding:clamp(20px,2.4vw,32px)}`,
    `${s} .shop-sg-safety h2{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:700;margin:0 0 14px;letter-spacing:-.02em}${s} .shop-sg-safety h2 svg{color:var(--shop-accent)}`,
    `${s} .shop-sg-safety>p{display:flex;justify-content:space-between;gap:12px;margin:0;padding:10px 0;border-bottom:1px solid ${ink(10)};font-size:14.5px}`,
    `${s} .shop-sg-safety-warn{padding:12px 0 0;font-size:14.5px}${s} .shop-sg-safety-warn p{margin:4px 0 0;line-height:1.55;white-space:pre-line}`,
    `${s} .shop-sg-safety .shop-safety{border-top-color:${ink(10)}!important}`,
    `@media (max-width:900px){${s} .shop-sg-pdp,${s} .shop-sg-info{grid-template-columns:1fr}${s} .shop-sg-gallery{position:static}}`,
    `@media (max-width:640px){${s} .shop-sg-thumbs button{width:62px;height:62px}${s} .shop-sg-pricerow{font-size:25px}${s} .shop-sg-facts dl{grid-template-columns:1fr 1fr}}`,

    // ── Footer ──────────────────────────────────────────────────────────────
    `${s} .shop-sg-footer{margin-top:clamp(48px,6vw,88px);background:var(--shop-primary);color:var(--shop-button-text);border-radius:clamp(24px,3vw,40px) clamp(24px,3vw,40px) 0 0}`,
    `${s} .shop-sg-footer a,${s} .shop-sg-footer button{color:${onDark(80)};text-decoration:none}${s} .shop-sg-footer a:hover,${s} .shop-sg-footer button:hover{color:var(--shop-button-text);text-decoration:underline}`,
    `${s} .shop-sg-footer-before{${wrap}padding-top:24px}${s} .shop-sg-footer-before *{color:inherit}`,
    `${s} .shop-sg-footer-main{${wrap}display:grid;grid-template-columns:minmax(0,4fr) minmax(0,8fr);gap:clamp(28px,5vw,80px);padding-top:clamp(40px,5vw,72px);padding-bottom:40px}`,
    `${s} .shop-sg-footer-name{font-family:var(--shop-font-heading);font-weight:800;font-size:clamp(28px,3vw,40px);letter-spacing:-.04em;line-height:1;margin:0 0 16px}`,
    `${s} .shop-sg-footer-about>p{color:${onDark(80)};line-height:1.6;font-size:15px;margin:0 0 16px;max-width:42ch}`,
    `${s} .shop-sg-footer address{font-style:normal;display:grid;gap:6px;font-size:15px}`,
    `${s} .shop-sg-footer-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:28px}`,
    `${s} .shop-sg-footer-cols h2{font-family:var(--shop-font-body);font-size:13.5px;font-weight:700;letter-spacing:.01em;margin:0 0 12px;color:var(--shop-button-text)}`,
    `${s} .shop-sg-footer-cols ul{list-style:none;margin:0;padding:0;display:grid;gap:9px;font-size:14.5px}`,
    `${s} .shop-sg-footer-bottom{${wrap}display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;justify-content:space-between;padding-top:20px;padding-bottom:28px;border-top:1px solid ${onDark(16)};font-size:13px;color:${onDark(72)}}`,
    `${s} .shop-sg-pay{list-style:none;margin:0;padding:0;display:flex;gap:6px;flex-wrap:wrap}${s} .shop-sg-pay li{padding:4px 10px;border-radius:999px;background:${onDark(12)};color:var(--shop-button-text);font-size:12px;font-weight:600}`,
    `${s} .shop-sg-legal{display:flex;gap:6px 16px;flex-wrap:wrap;align-items:center}${s} .shop-sg-legal button{background:none;border:0;padding:0;font:inherit;cursor:pointer}`,
    `${s} .shop-sg-footer-settings{display:flex;gap:8px;align-items:center}${s} .shop-sg-footer-settings select,${s} .shop-sg-footer-settings button{border-radius:999px!important;background:${onDark(10)}!important;color:var(--shop-button-text)!important;border-color:${onDark(25)}!important}`,
    `${s} .shop-sg-footer-settings option{color:#111}`,
    // Tikdoelen van 44 px, ook voor de gedeelde knoppen zonder eigen klasse (review schrijven, vraag stellen).
    `${s} .shop-sg-footer-settings select,${s} .shop-sg-footer-settings button{min-height:44px;min-width:44px}${s} button:not([class])[style],${s} form input[type="email"],${s} .shop-pro-sort{min-height:44px}`,
    // Categorie op de telefoon: de filterknop (gedeeld) komt pas na de facetten en duwt dan de resultaten omlaag. Zolang
    // hij er nog niet is houdt een lege regel van dezelfde hoogte zijn plek vrij; de sorteerrij scrollt opzij in plaats
    // van een tweede regel te krijgen als het aantal producten verschijnt.
    `@media (max-width:640px){${s} div:has(>#shop-results):not(:has(>aside))::before{content:"";flex:1 1 100%;height:50px}`
      + `${s} .shop-pro-sortbar{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}${s} .shop-pro-sortbar::-webkit-scrollbar{display:none}${s} .shop-pro-sortbar>*{flex:none}}`,
    `@media (max-width:800px){${s} .shop-sg-footer li>a,${s} .shop-sg-legal>a{display:inline-flex;align-items:center;min-height:44px;min-width:44px}}`,
    `@media (max-width:800px){${s} .shop-sg-footer-main{grid-template-columns:1fr}${s} .shop-sg-footer-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}`,

    // Mobiel eerst (keuring op telefoons): tikdoelen minstens 24 px en waar het kan 44, invoer 16 px (anders zoomt iOS in),
    // de footer pas onder de vouw zolang de inhoud laadt (geen verspringing), een lagere vaste kop.
    `${s} main{min-height:100vh}`,
    `${s} .shop-pro-sortlabel{font-size:12px;letter-spacing:.08em}`,
    // Testwinkelmelding onder de kop: systeemletter, zodat hij niet anders afbreekt als de webletter binnenkomt (verspringt anders alles eronder).
    `${s} header.shop-sg-header+div:not([class]){font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}`,
    // Op de telefoon staat het aantal altijd onder de titel, ook voordat het bekend is.
    `@media (max-width:800px){${s} .shop-sg-cathead-title{flex-direction:column;align-items:flex-start;gap:4px}}`,
    `${s} .shop-sg-agefilter,${s} .shop-sg-subcats{min-height:44px}`,
    `@media (max-width:800px){${s} .shop-sg-crumbs{flex-wrap:nowrap;align-items:center;overflow-x:auto;white-space:nowrap;scrollbar-width:none}${s} .shop-sg-crumbs::-webkit-scrollbar{display:none}}`,
    `${s} .shop-sg-card-media img,${s} .shop-wcard-media img,${s} .shop-sg-cat-media img,${s} .shop-sg-gallery-main img,${s} .shop-sg-thumbs img{aspect-ratio:1}`,
    `@media (max-width:800px),(pointer:coarse){`
      + `${s} input:not([type="checkbox"]):not([type="radio"]),${s} select,${s} textarea{font-size:16px!important}`
      + `${s} .shop-link-arrow{display:inline-flex;align-items:center;min-height:44px}${s} a[href$="/sortering"]{display:inline-flex;align-items:center;min-height:44px}`
      + `${s} section:has(>form input[type="email"]) input[type="checkbox"]{width:24px;height:24px;flex:none}`
      + `${s} .shop-sg-crumbs{margin-bottom:6px}${s} .shop-sg-crumbs a{display:inline-flex;align-items:center;min-height:44px}`
      + `${s} .shop-sg-brand{display:inline-flex;align-items:center;min-height:44px;margin-bottom:-18px}`
      + `${s} .shop-sg-buy>div>:where(a,button):not([class]),${s} .shop-sg-buy>a:not([class]){display:inline-flex;align-items:center;min-height:44px}`
      + `${s} .shop-safety summary{min-height:44px}`
      + `${s} .shop-sg-footer address a,${s} .shop-sg-footer-cols a,${s} .shop-sg-legal a,${s} .shop-sg-legal button{display:inline-flex;align-items:center;min-height:44px}`
      + `${s} .shop-sg-footer-cols ul,${s} .shop-sg-footer address{gap:0}${s} .shop-sg-legal{gap:0 18px}}`,
    // Speelwaarde op de productpagina.
    `${s} .shop-sg-speelwaarde{background:#d6e4d2;border-radius:var(--sg-r);padding:16px 18px}`,
    `${s} .shop-sg-speelwaarde h2{font-family:var(--shop-font-heading);font-size:19px;font-weight:700;letter-spacing:-.02em;margin:0 0 10px}`,
    `${s} .shop-sg-speelwaarde dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;margin:0}${s} .shop-sg-speelwaarde dl>div[data-wide="1"]{grid-column:1/-1}`,
    `${s} .shop-sg-speelwaarde dt{font-size:12.5px;color:${ink(70)}}${s} .shop-sg-speelwaarde dd{margin:2px 0 0;font-weight:600;font-size:15px;line-height:1.4}`,

    // ── Mandje: ronde knop rechtsonder (telefoon) en de lade ─────────────────
    `${s} .shop-sg-fab{display:none}`,
    `@media (max-width:800px){${s} .shop-sg-fab{position:fixed;z-index:35;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));width:60px;height:60px;border-radius:50%;display:grid;place-items:center;`
      + `background:var(--shop-primary);color:var(--shop-button-text);text-decoration:none;box-shadow:0 14px 28px -12px color-mix(in srgb,var(--shop-primary) 90%,transparent),inset 0 -4px 0 rgba(0,0,0,.14);transition:transform .25s var(--sg-ease)}`
      + `${s} .shop-sg-fab .shop-sg-teller{top:-2px;right:-2px;min-width:22px;height:22px;line-height:22px;font-size:12px}`
      + `${s}:has(.shop-sg-menu) .shop-sg-fab{display:none}${s}:has(.shop-sg-buybar[data-on="1"]) .shop-sg-fab{transform:translateY(-68px)}${s} .shop-sg-footer{padding-bottom:84px}}`,
    `${s} .shop-sg-lade-achter{position:fixed;inset:0;z-index:60;background:${ink(32)};animation:sg-fadein .2s both}`,
    `${s} .shop-sg-lade{position:fixed;z-index:61;top:0;right:0;bottom:0;width:min(440px,100vw);display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;background:var(--shop-bg);color:var(--shop-text);`
      + `border-radius:30px 0 0 30px;box-shadow:-24px 0 60px -30px ${ink(60)};animation:sg-lade .34s var(--sg-ease) both;outline:none}@keyframes sg-lade{from{transform:translateX(100%)}to{transform:none}}`,
    `${s} .shop-sg-lade-kop{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px 14px;background:var(--shop-bg);border-bottom:1px solid var(--shop-border)}`,
    `${s} .shop-sg-lade-kop h2{font-family:var(--shop-font-heading);font-size:25px;font-weight:700;letter-spacing:-.025em;margin:0;display:flex;align-items:baseline;gap:10px}`,
    `${s} .shop-sg-lade-kop small{font-family:var(--shop-font-body);font-size:14px;font-weight:500;letter-spacing:0;color:var(--shop-muted)}`,
    `${s} .shop-sg-lade-regels{list-style:none;margin:0;padding:4px 20px 12px}`,
    `${s} .shop-sg-lade-regels>li{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:start;padding:14px 0;border-bottom:1.5px dashed var(--shop-border)}`,
    `${s} .shop-sg-lade-foto{width:64px;height:64px;border-radius:14px;overflow:hidden;background:var(--shop-surface)}${s} .shop-sg-lade-foto img{width:100%;height:100%;object-fit:cover;display:block}`,
    `${s} .shop-sg-lade-tekst{display:flex;flex-direction:column;gap:3px;min-width:0}${s} .shop-sg-lade-tekst b{font-size:15px;font-weight:600;line-height:1.3}${s} .shop-sg-lade-tekst small{font-size:13px;color:var(--shop-muted)}`,
    `${s} .shop-sg-aantal{display:inline-flex;align-items:center;gap:2px;margin-top:6px;width:max-content;border-radius:999px;background:var(--shop-surface);padding:2px}`,
    `${s} .shop-sg-aantal button{width:40px;height:40px;border-radius:50%;border:0;background:var(--shop-bg);color:var(--shop-text);font:inherit;font-size:20px;font-weight:600;line-height:1;cursor:pointer}${s} .shop-sg-aantal button:disabled{opacity:.4;cursor:default}`,
    `${s} .shop-sg-aantal span{min-width:28px;text-align:center;font-weight:700;font-variant-numeric:tabular-nums}`,
    `${s} .shop-sg-lade-prijs{display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-weight:700;font-size:15px;white-space:nowrap}`,
    `${s} .shop-sg-lade-weg{width:44px;height:44px;margin-right:-10px;border-radius:50%;border:0;background:none;color:var(--shop-muted);cursor:pointer;display:grid;place-items:center}${s} .shop-sg-lade-weg:hover{color:var(--shop-sale);background:var(--shop-surface)}`,
    `${s} .shop-sg-cadeau{margin:4px 20px 16px;padding:16px;border:0;border-radius:22px;background:#f4d6c6;display:grid;gap:10px;min-width:0}`,
    `${s} .shop-sg-cadeau legend{float:left;width:100%;display:flex;align-items:center;gap:8px;padding:0;margin-bottom:4px;font-family:var(--shop-font-heading);font-weight:700;font-size:18px;letter-spacing:-.015em}`,
    `${s} .shop-sg-cadeau-optie{clear:both;position:relative;display:flex;gap:12px;align-items:center;min-height:52px;padding:6px 0;cursor:pointer;font-size:15px;font-weight:600;-webkit-tap-highlight-color:transparent}`,
    `${s} .shop-sg-cadeau-optie input{width:24px;height:24px;flex:none;accent-color:var(--shop-primary)}${s} .shop-sg-cadeau-optie small{display:block;font-weight:400;font-size:13px;color:${ink(70)}}`,
    `${s} .shop-sg-kaartje{display:grid;gap:6px;font-size:14px;font-weight:600}`,
    `${s} .shop-sg-kaartje textarea{width:100%;box-sizing:border-box;border:1.5px solid ${ink(14)};border-radius:14px;padding:10px 12px;font:inherit;font-size:16px;font-weight:400;background:#fffdf8;color:#1d2624;resize:vertical;min-height:84px}`,
    `${s} .shop-sg-kaartje small{font-weight:400;font-size:12.5px;color:${ink(70)}}`,
    `${s} .shop-sg-lade-voet{position:sticky;bottom:0;margin-top:auto;display:grid;gap:10px;padding:16px 20px calc(16px + env(safe-area-inset-bottom));background:var(--shop-bg);border-top:1px solid var(--shop-border)}`,
    `${s} .shop-sg-lade-totaal{display:flex;justify-content:space-between;align-items:baseline;margin:0;font-size:15.5px}${s} .shop-sg-lade-totaal b{font-size:21px}`,
    `${s} .shop-sg-lade-klein{font-size:13px;margin:0;line-height:1.45}${s} .shop-sg-lade-fout{margin:0;color:var(--shop-sale);font-size:14px}`,
    `${s} .shop-sg-lade-voet .shop-sg-add,${s} .shop-sg-lade-leeg .shop-sg-add{display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:54px;flex:none}`,
    `${s} .shop-sg-lade-voet .shop-sg-ghost{display:flex;align-items:center;justify-content:center;text-decoration:none;min-height:48px}`,
    `${s} .shop-sg-lade-bezig{margin:0;padding:16px 20px 0;font-size:15px;color:var(--shop-muted)}`,
    `${s} .shop-sg-lade-leeg{padding:28px 20px;display:grid;gap:16px}${s} .shop-sg-lade-leeg p{margin:0;font-size:16px}`,
    `@media (max-width:520px){${s} .shop-sg-lade{width:100vw;border-radius:0}}`,
    // Liggend of laag scherm: kop en voet scrollen mee, anders bedekt de voet de regels en de cadeauoptie.
    `@media (max-height:560px){${s} .shop-sg-lade-kop,${s} .shop-sg-lade-voet{position:static}${s} .shop-sg-lade-voet{margin-top:0}}${s} .shop-sg-lade>*{flex-shrink:0}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-sg-lade,${s} .shop-sg-lade-achter{animation:none}${s} .shop-sg-fab{transition:none}}`,
    // Liggend is de kop niet vast, anders neemt hij de helft van het scherm.
    `@media (max-height:500px) and (orientation:landscape){${s} .shop-sg-header{position:static!important}}`,
    `@media (prefers-reduced-motion:reduce){${s} .shop-sg-hero-media img,${s} .shop-sg-hero-text>*,${s} .shop-sg-blocks-row>li,${s} .shop-sg-gallery-main img,${s} .shop-sg-rondje-foto,${s} .shop-sg-thema-foto img{animation:none;transition:none}}`,
  ].join('');
}
