# Nimbi web shop template: Toys and baby

Web shop template for toys and baby products: the storefront of Nimbi in the style "Toys and baby",
as a standalone React + Vite app. Source-available under the Nimbi Storefront License: use it only with the Nimbi APIs (see `LICENSE`). It talks only to the public
Storefront API of a shop:

- REST: `/api/store/<slug>/...`
- GraphQL: `POST /api/store/<slug>/graphql`

plus `/api/files/...` and `/api/beeld/...` (images, original and resized) and `/api/fonts/...` (theme fonts). It needs no API key:
the Storefront API is public, and a logged-in customer is identified by a bearer token.

## Quick start

Requires Node.js 20 or newer.

```bash
cp example.env .env
npm install
npm run dev          # http://localhost:5173
```

With the defaults this shows the demo shop `nimbi-speelgoed` from `https://dev.nimbi.world`.

```bash
npm run build        # static files in dist/
npm run preview      # serve dist/ on http://localhost:4173 (with the same API proxy)
```

## Configuration

Set these in `.env` (or as environment variables when building).

| Variable | Default | Meaning |
| --- | --- | --- |
| `NIMBI_API_URL` | `https://dev.nimbi.world` | API host. `npm run dev` and `npm run preview` forward `/api/store`, `/api/files`, `/api/beeld` and `/api/fonts` to it. Not included in the build. |
| `VITE_SHOP_SLUG` | `nimbi-speelgoed` | The shop: `<slug>` in `/api/store/<slug>/...`. Baked into the build. |
| `VITE_BASE_PATH` | *(empty)* | Path the shop is served under, e.g. `/shop`. Empty = site root. Baked into the build. |

The browser always calls the API on its own origin (no CORS, no cookies). In development the Vite
server proxies those calls; in production your web server does.

## Connect your own shop

