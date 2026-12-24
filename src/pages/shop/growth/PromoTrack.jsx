// Omhulsel om een sectie of banner: meldt "gezien" (één keer per sessie, half in beeld) en klikken op links
// en knoppen erin (growth/promoTracking.js). Voegt geen opmaak toe behalve een gewoon blok.

import React, { useEffect, useRef } from 'react';
import { promoView, promoClick } from './promoTracking';

export default function PromoTrack({ id, name, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !id) return undefined;
    if (typeof window.IntersectionObserver !== 'function') { promoView(id, name); return undefined; }
    const io = new window.IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { promoView(id, name); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [id, name]);
  if (!id) return children;
  const onClickCapture = (e) => { if (e.target?.closest?.('a,button,[role="link"]')) promoClick(id, name); };
  return <div ref={ref} data-promo-id={id} onClickCapture={onClickCapture}>{children}</div>;
}
