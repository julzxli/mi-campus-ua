// Cada tema: once colores de día y once de noche, más la forma de sus piezas (títulos, tarjetas, barra y tiras).
// Los dibujos de cada uno están en escenas.js.
(() => {
  const CLAVES = ['fondo', 'carta', 'texto', 'suave', 'linea', 'marca', 'sobre', 'tinte', 'c1', 'cm', 'c2', 'acento'];
  UAX.TEMAS = {
    ua: { nombre: 'UA', dia: '#e9eff8 #ffffff #14233b #56657d #cfdaea #0b3a78 #ffffff #dbe6f5 #0b3a78 #1454a8 #3b82d6 #e8730c', noche: '#0b1526 #13233d #e8effa #9fb2ce #2b4269 #8db8f5 #0b1a33 #1b3052 #06132c #0a2148 #17396f #ff9a42', titulo: ['grotesk', 700, 1.0, '-.035em'], letra: 'grotesk', radio: 8, carta: '4px', borde: '0', corte: 'polygon(0 0,calc(100% - 20px) 0,100% 20px,100% 100%,0 100%)', barra: '6px', activo: '3px', tira: '2px' },
    rosa: { nombre: 'Rosa', dia: '#ffe9f0 #ffffff #4a1730 #81495f #f6cfdc #b8265f #ffffff #ffd9e5 #ad2a5c #c63d70 #f3a5c0 #e0568a', noche: '#24101a #341926 #fdeaf1 #d3a3b6 #51293b #ff9dc0 #3a0d20 #4a2233 #3d0f27 #61193d #94396a #ff9dc0', titulo: ['nunito', 800, 0.98, '-.02em'], letra: 'nunito', radio: 24, carta: '28px', borde: '0', corte: '', barra: '40px', activo: '40px', tira: '20px' },
    osito: { nombre: 'Osito', dia: '#fbeccf #fffdf7 #42291a #725743 #e6c993 #8a4f24 #ffffff #f7ddb0 #87491d #a5642f #e3a65c #c9781f', noche: '#1f150d #2e2015 #faeedd #cdb196 #553c25 #f0b877 #341c08 #422d1b #2c1809 #4a2a10 #7a4a20 #f0b877', titulo: ['baloo', 800, 1.05, '-.01em'], letra: 'nunito', radio: 22, carta: '22px', borde: '2px solid var(--linea)', corte: '', barra: '26px', activo: '20px', tira: '12px' },
    noche: { nombre: 'Noche', dia: '#10141f #1a2030 #eaeef7 #a3aec4 #36415c #8fb4ff #0d1526 #28324b #121a36 #1f2c5a #4a5aa0 #f2c14e', noche: '#000000 #0c101c #eaeef7 #a3aec4 #28324b #8fb4ff #0d1526 #1a2238 #000000 #0a1026 #1c2855 #f2c14e', titulo: ['hiper', 700, 0.93, '-.02em'], letra: 'hiper', radio: 14, carta: '14px', borde: '1px solid var(--linea)', corte: '', barra: '0', activo: '12px', tira: '6px', oscuro: true },
    caribe: { nombre: 'Caribe', dia: '#dcf3f1 #ffffff #0c3338 #44666a #b9dedb #006d75 #ffffff #c9ebe8 #00626d #007b83 #5cc4c4 #e2603f', noche: '#07201f #0e302f #e2f7f5 #96bfbd #1d4a49 #6fd6d0 #05302f #164341 #00272e #00444d #0b6e78 #ffc65c', titulo: ['nunito', 800, 1.0, '-.02em'], letra: 'nunito', radio: 20, carta: '30px 8px 30px 8px', borde: '0', corte: '', barra: '28px 10px 28px 10px', activo: '22px 8px 22px 8px', tira: '12px 4px 12px 4px' },
    lavanda: { nombre: 'Lavanda', dia: '#efe8fb #ffffff #2c2147 #5f537f #d5c7f2 #5f3fae #ffffff #e2d6f9 #523499 #6b4bbd #c0a5f2 #8f6adf', noche: '#17112a #231a3d #efe9fd #b3a5d6 #443573 #c3aaff #231052 #332654 #1c1140 #33206b #5b43a6 #c3aaff', titulo: ['lora', 600, 0.93, '-.02em'], letra: 'hiper', radio: 20, carta: '30px 30px 8px 8px', borde: '1px solid var(--linea)', corte: '', barra: '26px 26px 10px 10px', activo: '20px 20px 6px 6px', tira: '6px' },
    tablero: { nombre: 'Tablero', dia: '#f1f6f2 #ffffff #1d2b26 #52655d #7f978c #1f5c46 #ffffff #d6e7dd #174a38 #1f5c46 #2d7559 #a86a35', noche: '#141a18 #1d2522 #eef5f0 #a5b8af #566b61 #f5e08a #2a2408 #2b3833 #161b1a #232b29 #303b38 #f5e08a', titulo: ['caveat', 700, 1.24, '0'], letra: 'hiper', radio: 8, carta: '255px 18px 225px 18px/18px 225px 18px 255px', borde: '2px solid var(--linea)', corte: '', barra: '6px', activo: '10px 3px 12px 4px', tira: '6px 2px 8px 3px', madera: true },
    gatito: { nombre: 'Gatito', dia: '#ffece4 #ffffff #3d1611 #7f4d46 #f3c8ba #b0372a #ffffff #ffd9cb #a03024 #bf4632 #f7a766 #e2603f', noche: '#1a1020 #2a1a30 #fdeae6 #cdaab5 #553a5c #ff9f85 #3d1108 #42293f #1d0f2e #3a1d4e #8a3f66 #ffd34f', titulo: ['grotesk', 700, 0.98, '-.035em'], letra: 'nunito', radio: 20, carta: '20px 20px 20px 4px', borde: '0', corte: '', barra: '30px', activo: '24px 24px 24px 6px', tira: '20px' },
    emo: { nombre: 'Alternativo', dia: '#e6e5ea #ffffff #15131a #565360 #b9b6c4 #1c1923 #ffffff #d6d4dd #cfced6 #dbdae1 #efeef3 #4b5a86', noche: '#050608 #101217 #f2f4f8 #a4a9b6 #343946 #dfe4ee #101217 #242832 #000000 #07090d #232936 #a9bbe6', titulo: ['gotisch', 600, 1.12, '-.01em'], letra: 'grotesk', radio: 4, carta: '0', borde: '0', corte: 'polygon(0 0,22px 5px,calc(100% - 22px) 5px,100% 0,calc(100% - 5px) 22px,calc(100% - 5px) calc(100% - 22px),100% 100%,calc(100% - 22px) calc(100% - 5px),22px calc(100% - 5px),0 100%,5px calc(100% - 22px),5px 22px)', barra: '4px', activo: '2px', tira: '1px', cielo: '#15131a' }
  };
  // «Automática» usa la noche de 6 de la tarde a 6 de la mañana.
  UAX.esNoche = (a, d = new Date()) => a.luz === 'noche' || (a.luz !== 'dia' && (d.getHours() < 6 || d.getHours() >= 18));
  UAX.colores = (a) => {
    const t = UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua, n = UAX.esNoche(a), c = Object.fromEntries((n ? t.noche : t.dia).split(' ').map((x, i) => [CLAVES[i], x]));
    const oscuro = !!t.oscuro || n;
    return { ...c, oscuro, noche: n, cab: c.c1, ct: (!n && t.cielo) || '#fff', dk: t.madera ? (n ? '#4a301b' : '#7d4a20') : t.oscuro ? c.carta : n ? c.tinte : c.marca, dt: t.madera ? '#fff3dc' : oscuro ? c.marca : c.sobre };
  };

  // Fuentes que viajan dentro de la app (licencia libre OFL). El navegador solo lee la que se usa.
  UAX.FUENTES = { tema: ['Del tema'], sistema: ['Del sistema', 'system-ui, sans-serif'], nunito: ['Redonda'], baloo: ['Divertida'], grotesk: ['Moderna'], lora: ['Clásica', '"uax-lora", serif'], hiper: ['Fácil de leer'], caveat: ['A mano'] };
  const pila = (n) => UAX.FUENTES[n]?.[1] ?? `"uax-${n}", system-ui, sans-serif`;
  UAX.familia = (a) => (!UAX.FUENTES[a.fuente] || a.fuente === 'tema' ? pila((UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua).letra) : pila(a.fuente));
  // Archivos de src/fuentes: letras y las dos imágenes de cromo del tema Alternativo.
  UAX.archivo = (n) => (UAX.enApp ? '/uniatlantico/uax-fuentes/' : UAX.api.runtime.getURL('fuentes/')) + n;
  UAX.ponerFuentes = () => {
    if (document.querySelector('style[data-uax-fuentes]')) return;
    document.head.append(UAX.h('style', { 'data-uax-fuentes': '' }, [...Object.keys(UAX.FUENTES).slice(2), 'gotisch'].map((n) => `@font-face{font-family:"uax-${n}";src:url("${UAX.archivo(n + '.woff2')}") format("woff2");font-weight:200 800;font-display:swap;${n === 'caveat' ? 'size-adjust:125%' : ''}}`).join('')));
  };
  UAX.vestir = (el, a) => {
    const t = UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua, c = UAX.colores(a), propia = UAX.FUENTES[a.fuente] && a.fuente !== 'tema', [ft, pt, et, lt] = t.titulo;
    const [ok, okf, av, avf, mal] = c.oscuro ? ['#8fe0ab', '#1d3a2b', '#f5cf82', '#40351c', '#ffa79e'] : ['#17653a', '#dff3e5', '#7a4a00', '#fdeccb', '#a92a1f'];
    const raya = c.noche ? '#1d2623' : '#dfeae3';
    const v = { ok, okf, av, avf, mal, ct: c.ct, fuente: UAX.familia(a), ft: propia ? UAX.familia(a) : pila(ft), pt: propia ? 700 : pt, et: propia ? 1 : et, lt: propia ? '-.015em' : lt,
      radio: t.radio + 'px', rc: t.carta, bc: t.borde, cl: t.corte || 'none', rd: t.barra, ri: t.activo, rb: t.tira, trama: t.madera ? `repeating-linear-gradient(0deg,transparent 0 23px,${raya} 23px 24px),repeating-linear-gradient(90deg,transparent 0 23px,${raya} 23px 24px)` : 'none',
      letra: 16 * (a.letra || 1) * (globalThis.__uaxEscala || 1) + 'px' };
    for (const k of [...CLAVES, 'cab', 'dk', 'dt']) v[k] = c[k];
    for (const [k, x] of Object.entries(v)) el.style.setProperty('--' + k, x);
    el.classList.toggle('oscura', c.noche);
    el.dataset.tema = UAX.TEMAS[a.tema] ? a.tema : 'ua';
    el.style.colorScheme = c.oscuro ? 'dark' : 'light';
  };
})();
