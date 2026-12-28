// Cada tema define colores y un dibujo propio para la cabecera.
(() => {
  const svg = (w, h, c) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`)}")`;
  const oso = (x, y, k, a, b, c) => `<g transform='translate(${x} ${y}) scale(${k})'><circle cx='-17' cy='-16' r='9' fill='${a}'/><circle cx='17' cy='-16' r='9' fill='${a}'/><circle cx='-17' cy='-16' r='4.5' fill='${b}'/><circle cx='17' cy='-16' r='4.5' fill='${b}'/><circle r='24' fill='${a}'/><ellipse cy='8' rx='11' ry='8.5' fill='${b}'/><circle cx='-9' cy='-4' r='2.6' fill='${c}'/><circle cx='9' cy='-4' r='2.6' fill='${c}'/><ellipse cy='4.5' rx='3.6' ry='2.6' fill='${c}'/><path d='M-4 10q4 4 8 0' fill='none' stroke='${c}' stroke-width='1.6' stroke-linecap='round'/></g>`;
  const flor = (x, y, r, c, o) => `<g fill='${c}' fill-opacity='${o}'>${[0, 72, 144, 216, 288].map((g) => `<ellipse cx='${x}' cy='${y - r}' rx='${r * .62}' ry='${r}' transform='rotate(${g} ${x} ${y})'/>`).join('')}</g><circle cx='${x}' cy='${y}' r='${r * .45}' fill='#fff' fill-opacity='.75'/>`;
  const redonda = 'ui-rounded, "SF Pro Rounded", "Nunito", "Trebuchet MS", system-ui, sans-serif';
  const recta = '"Segoe UI", Roboto, system-ui, sans-serif';
  UAX.TEMAS = {
    ua: { nombre: 'UA', fondo: '#f3f6fb', carta: '#ffffff', texto: '#14233b', suave: '#56657d', linea: '#d8e0ec', marca: '#0b3a78', sobre: '#ffffff', acento: '#e8730c', tinte: '#e6eef9', cab: '#0b3a78', cab2: '#0a2f66', radio: 14, fuente: recta,
      dibujo: svg(260, 120, `<path d='M150 120L210 0h50v120z' fill='#e8730c'/><path d='M120 120L180 0h16l-60 120z' fill='#ffffff' fill-opacity='.16'/>`) },
    rosa: { nombre: 'Rosa', fondo: '#fff4f7', carta: '#ffffff', texto: '#4a1730', suave: '#8a5269', linea: '#f6d3df', marca: '#b8265f', sobre: '#ffffff', acento: '#e0568a', tinte: '#ffe3ec', cab: '#c93a70', cab2: '#a82a5a', radio: 22, fuente: redonda,
      dibujo: svg(260, 120, flor(205, 42, 24, '#ffd0df', .95) + flor(140, 92, 14, '#ffb3cb', .8) + flor(246, 104, 16, '#ffe6ee', .85)) },
    osito: { nombre: 'Osito', fondo: '#fbf4e9', carta: '#fffdf9', texto: '#42291a', suave: '#7c614e', linea: '#ecdcc6', marca: '#8a4f24', sobre: '#ffffff', acento: '#c9781f', tinte: '#f7e6cd', cab: '#a5642f', cab2: '#87491d', radio: 24, fuente: redonda,
      dibujo: svg(260, 120, oso(196, 74, 1.5, '#e9bd8a', '#fff1dc', '#4b2c18') + oso(116, 104, .7, '#c98b52', '#f6dcb9', '#4b2c18')) },
    noche: { nombre: 'Noche', fondo: '#10141f', carta: '#1a2030', texto: '#eaeef7', suave: '#a3aec4', linea: '#2d364b', marca: '#8fb4ff', sobre: '#0d1526', acento: '#f2c14e', tinte: '#232c42', cab: '#1b2440', cab2: '#121a36', cabTexto: '#ffffff', radio: 16, fuente: recta, oscuro: true,
      dibujo: svg(260, 120, `<circle cx='206' cy='46' r='27' fill='#f2c14e'/><circle cx='194' cy='38' r='25' fill='#1b2440'/><g fill='#fff'><circle cx='120' cy='28' r='1.8'/><circle cx='150' cy='70' r='1.3'/><circle cx='92' cy='82' r='1.5'/><circle cx='242' cy='92' r='1.7'/><circle cx='174' cy='98' r='1.2'/></g>`) },
    caribe: { nombre: 'Caribe', fondo: '#eefaf9', carta: '#ffffff', texto: '#0c3338', suave: '#4b6d71', linea: '#c9e6e4', marca: '#006d75', sobre: '#ffffff', acento: '#e2603f', tinte: '#d9f3f0', cab: '#007b83', cab2: '#00626d', radio: 18, fuente: recta,
      dibujo: svg(260, 120, `<circle cx='206' cy='54' r='26' fill='#ffc65c'/><path d='M60 84q25-18 50 0t50 0 50 0 50 0v36H60z' fill='#5fd0cb'/><path d='M60 100q25-14 50 0t50 0 50 0 50 0v20H60z' fill='#c4f1ec'/>`) },
    lavanda: { nombre: 'Lavanda', fondo: '#f7f4fd', carta: '#ffffff', texto: '#2c2147', suave: '#685c88', linea: '#ded4f2', marca: '#5f3fae', sobre: '#ffffff', acento: '#8f6adf', tinte: '#ebe3fb', cab: '#6b4bbd', cab2: '#523499', radio: 20, fuente: redonda,
      dibujo: svg(260, 120, [150, 188, 226].map((x, i) => `<path d='M${x} 120V${50 - i * 9}' stroke='#c7e0b8' stroke-width='3'/>` + [0, 1, 2, 3, 4].map((n) => `<ellipse cx='${x - 6}' cy='${34 - i * 9 + n * 11}' rx='6' ry='4.5' fill='#d9c8ff'/><ellipse cx='${x + 6}' cy='${39 - i * 9 + n * 11}' rx='6' ry='4.5' fill='#bfa4fa'/>`).join('')).join('')) }
  };
  // Fuentes que viajan dentro de la app (licencia libre OFL). El navegador solo lee la que se usa.
  UAX.FUENTES = { tema: ['Del tema'], sistema: ['Del sistema', 'system-ui, sans-serif'], nunito: ['Redonda'], baloo: ['Divertida'], grotesk: ['Moderna'], lora: ['Clásica', '"uax-lora", serif'], hiper: ['Fácil de leer'], caveat: ['A mano'] };
  UAX.familia = (a) => { const f = UAX.FUENTES[a.fuente]; return !f || a.fuente === 'tema' ? (UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua).fuente : f[1] ?? `"uax-${a.fuente}", system-ui, sans-serif`; };
  UAX.ponerFuentes = () => {
    if (document.querySelector('style[data-uax-fuentes]')) return;
    const base = UAX.enApp ? '/uniatlantico/uax-fuentes/' : UAX.api.runtime.getURL('fuentes/');
    document.head.append(UAX.h('style', { 'data-uax-fuentes': '' }, Object.keys(UAX.FUENTES).slice(2).map((n) => `@font-face{font-family:"uax-${n}";src:url("${base}${n}.woff2") format("woff2");font-weight:200 800;font-display:swap;${n === 'caveat' ? 'size-adjust:125%' : ''}}`).join('')));
  };
  UAX.vestir = (el, a) => {
    const t = UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua;
    for (const k of ['fondo', 'carta', 'texto', 'suave', 'linea', 'marca', 'sobre', 'acento', 'tinte', 'cab', 'cab2', 'dibujo']) el.style.setProperty('--' + k, t[k]);
    el.style.setProperty('--fuente', UAX.familia(a));
    el.style.setProperty('--radio', t.radio + 'px');
    el.style.setProperty('--letra', 16 * (a.letra || 1) * (globalThis.__uaxEscala || 1) + 'px');
    const [ok, okf, av, avf, mal] = t.oscuro ? ['#8fe0ab', '#1d3a2b', '#f5cf82', '#40351c', '#ffa79e'] : ['#17653a', '#dff3e5', '#7a4a00', '#fdeccb', '#a92a1f'];
    for (const [k, v] of Object.entries({ ok, okf, av, avf, mal })) el.style.setProperty('--' + k, v);
    el.style.colorScheme = t.oscuro ? 'dark' : 'light';
  };
})();
