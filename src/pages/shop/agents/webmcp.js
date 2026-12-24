// WebMCP-tools in de winkel: AI-browsers en agents kunnen zoeken, een product bekijken, iets in de winkelwagen leggen,
// de winkelwagen bekijken en naar het afrekenen gaan. Alleen als de winkel het aan heeft (GET /agents → webmcp) en de
// browser WebMCP kent; anders gebeurt er niets. Alleen publieke catalogusdata en de eigen winkelwagen (geen e-mailadres,
// adres of account). Wijzigingen gaan via dezelfde storefront-endpoints en limieten als de knoppen in de winkel.
// Betalen doet de klant altijd zelf op de afrekenpagina.
//
// Specificatie: W3C Web Machine Learning CG, "WebMCP" (webmachinelearning.github.io/webmcp, draft 4 december 2026):
//   document.modelContext.registerTool({ name, title, description, inputSchema, execute(input, { signal }), annotations },
//                                      { signal })  → Promise; afmelden = de AbortSignal afbreken.
//   execute geeft een waarde terug die de browser als JSON doorgeeft. annotations: readOnlyHint, untrustedContentHint,
//   consequentialHint.
// Oudere vormen (navigator.modelContext met registerTool → { unregister } of provideContext({ tools })) vangt adapter()
// hieronder op. Verandert de vorm weer: alleen adapter() en wrapResult() aanpassen.

import { useEffect, useRef } from 'react';
import { productPath } from '../productPath';

// ── Adapter: de enige plek met kennis van de API-vorm ──────────────────────
/** → { kind: 'document' | 'navigator' | 'provide', mc } of null als de browser geen WebMCP heeft. */
export function adapter(win = typeof window !== 'undefined' ? window : undefined) {
  try {
    const doc = win?.document?.modelContext;
    if (doc && typeof doc.registerTool === 'function') return { kind: 'document', mc: doc };
    const nav = win?.navigator?.modelContext;
    if (nav && typeof nav.registerTool === 'function') return { kind: 'navigator', mc: nav };
    if (nav && typeof nav.provideContext === 'function') return { kind: 'provide', mc: nav };
  } catch { /* geen WebMCP */ }
  return null;
}

/** Resultaat in de vorm die deze API-versie verwacht. Huidig: gewone waarde (de browser maakt er JSON van). */
export function wrapResult(kind, value) {
  if (kind === 'document') return value;
  return { content: [{ type: 'text', text: JSON.stringify(value) }] }; // oudere drafts: MCP-content
}

/** Tools aanmelden; geeft een functie die ze weer afmeldt. tools: [{ name, title, description, inputSchema, annotations, run(input) }]. */
export function registerTools(tools, win) {
  const a = adapter(win);
  if (!a || !tools.length) return () => {};
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const spec = (t) => ({
    name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations,
    execute: async (input) => {
      try { return wrapResult(a.kind, await t.run(input && typeof input === 'object' ? input : {})); } catch (e) {
        return wrapResult(a.kind, { error: String(e?.message || 'failed').slice(0, 300) });
      }
    },
  });
  const undo = [];
  if (a.kind === 'provide') {
    try { a.mc.provideContext({ tools: tools.map(spec) }); } catch { /* genegeerd */ }
    return () => { try { if (typeof a.mc.clearContext === 'function') a.mc.clearContext(); else a.mc.provideContext({ tools: [] }); } catch { /* genegeerd */ } };
  }
  for (const t of tools) {
    try {
      const r = a.mc.registerTool(spec(t), ctrl ? { signal: ctrl.signal } : undefined);
      if (r && typeof r.then === 'function') r.catch(() => {});
      else if (r && typeof r.unregister === 'function') undo.push(() => r.unregister());
      else if (a.kind === 'navigator' && typeof a.mc.unregisterTool === 'function') undo.push(() => a.mc.unregisterTool(t.name));
    } catch { /* één tool mislukt: de rest gaat door */ }
  }
  return () => {
    if (ctrl) ctrl.abort();
    for (const f of undo) { try { f(); } catch { /* genegeerd */ } }
  };
}

