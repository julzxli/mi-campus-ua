// Escenas de los encabezados: un dibujo por tema, con capas que se mueven y reaccionan al toque.
(() => {
  // Cada pieza que se mueve es su propio <svg>: así la GPU la desplaza sin repintar el resto.
  // Todas usan las coordenadas de la escena (390 × 190); `c` es el recorte [x, y, ancho, alto].
  const pz = (cl, c, dib, est = '') => `<svg class='pz ${cl}' xmlns='http://www.w3.org/2000/svg' viewBox='${c.join(' ')}' style='left:${c[0] / 3.9}%;top:${c[1] / 1.9}%;width:${c[2] / 3.9}%;height:${c[3] / 1.9}%;${est}'>${dib}</svg>`;
  const fijo = (dib) => pz('', [0, 0, 390, 190], dib);
  const junto = (cl, origen, s) => `<div class='pz todo ${cl}' style='transform-origin:${origen[0] / 3.9}% ${origen[1] / 1.9}%'>${s}</div>`;
  const capa = (n, s) => `<div class='pz todo' data-capa='${n}'>${s}</div>`;
  const flor = (x, y, r, c) => pz('gira', [x - r * 2.1, y - r * 2.1, r * 4.2, r * 4.2], `<g transform='translate(${x} ${y})'>${[0, 72, 144, 216, 288].map((g) => `<ellipse cy='${-r}' rx='${r * .64}' ry='${r}' fill='${c}' transform='rotate(${g})'/>`).join('')}<circle r='${r * .42}' fill='#fff3c9'/></g>`);
  const petalo = (x, d, t, c) => pz('cae', [x - 1, -20, 13, 11], `<path transform='translate(${x} -14)' d='M0 0q7-6 11 2q-4 8-11-2z' fill='${c}'/>`, `animation-delay:${d}s;animation-duration:${t}s`);
  const estrellas = (d, l) => pz('titila', [50, 10, 330, 100], l.map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='#fff'/>`).join(''), `animation-delay:${d}s`);
  const espiga = (x, y, e, d) => pz('mece', [x - 26 * e, y - 136 * e, 52 * e, 136 * e], `<g transform='translate(${x} ${y}) scale(${e})'><path d='M0 0Q-3-50 0-104' stroke='#a9cf9c' stroke-width='3.4' fill='none'/><path d='M-1-22q-17-5-21-20q18 1 21 20zM-1-36q15-5 18-19q-16 1-18 19z' fill='#a9cf9c'/>${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx='${-7 + i * .5}' cy='${-62 - i * 10}' rx='${8 - i * .7}' ry='6' fill='#cdb6ff'/><ellipse cx='${7 - i * .5}' cy='${-66 - i * 10}' rx='${8 - i * .7}' ry='6' fill='#b195f5'/>`).join('')}<ellipse cy='-126' rx='4.5' ry='6.5' fill='#e2d5ff'/></g>`, `animation-delay:${d}s`);
  const ola = (y, c, cl) => pz(cl, [-80, y - 8, 560, 80], `<path d='M-80 ${y}${'q20-13 40 0t40 0'.repeat(7)}V${y + 72}H-80z' fill='${c}'/>`);
  const oreja = (x, cl) => pz('oreja ' + cl, [x - 17, 68, 34, 34], `<circle cx='${x}' cy='85' r='16' fill='#dca56b'/><circle cx='${x}' cy='85' r='8.5' fill='#ffdcc0'/>`);
  const ojo = (x) => `<circle cx='${x}' cy='113' r='4.8'/><circle cx='${x + 1.6}' cy='111.2' r='1.5' fill='#fff'/>`;

  const DIBUJOS = {
    ua: capa(5, pz('franja f3', [180, 0, 122, 190], `<path d='M186 190L286 0h10L196 190z' fill='#fff' fill-opacity='.08'/>`) + pz('franja f2', [216, 0, 132, 190], `<path d='M222 190L322 0h20L242 190z' fill='#fff' fill-opacity='.17'/>`)) +
      capa(10, pz('franja f1', [260, 0, 200, 190], `<path d='M262 190L362 0H460V190z' fill='#e8730c'/><path d='M318 190L418 0H460V190z' fill='#ff9438'/>`)) +
      capa(18, fijo(`<path d='M112 58C160 18 214 84 286 54' fill='none' stroke='#fff' stroke-opacity='.45' stroke-width='2' stroke-dasharray='1 8' stroke-linecap='round'/>`) + pz('avion', [282, 31, 50, 40], `<g transform='translate(306 47)'><path d='M-22 6L24-14L8 20L0 8z' fill='#fff'/><path d='M24-14L0 8L-4 21L-7 8.5z' fill='#c9d8ee'/></g>`)),
    rosa: capa(5, fijo(`<circle cx='330' cy='40' r='88' fill='#fff' fill-opacity='.09'/><circle cx='330' cy='40' r='56' fill='#fff' fill-opacity='.09'/>`)) +
      capa(11, junto('rama', [390, 0], fijo(`<path d='M400 6C350 14 316 40 288 34M352 18C344 42 350 62 338 84' stroke='#7d1f45' stroke-width='5' fill='none' stroke-linecap='round'/>`) + flor(292, 36, 15, '#ffd6e4') + flor(330, 26, 19, '#ffeaf1') + flor(340, 84, 17, '#ffc2d7') + flor(374, 48, 22, '#ffdce8') + flor(362, 112, 11, '#ffeaf1'))) +
      petalo(180, 0, 8, '#ffd6e4') + petalo(250, 2.6, 7, '#ffeaf1') + petalo(310, 5, 9, '#ffc2d7') + petalo(120, 4, 10, '#ffeaf1'),
    osito: capa(5, fijo(`<circle cx='316' cy='76' r='62' fill='#ffdf9e' fill-opacity='.28'/><g fill='#fff' fill-opacity='.28'><path d='M110 48q4-15 19-12q9-13 24-3q15 0 14 15z'/><path d='M206 26q3-11 14-9q7-9 18-2q11 0 10 11z'/></g>`)) +
      capa(10, fijo(`<path d='M170 200Q270 128 420 158V200z' fill='#7a421a' fill-opacity='.55'/>`)) +
      capa(15, junto('oso', [318, 190], pz('', [260, 140, 116, 64], `<path d='M266 202Q264 148 318 146Q372 148 370 202z' fill='#dca56b'/><ellipse cx='318' cy='192' rx='29' ry='30' fill='#fff1dc'/>`) + oreja(285, '') + oreja(351, 'o2') +
        pz('', [268, 72, 100, 92], `<g transform='translate(318 118)'><ellipse rx='47' ry='43' fill='#efc08c'/><ellipse cy='15' rx='21' ry='16' fill='#fff1dc'/><g fill='#f59f87' fill-opacity='.6'><circle cx='-30' cy='9' r='7'/><circle cx='30' cy='9' r='7'/></g><ellipse cy='9' rx='6.5' ry='4.6' fill='#43250f'/><path d='M-8 18q4 6 8 0q4 6 8 0' fill='none' stroke='#43250f' stroke-width='2.4' stroke-linecap='round'/></g>`) +
        pz('ojos', [294, 107, 50, 12], `<g fill='#43250f'>${ojo(300)}${ojo(336)}</g>`) + pz('pata', [244, 126, 40, 44], `<ellipse cx='264' cy='148' rx='14' ry='19' fill='#dca56b' transform='rotate(-24 264 148)'/><circle cx='262' cy='142' r='6.5' fill='#ffdcc0'/>`))),
    noche: capa(4, estrellas(0, [[96, 34, 1.6], [216, 58, 1.4], [366, 98, 1.8]]) + estrellas(1.2, [[140, 62, 1.3], [248, 22, 1.7], [352, 20, 1.4]]) + estrellas(2.4, [[178, 24, 2], [268, 82, 1.5], [60, 66, 1.2]])) +
      capa(9, fijo(`<circle cx='318' cy='62' r='54' fill='#f2c14e' fill-opacity='.1'/><circle cx='318' cy='62' r='42' fill='#f2c14e' fill-opacity='.12'/>`) + pz('luna', [282, 27, 70, 70], `<g transform='translate(318 62)'><path d='M12-31A32 32 0 1 0 12 31A25 25 0 1 1 12-31z' fill='#ffd873'/><circle cx='-17' cy='-3' r='3.5' fill='#e3ac34' fill-opacity='.6'/><circle cx='-10' cy='15' r='2.5' fill='#e3ac34' fill-opacity='.6'/></g>`) + pz('fugaz', [128, 4, 62, 26], `<path d='M130 6L188 28' stroke='#fff' stroke-width='2.4' stroke-linecap='round'/>`)) +
      capa(16, fijo(`<path d='M150 200Q230 126 300 158T430 128V200z' fill='#2b3a66'/><path d='M200 200Q300 148 430 168V200z' fill='#202c52'/><g fill='#ffd873'><rect x='330' y='172' width='5' height='6' rx='1'/><rect x='341' y='172' width='5' height='6' rx='1'/><rect x='352' y='176' width='5' height='6' rx='1'/></g>`)),
    caribe: capa(5, pz('rayos', [270, 6, 104, 104], `<g transform='translate(322 58)' stroke='#ffd884' stroke-width='5' stroke-linecap='round'>${[0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<path d='M0-40V-49' transform='rotate(${g})'/>`).join('')}</g>`) + fijo(`<circle cx='322' cy='58' r='30' fill='#ffc65c'/>`) + pz('ave', [204, 30, 30, 14], `<path d='M206 40q7-8 13 0q6-8 13 0' fill='none' stroke='#fff' stroke-opacity='.75' stroke-width='2.6' stroke-linecap='round'/>`) + pz('ave a2', [170, 54, 24, 11], `<path d='M172 62q5-6 10 0q5-6 10 0' fill='none' stroke='#fff' stroke-opacity='.75' stroke-width='2.6' stroke-linecap='round'/>`)) +
      ola(136, '#0c8790', 'ola') +
      capa(13, pz('barco', [242, 82, 56, 68], `<g transform='translate(268 134)'><path d='M-24 0H26L17 14H-15z' fill='#e2603f'/><path d='M0-4V-50L25-6z' fill='#fff'/><path d='M-4-6V-40L-20-6z' fill='#ffe3d9'/></g>`)) +
      ola(152, '#0a7480', 'ola l2') + ola(177, '#a5e6e0', 'ola l3'),
    lavanda: capa(5, fijo(`<circle cx='300' cy='58' r='46' fill='#fff' fill-opacity='.13'/><path d='M130 200Q250 128 420 150V200z' fill='#402781' fill-opacity='.55'/>`)) +
      capa(11, espiga(262, 198, .82, .4) + espiga(302, 200, 1.12, 0) + espiga(340, 198, .95, .9) + espiga(374, 200, 1.2, .3)) +
      capa(18, junto('vuela', [226, 50], pz('ala', [198, 30, 28, 36], `<path transform='translate(226 48)' d='M0 0C-22-24-32-4-16 5C-28 14-12 24 0 6z' fill='#ffd8f0'/>`) + pz('ala der', [226, 30, 28, 36], `<path transform='translate(226 48)' d='M0 0C22-24 32-4 16 5C28 14 12 24 0 6z' fill='#ffc1e6'/>`) + pz('', [222, 40, 8, 22], `<path d='M226 43V59' stroke='#33215f' stroke-width='3' stroke-linecap='round'/>`)))
  };
  const CHISPA = {
    ua: ['#ff9438', '#ffffff', '#ffc48f'].map((c) => `<path d='M-8 2L9-6L3 8L0 3z' fill='${c}'/>`),
    rosa: ['#ffd6e4', '#fff0f5', '#ffb3cd'].map((c) => `<path d='M-8 0q8-10 16 0q-8 10-16 0z' fill='${c}'/>`),
    osito: ['#ff9f8e', '#ffd9a8', '#ffc4b3'].map((c) => `<path d='M0 8C-13-1-8-10 0-4C8-10 13-1 0 8z' fill='${c}'/>`),
    noche: ['#ffd873', '#ffffff', '#a9c4ff'].map((c) => `<path d='M0-9L2.3-2.300L9 0L2.3 2.300L0 9L-2.3 2.300L-9 0L-2.3-2.300z' fill='${c}'/>`),
    caribe: ['#c9f3ee', '#ffffff', '#ffd884'].map((c) => `<path d='M0-9C7-1 6 7 0 7C-6 7-7-1 0-9z' fill='${c}'/>`),
    lavanda: ['#e2d5ff', '#cdb6ff', '#ffd8f0'].map((c) => `<ellipse rx='5' ry='7.5' fill='${c}'/>`)
  };
  const svg = (vb, c) => { const d = document.createElement('div'); d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">${c}</svg>`; return d.firstChild; };
  const calma = matchMedia('(prefers-reduced-motion:reduce)');
  let viva = null;

  const dibujar = (id, cl) => { const d = document.createElement('div'); d.className = cl; d.setAttribute('aria-hidden', 'true'); d.innerHTML = DIBUJOS[id]; return d; };
  // Miniatura quieta para elegir tema.
  UAX.miniatura = (id) => dibujar(id, 'mini');
  // Encabezado: caja con la escena y el contenido encima.
  UAX.escena = (id, caja) => {
    const tema = DIBUJOS[id] ? id : 'ua', s = dibujar(tema, 'escena');
    caja.prepend(s); caja.classList.add('con-escena'); viva = s;
    caja.addEventListener('click', (e) => {
      if (e.target.closest('button,a,input') || calma.matches) return;
      s.classList.remove('toca'); void s.offsetWidth; s.classList.add('toca');
      const r = caja.getBoundingClientRect();
      for (let i = 0; i < 8; i++) {
        const c = svg('-10 -10 20 20', CHISPA[tema][i % 3]), g = (i / 8) * 6.28 + Math.random() * .5, d = 46 + Math.random() * 54, k = .7 + Math.random() * .7;
        c.setAttribute('class', 'chispa'); c.style.left = e.clientX - r.left + 'px'; c.style.top = e.clientY - r.top + 'px'; caja.append(c);
        c.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(g) * d}px),calc(-50% + ${Math.sin(g) * d - 14}px)) scale(${k}) rotate(${g * 90}deg)`, opacity: 1, offset: .55 }, { transform: `translate(calc(-50% + ${Math.cos(g) * d * 1.15}px),calc(-50% + ${Math.sin(g) * d + 26}px)) scale(${k * .8}) rotate(${g * 130}deg)`, opacity: 0 }], { duration: 850 + Math.random() * 350, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => c.remove();
      }
    });
    return caja;
  };
  // Profundidad: las capas siguen al mouse o a la inclinación del celular.
  let ux = 0, uy = 0, ult = 0;
  const mover = (x, y) => { // pocas órdenes y con transición: la GPU hace el resto
    const t = performance.now();
    if (!viva?.isConnected || calma.matches || t - ult < 120 || Math.abs(x - ux) + Math.abs(y - uy) < .06) return;
    ult = t; ux = x; uy = y;
    viva.querySelectorAll('[data-capa]').forEach((c) => { const n = +c.dataset.capa; c.style.transform = `translate(${(x * n).toFixed(1)}px,${(y * n * .4).toFixed(1)}px)`; });
  };
  const tope = (v) => Math.max(-1, Math.min(1, v));
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', (e) => mover(tope(1 - 2 * e.clientX / innerWidth), tope(1 - 2 * e.clientY / innerHeight)), { passive: true });
  else { let b0 = null; addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; b0 ??= e.beta; b0 += (e.beta - b0) * .02; mover(tope(e.gamma / 28), tope((e.beta - b0) / 28)); }); }
})();
