// Account-extra's (F8): inloggen met een eenmalige code per mail (naast het wachtwoord) en het
// adresboek (meerdere adressen, standaard bezorg- en factuuradres).

import React, { useEffect, useState } from 'react';
import { tNL } from '../../../i18n/tNL';
import { SUB, LINE, OK, btn, ghost, input, linkBtn, Err, Field, FormErrors } from './ui';
import AddressFields from './AddressFields';

/** Inloggen met code: e-mailadres → code (6 cijfers) → ingelogd (setToken). */
export function CodeLogin({ api, setToken, onCancel }) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState(null); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const request = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try { const d = await api('/account/code/request', { method: 'POST', body: { email } }); setMsg(d.message); setSent(true); } catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const verify = async (e) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try { const d = await api('/account/code/verify', { method: 'POST', body: { email, code } }); setToken(d.token); } catch (x) { setErr(x.field ? x : { message: x.message, field: 'code' }); } finally { setBusy(false); }
  };
  return (
    <FormErrors error={err}><div>
      {!sent ? (
        <form onSubmit={request}>
          <Field name={tNL("E-mailadres")} field="email"><input style={input} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <button type="submit" style={btn} disabled={busy}>{tNL("Stuur mij een code")}</button>
        </form>
      ) : (
        <form onSubmit={verify}>
          {msg && <p role="status" style={{ fontSize: 14, color: OK }}>{msg}</p>}
          <Field name={tNL("Code uit de mail")} field="code"><input style={{ ...input, letterSpacing: 4, fontSize: 20, maxWidth: 200 }} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" style={btn} disabled={busy}>{tNL("Inloggen")}</button>
            <button type="button" style={ghost} onClick={() => { setSent(false); setCode(''); setMsg(null); }}>{tNL("Nieuwe code")}</button>
          </div>
        </form>
      )}
      <Err text={err} />
      {onCancel && <button type="button" style={{ ...linkBtn, marginTop: 12 }} onClick={onCancel}>{tNL("Inloggen met wachtwoord")}</button>}
    </div></FormErrors>
  );
}

const EMPTY = { label: '', firstName: '', lastName: '', company: '', street: '', houseNr: '', houseNrExt: '', postcode: '', city: '', country: 'NL', phone: '' };

/** Adresboek in het account. lookup: postcodecheck aan. Landen: waar de winkel heen stuurt. */
export function AddressBook({ api, token, lookup = false }) {
  const [countries, setCountries] = useState(['NL']);
  useEffect(() => { api('/countries').then((d) => { if (d?.countries?.length) setCountries(d.countries); }).catch(() => {}); }, [api]);
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null); // index of 'new'
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState(null); const [msg, setMsg] = useState(null);
  useEffect(() => { api('/account/addresses', { token }).then((d) => setList(d.addresses)).catch(() => setList([])); }, [api, token]);
  if (!list) return null;
  const save = async (next) => {
    setErr(null); setMsg(null);
    try { const d = await api('/account/addresses', { method: 'PUT', token, body: { addresses: next } }); setList(d.addresses); setEdit(null); setMsg(tNL("Adresboek bijgewerkt.")); }
    catch (x) { setErr(x.message); }
  };
  const submit = (e) => { e.preventDefault(); const next = [...list]; if (edit === 'new') next.push(form); else next[edit] = { ...next[edit], ...form }; save(next); };
  const setDefault = (i, kind) => save(list.map((a, k) => ({ ...a, [kind]: k === i })));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const g2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 };
  return (
    <div style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 18 }}>{tNL("Adresboek")}</h2>
      {list.length === 0 && <p style={{ fontSize: 14, color: SUB }}>{tNL("Nog geen adressen. Bewaar een adres om sneller af te rekenen.")}</p>}
      {list.map((a, i) => (
        <div key={a.id || i} style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0', fontSize: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 220px' }}>
            {a.label && <b>{a.label} · </b>}{[a.firstName, a.lastName].filter(Boolean).join(' ')}{a.company ? `, ${a.company}` : ''}<br />
            {[a.street, a.houseNr, a.houseNrExt].filter(Boolean).join(' ')}, {a.postcode} {a.city} · {a.country}
            <div style={{ fontSize: 12, color: SUB }}>{[a.default_shipping ? tNL("Standaard bezorgadres") : null, a.default_billing ? tNL("Standaard factuuradres") : null].filter(Boolean).join(' · ')}</div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {!a.default_shipping && <button type="button" style={ghost} onClick={() => setDefault(i, 'default_shipping')}>{tNL("Standaard bezorgen")}</button>}
            {!a.default_billing && <button type="button" style={ghost} onClick={() => setDefault(i, 'default_billing')}>{tNL("Standaard factuur")}</button>}
            <button type="button" style={ghost} onClick={() => { setForm({ ...EMPTY, ...a }); setEdit(i); }}>{tNL("Wijzigen")}</button>
            <button type="button" style={ghost} onClick={() => save(list.filter((_, k) => k !== i))}>{tNL("Verwijderen")}</button>
          </div>
        </div>
      ))}
      {edit === null && list.length < 10 && <button type="button" style={{ ...ghost, marginTop: 8 }} onClick={() => { setForm(EMPTY); setEdit('new'); }}>{tNL("Adres toevoegen")}</button>}
      {edit !== null && (
        <form onSubmit={submit} style={{ border: `1px solid ${LINE}`, padding: 14, marginTop: 10, maxWidth: 560 }}>
          <Field name={tNL("Naam van het adres, bijv. Thuis")}><input style={input} value={form.label || ''} onChange={set('label')} maxLength={40} /></Field>
          <div style={g2}>
            <Field name={tNL("Voornaam")}><input style={input} value={form.firstName || ''} onChange={set('firstName')} /></Field>
            <Field name={tNL("Achternaam")}><input style={input} required value={form.lastName || ''} onChange={set('lastName')} /></Field>
          </div>
          <Field name={tNL("Bedrijf, optioneel")}><input style={input} value={form.company || ''} onChange={set('company')} /></Field>
          <Field name={tNL("Land")}><select style={input} value={form.country} onChange={set('country')}>{countries.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
          <AddressFields api={api} lookup={lookup} country={form.country} value={form} onChange={(v) => setForm({ ...form, ...v })} />
          <div style={{ display: 'flex', gap: 10 }}><button type="submit" style={btn}>{tNL("Opslaan")}</button><button type="button" style={ghost} onClick={() => setEdit(null)}>{tNL("Annuleren")}</button></div>
        </form>
      )}
      {msg && <p style={{ fontSize: 14, color: OK }}>{msg}</p>}
      <Err text={err} />
    </div>
  );
}