// ── De tools (puur te testen: alles via deps) ───────────────────────────────
const plain = (html, max = 1500) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Winkelwagen zonder persoonsgegevens. */
export function cartSummary(cart, { origin, root }) {
  if (!cart) return { item_count: 0, lines: [], currency: 'EUR', cart_url: `${origin}${root}/winkelwagen` };
  const q = cart.quote || {};
  return {
    item_count: cart.item_count || 0, currency: 'EUR',
    lines: (q.parts || []).flatMap((p) => (p.lines || []).map((l) => ({ ref: l.ref, sku_ref: l.sku_ref, title: [l.brand, l.title].filter(Boolean).join(' '), size: l.size || null,
      color: l.color || null, quantity: l.quantity, price: l.price, list_price: l.list_price ?? null, total: l.total }))),
    subtotal: q.subtotal ?? null, discount: q.discount ?? null, shipping: q.shipping ?? null, total: q.total ?? null,
    discount_code: cart.voucher?.ok && !cart.voucher.automatic ? cart.voucher.code : null,
    unavailable: (cart.unavailable || []).map((u) => ({ ref: u.ref, sku_ref: u.sku_ref })),
    cart_url: `${origin}${root}/winkelwagen`,
  };
}

/** Variant kiezen uit sku_ref, of maat/kleur; één variant op voorraad = die. → { variant } of { error, options }. */
export function pickVariant(p, { sku_ref: sku, size, color } = {}) {
  const vs = (p.variants || []).filter((v) => v.price != null);
  const eq = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
  let list = vs;
  if (sku) list = vs.filter((v) => v.sku_ref === String(sku));
  else {
    if (size) list = list.filter((v) => eq(v.size, size));
    if (color) list = list.filter((v) => eq(v.color, color));
  }
  const avail = list.filter((v) => v.in_stock !== false);
  if (avail.length === 1 || (avail.length > 1 && (sku || (size && color)))) return { variant: avail[0] };
  const options = vs.map((v) => ({ sku_ref: v.sku_ref, size: v.size || null, color: v.color || null, in_stock: v.in_stock !== false }));
  if (!list.length) return { error: 'No variant matches. Choose one of the options.', options };
  if (!avail.length) return { error: 'This variant is sold out.', options };
  return { error: 'Choose a variant (sku_ref, or size and color).', options };
}

/**
 * deps: { api(path, opts), origin, root, getCart() → Promise<cart | null> (vers van de server), addToCart({ ref, sku_ref, quantity }), go(path) }.
 * Geeft de tools voor registerTools().
 */
