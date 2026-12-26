// Verzoeken waar een mail aan de klant uit volgt: de taal van de bezoeker gaat mee, zodat de mail in zijn taal komt.
const PADEN = /^\/(?:cart\/[^/?]+(?:\/checkout)?|account\/(?:password-reset|code\/request)|quotes|subscriptions)$/;
export const metMailtaal = (pad, methode, body, taal) => (methode !== 'GET' && PADEN.test(pad) ? { locale: taal, ...body } : body);
