// MAPA: la Sede Norte en 3D con WebGL, sin librerías y sin internet. Solo dibuja cuando algo cambia.
(() => {
  const { h, icono, plano } = UAX, M = UAX.SEDE_NORTE, { sin, cos, PI, hypot, max, min, abs } = Math;
  const pares = (l) => { const r = []; for (let i = 0; i < l.length; i += 2) r.push([l[i] / 10, l[i + 1] / 10]); return r; };
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  const centro = (p) => { let k = 0, x = 0, y = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; k += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }); return [x / 3 / k, y / 3 / k]; };
  const dentro = ([x, y], q) => { let r = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
  const alBorde = ([x, y], q) => q.reduce((m, a, i) => { const b = q[(i + 1) % q.length], ux = b[0] - a[0], uy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))); return min(m, hypot(a[0] + ux * t - x, a[1] + uy * t - y)); }, 1e9);
  const lejos = (p, q) => (dentro(p, q) ? 0 : alBorde(p, q));
  // Parte un polígono simple en triángulos quitándole orejas.
  const triangulos = (p) => {
    const q = area(p) > 0 ? [...p] : [...p].reverse(), r = [], cruz = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let vueltas = 0; q.length > 3 && vueltas < 5000; vueltas++) {
      const k = q.findIndex((b, i) => { const a = q[(i || q.length) - 1], c = q[(i + 1) % q.length]; return cruz(a, b, c) > 1e-9 && !q.some((x) => x !== a && x !== b && x !== c && cruz(a, b, x) >= 0 && cruz(b, c, x) >= 0 && cruz(c, a, x) >= 0); });
      const i = max(0, k); r.push(q[(i || q.length) - 1], q[i], q[(i + 1) % q.length]); q.splice(i, 1);
    }
    return [...r, ...q];
  };
  const predio = pares(M.predio), edificios = M.edificios.map((e, i) => { const forma = pares(e.forma); return { ...e, forma, alto: e.alto / 10, c: centro(forma), n: i + 1 }; });
  // Lo que se puede buscar: los edificios con nombre y las zonas con nombre, sin repetir.
  const lugares = [...edificios.filter((e) => e.nombre), ...M.zonas.filter((z, i) => z[1] && M.zonas.findIndex((y) => y[1] === z[1]) === i).map(([tipo, nombre, f]) => { const forma = pares(f); return { nombre, tipo, forma, alto: 0, c: centro(forma), n: 0 }; })]
    .sort((a, b) => !!b.letra - !!a.letra || (a.letra ?? '').localeCompare(b.letra ?? '') || !!b.n - !!a.n || a.nombre.localeCompare(b.nombre));
  UAX.aMetros = (lat, lon) => [(lon - M.lon) * 111320 * cos(M.lat * PI / 180), (lat - M.lat) * 110574];

  // «517H» es el salón 17 del piso 5 del Bloque H.
  UAX.leerSalon = (t) => {
    const p = plano(t), m = p.match(/(?:^|[^\d])([1-9])(\d{2})[ -]?([a-i])(?![a-z\d])/) ?? p.match(/(?:^|[^a-z\d])([a-i])[ -]?([1-9])(\d{2})(?!\d)/); if (!m) return null;
    const [piso, num, letra] = /\d/.test(m[1]) ? [m[1], m[2], m[3]] : [m[2], m[3], m[1]];
    return { salon: piso + num + letra.toUpperCase(), piso: +piso, letra: letra.toUpperCase() };
  };
  UAX.buscarLugar = (t) => {
    const q = plano(t).replace(/[^a-z\d ]/g, ' ').trim(), s = UAX.leerSalon(t); if (!q) return [];
    if (s) return lugares.filter((l) => l.letra === s.letra).map((lugar) => ({ lugar, salon: s }));
    const nota = (l) => { const n = plano(l.nombre).replace(/[^a-z\d ]/g, ' '); return l.letra && (q === plano(l.letra) || q === 'bloque ' + plano(l.letra)) ? 0 : n.startsWith(q) ? 1 : n.includes(' ' + q) ? 2 : q.length > 2 && n.includes(q) ? 3 : 9; };
    return lugares.map((lugar) => ({ lugar, v: nota(lugar) })).filter((x) => x.v < 9).sort((a, b) => a.v - b.v);
  };
  const metros = (d) => (d < 20 ? 'menos de 20 m' : d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`);
  // Qué decir de una posición: dentro o fuera de la sede y qué queda más cerca.
  UAX.dondeEstoy = (p, error = 0) => {
    const fuera = lejos(p, predio); if (fuera > max(25, min(error, 100))) return { fuera, texto: 'Estás fuera de la Sede Norte', sub: `Queda a ${metros(fuera)} en línea recta.` };
    const [l, d] = lugares.filter((x) => x.n).map((x) => [x, lejos(p, x.forma)]).reduce((a, b) => (b[1] < a[1] ? b : a));
    return { fuera: 0, lugar: l, texto: error > 60 ? 'Estás en la Sede Norte' : d < max(6, error * .6) ? `Estás junto a: ${l.nombre}` : `Lo más cercano: ${l.nombre}`, sub: error > 60 ? `Todavía no es exacto: puede fallar unos ${Math.round(error)} m.` : `${d < 6 ? '' : `A ${metros(d)}. `}Puede fallar unos ${max(3, Math.round(error))} m.` };
  };

  UAX.CSS += `
.mapa{position:absolute;inset:0;z-index:6;pointer-events:auto;overflow:hidden;font:400 var(--letra)/1.45 var(--fuente);color:var(--texto);background:var(--fondo);animation:mapa .34s var(--sale)}.mapa.va{animation:va .2s ease forwards}@keyframes mapa{from{opacity:0;transform:translateY(24px)}}
.mapa canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline-offset:-3px}
.mapa .rotulos{position:absolute;inset:0;overflow:hidden;pointer-events:none}.rt{position:absolute;left:0;top:0;white-space:nowrap;font-weight:700;font-size:.8em;line-height:1.2;padding:3px 8px;border-radius:99px;background:var(--carta);color:var(--texto);box-shadow:0 1px 4px rgba(10,14,25,.28);transition:opacity .18s;will-change:transform}.rt.l{font-size:1.02em;min-width:1.9em;text-align:center;background:var(--marca);color:var(--sobre)}.rt.fu{opacity:0}.rt.si{background:var(--texto);color:var(--fondo)}
.yo{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;will-change:transform}.yo i{position:absolute;left:-10px;top:-10px;width:20px;height:20px;border-radius:50%;background:var(--punto);border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)}.yo i::after{content:'';position:absolute;inset:-3px;border-radius:50%;border:3px solid var(--punto);animation:late-yo 2.2s ease-out infinite}@keyframes late-yo{from{transform:scale(1);opacity:.7}to{transform:scale(2.7);opacity:0}}.yo.vieja i{background:var(--suave)}.yo.vieja i::after{display:none}
.yo u{position:absolute;left:-26px;top:-44px;width:52px;height:44px;transform-origin:50% 100%;background:linear-gradient(transparent,var(--punto));opacity:.6;clip-path:polygon(0 0,100% 0,50% 100%)}
.mapa:focus{outline:0}.marriba{position:absolute;z-index:1;left:0;right:0;top:0;padding:calc(var(--sa) + 12px) calc(var(--sd) + 14px) 16px calc(var(--si) + 14px);background:linear-gradient(var(--c1),var(--cm));color:var(--ct);display:grid;gap:10px;grid-template-columns:minmax(0,1fr);box-shadow:0 2px 12px rgba(10,14,25,.18)}.marriba .t{display:flex;align-items:center;gap:12px}.marriba .t>div{min-width:0}.marriba h1{font-size:min(calc(1.45em*var(--et)),7vw)}.marriba p{font-size:.86em}
.marriba .busca{color:var(--suave);border-color:transparent}.marriba .busca button{border:0;background:none;padding:0;width:44px;height:44px;margin-right:-12px;display:grid;place-items:center}
.mres{display:grid;grid-auto-rows:max-content;max-height:min(46vh,340px);overflow:auto;color:var(--texto)}.mres small{display:block;color:var(--suave);font-weight:400;font-size:.88em}.mres:empty{display:none}
.mabajo{position:absolute;left:0;right:0;bottom:0;padding:0 calc(var(--sd) + 14px) max(12px,calc(var(--sb) + 6px)) calc(var(--si) + 14px);display:grid;gap:8px;grid-template-columns:minmax(0,1fr);pointer-events:none;max-width:560px;margin:0 auto}.mabajo>.carta{pointer-events:auto;box-shadow:0 4px 16px rgba(10,14,25,.18);padding:14px 16px;display:grid;gap:8px}.mabajo .carta b{font-size:1.08em;line-height:1.3;display:block}.mabajo .carta p{text-wrap:pretty;color:var(--suave);font-size:.92em}.mabajo .linea{display:flex;gap:12px;align-items:flex-start}.mabajo .linea>div{flex:1;min-width:0;overflow-wrap:anywhere}.mabajo .linea .redondo{background:var(--tinte);color:var(--marca);margin:-6px -6px -6px 0}.mabajo .carta.nueva{animation:sube .28s var(--sale)}
.mbot{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;align-items:end}.mbot small{flex:0 1 auto;min-width:0;max-width:12em;overflow-wrap:anywhere;font-size:.7em;line-height:1.25;color:var(--texto);background:color-mix(in srgb,var(--fondo) 78%,transparent);padding:2px 6px;border-radius:6px;margin-right:auto}.mbot button{flex:none;white-space:nowrap;pointer-events:auto;min-width:max(44px,2.6em);height:max(44px,2.6em);border-radius:99px;border:1px solid var(--linea);background:var(--carta);color:var(--marca);display:flex;align-items:center;justify-content:center;gap:8px;padding:0 12px;font-weight:700;box-shadow:0 3px 12px rgba(10,14,25,.2);transition:transform .16s var(--sale),background-color .18s,color .18s}.mbot button:active{transform:scale(.95)}.mbot button[aria-pressed=true]{background:var(--marca);color:var(--sobre)}.mbot .norte{padding:0}.mbot .busco .ico{animation:late 1s ease infinite alternate}
.ancha.mapa .marriba{right:auto;width:380px;border-radius:0 0 var(--radio) 0}.ancha.mapa .mabajo{left:auto;margin:0;width:400px}
@media (max-height:480px){.marriba p{display:none}.marriba{grid-template-columns:auto minmax(0,1fr);align-items:center}.mres{grid-column:1/-1}}
@media (prefers-reduced-motion:reduce){.mapa,.mabajo .carta.nueva{animation:aparece .2s ease}.yo i::after{animation:none;opacity:.35;transform:scale(1.5)}.mbot .busco .ico{animation:none}}`;

  const VS = 'attribute vec3 p;attribute vec4 c;attribute float k;uniform mat4 m;uniform vec4 e;uniform float crece;varying vec4 vc;varying float vk;varying float vz;void main(){vec3 q=vec3(p.xy*e.z+e.xy,p.z*crece);vc=c;vk=k;vz=p.z;gl_Position=m*vec4(q,1.);}';
  const FS = 'precision highp float;varying vec4 vc;varying float vk;varying float vz;uniform vec4 acento;uniform float sel;uniform float det;uniform float alfa;void main(){vec3 x=vc.rgb;if(sel>.5&&abs(vc.a*255.-sel)<.5)x=mix(x,acento.rgb*(.55+.45*vk),acento.a);if(vk<.95&&vz>.01){float f=fract(vz/3.6);x*=1.-det*smoothstep(.34,.42,f)*(1.-smoothstep(.78,.86,f));}gl_FragColor=vec4(x*alfa,alfa);}';
  const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), mezcla = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const FOV = 1 / Math.tan(17 * PI / 180), suave = (t) => 1 - (1 - t) ** 3;

  UAX.mapa = ({ a, ancha, cerrar }) => {
    const calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const lienzo = h('canvas', { tabIndex: 0, role: 'img', 'aria-label': 'Mapa en 3D de la Sede Norte. Usa el buscador para ubicar un bloque.' }), rotulos = h('div', { class: 'rotulos', 'aria-hidden': 'true' });
    const caja = h('input', { type: 'search', placeholder: 'Bloque o salón, como 517H', 'aria-label': 'Buscar un bloque o salón de la Sede Norte', enterKeyHint: 'search', autocomplete: 'off' }), res = h('div', { class: 'mres lista' });
    const limpiar = h('button', { type: 'button', 'aria-label': 'Borrar búsqueda', hidden: true, onclick: () => { caja.value = ''; buscar(); caja.focus(); } }, icono('quitar'));
    const arriba = h('div', { class: 'marriba' }, h('div', { class: 't' }, h('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver', onclick: () => cerrar() }, icono('atras')), h('div', {}, h('h1', {}, 'Sede Norte'), h('p', {}, 'Mapa de la Universidad del Atlántico'))), h('label', { class: 'busca' }, icono('buscar'), caja, limpiar), res);
    const aguja = icono('norte'), bNorte = h('button', { type: 'button', class: 'norte', 'aria-label': 'Poner el norte arriba', onclick: () => volar({ giro: 0 }) }, aguja), bYo = UAX.enApp && h('button', { type: 'button', 'aria-label': 'Mi ubicación', 'aria-pressed': 'false', onclick: () => ubicar() }, icono('punto'), UAX.Salones ? '' : 'Mi ubicación');
    const bSal = UAX.Salones && h('button', { type: 'button', 'aria-label': 'Salones libres', 'aria-pressed': 'false', onclick: () => verSalones(!modo) }, icono('edificio'), 'Salones');
    const ficha = h('div', { class: 'carta', role: 'status' }), abajo = h('div', { class: 'mabajo' }, h('div', { class: 'mbot' }, h('small', {}, '© colaboradores de OpenStreetMap'), bNorte, bYo, bSal), ficha);
    const yo = h('div', { class: 'yo', hidden: true }, h('u', { hidden: true }), h('i')), el = h('div', { class: 'mapa' + (ancha ? ' ancha' : ''), role: 'dialog', tabIndex: -1, 'aria-modal': 'true', 'aria-label': 'Mapa de la Sede Norte' }, lienzo, rotulos, yo, arriba, abajo);
    const marcas = lugares.filter((l) => l.n).map((l) => { const r = h('span', { class: 'rt' + (l.letra ? ' l' : '') }, l.corto); rotulos.append(r); return { l, r }; });

    // ---------- Cámara ----------
    const cam = { x: 0, y: 0, d: 900, giro: 0, alza: .95 }; let W = 1, H = 1, off = 0, meta = 0, base, vivo = true, sucio = false, vuelo = null, impulso = null, crece = calma ? 1 : 0, brillo = 0;
    const ejes = () => { const s = sin(cam.giro), c = cos(cam.giro), S = sin(cam.alza), C = cos(cam.alza); return base = { r: [c, -s, 0], v: [s * C, c * C, -S], u: [s * S, c * S, C] }; };
    const pantalla = (x, y, z) => { const { r, v, u } = base, a1 = x - cam.x, b = y - cam.y, w = a1 * v[0] + b * v[1] + z * v[2] + cam.d; return [(1 + FOV * (a1 * r[0] + b * r[1]) * H / W / w) * W / 2, (1 - FOV * (a1 * u[0] + b * u[1] + z * u[2]) / w - off) * H / 2, w]; };
    const suelo = (px, py, z = 0) => { const { r, v, u } = base, nx = (px / W * 2 - 1) * W / H / FOV, ny = (1 - py / H * 2 - off) / FOV, d = [0, 1, 2].map((i) => v[i] + r[i] * nx + u[i] * ny), t = (z + v[2] * cam.d) / min(d[2], -.05); return [cam.x - v[0] * cam.d + d[0] * t, cam.y - v[1] * cam.d + d[1] * t]; };
    const limites = () => { cam.d = max(70, min(2600, cam.d)); cam.alza = max(.45, min(1.55, cam.alza)); cam.x = max(-420, min(420, cam.x)); cam.y = max(-420, min(420, cam.y)); cam.giro = ((cam.giro + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; };
    const pedir = () => { if (!sucio && vivo) { sucio = true; requestAnimationFrame(cuadro); } };
    const volar = (x, ms = 650) => { impulso = null; const de = { ...cam }, a1 = { ...cam, ...x }; let g = a1.giro - de.giro; g -= Math.round(g / (2 * PI)) * 2 * PI; if (calma || !ms) { Object.assign(cam, a1); limites(); vuelo = null; } else vuelo = { t0: performance.now(), ms, de, a: a1, g }; pedir(); };
    // Toda la sede entre la cabecera y la ficha.
    const cabe = () => {
      const de = { ...cam }, m = 14, y0 = ancha ? m : arriba.offsetHeight + m, y1 = H - (ancha ? m : abajo.offsetHeight + m), x0 = ancha ? 390 : m; let r = de;
      const todo = edificios.flatMap((e) => e.forma), xs = todo.map((p) => p[0]), ys = todo.map((p) => p[1]); Object.assign(cam, { x: (min(...xs) + max(...xs)) / 2, y: (min(...ys) + max(...ys)) / 2, giro: ancha ? 0 : .42, alza: .95 }); ejes();
      for (let d = 300; d < 2600; d += 30) { cam.d = d; const q = todo.map((p) => pantalla(...p, 0)); if (max(...q.map((p) => p[0])) - min(...q.map((p) => p[0])) < W - x0 - m && max(...q.map((p) => p[1])) - min(...q.map((p) => p[1])) < y1 - y0) break; }
      for (let i = 0; i < 4; i++) { const q = todo.map((p) => pantalla(...p, 0)), dx = (min(...q.map((p) => p[0])) + max(...q.map((p) => p[0]))) / 2 - (x0 + W - m) / 2, dy = (min(...q.map((p) => p[1])) + max(...q.map((p) => p[1]))) / 2 - (y0 + y1) / 2, o = suelo(W / 2, (y0 + y1) / 2), s = suelo(W / 2 + dx, (y0 + y1) / 2 + dy); cam.x += s[0] - o[0]; cam.y += s[1] - o[1]; }
      r = { ...cam }; Object.assign(cam, de); ejes(); return r;
    };

    // ---------- Dibujo ----------
    let gl, prog, u = {}, capas = {}, tono = {};
    const pintura = () => {
      const c = UAX.colores(a), x = Object.fromEntries(['fondo', 'carta', 'texto', 'linea', 'marca', 'tinte', 'acento'].map((k) => [k, rgb(c[k])])), o = c.oscuro, verde = rgb('#58a45f'), azul = rgb('#3c9fd2');
      tono = { cielo: x.fondo, predio: mezcla(x.fondo, x.tinte, .75), pasto: mezcla(x.tinte, verde, o ? .26 : .3), arboles: mezcla(x.tinte, verde, o ? .4 : .5), plaza: mezcla(x.tinte, x.carta, o ? .2 : .65), agua: mezcla(x.tinte, azul, o ? .5 : .6), parqueo: mezcla(x.tinte, x.texto, .14), cancha: mezcla(x.tinte, x.acento, o ? .28 : .34), pie: o ? mezcla(x.tinte, x.texto, .2) : x.carta, carro: mezcla(x.tinte, x.texto, .2), camellon: mezcla(x.acento, o ? x.tinte : x.carta, .45), bloque: o ? mezcla(x.tinte, x.marca, .5) : mezcla(x.carta, x.marca, .3), otro: o ? mezcla(x.tinte, x.texto, .3) : mezcla(x.carta, x.texto, .14), acento: x.acento, punto: rgb(o ? '#5aa2ff' : '#1a73e8') };
      el.style.setProperty('--punto', o ? '#5aa2ff' : '#1a73e8');
    };
    const geometria = () => {
      const piso = [], sombra = [], cuerpo = [], raya = [], pon = (l, p, z, c, n = 0, k = 1) => l.push([p[0], p[1], z, c, n, k]), cara = (l, p, z, c, n) => triangulos(p).forEach((q) => pon(l, q, z, c, n)), cuadro4 = (l, q, c, n, k) => [0, 1, 2, 0, 2, 3].forEach((i) => pon(l, q[i], q[i][2] ?? 0, c, n, k));
      cara(piso, predio, 0, tono.predio); for (const [t, , f] of M.zonas) cara(piso, pares(f), 0, tono[t]);
      for (const tipo of ['carro', 'pie', 'camellon']) for (const [t, f] of M.vias) if (t === tipo) { const q = pares(f), w = { carro: 2.7, pie: 1.4, camellon: 3.4 }[t]; q.slice(1).forEach((b, i) => { const p = q[i], L = hypot(b[0] - p[0], b[1] - p[1]); if (L < .3) return; const ux = (b[0] - p[0]) / L * w, uy = (b[1] - p[1]) / L * w, s = .4; cuadro4(piso, [[p[0] - ux * s - uy, p[1] - uy * s + ux], [p[0] - ux * s + uy, p[1] - uy * s - ux], [b[0] + ux * s + uy, b[1] + uy * s - ux], [b[0] + ux * s - uy, b[1] + uy * s + ux]], tono[t]); }); }
      for (const e of edificios) {
        const f = area(e.forma) > 0 ? e.forma : [...e.forma].reverse(), z = e.alto, c = e.letra || e.corto === 'CELTI' ? tono.bloque : tono.otro, sx = z * .5, sy = -z * .32;
        cara(cuerpo, f, z, mezcla(c, [1, 1, 1], .12), e.n); cara(sombra, f.map((p) => [p[0] + sx, p[1] + sy]), 0, [0, 0, 0]);
        f.forEach((p, i) => {
          const b = f[(i + 1) % f.length], L = hypot(b[0] - p[0], b[1] - p[1]) || 1, luz = .7 + .16 * ((b[1] - p[1]) / L * -.6 + (p[0] - b[0]) / L * -.8 + 1), osc = mezcla(c, [0, 0, 0], .08), t = osc.map((v) => v * min(.97, luz));
          cuadro4(cuerpo, [[...p, 0], [...b, 0], [...b, z], [...p, z]], t, e.n, min(.9, luz)); cuadro4(sombra, [p, b, [b[0] + sx, b[1] + sy], [p[0] + sx, p[1] + sy]], [0, 0, 0]);
          const r = mezcla(c, [0, 0, 0], .34), y = f[(i || f.length) - 1], giro = abs((p[0] - y[0]) * (b[1] - p[1]) - (p[1] - y[1]) * (b[0] - p[0])) / L / (hypot(p[0] - y[0], p[1] - y[1]) || 1);
          pon(raya, p, z + .06, r); pon(raya, b, z + .06, r); if (giro > .35) { pon(raya, p, 0, r); pon(raya, p, z, r); }
        });
      }
      const disco = []; for (let i = 0; i < 48; i++) { pon(disco, [0, 0], 0, tono.punto); for (const k of [i, i + 1]) pon(disco, [cos(k * PI / 24), sin(k * PI / 24)], 0, tono.punto); }
      for (const [n, l] of Object.entries({ piso, sombra, cuerpo, raya, disco })) {
        const d = new ArrayBuffer(l.length * 20), F = new Float32Array(d), B = new Uint8Array(d); l.forEach(([x, y, z, c, id, k], i) => { F.set([x, y, z], i * 5); B.set([...c.map((v) => Math.round(v * 255)), id], i * 20 + 12); F[i * 5 + 4] = k; });
        capas[n] ??= { b: gl.createBuffer() }; capas[n].n = l.length; gl.bindBuffer(gl.ARRAY_BUFFER, capas[n].b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      }
    };
    const preparar = () => {
      gl = lienzo.getContext('webgl', { antialias: true, stencil: true, alpha: false }); if (!gl) return false;
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); ['p', 'c', 'k'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog); for (const n of ['m', 'e', 'crece', 'acento', 'sel', 'det', 'alfa']) u[n] = gl.getUniformLocation(prog, n);
      [0, 1, 2].forEach((i) => gl.enableVertexAttribArray(i)); capas = {}; geometria(); return true;
    };
    const capa = (n, modo = gl.TRIANGLES) => { gl.bindBuffer(gl.ARRAY_BUFFER, capas[n].b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.drawArrays(modo, 0, capas[n].n); };
    let elegido = null, salon = null, pos = null, siguiendo = false, estado = 'no', rumbo = null, t0 = 0;
    function cuadro(t) {
      sucio = false; if (!vivo) return; let sigue = false; const dt = min(50, t - t0 || 16); t0 = t;
      if (vuelo) { const k = suave(max(0, min(1, (t - vuelo.t0) / vuelo.ms))), { de, a: z, g } = vuelo; for (const n of ['x', 'y', 'alza']) cam[n] = de[n] + (z[n] - de[n]) * k; cam.d = de.d * (z.d / de.d) ** k; cam.giro = de.giro + g * k; if (t - vuelo.t0 >= vuelo.ms) vuelo = null; else sigue = true; }
      if (impulso) { cam.x += impulso[0] * dt; cam.y += impulso[1] * dt; const f = .994 ** dt; impulso[0] *= f; impulso[1] *= f; if (hypot(...impulso) < cam.d * 2e-5) impulso = null; else sigue = true; }
      if (crece < 1) { crece = min(1, crece + dt / 700); sigue = true; }
      const br = elegido?.n ? 1 : 0; if (brillo !== br) { brillo = calma ? br : br ? min(1, brillo + dt / 220) : 0; if (brillo !== br) sigue = true; }
      if (pos && (pos.x !== pos.ax || pos.y !== pos.ay || pos.e !== pos.ae)) { const f = calma ? 1 : 1 - .99 ** dt; for (const [k, v] of [['x', 'ax'], ['y', 'ay'], ['e', 'ae']]) { pos[k] += (pos[v] - pos[k]) * f; if (abs(pos[v] - pos[k]) < .05) pos[k] = pos[v]; } if (siguiendo && !vuelo) { cam.x = pos.x; cam.y = pos.y; } sigue = true; }
      if (abs(meta - off) > .002) { off = calma ? meta : off + (meta - off) * (1 - .99 ** dt); sigue = true; }
      limites(); ejes();
      if (gl && !gl.isContextLost()) {
        const { r, v, u: U } = base, F = FOV, as = H / W, n = max(5, cam.d * .15), f = cam.d * 4 + 1500, A = (f + n) / (f - n), B = -2 * f * n / (f - n), T = [cam.x, cam.y, 0], punto = (q) => -(q[0] * T[0] + q[1] * T[1]), rx = punto(r), uy = punto(U), vz = punto(v) + cam.d, m = [];
        for (let i = 0; i < 3; i++) m.push(F * as * r[i], F * U[i] + off * v[i], A * v[i], v[i]); m.push(F * as * rx, F * uy + off * vz, A * vz + B, vz);
        gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clearColor(...tono.cielo, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        gl.uniformMatrix4fv(u.m, false, m); gl.uniform4f(u.e, 0, 0, 1, 0); gl.uniform1f(u.crece, suave(crece)); gl.uniform4f(u.acento, ...tono.acento, brillo); gl.uniform1f(u.sel, elegido?.n ?? 0); gl.uniform1f(u.det, .2 * max(0, min(1, (700 - cam.d) / 300))); gl.uniform1f(u.alfa, 1);
        gl.disable(gl.DEPTH_TEST); capa('piso');
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.uniform1f(u.alfa, .15 * crece); capa('sombra'); gl.disable(gl.STENCIL_TEST);
        gl.disable(gl.BLEND); gl.uniform1f(u.alfa, 1); gl.enable(gl.DEPTH_TEST); capa('cuerpo'); capa('raya', gl.LINES);
        if (pos) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.uniform1f(u.alfa, .2); gl.uniform4f(u.e, pos.x, pos.y, pos.e, 0); capa('disco'); gl.disable(gl.BLEND); }
      }
      acomodar(); if (sigue) pedir();
    }
    // Los nombres no se pisan: mandan el elegido y las letras de los bloques.
    let medidas = false;
    const acomodar = () => {
      if (!medidas) { marcas.forEach((m) => { m.w = m.r.offsetWidth; m.h = m.r.offsetHeight; }); medidas = marcas.some((m) => m.w); }
      const usados = [], y0 = ancha ? 0 : arriba.offsetHeight - res.offsetHeight;
      for (const m of [...marcas].sort((p, q) => (q.l === elegido) - (p.l === elegido))) {
        const [x, y, w] = pantalla(...m.l.c, m.l.alto * suave(crece)), q = [x - m.w / 2, y - m.h - 2], si = w > 0 && y > y0 && y < H + 20 && x > -20 && x < W + 20 && (m.l.letra || m.l === elegido || cam.d < 620) && !usados.some((k) => q[0] < k[0] + k[2] + 3 && q[0] + m.w + 3 > k[0] && q[1] < k[1] + k[3] + 2 && q[1] + m.h + 2 > k[1]);
        m.caja = si ? [...q, m.w, m.h] : null; if (si) usados.push(m.caja); m.r.classList.toggle('fu', !si); m.r.classList.toggle('si', m.l === elegido); m.r.style.transform = `translate3d(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px,0)`;
      }
      aguja.style.transform = `rotate(${-cam.giro}rad)`;
      if (pos) { const [x, y, w] = pantalla(pos.x, pos.y, 0); yo.hidden = w <= 0; yo.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; const g = yo.firstChild; g.hidden = rumbo == null; if (rumbo != null) g.style.transform = `scaleY(${max(.45, sin(cam.alza)).toFixed(2)}) rotate(${(rumbo * PI / 180 - cam.giro).toFixed(3)}rad)`; }
    };

    // ---------- Elegir y buscar ----------
    const elegir = (l, s = null, ir = true) => {
      elegido = l; salon = s; cual = modo && s && sal.lista?.salones.has(s.salon) ? s.salon : null; piso = cual?.[0]; abre = ''; brillo = 0; if (l && ir) { siguiendo = false; volar({ x: l.c[0], y: l.c[1], d: min(cam.d, 330) }); } fichar(true); pedir();
    };
    const buscar = () => {
      const t = caja.value, l = UAX.buscarLugar(t); limpiar.hidden = !t; const s = !l.length && UAX.leerSalon(t);
      res.replaceChildren(...(!t.trim() ? [] : l.length ? l.slice(0, 7).map(({ lugar, salon: x }) => h('button', { class: 'ren', type: 'button', onclick: () => { caja.value = ''; buscar(); caja.blur(); elegir(lugar, x); } }, icono(lugar.n ? 'edificio' : 'punto'), h('span', {}, x ? `Salón ${x.salon}` : lugar.nombre, x && h('small', {}, `${lugar.nombre}, piso ${x.piso}`)))) : [h('p', { class: 'ren', role: 'status' }, s ? `No hay Bloque ${s.letra} en el mapa.` : 'No encontramos ese lugar en la Sede Norte.')]));
    };
    caja.addEventListener('input', buscar); caja.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); res.querySelector('button')?.click(); } });

    // ---------- Ficha de abajo ----------
    const ESTADOS = { buscando: ['Buscando tu ubicación', 'Usa el GPS del celular, no internet. Sin datos puede tardar unos minutos; ayuda salir a un lugar abierto.'], permiso: ['Falta el permiso de ubicación', 'Sin él no podemos mostrar tu punto. El resto del mapa funciona igual.', 'Abrir permisos'], apagada: ['La ubicación del celular está apagada', 'Enciéndela y vuelve a tocar «Mi ubicación».', 'Encender'], sin3d: ['Este celular no puede dibujar el mapa en 3D', 'Puedes buscar un salón para saber su bloque y su piso.'], nohay: ['Este celular no tiene GPS', 'El resto del mapa funciona igual.'] };
    let fichaAntes = '';
    const fichar = (nueva) => {
      if (modo) return fichaSalones(nueva);
      let t, sub, bot, x = false; const aqui = pos && UAX.dondeEstoy([pos.ax, pos.ay], pos.ae), vieja = pos && Date.now() - pos.hora > 30e3;
      if (elegido) {
        x = true; const d = pos && !aqui.fuera && lejos([pos.ax, pos.ay], elegido.forma), p = elegido.pisos; t = salon ? `Salón ${salon.salon}` : elegido.nombre;
        sub = [salon ? (p && salon.piso > p ? `Sería el piso ${salon.piso} de ${elegido.nombre}, pero en el mapa tiene ${p}. Revisa el número.` : `${elegido.nombre}, piso ${salon.piso}.`) : p ? `${p} ${p === 1 ? 'piso' : 'pisos'}${elegido.aprox ? ' aprox.' : '.'}` : '', d !== null && d !== false && (d < 6 ? 'Estás al lado.' : `Está a ${metros(d)} de ti en línea recta.`)].filter(Boolean).join(' ');
      } else if (ESTADOS[estado]) [t, sub, bot] = ESTADOS[estado];
      else if (pos) { t = aqui.texto; sub = vieja ? `Es tu última ubicación, de hace ${max(1, Math.round((Date.now() - pos.hora) / 60e3))} min. Buscando de nuevo.` : aqui.sub; }
      else { t = 'Toca un bloque para ver su nombre'; sub = 'Mueve con un dedo. Con dos acercas, giras e inclinas.'; }
      yo.classList.toggle('vieja', !!vieja); if (bYo) { bYo.setAttribute('aria-pressed', String(siguiendo)); bYo.classList.toggle('busco', estado === 'buscando'); }
      const clave = [t, sub, bot, x].join('|'); if (clave === fichaAntes) return; const otra = fichaAntes.split('|')[0] !== t; fichaAntes = clave;
      ficha.replaceChildren(h('div', { class: 'linea' }, h('div', {}, h('b', {}, t), sub && h('p', {}, sub)), x && h('button', { class: 'redondo', type: 'button', 'aria-label': 'Quitar selección', onclick: () => elegir(null) }, icono('quitar'))), bot && h('button', { class: 'btn', type: 'button', onclick: () => UAX.nativo({ ajustesUbicacion: estado }) }, bot) || '');
      if (nueva && otra) { ficha.classList.remove('nueva'); void ficha.offsetWidth; ficha.classList.add('nueva'); }
    };

    // ---------- Salones libres (solo en los APK de prueba) ----------
    const S = UAX.Salones, DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    let modo = false, fijo = null, cual = null, piso, abre = '', verFicha = '';
    const sal = S?.crear(() => { if (vivo && modo) { contarBloques(); fichar(true); } });
    const cuando = () => fijo ?? S.ahora();
    const contarBloques = () => {
      const l = modo && sal.acepto && sal.lista; for (const { l: x, r } of marcas) {
        if (!x.letra) continue; const c = l && S.contar(l, cuando(), sal.vieja, x.letra), hay = c && c.libre + c.ocupado > 0; r.className = 'rt l' + (r.classList.contains('fu') ? ' fu' : '') + (c ? hay ? c.libre ? '' : ' cero' : ' nose' : '');
        r.replaceChildren(x.corto, ...(c ? [h('i', {}, hay ? String(c.libre) : '?')] : []));
      } medidas = false; pedir();
    };
    function verSalones(si) {
      modo = si; cual = null; piso = undefined; abre = ''; verFicha = fichaAntes = ''; bSal.setAttribute('aria-pressed', String(si)); if (si) { siguiendo = false; sal.sincronizar(); }
      elegido = null; brillo = 0; ficha.classList.toggle('salones', si); contarBloques(); fichar(true); meta = desvio(); volar(cabe());
    }
    const detalle = (s) => textoSalon(s).replace('..', '.');
    const textoSalon = (s) => {
      const e = S.estado(sal.lista, s, cuando(), sal.vieja), c = e.clase && `${UAX.titulo(e.clase.materia)}, grupo ${e.clase.grupo}`;
      return `${s}: ` + (e.que === 'libre' ? `libre hasta las ${UAX.hora(e.hasta)}, sin clase programada.` : e.que === 'ocupado' ? `ocupado hasta las ${UAX.hora(e.clase.fin)}. ${c}.` : { uno: `no se sabe. Un solo celular vio ${c}.`, vieja: 'no se sabe. La lista tiene más de 14 días.', cerrado: 'no se sabe. A esta hora no hay clases en la lista.', faltan: 'no se sabe. Faltan programas por leer.' }[e.porque]);
    };
    const FASES = { leyendo: 'Leyendo el horario inventado', enviando: 'Enviando el horario inventado', bajando: 'Bajando la lista de salones' };
    function fichaSalones(nueva) {
      const boton = (t, f, cl = '') => h('button', { class: 'btn ' + cl, type: 'button', disabled: !!sal.fase, onclick: f }, t), titulo = (t, sub, ...mas) => h('div', { class: 'linea' }, h('div', {}, h('b', {}, t), sub && h('p', {}, sub)), ...mas), cerrar1 = () => h('button', { class: 'redondo', type: 'button', 'aria-label': 'Quitar selección', onclick: () => elegir(null) }, icono('quitar'));
      let hijos; const c = cuando(), l = sal.lista, clave = [sal.acepto, !!l, sal.fase, sal.error, sal.cuando, elegido?.nombre, cual, piso, abre, c.dia, c.min, !!fijo].join('|'); if (clave === verFicha) return;
      if (!sal.acepto) hijos = [titulo('Para ver los salones, compartes horarios', 'Esta es una prueba: tu app envía un horario inventado. No envía tu nombre, tus notas ni tu horario real.'), h('div', { class: 'sbot' }, boton('Compartir y ver', () => sal.aceptar(), 'p'), boton('Ahora no', () => verSalones(false)))];
      else if (!l) hijos = [titulo(sal.fase ? FASES[sal.fase] : 'Todavía no hay lista de salones', sal.fase ? 'Tarda unos segundos.' : sal.error), !sal.fase && h('div', { class: 'sbot' }, boton('Reintentar', () => sal.sincronizar(true), 'p'))];
      else {
        const letra = elegido?.letra, n = S.contar(l, c, sal.vieja, letra), hay = n.libre + n.nose + n.ocupado, plural = (k, a, b) => `${k} ${k === 1 ? a : b}`, que = (s) => S.estado(l, s, c, sal.vieja).que;
        const abrir = (x) => () => { abre = abre === x ? '' : x; fichar(); }, poner = (x) => { fijo = x; contarBloques(); fichar(); }, elige = (et, ops, v, f) => { const s = h('select', { class: 'ent', 'aria-label': et, onchange: (e) => f(+e.target.value) }, ops.map(([k, t]) => h('option', { value: k }, t))); s.value = v; return s; };
        const horas = Array.from({ length: 30 }, (_, i) => 390 + i * 30), cerca = horas.reduce((a1, b) => (b <= c.min ? b : a1), 390), momento = fijo ? `${DIAS[c.dia - 1].slice(0, 3)} ${UAX.hora(c.min)}` : 'Ahora';
        const chip = h('button', { class: 'schip', type: 'button', 'aria-label': `${momento}. Cambiar día y hora`, 'aria-expanded': String(abre === 'hora'), onclick: abrir('hora') }, momento, h('i', { 'aria-hidden': 'true' }));
        const reloj = abre === 'hora' && h('div', { class: 'scuando' }, elige('Día', DIAS.map((t, i) => [i + 1, t]), c.dia, (dia) => poner({ dia, min: cerca })), elige('Hora', horas.map((m) => [m, UAX.hora(m)]), cerca, (min1) => poner({ dia: c.dia, min: min1 })), fijo && h('button', { class: 'btn', type: 'button', onclick: () => { abre = ''; poner(null); } }, 'Volver a ahora'));
        if (elegido) {
          const pisos = letra && hay ? S.pisos(l, letra).reverse() : [], antes = piso; if (pisos.length && !pisos.some(([p]) => p === piso)) piso = (pisos.find(([, ss]) => ss.some((s) => que(s) === 'libre')) ?? pisos[0])[0];
          hijos = [titulo(elegido.nombre, !letra ? 'No tiene salones en la lista.' : hay ? plural(n.libre, 'libre', 'libres') : 'Todavía no hay salones de este bloque en la lista.', pisos.length > 0 && chip, cerrar1()), pisos.length > 0 && reloj];
          if (pisos.length) hijos.push(
            h('div', { class: 'spisos', role: 'group', 'aria-label': 'Piso' }, pisos.map(([p, ss]) => { const k = ss.filter((s) => que(s) === 'libre').length; return h('button', { type: 'button', class: k ? 'hay' : '', 'aria-pressed': String(p === piso), 'aria-label': `Piso ${p}, ${plural(k, 'libre', 'libres')}`, onclick: () => { piso = p; cual = null; fichar(); } }, `Piso ${p}`); })),
            h('div', { class: 'sfila' + (antes && antes !== pisoVisto ? ' cambia' : '') }, pisos.find(([p]) => p === piso)[1].map((s) => { const e = que(s); return h('button', { type: 'button', class: 'sal ' + (e === 'libre' ? 'vacio' : e), 'aria-pressed': String(cual === s), 'aria-label': `${s}, ${{ libre: 'libre', ocupado: 'ocupado', nose: 'no se sabe' }[e]}`, onclick: () => { cual = cual === s ? null : s; fichar(); } }, h('b', {}, s.slice(0, 3)), h('small', {}, { libre: 'Libre', ocupado: 'Ocupado', nose: '?' }[e])); })),
            h('p', { class: 'sdet' }, cual ? detalle(cual) : 'Toca un salón para ver más.')); pisoVisto = piso;
        } else {
          const u = sal.ultimo, abierto = S.abierto(c);
          hijos = [titulo(abierto ? plural(n.libre, 'salón libre', 'salones libres') : 'No hay clases a esta hora', abierto ? 'Toca un bloque.' : 'Elige otro día u otra hora.', chip), reloj, (sal.fase || sal.error) && h('p', {}, sal.fase ? `${FASES[sal.fase]}…` : sal.error),
            h('div', { class: 'sley' }, h('span', {}, h('i', { class: 'vacio' }), 'Libres'), h('span', {}, h('i', { class: 'nose' }, '?'), 'No se sabe'), h('button', { type: 'button', 'aria-expanded': String(abre === 'mas'), onclick: abrir('mas') }, 'Opciones')),
            abre === 'mas' && h('div', { class: 'spru' }, h('p', {}, u ? `Datos inventados. Tu celular envió ${u.clases.length} clases${u.nuevas ? ` y con eso ${plural(u.nuevas, 'pasó', 'pasaron')} de «?» a ocupado` : '; ya estaban confirmadas'}.` : 'Datos inventados.'),
              h('div', { class: 'sbot' }, u && boton('Ver mi envío', () => { const k = u.clases[vista++ % u.clases.length]; fijo = { dia: k.dia, min: k.ini }; contarBloques(); elegir(lugares.find((x) => x.letra === k.salon.at(-1)), null); cual = k.salon; piso = cual[0]; fichar(); }), boton('Enviar otra vez', () => sal.sincronizar(true)), boton('Dejar de compartir', () => { sal.dejar(); verSalones(false); })))];
        }
      }
      verFicha = [sal.acepto, !!l, sal.fase, sal.error, sal.cuando, elegido?.nombre, cual, piso, abre, c.dia, c.min, !!fijo].join('|');
      const y = ficha.scrollTop; ficha.replaceChildren(...hijos.filter(Boolean)); ficha.scrollTop = nueva ? 0 : y;
      if (nueva) { ficha.classList.remove('nueva'); void ficha.offsetWidth; ficha.classList.add('nueva'); }
      if (H > 1) { meta = desvio(); pedir(); }
    }
    let vista = 0, pisoVisto;

    // ---------- Mi ubicación (solo en la app) ----------
    const ubicar = () => {
      if (modo) verSalones(false); if (pos && estado === 'si') { siguiendo = true; elegido = null; irAYo(); fichar(true); return; }
      estado = 'buscando'; siguiendo = true; elegido = null; UAX.nativo({ ubicar: 1 }); fichar(true); pedir();
    };
    const irAYo = () => { if (lejos([pos.ax, pos.ay], predio) > 250) { siguiendo = false; volar(cabe()); } else volar({ x: pos.ax, y: pos.ay, d: min(cam.d, 300) }); };
    const oir = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.rumbo != null) { rumbo = m.rumbo; pedir(); return; }
      if (m.ubicacion) {
        const { lat, lon, error, hace = 0 } = m.ubicacion, [x, y] = UAX.aMetros(lat, lon), primera = !pos; if (![x, y, error].every(Number.isFinite)) return;
        pos = { ...(primera ? { x, y, e: error } : pos), ax: x, ay: y, ae: error, hora: Date.now() - hace }; estado = 'si'; if (primera && siguiendo) irAYo(); fichar(primera); pedir();
      } else if (m.ubicacionEstado) { estado = m.ubicacionEstado; if (estado !== 'buscando') siguiendo = false; else if (pos) estado = 'si'; fichar(true); }
    };
    const volvio = () => { if (!document.hidden && !/^(no|nohay)$/.test(estado)) UAX.nativo({ ubicar: 1, sinPreguntar: 1 }); pedir(); };
    if (bYo) { globalThis.UAXNativo?.addEventListener?.('message', oir); document.addEventListener('visibilitychange', volvio); }
    const reloj = setInterval(() => { if (document.hidden) return; if (modo && !fijo && sal.lista) contarBloques(); if (pos || modo) fichar(); }, 10e3);

    // ---------- Dedos, ratón y teclado ----------
    const dedos = new Map(); let gesto = null, toque = null;
    const soltarSeguir = () => { if (siguiendo) { siguiendo = false; fichar(); } };
    const par = () => { const [p, q] = [...dedos.values()]; return { d: hypot(q.x - p.x, q.y - p.y), g: Math.atan2(q.y - p.y, q.x - p.x), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; };
    const alrededor = (x, y, f) => { ejes(); const p = suelo(x, y); f(); limites(); ejes(); const q = suelo(x, y); cam.x += p[0] - q[0]; cam.y += p[1] - q[1]; pedir(); };
    lienzo.addEventListener('pointerdown', (e) => { lienzo.setPointerCapture(e.pointerId); caja.blur(); vuelo = impulso = null; dedos.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); toque = dedos.size === 1 ? { x: e.offsetX, y: e.offsetY, t: e.timeStamp } : null; gesto = dedos.size === 2 ? { ...par(), modo: '' } : { ult: [], girar: e.button === 2 || e.ctrlKey }; });
    lienzo.addEventListener('pointermove', (e) => {
      const p = dedos.get(e.pointerId); if (!p) return; const x = e.offsetX, y = e.offsetY;
      if (toque && hypot(x - toque.x, y - toque.y) > 8) toque = null;
      if (dedos.size === 1 && !toque) {
        if (gesto.girar) { cam.giro -= (x - p.x) * .006; cam.alza += (y - p.y) * .005; pedir(); }
        else { soltarSeguir(); ejes(); const s = suelo(p.x, p.y), q = suelo(x, y), dx = s[0] - q[0], dy = s[1] - q[1]; cam.x += dx; cam.y += dy; gesto.ult.push([dx, dy, e.timeStamp]); if (gesto.ult.length > 6) gesto.ult.shift(); pedir(); }
      }
      if (dedos.size === 1 && toque) return; p.x = x; p.y = y;
      if (dedos.size === 2) {
        const n = par(), g = gesto; let giro = n.g - g.g; giro -= Math.round(giro / (2 * PI)) * 2 * PI;
        if (!g.modo) { if (abs(n.d - g.d) > 12 || abs(giro) > .12) g.modo = 'zoom'; else if (abs(n.y - g.y) > 14) g.modo = 'alza'; else return; }
        else if (g.modo === 'alza') { cam.alza += (n.y - g.y) * .006; pedir(); }
        else { alrededor(n.x, n.y, () => { cam.d *= g.d / max(20, n.d); cam.giro -= giro; }); const s = suelo(g.x, g.y), q = suelo(n.x, n.y); cam.x += s[0] - q[0]; cam.y += s[1] - q[1]; soltarSeguir(); }
        Object.assign(g, n);
      }
    });
    const fin = (e) => {
      if (!dedos.delete(e.pointerId)) return;
      if (toque && e.type === 'pointerup' && e.timeStamp - toque.t < 500) tocar(toque.x, toque.y);
      else if (!dedos.size && gesto?.ult?.length > 1 && !calma) { const l = gesto.ult.filter((x) => e.timeStamp - x[2] < 90), T = l.length > 1 && max(16, e.timeStamp - l[0][2]); if (T) { impulso = [l.reduce((s, x) => s + x[0], 0) / T, l.reduce((s, x) => s + x[1], 0) / T]; pedir(); } }
      toque = null; gesto = { ult: [] };
    };
    lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin); lienzo.addEventListener('contextmenu', (e) => e.preventDefault());
    lienzo.addEventListener('wheel', (e) => { e.preventDefault(); vuelo = null; alrededor(e.offsetX, e.offsetY, () => { cam.d *= 1.0015 ** e.deltaY; }); }, { passive: false });
    lienzo.addEventListener('keydown', (e) => { const k = cam.d * .08, s = sin(cam.giro), c = cos(cam.giro), f = { ArrowUp: () => { cam.x += s * k; cam.y += c * k; }, ArrowDown: () => { cam.x -= s * k; cam.y -= c * k; }, ArrowRight: () => { cam.x += c * k; cam.y -= s * k; }, ArrowLeft: () => { cam.x -= c * k; cam.y += s * k; }, '+': () => { cam.d *= .85; }, '-': () => { cam.d /= .85; } }[e.key]; if (f) { e.preventDefault(); vuelo = null; soltarSeguir(); f(); pedir(); } });
    const tocar = (x, y) => {
      ejes(); let l = marcas.find((m) => m.caja && x >= m.caja[0] - 4 && x <= m.caja[0] + m.caja[2] + 4 && y >= m.caja[1] - 4 && y <= m.caja[1] + m.caja[3] + 4)?.l; // el dedo baja en línea recta hasta tocar un techo o una pared
      for (let z = 24; z >= 0 && !l; z -= .6) { const p = suelo(x, y, z); l = lugares.find((e) => e.n && e.alto >= z && dentro(p, e.forma)); }
      if (a.sonido) UAX.sonar(l ? 'toque' : 'volver'); if (l || elegido) elegir(l ?? null, null, false); res.replaceChildren();
    };

    // ---------- Vida ----------
    const desvio = () => (ancha ? 0 : (abajo.offsetHeight - (arriba.offsetHeight - res.offsetHeight)) / H * .8);
    const medir = () => { const r = el.getBoundingClientRect(); if (!r.width) return; W = lienzo.clientWidth; H = lienzo.clientHeight; const k = min(2, devicePixelRatio || 1); lienzo.width = Math.round(W * k); lienzo.height = Math.round(H * k); medidas = false; off = meta = desvio(); ejes(); };
    let primera = true; const mira = new ResizeObserver(() => { medir(); if (primera && W > 1) { primera = false; Object.assign(cam, cabe()); } cuadro(performance.now()); });
    lienzo.addEventListener('webglcontextlost', (e) => e.preventDefault()); lienzo.addEventListener('webglcontextrestored', () => { preparar(); pedir(); });
    const vestir = (n, an) => { a = n; ancha = an; el.classList.toggle('ancha', an); UAX.vestir(el, a); pintura(); if (gl && !gl.isContextLost()) geometria(); medidas = false; pedir(); };
    UAX.vestir(el, a); pintura(); if (!preparar()) { gl = null; lienzo.hidden = rotulos.hidden = true; estado = 'sin3d'; }
    fichar(); mira.observe(el);
    return { el, vestir,
      atras: () => { if (caja.value) { caja.value = ''; buscar(); return true; } if (elegido) { elegir(null); return true; } if (modo) { verSalones(false); return true; } return false; },
      quitar: () => { vivo = false; mira.disconnect(); clearInterval(reloj); document.removeEventListener('visibilitychange', volvio); globalThis.UAXNativo?.removeEventListener?.('message', oir); if (estado !== 'no') UAX.nativo?.({ ubicar: 0 }); gl?.getExtension('WEBGL_lose_context')?.loseContext(); } };
  };
})();