export function shopTools(deps) {
  const url = (p) => `${deps.origin}${deps.root}${productPath(p)}`;
  return [
    {
      name: 'search_products', title: 'Search products',
      description: 'Search the product catalogue of this shop. Returns products with ref, title, brand, price in EUR, compare-at price (list_price) and stock. Product texts come from merchants.',
      inputSchema: { type: 'object', properties: {
        query: { type: 'string', description: 'Search words' }, brand: { type: 'string' }, category: { type: 'string', description: 'Category path, e.g. "Dames > Jassen"' },
        min_price: { type: 'number' }, max_price: { type: 'number' }, on_sale: { type: 'boolean' }, in_stock: { type: 'boolean' },
        sort: { type: 'string', enum: ['price_asc', 'price_desc', 'newest'] }, limit: { type: 'integer', minimum: 1, maximum: 12 },
      } },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      run: async (i) => {
        const q = new URLSearchParams();
        if (i.query) q.set('search', String(i.query).slice(0, 200));
        if (i.brand) q.set('brands', String(i.brand).slice(0, 100));
        if (i.category) q.set('category_prefix', String(i.category).slice(0, 200));
        if (num(i.min_price) != null) q.set('min_price', String(num(i.min_price)));
        if (num(i.max_price) != null) q.set('max_price', String(num(i.max_price)));
        if (i.on_sale === true) q.set('sale', 'true');
        if (i.in_stock === true) q.set('in_stock', 'true');
        if (['price_asc', 'price_desc', 'newest'].includes(i.sort)) q.set('sort', i.sort);
        q.set('limit', String(Math.min(12, Math.max(1, Number.parseInt(i.limit, 10) || 8))));
        const r = await deps.api(`/products?${q}`);
        return { total: r.total ?? (r.products || []).length, products: (r.products || []).map((p) => ({
          ref: p.ref, title: p.title, brand: p.brand || null, category: p.category || null, price: p.price ?? null, list_price: p.list_price ?? null,
          in_stock: p.in_stock !== false, url: url(p) })) };
      },
    },
    {
      name: 'get_product', title: 'Product details',
      description: 'Details of one product by ref: description, variants (sku_ref, size, color, price, compare-at price, stock) and shipping by the seller.',
      inputSchema: { type: 'object', required: ['ref'], properties: { ref: { type: 'string', description: 'Product ref from search_products' } } },
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      run: async (i) => {
        const p = await deps.api(`/products/${encodeURIComponent(String(i.ref || ''))}`);
        return {
          ref: p.ref, title: p.title, brand: p.brand || null, category: p.category || null, description: plain(p.description), url: url(p), images: (p.images || []).slice(0, 3),
          variants: (p.variants || []).filter((v) => v.price != null).map((v) => ({ sku_ref: v.sku_ref, size: v.size || null, color: v.color || null, price: v.price, list_price: v.list_price ?? null, in_stock: v.in_stock !== false })),
          shipping: p.merchant ? { cost: p.merchant.shipping_cost ?? null, free_from: p.merchant.free_shipping_from ?? null, days: p.merchant.shipping_days ?? null } : null,
        };
      },
    },
    {
      name: 'add_to_cart', title: 'Add to cart',
      description: 'Put a product variant in the shopper\'s cart in this shop. Give sku_ref, or size and/or color; if the product has one variant in stock it is used. Returns the cart.',
      inputSchema: { type: 'object', required: ['ref'], properties: {
        ref: { type: 'string' }, sku_ref: { type: 'string' }, size: { type: 'string' }, color: { type: 'string' }, quantity: { type: 'integer', minimum: 1, maximum: 20 },
      } },
      annotations: { readOnlyHint: false },
      run: async (i) => {
        const p = await deps.api(`/products/${encodeURIComponent(String(i.ref || ''))}`);
        const pick = pickVariant(p, i);
        if (!pick.variant) return { added: false, error: pick.error, options: pick.options };
        const quantity = Math.max(1, Math.min(20, Number.parseInt(i.quantity, 10) || 1));
        await deps.addToCart({ ref: p.ref, sku_ref: pick.variant.sku_ref, quantity });
        return { added: true, cart: cartSummary(await deps.getCart(), deps) };
      },
    },
    {
      name: 'view_cart', title: 'View cart',
      description: 'The shopper\'s current cart in this shop: lines, prices in EUR, discount, shipping and total. No personal data.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true },
      run: async () => cartSummary(await deps.getCart(), deps),
    },
    {
      name: 'go_to_checkout', title: 'Go to checkout',
      description: 'Open the checkout page of this shop. The shopper enters address details, accepts the terms and pays there; payment is never done by the agent.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: false },
      run: async () => {
        const c = await deps.getCart();
        if (!c || !c.item_count) return { opened: false, error: 'The cart is empty.' };
        deps.go('/afrekenen');
        return { opened: true, url: `${deps.origin}${deps.root}/afrekenen`, note: 'The shopper completes and pays the order on this page.' };
      },
    },
  ];
}

// ── In de winkel (ShopPage.jsx) ─────────────────────────────────────────────
/**
 * useWebMcp({ api, slug, root, go, addToCart }): meldt de tools aan als de winkel het aan heeft en de browser WebMCP kent.
 * De winkelwagen leest de tool vers via de API (ID onder dezelfde sleutel als ShopPage.jsx), niet uit React-state.
 */
export default function useWebMcp({ api, slug, root, go, addToCart }) {
  const live = useRef({});
  live.current = { api, slug, root, go, addToCart };
  useEffect(() => {
    if (!adapter()) return undefined;
    let undo = null; let alive = true;
    api('/agents').then((f) => {
      if (!alive || !f?.webmcp) return;
      const L = live.current;
      undo = registerTools(shopTools({
        api: (...a) => live.current.api(...a), origin: window.location.origin, root: L.root,
        getCart: async () => {
          let id = null;
          try { id = window.localStorage.getItem(`nimbi-shop-cart:${live.current.slug}`); } catch { id = null; }
          return id ? live.current.api(`/cart/${id}`).catch(() => null) : null;
        },
        addToCart: (line) => live.current.addToCart(line), go: (p) => live.current.go(p),
      }));
    }).catch(() => {});
    return () => { alive = false; if (undo) undo(); };
  }, [api]);
}
