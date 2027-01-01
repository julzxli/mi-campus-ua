// Utilidades compartidas por la app, el panel y las pruebas.
var UAX = globalThis.UAX = {};
UAX.api = globalThis.browser ?? globalThis.chrome;
UAX.ENTRAR = 'https://campusit.uniatlantico.edu.co/uniatlantico/hermesoft/vortal/login.jsp';
UAX.INICIAL = { on: true, tema: 'ua', luz: 'auto', modo: 'auto', foto: '', apodo: '', viva: true, recordar: false, cuenta: true, sonido: true, letra: 1, fuente: 'tema' };

UAX.h = (tag, props, ...hijos) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el && k !== 'list' && k !== 'form' && k !== 'style') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...hijos.flat(9).filter((x) => x != null && x !== false));
  return el;
};

const TRAZOS = {
  norte: 'M12 3l5 17-5-4-5 4z',
  punto: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v4M12 18v4M2 12h4M18 12h4',
  lugar: 'M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  pila: 'M3 8h15v8H3zM21 11v2M10.500 9.500L8.500 12h4l-2 2.500',
  hecho: 'M5 12.500l4.500 4.500L19 7.500',
  edificio: 'M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3',
  inicio: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  horario: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM4 10h16M8 3v4M16 3v4',
  notas: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h4',
  pagos: 'M3 6h18v12H3zM3 10h18M7 15h3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  libro: 'M12 6c-2-1.5-5-2-8-1.500V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V4.500C17 4 14 4.5 12 6zM12 6v13.5',
  persona: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-6 8-6s8 2 8 6',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  mas: 'M12 5v14M5 12h14',
  quitar: 'M6 6l12 12M18 6L6 18',
  grado: 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5M22 9v6',
  correo: 'M3 6h18v12H3zM3 7l9 7 9-7',
  maletin: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 7.500h.01',
  alerta: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  paleta: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.800H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 11h.01M11 7.500h.01M16 9h.01',
  atras: 'M15 5l-7 7 7 7',
  salir: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  abrir: 'M9 5l7 7-7 7',
  ojo: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  campana: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  descargar: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  buscar: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20',
  camara: 'M4 8h4l1.5-3h5L16 8h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
};
UAX.icono = (n) => {
  const S = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(S, 'svg'), p = document.createElementNS(S, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', TRAZOS[n] ?? TRAZOS.lista); s.append(p); return s;
};
UAX.plano = (t) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
// El portal pierde algunas tildes y manda "sesi?n" o "matr?cula": se reponen solo dentro de palabras conocidas.
const TILDES = [[/([a-z])i\?n(?![a-z])/gi, '$1ión'], [/matr\?cula/gi, 'matrícula'], [/acad\?mic/gi, 'académic'], [/c\?digo/gi, 'código'], [/cr\?dito/gi, 'crédito'], [/per\?odo/gi, 'período'], [/n\?mero/gi, 'número'], [/p\?gina/gi, 'página'], [/categor\?a/gi, 'categoría'], [/tel\?fono/gi, 'teléfono'], [/contrase\?a/gi, 'contraseña'], [/(^|[^a-z])a\?o(s?)(?![a-z])/gi, '$1año$2']];
UAX.reparar = (t) => (/[a-z]\?[a-z]/i.test(t) ? TILDES.reduce((x, [re, por]) => x.replace(re, (m, ...g) => { const r = por.replace(/\$(\d)/g, (_, n) => g[n - 1] ?? ''); return m === m.toUpperCase() ? r.toUpperCase() : /^[A-Z]/.test(m) ? r[0].toUpperCase() + r.slice(1) : r; }), t) : t);
UAX.limpio = (t) => UAX.reparar((t ?? '').replace(/[\s\u00a0]+/g, ' ').trim());
// El portal grita los nombres en mayúsculas: "CÁLCULO DIFERENCIAL II" pasa a "Cálculo Diferencial II".
UAX.titulo = (t) => (t !== t.toUpperCase() ? t : t.toLowerCase().replace(/[\p{L}\d]+/gu, (p, i) => (/^(i{1,3}|iv|vi{0,3}|ix|x|tic)$/.test(p) ? p.toUpperCase() : i && /^(de|del|la|las|los|el|y|e|o|en|a|al|para|por|con)$/.test(p) ? p : p[0].toUpperCase() + p.slice(1))));
UAX.leer = async () => ({ ...UAX.INICIAL, ...(await UAX.api.storage.local.get(Object.keys(UAX.INICIAL))) });
UAX.guardar = (x) => UAX.api.storage.local.set(x);
// Sonidos cortos hechos en el momento: sin archivos. Cada uno es una lista de [frecuencia inicial, final, cuándo, cuánto].
UAX.sonar = (() => {
  const SON = { toque: [[720, 520, 0, .06]], abrir: [[440, 880, 0, .11]], volver: [[760, 380, 0, .11]], si: [[660, 660, 0, .07], [990, 990, .07, .11]], no: [[520, 520, 0, .07], [390, 390, .07, .11]], salir: [[520, 180, 0, .2]] };
  let ctx;
  return (tipo) => {
    try {
      ctx ??= new AudioContext(); ctx.resume?.();
      for (const [de, a, t, d] of SON[tipo] ?? SON.toque) {
        const o = ctx.createOscillator(), g = ctx.createGain(), y = ctx.currentTime + t;
        o.frequency.setValueAtTime(de, y); o.frequency.exponentialRampToValueAtTime(a, y + d);
        g.gain.setValueAtTime(.0001, y); g.gain.exponentialRampToValueAtTime(.16, y + .008); g.gain.exponentialRampToValueAtTime(.0001, y + d);
        o.connect(g).connect(ctx.destination); o.start(y); o.stop(y + d + .02);
      }
    } catch { /* sin audio */ }
  };
})();
