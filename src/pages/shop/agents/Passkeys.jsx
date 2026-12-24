// Passkeys voor klantaccounts in de winkel (backend: agents/passkeys.js, alleen als de winkel het aan heeft).
//  - PasskeyLogin: knop "Inloggen met een passkey" boven het e-mailformulier (de browser kiest de passkey, zonder e-mailadres).
//  - PasskeyList: in Mijn account passkeys toevoegen en verwijderen.
// Browserkant met @simplewebauthn/browser (zit al in de frontend voor de Nimbi-login). De herkomst (window.location.origin)
// gaat mee; de server controleert dat die bij deze winkel hoort en gebruikt het domein als RP-ID.

import React, { useEffect, useState } from 'react';
import { startAuthentication, startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { tNL } from '../../../i18n/tNL';
import { shopLocale } from '../front/shopTexts'; // datums in de taal van de bezoeker
import { appConfirm } from '../../../components/ui/appDialog';
import { SUB, LINE, OK, ghost, Err } from '../checkout/ui';

const supported = () => { try { return browserSupportsWebAuthn(); } catch { return false; } };
const cancelled = (e) => e?.name === 'NotAllowedError' || e?.name === 'AbortError';

function useEnabled(api) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!supported()) return undefined;
    let alive = true;
    api('/agents').then((f) => { if (alive) setOn(!!f?.passkeys); }).catch(() => {});
    return () => { alive = false; };
  }, [api]);
  return on;
}

const btnStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', boxSizing: 'border-box', minHeight: 44, padding: '10px 16px',
  background: 'var(--shop-bg, #fff)', color: 'var(--shop-text, #111)', border: `1px solid ${LINE}`, fontSize: 15, fontWeight: 500, cursor: 'pointer' };
const KeyIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <circle cx="8" cy="15" r="4" /><path d="M10.8 12.2 20 3M17 6l3 3M15 8l2 2" />
  </svg>
);

export function PasskeyLogin({ api, setToken }) {
  const on = useEnabled(api);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  if (!on) return null;
  const login = async () => {
    setBusy(true); setErr(null);
    try {
      const o = await api('/account/passkeys/login/options', { method: 'POST', body: { origin: window.location.origin } });
      const response = await startAuthentication({ optionsJSON: o.options });
      const d = await api('/account/passkeys/login/verify', { method: 'POST', body: { flow: o.flow, response } });
      setToken(d.token);
    } catch (e) {
      if (!cancelled(e)) setErr(e?.message || tNL("Inloggen met een passkey lukte niet."));
    } finally { setBusy(false); }
  };
  return (
    <div style={{ marginBottom: 16 }}>
      <button type="button" style={btnStyle} onClick={login} disabled={busy}><KeyIcon />{busy ? tNL("Bezig…") : tNL("Inloggen met een passkey")}</button>
      <Err text={err} />
    </div>
  );
}

export function PasskeyList({ api, token }) {
  const on = useEnabled(api);
  const [items, setItems] = useState(null);
  const [err, setErr] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!on || !token) return;
    api('/account/passkeys', { token }).then((d) => setItems(d.items || [])).catch(() => setItems([]));
  }, [api, token, on]);
  if (!on || !token || !items) return null;
  const add = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try {
      const o = await api('/account/passkeys/register/options', { method: 'POST', token, body: { origin: window.location.origin } });
      const response = await startRegistration({ optionsJSON: o.options });
      const d = await api('/account/passkeys/register/verify', { method: 'POST', token, body: { flow: o.flow, response, name: navigator.platform ? String(navigator.platform).slice(0, 40) : null } });
      setItems(d.items || []); setMsg(tNL("Passkey toegevoegd. Je kunt hiermee voortaan inloggen."));
    } catch (e) {
      if (!cancelled(e)) setErr(e?.message || tNL("Passkey toevoegen lukte niet."));
    } finally { setBusy(false); }
  };
  const remove = async (p) => {
    if (!(await appConfirm(tNL("Deze passkey verwijderen? Op dat apparaat kun je dan niet meer met de passkey inloggen.")))) return;
    setErr(null); setMsg(null);
    try {
      await api(`/account/passkeys/${p.id}/delete`, { method: 'POST', token, body: {} });
      setItems(items.filter((x) => x.id !== p.id));
    } catch (e) { setErr(e.message); }
  };
  return (
    <section style={{ marginTop: 24 }} aria-label={tNL("Passkeys")}>
      <h2 style={{ fontSize: 18 }}>{tNL("Passkeys")}</h2>
      <p style={{ fontSize: 14, color: SUB, marginTop: 0 }}>{tNL("Log in met je vingerafdruk, gezicht of de pincode van je apparaat, zonder wachtwoord. Een passkey werkt alleen op deze winkel.")}</p>
      {items.map((p) => (
        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: `1px solid ${LINE}`, fontSize: 14 }}>
          <span>{p.name || tNL("Passkey")} · {new Date(p.created_at).toLocaleDateString(shopLocale())}{p.last_used_at ? ` · ${tNL("laatst gebruikt")} ${new Date(p.last_used_at).toLocaleDateString(shopLocale())}` : ''}</span>
          <button type="button" style={ghost} onClick={() => remove(p)}>{tNL("Verwijderen")}</button>
        </div>
      ))}
      <button type="button" style={{ ...ghost, marginTop: 12 }} onClick={add} disabled={busy}>{busy ? tNL("Bezig…") : tNL("Passkey toevoegen")}</button>
      {msg && <p role="status" style={{ fontSize: 14, color: OK }}>{msg}</p>}
      <Err text={err} />
    </section>
  );
}

export default PasskeyLogin;
