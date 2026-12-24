// Keuzehulp (sectie op de homepage of een CMS-pagina): vragen één voor één, elk antwoord zet filters; na de laatste vraag
// naar de gewone zoekresultaten met die filters. Meten: gestart, afgemaakt (catalogusKit.js, /events).
import React, { useState } from 'react';
import { tNL, tNLt } from '../../../i18n/tNL';
import { combineFilters, keuzehulpUrl, keuzehulpStarted, keuzehulpFinished } from './catalogusKit';

const wrap = { maxWidth: 760, margin: '0 auto 36px', padding: '0 16px' };
const box = { border: '1px solid var(--shop-border, #e5e7eb)', background: 'var(--shop-surface, #fafafa)', padding: '24px 20px' };
const answerBtn = { border: '1px solid var(--shop-border, #e5e7eb)', background: 'var(--shop-bg, #fff)', color: 'var(--shop-text, #111)', padding: '12px 16px',
  fontSize: 15, cursor: 'pointer', textAlign: 'left', borderRadius: 'var(--shop-radius, 0)' };
const primary = { background: 'var(--shop-primary, #111)', color: 'var(--shop-button-text, #fff)', border: 0, borderRadius: 'var(--shop-radius, 0)', padding: '11px 18px', fontSize: 15, fontWeight: 600, cursor: 'pointer' };
const ghost = { background: 'none', border: 0, color: 'var(--shop-muted, #6b7280)', fontSize: 14, cursor: 'pointer', textDecoration: 'underline', padding: 0 };

export default function Keuzehulp({ s, api, go, id = null }) {
  const qs = s?.questions || [];
  const quiz = s?.id || id;
  const [step, setStep] = useState(-1); // -1 = startscherm
  const [picked, setPicked] = useState([]);
  if (!qs.length || !quiz) return null;
  const from = () => { try { return window.location.pathname + window.location.search; } catch { return '/'; } };
  const start = () => { keuzehulpStarted(api, quiz, from()); setPicked([]); setStep(0); };
  const finish = (answers) => {
    keuzehulpFinished(api, quiz);
    go(keuzehulpUrl(combineFilters(answers), quiz));
  };
  const choose = (answer) => {
    const next = [...picked.slice(0, step), answer];
    setPicked(next);
    if (step + 1 >= qs.length) finish(next); else setStep(step + 1);
  };
  const q = step >= 0 ? qs[step] : null;
  return (
    <section style={wrap} aria-label={s.title || tNL("Keuzehulp")}>
      <div style={box}>
        {step < 0 && (
          <div>
            <h2 className="shop-title" style={{ fontSize: 24, margin: '0 0 8px', fontFamily: 'var(--shop-font-heading)' }}>{s.title || tNL("Keuzehulp")}</h2>
            {s.intro && <p style={{ margin: '0 0 16px', color: 'var(--shop-muted, #6b7280)' }}>{s.intro}</p>}
            <button type="button" style={primary} onClick={start}>{s.start_label || tNL("Start de keuzehulp")}</button>
          </div>
        )}
        {q && (
          <div>
            <div style={{ fontSize: 13, color: 'var(--shop-muted, #6b7280)', marginBottom: 6 }} aria-live="polite">{tNLt`Vraag ${step + 1} van ${qs.length}`}</div>
            <h3 style={{ fontSize: 20, margin: '0 0 6px' }}>{q.question}</h3>
            {q.help && <p style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--shop-muted, #6b7280)' }}>{q.help}</p>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10, marginTop: 10 }}>
              {q.answers.map((a, i) => <button key={`${step}-${i}`} type="button" style={answerBtn} onClick={() => choose(a)}>{a.label}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
              {step > 0 && <button type="button" style={ghost} onClick={() => setStep(step - 1)}>{tNL("Vorige vraag")}</button>}
              {q.optional && <button type="button" style={ghost} onClick={() => choose({ label: '', filters: {} })}>{tNL("Sla over")}</button>}
              {step > 0 && <button type="button" style={ghost} onClick={() => finish(picked.slice(0, step))}>{s.result_label || tNL("Toon resultaten")}</button>}
              <button type="button" style={ghost} onClick={() => { setPicked([]); setStep(-1); }}>{tNL("Opnieuw")}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