1. In Nimbi, open your web shop and note its slug (the part after `/shop/` in the shop's address).
2. Set `VITE_SHOP_SLUG` to that slug and `NIMBI_API_URL` to the Nimbi host your shop runs on.
3. `npm run dev` and check the shop. A shop protected with a password shows the password page;
   preview links (`?preview=<key>`) work as in Nimbi.
4. `npm run build` and deploy `dist/` behind a web server that forwards the API paths, for example nginx:

```nginx
server {
  server_name shop.example.com;
  root /var/www/storefront/dist;

  location ^~ /api/store/ { proxy_pass https://dev.nimbi.world; proxy_set_header Host dev.nimbi.world; proxy_ssl_server_name on; proxy_set_header X-Forwarded-For $remote_addr; }
  location ^~ /api/files/ { proxy_pass https://dev.nimbi.world; proxy_set_header Host dev.nimbi.world; proxy_ssl_server_name on; }
  location ^~ /api/beeld/ { proxy_pass https://dev.nimbi.world; proxy_set_header Host dev.nimbi.world; proxy_ssl_server_name on; }
  location ^~ /api/fonts/ { proxy_pass https://dev.nimbi.world; proxy_set_header Host dev.nimbi.world; proxy_ssl_server_name on; }

  # Single-page app: every other path serves index.html.
  location / { try_files $uri /index.html; }
}
```

Replace `dev.nimbi.world` with your API host. If the shop is under a path (`VITE_BASE_PATH=/shop`),
use `location /shop/ { try_files $uri /shop/index.html; }` and put `dist/` at `/var/www/.../shop`.

Theme, menus, footer, homepage sections, CMS pages, widgets, payment methods and texts all come from
the shop's settings in Nimbi. This app does not need changes for that.

## Style

A gift finder on age, budget and type of play opens the homepage. Round age tiles, themes, polaroid cards with the age on them, a round menu button and the cart as a drawer with gift wrapping and a card. The product page has an age ruler, play value and safety information.

Fonts: Bricolage Grotesque and Hanken Grotesk. The style lives in `src/pages/shop/front/` (Speelgoed*.jsx, speelgoedCss.js, speelgoedKit.js) and loads as its own chunk.

The shop's theme in Nimbi decides which style is shown. Choose the style "Speelgoed en baby" (Toys and baby) for your shop in Nimbi
(web shop templates) to get this look; layout parts set to a style that is not in this repository show the
standard layout. The standard, department store and high-end styles are included as well. Other templates are
separate repositories: see [Webshop](https://github.com/Nimbi-Operations/Webshop).

Self-hosted fonts are in `public/fonts` (SIL Open Font License, licence text per folder). Other fonts are loaded
through the API's font proxy (`/api/fonts`).

## Pages

| Path | |
| --- | --- |
| `/` | homepage (sections from the theme) or catalogue with search and filters |
| `/producten`, `/categorie/<path>`, `/c/<collection>` | product lists |
| `/p/<name>--<ref>` | product page (the name is descriptive; `/p/<ref>` works too) |
| `/pagina/<slug>`, `/blog`, `/merk/<slug>`, `/deal/<slug>`, `/deals` | CMS pages, brand pages and deals |
| `/winkelwagen`, `/afrekenen`, `/bedankt` | cart, checkout, thank-you page |
| `/account`, `/wachtwoord`, `/bestelling`, `/retourneren` | customer account, password reset, order lookup, returns |
| `/verlanglijst`, `/vergelijken`, `/snel-bestellen`, `/abonnementen`, `/contact`, `/berichten` | wishlist, compare, quick order, subscriptions, customer service |
| `/merken`, `/foto`, `/voorkeuren` | brands A-Z, search by photo, mail and notification preferences |
| `/herroepen`, `/melden`, `/sortering`, `/toegankelijkheid` | withdrawal button, report illegal content, how results are ranked, accessibility statement |

Paths are Dutch because the links in e-mails and in the shop settings use them.

## Storefront GraphQL

The React app mostly uses the REST routes. Everything a custom front end needs is also available
through GraphQL at `POST /api/store/<slug>/graphql`. The endpoint supports introspection, so any
GraphQL client can explore the schema.

Search with filters:

```bash
curl -s https://dev.nimbi.world/api/store/nimbi-speelgoed/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"query($q:String){ products(search:$q, first:12, withFacets:true) { totalCount correctedQuery nodes { ref title brand image price listPrice inStock } facets { key label values { value count } } } }","variables":{"q":"jacket"}}'
```

Product page:

```graphql
query Product($ref: ID!, $language: String) {
  product(ref: $ref, language: $language) {
    ref title brand category description images attributes
    merchant { name shippingCost freeShippingFrom shippingDays }
    variants { skuRef size color price listPrice inStock stock }
  }
  reviews(ref: $ref) { average count reviews { rating title body name createdAt } }
  recommendations(ref: $ref) { similar { ref title image price } }
}
```

Cart and checkout:

```graphql
mutation CartCreate($input: CartInput!) {
  cartCreate(input: $input) { cart { id itemCount } userErrors { code field message } }
}
# variables: { "input": { "lines": [{ "ref": "<product ref>", "skuRef": "<variant skuRef>", "quantity": 1 }], "country": "NL" } }

mutation CartUpdate($id: ID!, $input: CartInput!) {
  cartUpdate(id: $id, input: $input) { cart { id itemCount voucher { code ok reason } } userErrors { code field message } }
}

query Cart($id: ID!) {
  cart(id: $id) {
    id itemCount
    quote { subtotal discount shipping vat total
      parts { merchant { name } shipping total lines { ref skuRef title size price quantity total } } }
  }
}

mutation CheckoutStart($cartId: ID!, $input: CheckoutInput!) {
  checkoutStart(cartId: $cartId, input: $input) { checkoutId paymentUrl test paid userErrors { code field message } }
}
# input: email, firstName, lastName, phone, shippingAddress, billingAddress, acceptTerms, returnUrl, paymentMethod, note
# Redirect the customer to paymentUrl; afterwards query checkout(id) { status paymentStatus orderNumber }.
```

Customer login: `customerLogin(email, password) { token }` returns a token. Send it as
`Authorization: Bearer <token>` for `customer`, `customerOrders`, `wishlist` and `customerUpdate`.

Other queries: `shop`, `categories`, `facets`, `collections`, `collection`, `bundles`, `suggest`, `pages`,
`page`, `deals`, `deal`, `brandPage`, `blocks`, `seo`, `countries`, `order`, `redirect`. Other mutations:
`voucherCheck`, `customerRegister`, `customerPasswordResetRequest`, `customerPasswordResetConfirm`,
`wishlistSet`, `reviewSubmit`, `returnRequest`, `orderCancel`, `orderReorder`, `newsletterSubscribe`, `trackEvents`.

The API applies rate limits per IP address. A server that calls the API for its visitors should pass the
visitor's IP in `X-Forwarded-For`.

A server-rendered example that uses only GraphQL is in the [Webshop](https://github.com/Nimbi-Operations/Webshop) repository (`examples/ssr-graphql`).

## Translations

The UI source language is Dutch. `src/i18n/phrases/<language>.json` maps each Dutch text to its translation
(English, German, French, Spanish for Spain `es-ES` and Latin American Spanish `es-419`); a missing translation
shows the Dutch text. `src/i18n/errors/<language>.json` translates the API's Dutch error messages, and
`src/i18n/talen.js` lists the languages with their date and number formats. A `?lang=` parameter in a link
(`nl`, `en`, `de`, `fr`, `es`, `es-419`) selects the language as well. The visitor picks the language
in the shop header; it is stored in `localStorage` (`nimbi_language`). Product texts come in the chosen language
when the shop has translated them.

Code comments are in Dutch as well.

## Privacy

The app sets no cookies. It stores the cart id, the customer token and preferences in `localStorage` and
`sessionStorage`. Analytics and marketing pixels that a shop configures load only after the visitor consents
in the cookie banner.
Push notifications (stock and price alerts, shipping updates) start only after the visitor turns them on;
the service worker `public/shop-push-sw.js` shows them and caches nothing.

## Licence

Source-available under the Nimbi Storefront License (`LICENSE`). You may view, copy, modify and
distribute the code, also commercially, but only to run a storefront on the Nimbi APIs (Storefront
GraphQL, UCP or REST), not with any other commerce backend.
