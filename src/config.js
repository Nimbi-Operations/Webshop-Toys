// Storefront configuration (Vite env, see example.env).
//
// The browser always talks to the Storefront API on its own origin (/api/store/<slug>/...,
// plus /api/files/ and /api/beeld/ for images and /api/fonts/ for theme fonts). In development the
// Vite server forwards those paths to NIMBI_API_URL (vite.config.js); in production your web
// server does the same (see README). This keeps cookies out of the picture and avoids CORS.
//
// VITE_SHOP_SLUG  The shop to show (the <slug> in /api/store/<slug>/...).
// VITE_BASE_PATH  Path the shop is served under: '' (site root, default) or e.g. /shop.

const env = import.meta.env || {};
const trimSlash = (s) => String(s || '').replace(/\/+$/, '');

export const API_BASE_URL = '';
export const SHOP_SLUG = String(env.VITE_SHOP_SLUG || 'nimbi-speelgoed');
export const BASE_PATH = trimSlash(env.VITE_BASE_PATH || '');
