import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { loadLanguage } from './i18n/tNL';

// Re-render when a language dictionary has loaded (after the visitor switches language).
function App({ ShopPage }) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    const on = () => setVersion((n) => n + 1);
    window.addEventListener('nimbi:phrases-loaded', on);
    return () => window.removeEventListener('nimbi:phrases-loaded', on);
  }, []);
  return <ShopPage />;
}

// The visitor's language first, then the shop: texts that the shop code translates when its modules
// load are then already in the right language.
loadLanguage()
  .then(() => import('./pages/shop/ShopPage.jsx'))
  .then(({ default: ShopPage }) => createRoot(document.getElementById('root')).render(<App ShopPage={ShopPage} />));
