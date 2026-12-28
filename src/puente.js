// Los navegadores no dejan que una extensión accione enlaces "javascript:" (Academusoft los usa mucho).
// Este puente corre en la página y hace el clic por nosotros, solo cuando el estudiante pulsa.
document.addEventListener('uax-pulsar', (e) => { e.stopPropagation(); e.target.click(); }, true);
