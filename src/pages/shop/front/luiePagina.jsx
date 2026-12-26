// Pagina van de winkel die pas geladen wordt als iemand hem opent (retourneren, afrekenen, wettelijke formulieren).
// De meeste bezoekers komen binnen op de homepage of een product; die hoeven deze code dan niet eerst op te halen.
// Lukt het laden twee keer niet, dan gaat de fout naar de ErrorBoundary (die laadt na een nieuwe versie opnieuw).
import React, { Suspense } from 'react';
import { tNL } from '../../../i18n/tNL';

export function luiePagina(laad) {
  const Pagina = React.lazy(() => laad().catch(() => laad()));
  return function LuiePagina(props) {
    return (
      <Suspense fallback={<div role="status" style={{ minHeight: '100vh', color: 'var(--shop-muted, #6b7280)' }}>{tNL("Laden…")}</div>}>
        <Pagina {...props} />
      </Suspense>
    );
  };
}
