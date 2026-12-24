// Promise-based confirm dialog (instead of window.confirm), self-mounting on document.body.
//   if (!(await appConfirm(tNL("Weet je het zeker?"), { danger: true, confirmLabel: '…', cancelLabel: '…' }))) return;
import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { tNL } from '../../i18n/tNL';

function Dialog({ message, confirmLabel, cancelLabel, danger, onDone }) {
  const okRef = useRef(null);
  const cancelRef = useRef(null);
  useEffect(() => {
    (danger ? cancelRef : okRef).current?.focus(); // dangerous action: Enter never confirms by accident
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onDone(false); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [danger, onDone]);
  const btn = { padding: '9px 18px', cursor: 'pointer', fontSize: 14, fontFamily: 'inherit', border: '1px solid #111' };
  return React.createElement('div', {
    style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2147483000 },
    onClick: (e) => { if (e.target === e.currentTarget) onDone(false); },
  }, React.createElement('div', {
    role: 'alertdialog', 'aria-modal': 'true',
    style: { background: '#fff', color: '#111', maxWidth: 420, width: 'calc(100% - 32px)', padding: 20, fontFamily: 'system-ui, sans-serif' },
  },
  React.createElement('p', { style: { margin: '0 0 18px', fontSize: 15, lineHeight: 1.5 } }, message),
  React.createElement('div', { style: { display: 'flex', gap: 8, justifyContent: 'flex-end' } },
    React.createElement('button', { ref: cancelRef, type: 'button', style: { ...btn, background: '#fff', color: '#111' }, onClick: () => onDone(false) }, cancelLabel || tNL('Annuleren')),
    React.createElement('button', { ref: okRef, type: 'button', style: { ...btn, background: danger ? '#991b1b' : '#111', borderColor: danger ? '#991b1b' : '#111', color: '#fff' }, onClick: () => onDone(true) }, confirmLabel || tNL('OK')))));
}

export function appConfirm(message, opts = {}) {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const done = (v) => { root.unmount(); host.remove(); resolve(v); };
    root.render(React.createElement(Dialog, { ...opts, message, onDone: done }));
  });
}
