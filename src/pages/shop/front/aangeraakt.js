// Heeft de bezoeker al iets gedaan (muis bewogen, getikt, gescrold of getypt)?
// Een carrousel wisselt pas daarna vanzelf. Anders telt een latere, grotere dia mee als het grootste beeld van de pagina
// (LCP): de laadtijd die zoekmachines meten loopt dan op tot het moment van de wissel.
import { useEffect, useState } from 'react';

const DADEN = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'scroll', 'keydown'];
let gedaan = false;
const wachters = new Set();
function meld() {
  gedaan = true;
  DADEN.forEach((d) => window.removeEventListener(d, meld));
  wachters.forEach((w) => w(true));
  wachters.clear();
}

export function useAangeraakt() {
  const [ja, setJa] = useState(gedaan);
  useEffect(() => {
    if (gedaan) { setJa(true); return undefined; }
    if (!wachters.size) DADEN.forEach((d) => window.addEventListener(d, meld, { passive: true }));
    wachters.add(setJa);
    return () => { wachters.delete(setJa); };
  }, []);
  return ja;
}
