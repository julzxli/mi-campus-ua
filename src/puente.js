// Los navegadores no dejan que una extensión accione enlaces "javascript:" (Academusoft los usa mucho).
// Este puente corre en la página y hace el clic por nosotros, solo cuando el estudiante pulsa.
document.addEventListener('uax-pulsar', (e) => { e.stopPropagation(); e.target.click(); }, true);
// Los avisos del portal pasan primero por la app, que atiende sola el de «Límite de pestañas abiertas».
for (const k of ['alert', 'confirm']) {
  const f = window[k];
  window[k] = (m) => {
    try { for (let w = window; ; w = w.parent) { if (!w.document.dispatchEvent(new CustomEvent('uax-aviso', { cancelable: true, detail: k.padEnd(7) + '|' + m }))) return k === 'confirm' || undefined; if (w === w.parent) break; } } catch { /* otro sitio */ }
    return f.call(window, m);
  };
}
