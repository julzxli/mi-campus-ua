// Escenas de los encabezados: un dibujo por tema, con capas que se mueven y reaccionan al toque.
(() => {
  const flor = (x, y, r, c, n = 5) => `<g transform='translate(${x} ${y})'><g class='gira'>${Array.from({ length: n }, (_, i) => `<ellipse cy='${-r}' rx='${r * .64}' ry='${r}' fill='${c}' transform='rotate(${i * 360 / n})'/>`).join('')}<circle r='${r * .42}' fill='#fff3c9'/></g></g>`;
  const petalo = (x, d, t, c) => `<g transform='translate(${x} -14)'><path class='cae' style='animation-delay:${d}s;animation-duration:${t}s' d='M0 0q7-6 11 2q-4 8-11-2z' fill='${c}'/></g>`;
  const estrella = (x, y, r, d) => `<circle class='titila' style='animation-delay:${d}s' cx='${x}' cy='${y}' r='${r}' fill='#fff'/>`;
  const espiga = (x, y, e, d) => `<g transform='translate(${x} ${y}) scale(${e})'><g class='mece' style='animation-delay:${d}s'><path d='M0 0Q-3-50 0-104' stroke='#a9cf9c' stroke-width='3.4' fill='none'/><path d='M-1-22q-17-5-21-20q18 1 21 20zM-1-36q15-5 18-19q-16 1-18 19z' fill='#a9cf9c'/>${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx='${-7 + i * .5}' cy='${-62 - i * 10}' rx='${8 - i * .7}' ry='6' fill='#cdb6ff'/><ellipse cx='${7 - i * .5}' cy='${-66 - i * 10}' rx='${8 - i * .7}' ry='6' fill='#b195f5'/>`).join('')}<ellipse cy='-126' rx='4.5' ry='6.5' fill='#e2d5ff'/></g></g>`;
  const ola = (y, c, o, cl) => `<path class='${cl}' d='M-80 ${y}${'q20-13 40 0t40 0'.repeat(7)}V200H-80z' fill='${c}' fill-opacity='${o}'/>`;
  const capa = (n, s) => `<g data-capa='${n}'>${s}</g>`;

  const DIBUJOS = {
    ua: capa(5, `<path class='franja f3' d='M186 190L286 0h10L196 190z' fill='#fff' fill-opacity='.08'/><path class='franja f2' d='M222 190L322 0h20L242 190z' fill='#fff' fill-opacity='.17'/>`) +
      capa(10, `<path class='franja f1' d='M262 190L362 0H440V190z' fill='#e8730c'/><path class='franja f1' d='M318 190L418 0H440V190z' fill='#ff9438'/>`) +
      capa(18, `<path d='M112 58C160 18 214 84 286 54' fill='none' stroke='#fff' stroke-opacity='.45' stroke-width='2' stroke-dasharray='1 8' stroke-linecap='round'/><g transform='translate(306 47)'><g class='avion'><path d='M-22 6L24-14L8 20L0 8z' fill='#fff'/><path d='M24-14L0 8L-4 21L-7 8.500z' fill='#c9d8ee'/></g></g>`),
    rosa: capa(5, `<circle cx='330' cy='40' r='88' fill='#fff' fill-opacity='.09'/><circle cx='330' cy='40' r='56' fill='#fff' fill-opacity='.09'/>`) +
      capa(11, `<g class='rama'><path d='M400 6C350 14 316 40 288 34M352 18C344 42 350 62 338 84' stroke='#7d1f45' stroke-width='5' fill='none' stroke-linecap='round'/>${flor(292, 36, 15, '#ffd6e4')}${flor(330, 26, 19, '#ffeaf1')}${flor(340, 84, 17, '#ffc2d7')}${flor(374, 48, 22, '#ffdce8')}${flor(362, 112, 11, '#ffeaf1')}</g>`) +
      capa(18, petalo(180, 0, 8, '#ffd6e4') + petalo(250, 2.6, 7, '#ffeaf1') + petalo(310, 5, 9, '#ffc2d7') + petalo(120, 4, 10, '#ffeaf1') + petalo(356, 1.4, 7.5, '#ffd6e4')),
    osito: capa(5, `<circle cx='316' cy='76' r='62' fill='#ffdf9e' fill-opacity='.28'/><g fill='#fff' fill-opacity='.28'><path d='M110 48q4-15 19-12q9-13 24-3q15 0 14 15z'/><path d='M206 26q3-11 14-9q7-9 18-2q11 0 10 11z'/></g>`) +
      capa(10, `<path d='M170 200Q270 128 420 158V200z' fill='#7a421a' fill-opacity='.55'/>`) +
      capa(15, `<g transform='translate(318 118)'><g class='oso'><path d='M-52 84Q-54 30 0 28Q54 30 52 84z' fill='#dca56b'/><ellipse cy='74' rx='29' ry='30' fill='#fff1dc'/><g class='oreja'><circle cx='-33' cy='-33' r='16' fill='#dca56b'/><circle cx='-33' cy='-33' r='8.5' fill='#ffdcc0'/></g><g class='oreja o2'><circle cx='33' cy='-33' r='16' fill='#dca56b'/><circle cx='33' cy='-33' r='8.5' fill='#ffdcc0'/></g><ellipse rx='47' ry='43' fill='#efc08c'/><ellipse cy='15' rx='21' ry='16' fill='#fff1dc'/><g class='ojos' fill='#43250f'><circle cx='-18' cy='-5' r='4.8'/><circle cx='18' cy='-5' r='4.8'/><circle cx='-16.4' cy='-6.8' r='1.5' fill='#fff'/><circle cx='19.6' cy='-6.8' r='1.5' fill='#fff'/></g><g fill='#f59f87' fill-opacity='.6'><circle cx='-30' cy='9' r='7'/><circle cx='30' cy='9' r='7'/></g><ellipse cy='9' rx='6.5' ry='4.6' fill='#43250f'/><path d='M-8 18q4 6 8 0q4 6 8 0' fill='none' stroke='#43250f' stroke-width='2.4' stroke-linecap='round'/></g><g class='pata'><ellipse cx='-54' cy='30' rx='14' ry='19' fill='#dca56b' transform='rotate(-24 -54 30)'/><circle cx='-56' cy='24' r='6.5' fill='#ffdcc0'/></g></g>`),
    noche: capa(4, estrella(96, 34, 1.6, 0) + estrella(140, 62, 1.3, 1.1) + estrella(178, 24, 2, .5) + estrella(216, 58, 1.4, 1.9) + estrella(248, 22, 1.7, 2.6) + estrella(268, 82, 1.5, .9) + estrella(366, 98, 1.8, 1.6) + estrella(352, 20, 1.4, 2.2) + estrella(60, 66, 1.2, 3)) +
      capa(9, `<g transform='translate(318 62)'><circle r='54' fill='#f2c14e' fill-opacity='.1'/><circle r='42' fill='#f2c14e' fill-opacity='.12'/><g class='luna'><path d='M12-31A32 32 0 1 0 12 31A25 25 0 1 1 12-31z' fill='#ffd873'/><circle cx='-17' cy='-3' r='3.5' fill='#e3ac34' fill-opacity='.6'/><circle cx='-10' cy='15' r='2.5' fill='#e3ac34' fill-opacity='.6'/></g></g><g transform='translate(130 6)'><path class='fugaz' d='M0 0L58 22' stroke='#fff' stroke-width='2.4' stroke-linecap='round'/></g>`) +
      capa(16, `<path d='M150 200Q230 126 300 158T430 128V200z' fill='#2b3a66'/><path d='M200 200Q300 148 430 168V200z' fill='#202c52'/><g fill='#ffd873'><rect x='330' y='172' width='5' height='6' rx='1'/><rect x='341' y='172' width='5' height='6' rx='1'/><rect x='352' y='176' width='5' height='6' rx='1'/></g>`),
    caribe: capa(5, `<g transform='translate(322 58)'><g class='rayos' stroke='#ffd884' stroke-width='5' stroke-linecap='round'>${[0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<path d='M0-40V-49' transform='rotate(${g})'/>`).join('')}</g><circle r='30' fill='#ffc65c'/></g><g fill='none' stroke='#fff' stroke-opacity='.75' stroke-width='2.6' stroke-linecap='round'><path class='ave' d='M206 40q7-8 13 0q6-8 13 0'/><path class='ave a2' d='M172 62q5-6 10 0q5-6 10 0'/></g>`) +
      capa(9, ola(136, '#0c8790', 1, 'ola')) +
      capa(13, `<g transform='translate(268 134)'><g class='barco'><path d='M-24 0H26L17 14H-15z' fill='#e2603f'/><path d='M0-4V-50L25-6z' fill='#fff'/><path d='M-4-6V-40L-20-6z' fill='#ffe3d9'/></g></g>`) +
      capa(18, ola(152, '#0a7480', 1, 'ola l2') + ola(177, '#a5e6e0', 1, 'ola l3')),
    lavanda: capa(5, `<circle cx='300' cy='58' r='46' fill='#fff' fill-opacity='.13'/><path d='M130 200Q250 128 420 150V200z' fill='#402781' fill-opacity='.55'/>`) +
      capa(11, espiga(262, 198, .82, .4) + espiga(302, 200, 1.12, 0) + espiga(340, 198, .95, .9) + espiga(374, 200, 1.2, .3)) +
      capa(18, `<g transform='translate(226 48)'><g class='vuela'><g class='ala'><path d='M0 0C-22-24-32-4-16 5C-28 14-12 24 0 6z' fill='#ffd8f0'/></g><g class='ala der'><path d='M0 0C22-24 32-4 16 5C28 14 12 24 0 6z' fill='#ffc1e6'/></g><path d='M0-5V11' stroke='#33215f' stroke-width='3' stroke-linecap='round'/></g></g>`)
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
  let viva = null, cuadro = 0;

  // Miniatura quieta para elegir tema.
  UAX.miniatura = (id) => { const s = svg('190 0 200 190', DIBUJOS[id]); s.setAttribute('class', 'mini'); return s; };
  // Encabezado: caja con la escena y el contenido encima.
  UAX.escena = (id, caja) => {
    const tema = DIBUJOS[id] ? id : 'ua', s = svg('0 0 390 190', DIBUJOS[tema]); s.setAttribute('class', 'escena');
    caja.prepend(s); caja.classList.add('con-escena'); viva = s;
    caja.addEventListener('click', (e) => {
      if (e.target.closest('button,a,input') || calma.matches) return;
      s.classList.remove('toca'); void s.getBoundingClientRect(); s.classList.add('toca');
      const r = caja.getBoundingClientRect();
      for (let i = 0; i < 10; i++) {
        const c = svg('-10 -10 20 20', CHISPA[tema][i % 3]), g = (i / 10) * 6.28 + Math.random() * .5, d = 46 + Math.random() * 54, k = .7 + Math.random() * .7;
        c.setAttribute('class', 'chispa'); c.style.left = e.clientX - r.left + 'px'; c.style.top = e.clientY - r.top + 'px'; caja.append(c);
        c.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(g) * d}px),calc(-50% + ${Math.sin(g) * d - 14}px)) scale(${k}) rotate(${g * 90}deg)`, opacity: 1, offset: .55 }, { transform: `translate(calc(-50% + ${Math.cos(g) * d * 1.15}px),calc(-50% + ${Math.sin(g) * d + 26}px)) scale(${k * .8}) rotate(${g * 130}deg)`, opacity: 0 }], { duration: 850 + Math.random() * 350, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => c.remove();
      }
    });
    return caja;
  };
  // Profundidad: las capas siguen al mouse o a la inclinación del celular.
  const mover = (x, y) => {
    if (!viva?.isConnected || calma.matches || cuadro) return;
    cuadro = requestAnimationFrame(() => { cuadro = 0; viva.querySelectorAll('[data-capa]').forEach((c) => { const n = +c.dataset.capa; c.style.transform = `translate(${(x * n).toFixed(1)}px,${(y * n * .4).toFixed(1)}px)`; }); });
  };
  const tope = (v) => Math.max(-1, Math.min(1, v));
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', (e) => mover(tope(1 - 2 * e.clientX / innerWidth), tope(1 - 2 * e.clientY / innerHeight)), { passive: true });
  else { let b0 = null; addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; b0 ??= e.beta; b0 += (e.beta - b0) * .02; mover(tope(e.gamma / 28), tope((e.beta - b0) / 28)); }); }
})();
