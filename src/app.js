// APP: dibuja la interfaz propia con los datos del lector.
(async () => {
  const { h, icono, plano } = UAX, raizHtml = document.documentElement;
  if (!raizHtml || raizHtml.tagName !== 'HTML') return;
  if (window.name === 'seccionArbol') { raizHtml.dataset.uax = 'off'; return; } // el menú lo dibuja la página que lo contiene
  const esTope = window === top;
  // El color del tema se pone antes del primer cuadro: los ajustes llegan después, así que el último tema queda anotado en la página.
  const fondear = (x) => { const c = UAX.colores(x); raizHtml.style.setProperty('--uax-fondo', c.fondo); raizHtml.style.setProperty('--uax-marca', c.marca); };
  let ropaAntes = {}; try { ropaAntes = JSON.parse(localStorage.getItem('uax-ropa')) ?? {}; } catch { /* sin permiso */ }
  fondear({ ...UAX.INICIAL, ...ropaAntes });
  // La pantalla principal no muestra un marco hasta que esté dibujado: se le avisa desde el primer instante y en cada cambio.
  if (!esTope) {
    const decirEstado = () => { try { frameElement?.dispatchEvent(new CustomEvent('uax-estado', { bubbles: true })); } catch { /* otro sitio */ } };
    decirEstado(); new MutationObserver(decirEstado).observe(raizHtml, { attributes: true, attributeFilter: ['data-uax'] });
  }
  // El ancho de celular lo decide la página superior, aunque sea un marco.
  let a = await UAX.leer();
  const anotarRopa = () => { fondear(a); try { localStorage.setItem('uax-ropa', JSON.stringify({ tema: a.tema, luz: a.luz })); } catch { /* sin espacio */ } };
  anotarRopa();
  if (UAX.enApp) a.on = true; // en la app no hay vuelta a la página vieja
  // En el celular la sesión se recuerda desde el principio; se puede apagar en Apariencia.
  if (UAX.enApp && esTope && !(await UAX.api.storage.local.get('recordar')).hasOwnProperty('recordar')) { a.recordar = true; await UAX.api.storage.local.set({ recordar: true }).catch(() => {}); }
  const ponerVista = () => {
    if (!esTope || !document.head) return;
    let m = document.querySelector('meta[name=viewport]');
    if (!m) { m = document.createElement('meta'); m.name = 'viewport'; document.head.append(m); }
    m.content = a.on && a.modo !== 'escritorio' ? 'width=device-width,initial-scale=1,minimum-scale=1,viewport-fit=cover' : 'width=1100';
  };
  ponerVista();
  // ---------- Sesión activa ----------
  // Cada marco anota que hubo un toque; la página de arriba (también el frameset de Academusoft) avisa al portal.
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { try { localStorage.setItem('uax-uso', Date.now()); } catch { /* sin espacio */ } }, true);
  if (esTope && !/(login|logueo)\.jsp$/.test(location.pathname)) {
    const inicio = Date.now(), avisar = () => { if (a.viva && Date.now() - Math.max(inicio, +localStorage.getItem('uax-uso') || 0) < 3 * 3600e3) fetch('/uniatlantico/hermesoft/vortal/miVortal/ventanas/hms_alert.jsp', { credentials: 'same-origin', cache: 'no-store' }).catch(() => {}); };
    setInterval(avisar, 4 * 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) avisar(); }); // al volver a la app
  }
  // Nada del portal se ve hasta decidir qué es: así no asoma su «Cargando su configuración» mientras llega la página.
  if (a.on) { raizHtml.dataset.uax = 'espera'; setTimeout(() => { if (raizHtml.dataset.uax === 'espera') raizHtml.dataset.uax = 'off'; }, 30000); }
  if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }));
  ponerVista();
  if (!document.body || document.body.tagName === 'FRAMESET') { if (a.on && document.body) raizHtml.dataset.uaxMarcos = ''; raizHtml.dataset.uax = 'off'; return; }

  // ¿Somos la pantalla principal? (tope, o un marco cuyos padres son solo <frameset>)
  const principal = (() => { try { for (let w = window; w !== w.parent; w = w.parent) if (w.parent.document.body?.tagName !== 'FRAMESET') return false; return true; } catch { return false; } })();
  // El portal puede cargar una pestaña oculta, con tamaño cero: se espera a que la muestre. Los marcos de utilería nunca crecen.
  const chico = () => innerHeight < 60 || innerWidth < 200;
  if (!principal && chico()) {
    raizHtml.dataset.uax = 'off';
    await new Promise((r) => { const ver = () => { if (!chico()) { removeEventListener('resize', ver); r(); } }; addEventListener('resize', ver); });
    if (a.on) raizHtml.dataset.uax = 'espera';
  }

  UAX.ponerFuentes();
  const host = document.createElement('uax-app'), sombra = host.attachShadow({ mode: 'open' }), lienzo = h('div');
  sombra.append(h('style', {}, UAX.CSS), lienzo);
  // En la app la página llega hasta los bordes de la pantalla: Android dice cuánto ocupan la hora, el recorte de la cámara y la barra de gestos.
  // Llegan como fracción del ancho, porque los píxeles cambian con la vista de computador.
  const ponerBordes = () => {
    const b = globalThis.__uaxBordes; if (!UAX.enApp || !b) return;
    let w = innerWidth; try { w = top.innerWidth; } catch { /* otro sitio */ }
    ['--sa', '--sd', '--sb', '--si'].forEach((k, i) => host.style.setProperty(k, (principal ? b[i] * w : 0).toFixed(2) + 'px'));
    if (esTope) raizHtml.style.setProperty('--uax-sa', (b[0] * w).toFixed(2) + 'px');
  };
  window.uaxBordes = (b) => { globalThis.__uaxBordes = b; ponerBordes(); if (modelo && host.isConnected && !sombra.activeElement?.matches('input,textarea') && !host.contains(document.activeElement)) pintar(); };
  // El mapa va encima de todo y no depende de la página del portal: abre también sin sesión y sin internet.
  let mapa = null;
  const cerrarMapa = () => { if (!mapa) return; const m = mapa; mapa = null; m.quitar(); m.el.inert = true; m.el.classList.add('va'); setTimeout(() => m.el.remove(), 210); lienzo.inert = false; };
  const abrirMapa = () => { if (mapa) return; hoja = null; pintar(); mapa = UAX.mapa({ a, ancha, cerrar: cerrarMapa }); sombra.append(mapa.el); lienzo.inert = true; mapa.el.focus({ preventScroll: true }); };
  host.addEventListener('click', (e) => {
    if (!a.sonido) return;
    const el = e.composedPath()[0], b = el.closest?.('button,a,select,summary,input[type=checkbox],input[type=radio],input[type=submit]');
    if (!b) { if (el.classList?.contains('velo')) UAX.sonar('volver'); return; }
    if (b.type === 'checkbox' || b.type === 'radio') return UAX.sonar(b.checked ? 'si' : 'no');
    const t = plano(b.getAttribute('aria-label') || b.textContent || '');
    UAX.sonar(/cerrar sesion|salir|eliminar|quitar/.test(t) ? 'salir' : /volver|cerrar|inicio/.test(t) ? 'volver' : b.type === 'submit' || /entrar|ingresar|continuar|guardar/.test(t) ? 'si' : /todo|apariencia|semana|notas|pagos|calificaciones/.test(t) ? 'abrir' : 'toque');
  }, true);
  // El gesto de retroceder del celular: cierra el panel o vuelve al apartado anterior. Devuelve false si no había a dónde volver.
  window.uaxAtras = () => {
    if (!host.isConnected || !modelo) return false;
    if (mapa) { if (!mapa.atras()) cerrarMapa(); if (a.sonido) UAX.sonar('volver'); return true; }
    if (hoja) { if (modelo.aviso?.length) return true; hoja = hoja === 'aviso' ? 'recordatorios' : null; } else if (vista !== 'inicio') volver(); else return false;
    if (a.sonido) UAX.sonar('volver'); pintar(); return true;
  };
  // El portal bloquea Retroceso, Shift y F-teclas: que no alcance nuestros campos.
  for (const ev of ['keydown', 'keyup', 'keypress', 'mouseup', 'contextmenu']) host.addEventListener(ev, (e) => e.stopPropagation());

  let modelo, vista = 'inicio', hoja = null, ancha = false, firma = '', dia = null, actual = '', abierto = '', buscado = '', panelNotas = 'notas', quiereNotas = 0;
  const recuerdo = 'uax-nombre', pos = new Map(), calma = matchMedia('(prefers-reduced-motion:reduce)'), CURVA = 'cubic-bezier(.23,1,.32,1)';
  let sentido = 1, giro = 0; // hacia dónde se desliza la pantalla y el día del horario
  // Línea de avance bajo la cabecera mientras la universidad responde.
  let cargando = false, relojCarga;
  const ponerCarga = (v) => { cargando = v; clearTimeout(relojCarga); if (v) relojCarga = setTimeout(() => ponerCarga(false), 9000); sombra.querySelector('.arriba')?.classList.toggle('carga', v); };
  const esqueleto = () => h('div', { class: 'esq', role: 'status', 'aria-label': 'Cargando' }, h('i'), h('i'), h('i'));

  // ---------- Controles: cada uno acciona el original ----------
  const avisar = (el, ...evs) => evs.forEach((e) => el.dispatchEvent(new Event(e, { bubbles: true })));
  // En la app corremos en la página misma y el clic es directo: el marco del menú puede no tener el puente.
  const pulsar = (el) => { if (principal) sessionStorage.removeItem('uax-prog'); if (UAX.enApp) el.click(); else el.dispatchEvent(new CustomEvent('uax-pulsar', { bubbles: true })); setTimeout(revisar, 120); };
  function control(p, rot) {
    const el = p.el;
    if (p.c === 'texto') return h('span', { class: 'tx' + (p.bien ? ' bien' : '') }, p.texto);
    if (p.c === 'foto') return h('img', { class: 'ft', src: p.src, alt: p.texto });
    if (p.c === 'icono') return h('span', { class: 'tx' }, p.texto);
    if (p.c === 'boton') {
      const t = plano(p.texto), fuerte = el.type === 'submit' || /^(continuar|consultar|ingresar|aceptar|registrar|agregar|matricular|guardar|enviar|buscar)/.test(t);
      return h('button', { type: 'button', disabled: el.disabled, class: /^(salir|cancelar materia|eliminar)/.test(t) ? 'btn x' : fuerte ? 'btn p' : p.enlace && p.texto.length > 26 ? 'enl' : 'btn', onclick: () => pulsar(el) }, p.texto);
    }
    if (p.c === 'marca') return h('input', { type: el.type, class: 'marca', name: el.type === 'radio' ? 'r-' + el.name : null, checked: el.checked, disabled: el.disabled, 'aria-label': rot || 'Seleccionar', onclick: () => pulsar(el) });
    if (p.c === 'lista') {
      const s = h('select', { class: 'ent', disabled: el.disabled, multiple: el.multiple, 'aria-label': rot || 'Elegir', onchange: () => { [...s.options].forEach((o, i) => { el.options[i].selected = o.selected; }); avisar(el, 'input', 'change'); setTimeout(revisar, 120); } },
        [...el.options].map((o) => h('option', { value: o.value, disabled: o.disabled }, o.text)));
      [...s.options].forEach((o, i) => { o.selected = el.options[i].selected; });
      return s;
    }
    const n = h(p.c === 'area' ? 'textarea' : 'input', { class: 'ent', disabled: el.disabled, readOnly: el.readOnly, 'aria-label': rot || el.placeholder || el.title || 'Escribir', placeholder: el.placeholder || null });
    if (p.c === 'campo') { n.type = el.type; if (el.maxLength > 0) n.maxLength = el.maxLength; if (el.accept) n.accept = el.accept; }
    if (el.type === 'file') n.addEventListener('change', () => { el.files = n.files; avisar(el, 'input', 'change'); });
    else {
      n.value = el.value;
      n.addEventListener('focus', () => avisar(el, 'focus'));
      n.addEventListener('input', () => { el.value = n.value; avisar(el, 'input', 'keyup'); if (el.value !== n.value) n.value = el.value; });
      n.addEventListener('change', () => { avisar(el, 'change', 'blur'); n.value = el.value; });
    }
    return n;
  }
  const grupo = (ps, rot) => h('div', { class: 'ps' }, ps.map((p) => control(p, rot)));
  const tx = (ps) => ps.filter((p) => p.c === 'texto').map((p) => p.texto).join(' ');
  function valor(ps, cab) {
    const t = tx(ps);
    if (UAX.esNota(cab) && /^[0-5]([.,]\d+)?$/.test(t)) return h('span', { class: 'nota' + (parseFloat(t.replace(',', '.')) < 3 ? ' baja' : '') }, t);
    return grupo(ps, cab);
  }

  // Estados y dinero, para que se entiendan de un vistazo.
  const soloTexto = (ps) => ps.length > 0 && ps.every((p) => p.c === 'texto');
  const estado = (t) => h('span', { class: 'est' + (/^(pagad|aprobad|activ|al dia|paz)/.test(plano(t)) ? ' ok' : /^(pendiente|vencid|reprobad|sin pagar|en mora|debe)/.test(plano(t)) ? ' av' : '') }, t.length > 3 && t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t);
  const dinero = (t) => (/^\d{4,}$/.test(t) ? '$\u00a0' + t.replace(/\B(?=(\d{3})+$)/g, '.') : t);
  const flecha = () => h('span', { class: 'ch', 'aria-hidden': 'true' }, icono('atras'));

  // ---------- Bloques ----------
  // Lo que hay que saber de la pantalla, arriba y en grande; debajo, los datos que lo acompañan.
  const saber = (rot, t, sub, hs = []) => [h('div', { class: 'carta saber' }, h('span', {}, rot), h('b', { class: t.length > 12 ? 'frase' : '' }, t), sub && h('p', {}, sub)), hs.length > 0 && h('div', { class: 'hechos' }, hs.map(([r, v, x, mal]) => h('div', { class: 'carta hecho' }, h('span', { class: 'rot' }, r), h('b', { class: mal ? 'baja' : '' }, v), x && h('small', {}, x))))];
  const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
  function sobreHorario(b) {
    const cs = UAX.leerHorario(b); if (!cs.length) return null;
    const q = UAX.queSigue(cs), f = new Date(), iso = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`, hoy = cs.filter((c) => c.dia === (f.getDay() + 6) % 7 + 1 && (!c.desde || c.desde <= iso) && (!c.hasta || iso <= c.hasta)).length, n = new Set(cs.map((c) => plano(c.materia))).size;
    return saber(q.titulo ? 'Lo que sigue' : 'Esta semana', q.titulo || 'No tienes clases', q.sub, [['Hoy', hoy ? String(hoy) : 'Libre', hoy > 0 && (hoy === 1 ? 'clase' : 'clases')], ['Semestre', String(n), n === 1 ? 'materia' : 'materias'], ['Semana', String(Math.round(cs.reduce((s, c) => s + c.fin - c.ini, 0) / 60)), 'horas']]);
  }
  function sobreTabla(b) { // recibos y listas de materias
    const col = (re) => b.cab.findIndex((c) => re.test(plano(c.texto))), debe = UAX.leerPagos(b);
    if (debe != null) {
      const e = col(/^estado/), p = b.filas.filter((f) => /^(pendiente|vencid|sin pagar|en mora|debe)/.test(plano(tx(f.celdas[e])))).length, ya = b.filas.filter((f) => /^pagad/.test(plano(tx(f.celdas[e])))).length;
      return saber('Por pagar', debe ? dinero(String(debe)) : 'Nada', [p ? cuantas(p, 'recibo pendiente', 'recibos pendientes') : 'No tienes recibos pendientes', ya && cuantas(ya, 'pagado', 'pagados')].filter(Boolean).join(' y '));
    }
    const m = col(/^(materia|asignatura)/), c = col(/^(creditos?|cred\b|cr\b)/); if (m < 0 || b.filas.length < 2 || b.filas.some((f) => f.celdas.flat().some((p) => p.c !== 'texto'))) return null;
    const vistas = new Map(b.filas.map((f) => [plano(tx(f.celdas[m])), c < 0 ? NaN : parseFloat(tx(f.celdas[c]).replace(',', '.'))])), cre = [...vistas.values()].reduce((s, x) => s + x, 0);
    return saber('En esta lista', cuantas(vistas.size, 'materia', 'materias'), cre > 0 && `Suman ${cuantas(cre, 'crédito', 'créditos')}`);
  }
  const { DIAS } = UAX;
  function horario(b) {
    const cols = b.cab.map((c, i) => [DIAS.indexOf(plano(c.texto)), i, c.texto]).filter((c) => c[0] >= 0);
    const clases = cols.map(([, i]) => b.filas.flatMap((f) => {
      const t = tx(f.celdas[i]), extra = f.celdas[i].filter((p) => p.c !== 'texto'); if (!t && !extra.length) return [];
      const m = t.match(/(\d{1,2}:\d{2})\s*(?:am|pm)?\s*(?:-|a)\s*(\d{1,2}:\d{2})/i);
      const mat = f.grupo || tx(f.celdas.find((_, k) => !cols.some((c) => c[1] === k)) ?? []);
      const resto = t.split('\n').filter((l) => !m || !l.includes(m[0])).map((l) => l.replace(/\s+:/g, ':').trim()).filter(Boolean);
      return [{ m, hora: m ? m[1].padStart(5, '0') : '99', mat: mat || resto.join(' '), det: mat ? resto : [], extra }];
    }).sort((x, y) => x.hora.localeCompare(y.hora)));
    const ahora = new Date(), hoy = (ahora.getDay() + 6) % 7, letra = 16 * a.letra * (globalThis.__uaxEscala || 1);
    // La semana entera cabe si cada columna alcanza para leer; si no, se ve día por día.
    const usadas = cols.map((c, i) => i).filter((i) => clases[i].length || cols[i][0] < 5), todas = clases.flat(), margen = 2.7 * letra;
    const cabe = todas.length > 0 && todas.every((k) => k.m) && ((ancha ? innerWidth - 60 : innerWidth - 32) - margen) / usadas.length >= 2.9 * letra;
    const min = (s) => { const [x, y] = s.split(':'); return x * 60 + +y; };
    if (cabe && dia == null) {
      const de = Math.floor(Math.min(...todas.map((k) => min(k.m[1]))) / 60), a2 = Math.ceil(Math.max(...todas.map((k) => min(k.m[2]))) / 60), alto = Math.max(2.9, Math.min(4.2, 34 / (a2 - de))), y = (m) => `${((m / 60 - de) * alto).toFixed(2)}em`;
      const m0 = ahora.getHours() * 60 + ahora.getMinutes(), abre = (i) => () => { dia = i; giro = 1; pintar(); giro = 0; }, fecha = (d) => new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - hoy + d).getDate();
      const g = h('div', { class: 'semana', lang: 'es' }, h('div', { class: 'sdias' }, usadas.map((i) => h('button', { type: 'button', 'aria-label': cols[i][2] + (cols[i][0] === hoy ? ', hoy' : ''), 'data-hoy': cols[i][0] === hoy ? '' : null, onclick: abre(i) }, h('span', {}, cols[i][2].slice(0, 3)), h('b', {}, fecha(cols[i][0]))))),
        h('div', { class: 'horas', style: `height:${y(a2 * 60)}` }, [...Array(a2 - de + 1)].map((_, k) => k % 2 === 0 && h('i', { style: `top:${y((de + k) * 60)}` }, h('span', {}, `${de + k}:00`))),
          h('div', { class: 'cols' }, usadas.map((i) => h('div', {}, clases[i].map((k) => { const c0 = min(k.m[1]), c1 = min(k.m[2]); return h('button', { type: 'button', class: 'bq' + (cols[i][0] === hoy && c0 <= m0 && m0 < c1 ? ' ya' : ''), style: `top:${y(c0)};height:calc(${y(c1 - c0 + de * 60)} - 3px)`, 'aria-label': `${k.mat}, ${cols[i][2]} de ${k.m[1]} a ${k.m[2]}`, onclick: abre(i) }, h('b', {}, UAX.titulo(k.mat.replace(/^\d+\s*-\s*/, ''))), h('span', {}, k.det.find((d) => /\d/.test(d) && !/^grupo/i.test(d) && d.length < 12) || k.m[1])); }),
            cols[i][0] === hoy && m0 >= de * 60 && m0 <= a2 * 60 && h('u', { style: `top:${y(m0)}` }, UAX.marca(a)))))));
      return h('div', { class: giro ? 'gira-dia' : '', style: `--s:${giro}` }, g);
    }
    let d = dia; const conHoy = cols.findIndex((c) => c[0] === hoy);
    if (d == null || d >= cols.length) d = clases[conHoy]?.length ? conHoy : Math.max(0, clases.findIndex((c) => c.length));
    const hr = (c) => c.m && h('time', {}, h('b', {}, c.m[1]), h('span', {}, c.m[2]));
    const det = (k) => k.det.length > 0 && h('div', { class: 'det' }, k.det.map((d) => h('span', {}, d)));
    const libre = (k, sig) => { const g = k.m && sig?.m ? min(sig.m[1]) - min(k.m[2]) : 0; return g >= 30 && h('p', { class: 'libre' }, `Libre${g >= 60 ? ` ${Math.floor(g / 60)} h` : ''}${g % 60 > 1 ? ` ${g % 60} min` : ''}`); };
    return h('div', { class: 'carta sec' }, cabe && h('button', { type: 'button', class: 'enl', onclick: () => { dia = null; giro = -1; pintar(); giro = 0; } }, 'Ver toda la semana'), h('div', { class: 'dias', role: 'group', 'aria-label': 'Día' }, cols.map((c, i) => h('button', { type: 'button', 'aria-pressed': String(i === d), 'data-n': String(clases[i].length), 'data-hoy': c[0] === hoy ? '' : null, 'aria-label': c[2] + (c[0] === hoy ? ', hoy' : ''), onclick: () => { giro = Math.sign(i - d); dia = i; pintar(); giro = 0; } }, c[2].slice(0, 3)))),
      clases[d].length ? h('div', { class: 'agenda' + (giro ? ' gira-dia' : ''), style: `--s:${giro}` }, clases[d].flatMap((k, i, l) => [h('div', { class: 'clase' }, hr(k) || h('span'), h('div', { class: 'cl' }, h('b', {}, k.mat), det(k), k.extra.map((p) => control(p)))), libre(k, l[i + 1])])) : h('p', { class: 'nota-l' }, 'No tienes clases este día.'));
  }
  function datos(b, n) { // n: las notas ya leídas, si la tabla es de notas
    if (UAX.esHorario(b)) return [sobreHorario(b), horario(b), UAX.enApp && h('button', { type: 'button', class: 'btn', onclick: pedirRecordatorios }, icono('campana'), 'Recordarme mis clases')];
    if (!b.filas.length) return h('div', { class: 'carta' }, h('p', { class: 'nota-l' }, 'No hay información para mostrar aquí.'));
    if (b.filas.length === 1 && !n) return h('div', { class: 'carta kv' }, b.cab.map((c, i) => (c.texto || b.filas[0].celdas[i].length) ? h('div', { class: soloTexto(b.filas[0].celdas[i]) || !b.filas[0].celdas[i].length ? 'dato' : '' }, h('span', { class: 'rot' }, c.texto), b.filas[0].celdas[i].length ? h('b', {}, valor(b.filas[0].celdas[i], c.texto)) : h('span', {}, '–')) : null));
    const arriba = !n && sobreTabla(b);
    if (ancha && !n) {
      let g = '';
      return [arriba, h('div', { class: 'carta tabla' }, h('table', {}, h('thead', {}, h('tr', {}, b.cab.map((c) => h('th', { scope: 'col' }, c.texto)))),
        h('tbody', {}, b.filas.flatMap((f) => { const t = f.grupo !== g && f.grupo ? h('tr', { class: 'g' }, h('td', { colSpan: b.cab.length }, f.grupo)) : null; g = f.grupo; return [t, h('tr', {}, f.celdas.map((c, i) => h('td', {}, valor(c, b.cab[i].texto))), )]; }))))];
    }
    // Celular: una tarjeta por fila; encabeza la columna que mejor la identifica.
    let kt = b.cab.findIndex((c) => /^(materia|asignatura|nombre|programa|requisito|concepto|descripcion)/.test(plano(c.texto)));
    if (kt < 0) kt = b.cab.findIndex((c, i) => c.texto && tx(b.filas[0].celdas[i]));
    const tarjeta = (f) => {
      const sel = f.celdas.flat().find((p) => p.c === 'marca');
      const notas = f.celdas.map((c, i) => [i, tx(c)]).filter(([i, t]) => i !== kt && soloTexto(f.celdas[i]) && UAX.esNota(b.cab[i].texto) && /^[0-5]([.,]\d+)?$/.test(t));
      const de = notas.find(([i]) => /^(definitiva|def\b|nota final|nota definitiva|promedio)/.test(plano(b.cab[i].texto))), cortes = notas.filter((n) => n !== de), todas = n ? b.cab.map((c, i) => i).filter((i) => i !== kt && i !== de?.[0] && UAX.esNota(b.cab[i].texto) && !/^(definitiva|def\b|nota final|nota definitiva|promedio)/.test(plano(b.cab[i].texto)) && (soloTexto(f.celdas[i]) || !f.celdas[i].length)) : [];
      const con = (re) => f.celdas.findIndex((c, i) => i !== kt && soloTexto(c) && re.test(plano(b.cab[i].texto)));
      const est = con(/^estado/), tot = con(/^(total|valor|saldo)/), usadas = new Set([...notas.map((n) => n[0]), est, tot]);
      const meta = notas.length || n ? f.celdas.map((c, i) => i).filter((i) => i !== kt && !usadas.has(i) && soloTexto(f.celdas[i]) && b.cab[i].texto && tx(f.celdas[i]).length < 14) : []; meta.forEach((i) => usadas.add(i)); todas.forEach((i) => usadas.add(i));
      const pie = f.celdas.map((c, i) => (i !== kt && c.length && c.every((p) => p.c === 'boton') ? i : -1)).filter((i) => i >= 0); pie.forEach((i) => usadas.add(i));
      const mia = n?.materias.find((m) => m.fila === b.filas.indexOf(f)), va = mia && UAX.calcular(mia, n.cortes).vas, num = de ? de[1] : va != null ? va.toFixed(1) : '', v = parseFloat(num.replace(',', '.')), baja = (t) => (parseFloat(t.replace(',', '.')) < 3 ? 'baja' : '');
      // Los datos cortos van cada uno en su bloque; lo que se elige o se escribe queda a lo ancho.
      const cortos = f.celdas.map((c, i) => i).filter((i) => i !== kt && !usadas.has(i) && b.cab[i].texto && f.celdas[i].length && soloTexto(f.celdas[i]) && tx(f.celdas[i]).length < 60 && !(UAX.esNota(b.cab[i].texto) && /^[0-5]([.,]\d+)?$/.test(tx(f.celdas[i])))); cortos.forEach((i) => usadas.add(i));
      return h('div', { class: 'fila' + (n ? ' mat' : '') }, n && f.grupo && h('span', { class: 'rot' }, UAX.titulo(f.grupo)),
        h('div', { class: 'enc' }, sel && control(sel, tx(f.celdas[kt] ?? [])),
          h('div', { class: 'cabt' }, h('span', { class: 'cabz' }, kt < 0 ? '' : n || /^(materia|asignatura)/.test(plano(b.cab[kt].texto)) ? UAX.titulo(tx(f.celdas[kt])) : tx(f.celdas[kt])), meta.length > 0 && h('div', { class: 'det' }, meta.map((i) => h('span', {}, b.cab[i].texto + ' ' + tx(f.celdas[i]))))),
          n && num && h('div', { class: 'def ' + baja(num) }, h('b', {}, num), !de && h('span', {}, 'hasta hoy')),
          !n && de && h('div', { class: 'def' + (parseFloat(de[1].replace(',', '.')) < 3 ? ' baja' : '') }, h('b', {}, de[1]), h('span', {}, b.cab[de[0]].texto)),
          est >= 0 && estado(tx(f.celdas[est]))),
        n && num && h('div', { class: 'reg ' + baja(num), 'aria-hidden': 'true' }, h('i', { style: `width:${v * 20}%` }), h('u'), h('span', { style: `left:${v * 20}%` }, UAX.marca(a))),
        todas.length > 0 && h('div', { class: 'cortes' }, todas.map((i) => { const t = tx(f.celdas[i]), [, p] = b.cab[i].texto.match(/(\d{1,3}\s*%)/) ?? []; return h('div', {}, h('span', {}, b.cab[i].texto.replace(/\s*\(?\d{1,3}\s*%\)?/, '') + (p ? ` · ${p}` : '')), h('b', { class: t ? baja(t) : 'sin' }, t || '–')); })),
        tot >= 0 && h('div', { class: 'monto' }, h('b', {}, dinero(tx(f.celdas[tot]))), h('span', { class: 'rot' }, b.cab[tot].texto)),
        !n && cortes.length > 0 && h('div', { class: 'cortes' }, cortes.map(([i, t]) => h('div', {}, h('span', {}, b.cab[i].texto), h('b', { class: parseFloat(t.replace(',', '.')) < 3 ? 'baja' : '' }, t)))),
        cortos.length > 0 && h('div', { class: 'kv' }, cortos.map((i) => h('div', { class: 'dato' }, h('span', { class: 'rot' }, b.cab[i].texto), h('b', {}, valor(f.celdas[i], b.cab[i].texto))))),
        f.celdas.map((c, i) => {
          if (usadas.has(i)) return null;
          const ps = c.filter((p) => p !== sel && !(i === kt && p.c === 'texto')); if (!ps.length) return null;
          return b.cab[i].texto ? h('div', { class: 'par' + (ps.some((p) => ['campo', 'lista', 'area'].includes(p.c)) ? ' ctl' : '') }, h('span', { class: 'rot' }, b.cab[i].texto), valor(ps, b.cab[i].texto)) : grupo(ps);
        }), pie.length > 0 && h('div', { class: 'ps' }, pie.flatMap((i) => f.celdas[i]).map((p) => control(p))), f.tr && h('button', { type: 'button', class: 'btn', onclick: () => pulsar(f.tr) }, 'Abrir'));
    };
    if (n || !b.filas.some((f) => f.grupo)) return [arriba, h('div', { class: 'filas' }, b.filas.map(tarjeta))];
    const gs = []; for (const f of b.filas) { if (!gs.length || gs.at(-1).t !== f.grupo) gs.push({ t: f.grupo, l: [] }); gs.at(-1).l.push(f); }
    return [arriba, gs.map((g) => h('section', { class: 'sec' }, g.t && h('h3', {}, UAX.titulo(g.t)), h('div', { class: 'filas' }, g.l.map(tarjeta))))];
  }
  // Las notas en dos vistas: cómo vas en cada materia y un semáforo con lo que falta. Debajo, el Excel.
  let excel = ''; // '', 'listo' o 'error'
  function tarjetaNotas(d, b) {
    const TONO = { 'Aprobada': ' ok', 'Ya la pasaste': ' ok', 'Vas bien': ' ok', 'Sin notas': '' }, prom = UAX.promedio(d), con = d.materias.filter((m) => UAX.calcular(m, d.cortes).vas != null), cre = con.every((m) => m.creditos) && con.reduce((s, m) => s + m.creditos, 0);
    const descargar = () => {
      const datos = UAX.excelNotas(d, a.tema), nombreArchivo = `Mis notas ${new Date().toISOString().slice(0, 10)}.xlsx`;
      if (UAX.enApp) { let s = ''; for (let i = 0; i < datos.length; i += 8192) s += String.fromCharCode(...datos.subarray(i, i + 8192)); UAX.nativo({ guardar: { nombre: nombreArchivo, datos: btoa(s) } }); return; }
      const u = URL.createObjectURL(new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })), l = h('a', { href: u, download: nombreArchivo }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 9000);
    };
    const pesos = d.cortes.every((c) => c.peso) && d.cortes.map((c) => `${c.nombre} ${Math.round(c.peso * 100)} %`).join(', ');
    const materias = `${con.length} ${con.length === 1 ? 'materia' : 'materias'}`, elegir = (v) => () => { panelNotas = v; pintar(); };
    const vas = d.materias.map((m) => ({ m: UAX.titulo(m.materia), ...UAX.calcular(m, d.cortes) })), mejor = vas.filter((x) => x.vas != null).sort((x, y) => y.vas - x.vas)[0], bajas = vas.filter((x) => x.vas != null && x.vas < UAX.META).length;
    const vista1 = () => [prom != null && saber(cre ? 'Promedio ponderado' : 'Promedio', prom.toFixed(1), cre ? `${cuantas(cre, 'crédito', 'créditos')} en ${materias}` : 'De ' + materias, [['Tu mejor nota', mejor.vas.toFixed(1), mejor.m], ['Por debajo de 3.0', bajas ? String(bajas) : 'Ninguna', bajas && (bajas === 1 ? 'materia' : 'materias'), bajas > 0]]), datos(b, d), h('p', { class: 'nota-l' }, 'La raya marca el 3.0.')];
    const bien = vas.filter((r) => TONO[r.estado]).length, nuevas = vas.filter((r) => r.estado === 'Sin notas').length, ojo = vas.length - bien - nuevas, explica = (r) => (r.falta > 5 ? 'Ni con 5.0 en lo que queda llegas a 3.0.' : r.falta > 0 ? ['Necesitas ', h('b', {}, r.falta.toFixed(1)), ' en lo que queda.'] : r.falta === 0 ? 'Ya tienes asegurado el 3.0.'
      : r.estado === 'Sin notas' ? 'Todavía no te han subido notas.' : r.estado === 'Faltan pesos' ? 'Falta saber cuánto vale cada nota.' : r.estado === 'Revisar' ? 'Hay una nota que no se pudo leer.' : r.vas < UAX.META ? ['Terminaste con ', h('b', { class: 'baja' }, r.vas.toFixed(1)), `. Te faltó ${(UAX.META - r.vas).toFixed(1)} para pasar.`] : ['Terminaste con ', h('b', {}, r.vas.toFixed(1)), '.']);
    const vista2 = () => [saber('Tu semestre', bien === vas.length ? 'Todo en verde' : bien ? `${bien} de ${vas.length} en verde` : 'Nada en verde', [ojo && (ojo === 1 ? '1 materia necesita que la mires' : `${ojo} materias necesitan que las mires`), nuevas && `${nuevas} sin notas todavía`].filter(Boolean).join(', ')),
      h('div', { class: 'filas' }, vas.map((r) => h('div', { class: 'fila falta' }, h('div', { class: 'enc' }, h('span', { class: 'cabt cabz' }, r.m), h('span', { class: 'est' + (TONO[r.estado] ?? ' av') }, r.estado)), h('p', {}, explica(r))))),
      h('p', { class: 'nota-l' }, pesos ? `Lo que falta se calcula para terminar con 3.0. Es un estimado: ${pesos}.` : d.materias.every((m) => m.definitiva) ? 'Se calculó con la definitiva que ya aparece en tus notas.' : 'No sabemos cuánto vale cada nota. Descarga el Excel y escribe los pesos en la segunda hoja.')];
    return h('section', { class: 'sec notas' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'Vista de notas' }, [['notas', 'Este semestre'], ['semaforo', 'Semáforo']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(panelNotas === v), onclick: elegir(v) }, t))), panelNotas === 'semaforo' ? vista2() : vista1(),
      h('div', { class: 'ps' }, h('button', { type: 'button', class: 'btn', onclick: descargar }, icono('descargar'), excel === 'listo' ? 'Descargar otra vez' : 'Descargar en Excel'), excel === 'listo' && [h('button', { type: 'button', class: 'btn p', onclick: () => UAX.nativo({ abrirArchivo: 1 }) }, 'Abrir'), h('button', { type: 'button', class: 'btn', onclick: () => UAX.nativo({ compartirArchivo: 1 }) }, 'Compartir')]),
      excel && h('p', { class: excel === 'error' ? 'error' : 'nota-l', role: 'status' }, excel === 'error' ? 'No se pudo guardar el Excel. Revisa si tienes espacio libre.' : 'Quedó en Descargas. Lleva tus notas, así que mira bien con quién lo compartes.'));
  }
  function bloque(b) {
    if (b.t === 'carga') return esqueleto();
    if (b.t === 'titulo') return h('h2', {}, b.texto);
    if (b.t === 'subtitulo') return h('h3', {}, b.texto);
    if (b.t === 'datos') return datos(b);
    if (b.t === 'pares') return h('div', { class: 'carta kv' }, b.pares.map((p) => h('div', { class: soloTexto(p.ps) || !p.ps.length ? 'dato' : '' }, p.rot && h('span', { class: 'rot' }, p.rot), p.ps.length ? grupo(p.ps, p.rot) : '–')));
    if (soloTexto(b.ps)) return h('div', { class: 'carta avisa' }, h('i', { class: 'cuadro' }, icono('info')), grupo(b.ps));
    return b.ps.every((p) => p.c === 'boton') ? grupo(b.ps) : h('div', { class: 'carta' }, grupo(b.ps));
  }
  // El título de la página ya está en la barra: no se repite.
  const marcoTitulo = () => { try { return window.frameElement?.dataset.uaxTitulo; } catch { return ''; } };
  const barra = () => (modelo.menu ? actual : esTope ? modelo.titulo : marcoTitulo()) || '';
  // Sin matrícula activa el portal responde una frase suelta en vez de la tabla.
  const INACTIVA = /matricula (academica )?no (se encuentra|esta) activa/;
  const esInactiva = (b) => { const t = b.t === 'titulo' || b.t === 'subtitulo' ? b.texto : b.t === 'linea' && b.ps.every((p) => p.c === 'texto') ? b.ps.map((p) => p.texto).join(' ') : ''; return t.length < 200 && INACTIVA.test(plano(t)); };
  function sinMatricula() {
    const deHorario = /horario/.test(plano(barra())), { c1, cm, c2 } = UAX.colores(a);
    return h('div', { class: 'carta permisos', role: 'status' }, h('div', { class: 'lamina', style: `background:linear-gradient(${c1},${cm} 55%,${c2})` }, UAX.miniatura(a, 'recorta')),
      h('h2', {}, deHorario ? 'Todavía no tienes horario' : 'Todavía no hay nada aquí'), h('p', {}, `Tu matrícula académica no está activa. Cuando se active, aquí verás ${deHorario ? 'tus clases de la semana' : 'esta información'}.`));
  }
  const bloques = (bs) => {
    let l = UAX.podar(bs, barra(), modelo.nombre || sessionStorage.getItem(recuerdo)); const i = l.findIndex(esInactiva);
    if (i >= 0) l = /horario/.test(plano(barra())) && !l.some((b) => b.t === 'datos' && b.filas.length) ? [l[i]] : l.filter((b, j) => j === i || !esInactiva(b) && !(b.t === 'datos' && !b.filas.length));
    return l.map((b) => { if (i >= 0 && esInactiva(b)) return sinMatricula(); const d = UAX.leerNotas(b); return d ? tarjetaNotas(d, b) : bloque(b); });
  };

  // ---------- Navegación ----------
  const ICO = [[/horario/, 'horario'], [/consultar matricula/, 'lista'], [/deuda/, 'alerta'], [/calific|nota/, 'notas'], [/liquid|deuda|pago/, 'pagos'], [/hoja de vida|datos pers/, 'persona'], [/pensum|materia/, 'libro'], [/inclusion|matricula/, 'mas'], [/cancelar/, 'quitar'], [/grado/, 'grado'], [/correo/, 'correo'], [/practica/, 'maletin'], [/demanda/, 'lista'], [/academico/, 'libro']];
  const ico = (t) => (/cancelar/.test(plano(t)) ? 'quitar' : /horario/.test(plano(t)) ? 'horario' : (ICO.find(([re]) => re.test(plano(t))) ?? [0, 'lista'])[1]);
  const GRUPOS = [['Materias', /matricula|pensum|oferta|horario|inclusion|cancelar|vacacional|demanda|calificaciones|nota/], ['Pagos y papeles', /liquid|deuda|pago|certific|correo|document/], ['Grado y cuenta', /grado|practica|hoja de vida|datos/], ['Más opciones', /./]];
  // Recorrido para el botón atrás. Cada pantalla aparece una sola vez y «Hoy» lo deja vacío.
  let camino = [], dejado = null, relojEspera;
  const rotulos = new WeakMap(); // qué apartado muestra cada marco del portal
  const pasarA = (v, t = '') => {
    const igual = (x) => (y) => x.vista === y.vista && x.actual === y.actual, aqui = { vista, actual: vista === 'pagina' ? actual : '' }, alla = { vista: v, actual: t };
    camino = v === 'inicio' ? [] : igual(aqui)(alla) ? camino : [...camino.filter((x) => !igual(aqui)(x) && !igual(alla)(x)), aqui];
    vista = v; if (t) actual = t;
  };
  // ---------- Pestañas del portal ----------
  // Cada opción abre una pestaña dentro de Academusoft y el portal tiene un límite. Quedan a lo sumo dos, además de la inicial:
  // antes de abrir otra se cierran las más viejas con su propio botón.
  let pedido = null, turnoUso = 0, cerrando = 0, reabre = null; // pedido: lo último que se le pidió al portal
  const usos = new Map();
  const tocar = (el) => { if (UAX.enApp) el.click(); else el.dispatchEvent(new CustomEvent('uax-pulsar', { bubbles: true })); };
  const liberar = (i, quedan = 1) => {
    const ps = UAX.leerPestanas(items()).filter((x) => x.texto !== i.texto).sort((x, y) => (usos.get(x.texto) ?? 0) - (usos.get(y.texto) ?? 0)), sobran = ps.slice(0, Math.max(0, ps.length - quedan));
    if (sobran.length) cerrando = Date.now(); sobran.forEach((x) => tocar(x.el)); return sobran.length;
  };
  const abrirPestana = (i) => { if (!i.esGrupo) { liberar(i); usos.set(i.texto, ++turnoUso); } pedido = { i }; pulsar(i.el); };
  // Si no hay cómo cerrarlas, se vuelve a cargar Academusoft, que arranca solo con la inicial, y se abre lo pedido.
  const recargar = (i) => {
    try { sessionStorage.setItem('uax-reabrir', JSON.stringify({ t: i.texto, g: i.grupo, camino })); sessionStorage.setItem('uax-recargo', Date.now()); } catch { return false; }
    location.replace(location.pathname + location.search); return true;
  };
  function avisoPortal(e) { // los alert y confirm del portal pasan por aquí antes de verse (puente.js)
    if (!a.on || modelo?.tipo !== 'academico') return;
    const [tipo, t] = [e.detail.slice(0, 7), plano(e.detail.slice(8))];
    if (tipo === 'confirm') { if (/pesta/.test(t) && Date.now() - cerrando < 1500) e.preventDefault(); return; }
    if (!pedido || !/limite de pesta|cerrar alguna pesta/.test(t)) return;
    e.preventDefault(); const p = pedido;
    setTimeout(() => {
      if (pedido !== p) return; // ya se tocó otra cosa
      if (!p.otra && liberar(p.i, 0)) { p.otra = true; setTimeout(() => { if (pedido === p) pulsar(p.i.el); }, 250); return; }
      if (fondo?.actual) { fondo.cola = []; return leido(); } // leer por detrás no vale una recarga
      if (Date.now() - (+dato('uax-recargo') || 0) > 20e3 && recargar(p.i)) return;
      ponerCarga(false); if (dejado) { dejado.tarda = true; pintar(); }
    });
  }
  function retomar() { // después de recargar: la pantalla pedida aparece de una vez, sin pasar por Hoy
    if (modelo.tipo !== 'academico') return;
    try { reabre = JSON.parse(sessionStorage.getItem('uax-reabrir')); sessionStorage.removeItem('uax-reabrir'); } catch { reabre = null; }
    if (!reabre) return; vista = 'pagina'; actual = reabre.t; camino = reabre.camino ?? []; cargando = true;
    const d = dejado = { m: null, d: null, tarda: false }; relojEspera = setTimeout(() => { if (dejado === d) { reabre = null; d.tarda = true; pintar(); } }, 15e3);
  }
  function seguirReabrir() {
    if (!reabre) return; const i = items().find((x) => x.texto === reabre.t); if (i) { reabre = null; dejado = null; pedir(i); return pintar(); }
    const g = reabre.g && !reabre.toco && items().find((x) => x.texto === reabre.g); if (g) { reabre.toco = true; pulsar(g.el); }
  }
  // El portal deja a la vista el apartado anterior hasta que responde: mientras tanto no se muestra.
  const docDe = (m) => { try { return m?.contentDocument; } catch { return null; } };
  // Mientras la página llega, el marco es un recuadro blanco. Las que quedan con el diseño del portal cuentan cuando ya tienen algo que mostrar.
  const marcoListo = (m) => {
    const d = docDe(m); if (!d) return true; // otro sitio
    const u = d.documentElement?.dataset.uax; if (u === 'on') return true;
    return u !== 'espera' && (u || !UAX.enApp) && d.readyState === 'complete' && d.URL !== 'about:blank' && !!d.body && (d.body.tagName === 'FRAMESET' || !!d.body.textContent.trim() || !!d.querySelector('img,embed,object,iframe,canvas'));
  };
  let lento = false, mostrado = null; // mostrado: si el marco de la última pintura estaba listo
  const vigilar = () => { clearTimeout(relojEspera); lento = false; relojEspera = setTimeout(() => { if (dejado) dejado.tarda = true; else if (vista === 'pagina' && !marcoListo(modelo.marco)) lento = true; else return; pintar(); }, 15e3); };
  function estadoMarco(e) {
    if (e.target !== modelo?.marco || vista !== 'pagina' || mostrado === null || fuera()) return;
    const listo = marcoListo(e.target); if (listo === mostrado) return;
    if (!listo) { ponerCarga(true); vigilar(); } pintar();
  }
  // Un marco recién creado puede estrenar su página en la misma ventana vacía, y ahí el sistema no vuelve a correr la app: se corre desde aquí.
  const revivir = (m) => {
    const d = docDe(m); if (!UAX.enApp || !d?.documentElement || d.documentElement.dataset.uax || !/^https?:/.test(d.URL)) return;
    try { m.contentWindow.eval(`(${uaxGuion})()`); } catch { d.documentElement.dataset.uax = 'off'; }
  };
  const pedir = (i) => {
    if (fuera()) { dejado = null; return; } // se muestra la copia
    const m = modelo.marco; ponerCarga(!!fondo?.actual || cargando);
    if (fondo?.actual) { fondo.luego = i; dejado = { m, d: docDe(m), tarda: false }; return; } // hay una lectura a medias: lo tocado va en cuanto termine
    dejado = m && rotulos.get(m) !== i.texto ? { m, d: docDe(m), tarda: false } : null; vigilar(); abrirPestana(i);
  };
  const sigueElViejo = () => { if (fondo?.luego || reabre) return true; if (dejado && (modelo.marco !== dejado.m || docDe(dejado.m) !== dejado.d)) dejado = null; return !!dejado; };
  const volver = () => {
    sentido = -1; quiereNotas = 0; const x = camino.pop() ?? { vista: 'inicio' }; vista = x.vista; if (vista !== 'pagina') return;
    const i = items().find((k) => k.texto === x.actual); if (!i) { vista = 'inicio'; camino = []; return; }
    actual = x.actual; if (dejado || !modelo.marco || rotulos.get(modelo.marco) !== actual) pedir(i);
  };
  const SEMESTRE = /notas .*(actual|semestre)/, deNotas = (t) => SEMESTRE.test(plano(t)) || /^calificaciones$/.test(plano(t));
  // Lo último que se abrió desde Todo; Semana y Notas ya tienen su botón.
  const ultimas = () => { try { return JSON.parse(localStorage.getItem('uax-ultimas')) ?? []; } catch { return []; } }, n9 = (i) => !/^horario$/.test(plano(i.texto)) && !deNotas(i.texto);
  const abrir = (i) => {
    if (modelo.fuera) { hoja = null; sentido = 1; pasarA('pagina', i.texto); return pintar(); }
    quiereNotas = 0; const hijos = modelo.menu.items.some((x) => x.grupo === i.texto);
    if (i.esGrupo) { if (!i.grupo) { abierto = i.texto; hoja = 'grupo'; } if (i.grupo || !hijos) pulsar(i.el); pintar(); return; }
    // Algunos servicios traen sus opciones después de tocarlos: se espera un momento y, si no llegan, se abre la página.
    if (hijos || /^(calificaciones|vacacional|certificados|hoja de vida)$/.test(plano(i.texto))) {
      abierto = i.texto; hoja = 'grupo'; if (!hijos) { abrirPestana(i); setTimeout(() => { if (hoja === 'grupo' && abierto === i.texto && !modelo.menu?.items.some((x) => x.grupo === i.texto)) { hoja = null; pasarA('pagina', i.texto); pintar(); } }, 2500); } pintar(); return;
    }
    const orden = [/^horario$/, SEMESTRE], lugar = (t) => { const n = orden.findIndex((re) => re.test(plano(t))); return n < 0 ? 9 : n; };
    sentido = vista === 'pagina' && lugar(i.texto) < lugar(actual) || vista === 'todo' && lugar(i.texto) < 9 ? -1 : 1;
    setTimeout(() => { try { if (modelo.marco && modelo.marco.contentDocument?.readyState !== 'complete') ponerCarga(true); } catch { /* otro sitio */ } }, 160);
    if (n9(i)) try { localStorage.setItem('uax-ultimas', JSON.stringify([i.texto, ...ultimas().filter((t) => t !== i.texto)].slice(0, 2))); } catch { /* sin espacio */ }
    hoja = null; pasarA('pagina', i.texto); pedir(i); pintar();
  };
  // Notas va directo a las del semestre, aunque el portal las esconda dentro de «Calificaciones».
  const items = () => modelo.menu?.items ?? [], notasDe = () => items().find((i) => !i.esGrupo && SEMESTRE.test(plano(i.texto)));
  const padreNotas = () => items().find((i) => /^calificaciones/.test(plano(i.texto))) ?? items().find((i) => !i.grupo && /\bnotas\b/.test(plano(i.texto)));
  const irNotas = () => {
    const n = notasDe(), p = padreNotas(); if (n) return abrir(n); if (!p) return; if (modelo.fuera) return abrir(p);
    if (items().some((x) => x.grupo === p.texto)) return abrir(p);
    const pedido = quiereNotas = Date.now(); ponerCarga(true); abrirPestana(p);
    setTimeout(() => { if (quiereNotas !== pedido) return; quiereNotas = 0; ponerCarga(false); if (items().some((x) => x.grupo === p.texto) || p.esGrupo) return abrir(p); pasarA('pagina', p.texto); pintar(); }, 2500);
  };
  const seguirNotas = () => { if (!quiereNotas) return; const n = notasDe(); if (n) abrir(n); };
  // ---------- Ponerse al día ----------
  // En la app, al llegar se pasa solo a Académico y ahí se leen horario, notas y pagos de a uno, por detrás de Hoy.
  // Cada marco anota lo suyo (ver anotar). Se hace una vez por apertura y se detiene mientras el estudiante usa otra pantalla.
  let pasando = false; // del Campus a Académico: la pantalla de carga sigue puesta
  let fondo = null; // { cola, actual: { k, texto, m }, luego: lo que se tocó mientras tanto, reloj }
  const PASOS = [['horario', () => items().find((x) => /^horario$/.test(plano(x.texto)))], ['notas', () => notasDe()], ['pagos', () => items().find((x) => /^liquidacion|^pagos?$/.test(plano(x.texto)))],
    // Lo demás que solo se consulta va al final y se renueva cada doce horas.
    ...[/^deudas?$/, /^consultar matricula$/, /^consultar pensum$/].map((re) => [re.source, () => items().find((x) => re.test(plano(x.texto)) && !(Date.now() - copias[x.texto]?.cuando < 12 * 3600e3))])];
  const unaVez = (k) => { try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, 1); return true; } catch { return false; } };
  function ponerseAlDia() {
    if (!UAX.enApp || !principal || !a.on || fuera()) return;
    if (modelo.tipo === 'login') sessionStorage.removeItem('uax-pasa');
    else if (modelo.tipo === 'campus') { const p = modelo.apps.find((x) => /^academico estudiante/.test(plano(x.texto))); if (p && unaVez('uax-pasa')) { pasando = true; setTimeout(() => pulsar(p.el), 300); setTimeout(() => { pasando = false; pintar(); }, 9e3); } }
    else if (modelo.tipo === 'academico' && !fondo && items().length && unaVez('uax-dia')) { fondo = { cola: [...PASOS] }; setTimeout(leerSiguiente, 150); }
  }
  const buscando = (k) => !!fondo && !fondo.elige && (fondo.actual?.k === k || fondo.cola.some((x) => x[0] === k));
  function leerSiguiente() {
    if (!fondo || fondo.actual || fondo.elige) return;
    if (vista !== 'inicio' || document.hidden || fuera()) { setTimeout(leerSiguiente, 2000); return; }
    const paso = fondo.cola.shift(); if (!paso) { fondo = null; pintar(); return; }
    const [k, cual] = paso, i = cual(), padre = !i && k === 'notas' && padreNotas(), pide = (x) => { fondo.actual.texto = x.texto; fondo.actual.docs = [...document.querySelectorAll('iframe')].map(docDe); abrirPestana(x); };
    if (!i && !padre) return leerSiguiente();
    fondo.actual = { k }; fondo.reloj = setTimeout(leido, 12e3); pide(i || padre);
    // El portal trae las opciones de «Calificaciones» después de tocarla. Si no llegan ni abre una página, se sigue con lo demás.
    if (padre) { let n = 0; const mira = setInterval(() => { const x = notasDe(), mio = fondo?.actual?.k === k; if (mio && !fondo.actual.m && !x && ++n < 12) return; clearInterval(mira); if (mio && !fondo.actual.m) { if (x) pide(x); else leido(); } }, 250); }
    pintarLuego();
  }
  function llegoMarco(m) { // un marco grande terminó de cargar; si es una página de paso, llegará otra
    if (!fondo?.actual || fondo.actual.leida || m.matches('#seccionArbol') || m.offsetWidth <= 250) return;
    fondo.actual.m = m; clearTimeout(fondo.reloj); fondo.reloj = setTimeout(leido, 900);
  }
  // La página avisa en cuanto tiene su tabla: así no se espera por imágenes ni por si llega algo más.
  function yaLlego(e) {
    const m = e.target; if (!fondo?.actual?.docs || fondo.actual.docs.includes(docDe(m)) || m.matches('#seccionArbol') || m.offsetWidth <= 250) return;
    fondo.actual.m = m; fondo.actual.leida = true; clearTimeout(fondo.reloj); fondo.reloj = setTimeout(leido, 60);
  }
  function leido() {
    if (!fondo?.actual) return;
    const { m, texto } = fondo.actual, i = vista === 'pagina' && fondo.luego?.texto === actual && fondo.luego; clearTimeout(fondo.reloj); fondo.actual = fondo.luego = null;
    if (m) { rotulos.set(m, texto); m.dataset.uaxTitulo = texto; copiarDe(m, texto); if (!programa) UAX.guardar({ programa: { t: '', de: [] } }); } // el portal no preguntó
    conocido = true;
    if (i) { dejado = null; ponerCarga(false); if (m && texto === i.texto) modelo = leerPagina(); else pedir(i); }
    if (i) pintar(); else pintarLuego(); setTimeout(leerSiguiente, 50);
  }
  const dato = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }; // promedio y deuda: solo mientras dura la sesión
  // ---------- Copia para ver sin conexión ----------
  // Cada página de consulta que se lee deja aquí sus textos: { título: { cuando, bs, prom, debe } }. Se borra al cerrar sesión o si entra otra persona.
  // Lo que sirve para hacer trámites o tiene datos personales no se copia.
  let copias = {};
  const sinRed = !!document.querySelector('meta[name=uax-sin-red]'); // la página que carga la app cuando no hay conexión (MainActivity.java)
  const fuera = () => UAX.enApp && (!!modelo?.fuera || !navigator.onLine);
  const SIN_COPIA = /en linea|inclusion|cancelar|demanda|propuesta|practica|certific|hoja de vida|datos personales/;
  const copiarDe = (m, t) => docDe(m)?.dispatchEvent(new CustomEvent('uax-copiar', { detail: t }));
  async function copiar(t) { // en la página que tiene los datos; la principal le dice el título
    if (!UAX.enApp || !t || modelo?.tipo !== 'pagina' || SIN_COPIA.test(plano(t)) || UAX.leerPrograma(modelo)) return;
    const solo = (ps) => ps.filter((p) => p.c === 'texto').map((p) => ({ c: 'texto', texto: p.texto, ...(p.bien && { bien: true }) }));
    const bs = UAX.podar(modelo.bloques, t, sessionStorage.getItem(recuerdo)).map((b) => (b.t === 'datos' ? { t: b.t, ancho: b.ancho, cab: b.cab.map((c) => ({ texto: c.texto, col: c.col, span: c.span })), filas: b.filas.map((f) => ({ grupo: f.grupo, tr: null, celdas: f.celdas.map(solo) })) }
      : b.t === 'pares' ? { t: b.t, pares: b.pares.map((x) => ({ rot: x.rot, ps: solo(x.ps) })).filter((x) => x.ps.length) } : b.t === 'linea' ? { t: b.t, ps: solo(b.ps) } : b)).filter((b) => !(b.ps && !b.ps.length) && !(b.pares && !b.pares.length));
    if (!bs.some((b) => b.t === 'pares' || b.t === 'datos' && b.filas.length) || JSON.stringify(bs).length > 4e5) return;
    const hay = (await UAX.api.storage.local.get('copias')).copias ?? {}, { prom, debe } = cifrasDe(t);
    await UAX.guardar({ copias: { ...hay, [t]: { cuando: Date.now(), bs, prom, debe } } }).catch(() => {}); // sin espacio
  }
  const guardada = (k) => Object.values(copias).filter((c) => c[k] != null).sort((x, y) => y.cuando - x.cuando)[0];
  const cuandoFue = (t) => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? `hoy, ${d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}` : `el ${d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}`; };
  const alConectar = () => { if (modelo.fuera) { if (vista === 'inicio') entrar(); return; } const i = vista === 'pagina' && items().find((x) => x.texto === actual); if (i && rotulos.get(modelo.marco) !== actual) pedir(i); pintar(); ponerseAlDia(); };
  // ---------- Permisos ----------
  // El anuncio sale una vez, en la primera instalación (Android lo dice en __uaxNueva), cuando ya se ve Hoy.
  let saludada = true, permisos = null, pedidos = false;
  const toca = () => UAX.enApp && principal && globalThis.__uaxNueva && !saludada && !hoja && !mapa && modelo?.tipo === 'academico' && !modelo.fuera && vista === 'inicio' && !conociendo() && !fondo?.elige;
  const saludar = () => { saludada = true; hoja = 'permisos'; UAX.guardar({ bienvenida: true }); UAX.nativo({ permisos: 'estado' }); };
  function verPermisos() {
    const p = permisos ?? {}, todos = p.avisos && p.ubicacion && p.bateria, fin = todos || pedidos;
    const uno = (si, i, t, d) => h('div', { class: 'permiso' + (si ? ' si' : '') }, h('i', { class: 'cuadro' }, icono(si ? 'hecho' : i)), h('div', {}, h('b', {}, t + (si ? ': listo' : '')), h('small', {}, d)));
    return h('div', { class: 'permisos' }, h('div', { class: 'lamina', style: (({ c1, cm, c2 }) => `background:linear-gradient(${c1},${cm} 55%,${c2})`)(UAX.colores(a)) }, UAX.miniatura(a, 'recorta')),
      h('p', {}, todos ? 'Todo listo. Ya puedes usar la app completa.' : pedidos ? 'Puedes seguir así. La app te vuelve a pedir lo que falte cuando lo necesite.' : 'Para que todo funcione bien, la app necesita tres permisos. Android te va a preguntar por ellos.'),
      h('div', { class: 'lista' }, uno(p.avisos, 'campana', 'Notificaciones', 'Te avisamos de tus clases, parciales y entregas.'), uno(p.ubicacion, 'lugar', 'Ubicación', 'Ves dónde estás en el mapa de la Sede Norte. No se guarda ni se envía.'), uno(p.bateria, 'pila', 'Segundo plano', 'El ahorro de batería no frena tus avisos y tu sesión dura más.')),
      h('button', { class: 'btn p ancho', type: 'button', onclick: fin ? abrirHoja(null) : () => { pedidos = true; UAX.nativo({ permisos: 'pedir' }); } }, fin ? 'Empezar' : 'Dar permisos'), !fin && h('button', { class: 'btn ancho', type: 'button', onclick: abrirHoja(null) }, 'Ahora no'));
  }
  // ---------- Programa ----------
  // El portal pregunta el programa antes de abrir casi todo. Si hay uno solo se pasa sin preguntar; si hay varios, se elige una vez al entrar.
  // `programa` = { t: el elegido, de: los que ofrece el portal }.
  let conocido = !UAX.enApp || !principal || sinRed || !!dato('uax-dia'), paso = false;
  const conociendo = () => !conocido && !programa && modelo.tipo === 'academico' && vista === 'inicio';
  if (!conocido) setTimeout(() => { conocido = true; if (modelo) pintar(); }, 12e3);
  function pasarPrograma() { // en la página que trae la pregunta
    if (paso || !a.on) return;
    const p = UAX.leerPrograma(modelo); if (!p) { if (!principal && modelo.tipo === 'pagina' && modelo.bloques.length) sessionStorage.removeItem('uax-prog'); return; }
    const de = p.opciones.map((o) => o.t), una = de.length === 1 ? p.opciones[0] : p.opciones.find((o) => o.t === programa?.t), decir = (d) => { try { frameElement?.dispatchEvent(new CustomEvent('uax-programa', { bubbles: true, detail: d })); } catch { /* otro sitio */ } };
    const recordar = (o) => { if (o && !(de.length === 1 && programa?.de.length > 1) && (programa?.t !== o.t || programa.de.join() !== de.join())) UAX.guardar({ programa: programa = { t: o.t, de } }); };
    p.boton.addEventListener('click', () => recordar(p.opciones.find((o) => o.k === p.lista.selectedIndex)));
    if (!una) return decir({ elige: de });
    if (sessionStorage.getItem('uax-prog')) return; // ya se intentó y el portal volvió a preguntar: queda a la vista
    sessionStorage.setItem('uax-prog', 1); paso = true; raizHtml.dataset.uaxPaso = 1; recordar(una); decir({ pasa: 1 });
    if (p.lista.selectedIndex !== una.k) { p.lista.selectedIndex = una.k; avisar(p.lista, 'input', 'change'); }
    setTimeout(() => pulsar(p.boton), 60); setTimeout(() => { paso = false; delete raizHtml.dataset.uaxPaso; pintar(); }, 12e3);
  }
  function preguntaron(e) { // en la pantalla principal, que lee por detrás
    const { pasa, elige } = e.detail; if (pasa) ponerCarga(true); if (!fondo?.actual) return;
    clearTimeout(fondo.reloj); if (pasa) { fondo.reloj = setTimeout(leido, 12e3); if (conociendo()) { conocido = true; pintar(); } return; }
    const i = fondo.luego; fondo.cola.unshift(PASOS.find((x) => x[0] === fondo.actual.k)); fondo.actual = fondo.luego = null; fondo.elige = elige; conocido = true;
    if (i) { dejado = null; ponerCarga(false); pedir(i); } pintar();
  }
  const cambiarPrograma = (t) => { // lo ya leído era del otro programa
    if (t === programa.t) return; for (const k of ['uax-prom', 'uax-debe']) sessionStorage.removeItem(k);
    UAX.guardar({ programa: { ...programa, t } }); const i = vista === 'pagina' && items().find((x) => x.texto === actual);
    if (fondo) fondo.cola = [...PASOS]; else { fondo = { cola: [...PASOS] }; setTimeout(leerSiguiente, 300); } if (i) pedir(i);
  };
  function pPrograma() {
    return { hijos: [ciel('¿Cuál es tu programa?', '', '', true), h('div', { class: 'cuerpo' }, h('div', { class: 'lista' }, fondo.elige.map((t) => renglon({ t: UAX.titulo(t), i: 'grado', f: () => UAX.guardar({ programa: { t, de: fondo.elige } }) }))), h('p', { class: 'nota-l' }, 'Lo eliges una sola vez. Si cambias de programa, lo ajustas en Temas.'))] };
  }
  const nombre = () => a.apodo || (modelo.nombre || sessionStorage.getItem(recuerdo) || '').toLowerCase().split(' ').slice(0, 1).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('');
  const abrirHoja = (n) => () => { hoja = n; if (n === 'ajustes') pedirCuenta(); pintar(); };
  const foto = () => UAX.avatar({ ...a, nombre: nombre() }, '', { type: 'button', 'aria-label': 'Apariencia y foto', onclick: abrirHoja('ajustes') });
  // Mapa y Temas, siempre arriba. En las cabeceras bajitas van solo los iconos.
  const accesos = (chico) => h('div', { class: 'accesos' + (chico ? ' chico' : '') }, [['Mapa', 'edificio', 'Mapa de la Sede Norte', () => abrirMapa()], ['Temas', 'paleta', 'Cambiar apariencia', abrirHoja('ajustes')]].map(([t, i, n, f]) => h('button', { type: 'button', 'aria-label': n, onclick: f }, icono(i), h('span', {}, t))));
  const dicho = (t, sub) => h('div', { class: 'dice' }, h('h1', { class: t.length > 32 ? 'largo' : '' }, t), sub && h('p', {}, sub));
  const fechaHoy = () => { const t = new Date().toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', ''); return `${t[0].toUpperCase()}${t.slice(1)} ${new Date().getDate()}`; };
  // El paisaje del tema con el texto arriba.
  const ciel = (t, sub, cl = '', alto) => UAX.escena(a, h('div', { class: 'ciel ' + cl }, h('div', { class: 'alto' }, alto ? h('b', {}, fechaHoy()) : h('span'), accesos(), alto && foto()), dicho(t, sub), UAX.orilla(a)));
  const saludo = (t) => ciel(nombre() ? `Hola, ${nombre()}` : 'Hola', t, '', true);
  const fila = (t, i, f, cl = 'item', x = {}) => h('button', { class: cl, type: 'button', onclick: f, ...x }, icono(i), h('span', {}, t));
  const listaMenu = () => items().map((i) => fila(i.texto, ico(i.texto), () => abrir(i), 'item' + (i.grupo ? ' hijo' : ''), { 'aria-current': actual === i.texto && vista === 'pagina' ? 'page' : null }));
  // Las demás pantallas llevan un recorte quieto del mismo paisaje.
  const cabecera = (t, atras) => h('div', { class: 'cabe' }, UAX.miniatura(a, 'recorta'), h('div', { class: 't' }, atras && h('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver', onclick: atras }, icono('atras')), h('h1', { class: t.length > 22 ? 'largo' : '' }, t), !atras && accesos(true)), UAX.orilla(a));

  // ---------- Recordatorios ----------
  let programa = null, avisos = UAX.AVISOS, horarioU = null, permiso = null;
  let borrador = UAX.nuevoAviso(), borrado = false;
  const cargarAvisos = async () => { const x = await UAX.api.storage.local.get(['avisos', 'horarioU', 'programa', 'bienvenida', ...(principal ? ['copias'] : [])]); // la copia puede pesar mucho y solo la muestra la principal
    saludada = !!x.bienvenida; copias = x.copias ?? {}; programa = x.programa ?? null; avisos = { ...UAX.AVISOS, ...x.avisos }; horarioU = x.horarioU ?? null; };
  const sincronizar = () => { if (UAX.enApp && principal) UAX.nativo({ recordatorios: UAX.listaAvisos(avisos, horarioU) }); };
  const abrirRecordatorios = () => { borrado = false; hoja = 'recordatorios'; UAX.nativo?.({ estadoAvisos: 1 }); pedirCuenta(); pintar(); };
  // Desde una página dentro de un marco se le pide a la pantalla principal.
  const pedirRecordatorios = () => { if (principal) return abrirRecordatorios(); try { frameElement.dispatchEvent(new CustomEvent('uax-recordatorios', { bubbles: true })); } catch { /* otro sitio */ } };
  const cifrasDe = (t) => {
    const n = !/histor|habilit|vacacion/.test(plano(t)) && modelo.bloques?.map(UAX.leerNotas).filter(Boolean), pr = n?.length === 1 ? UAX.promedio(n[0]) : null, pg = (modelo.bloques ?? []).map(UAX.leerPagos).filter((x) => x != null);
    return { prom: pr?.toFixed(1), debe: pg.length ? String(pg.reduce((s, x) => s + x, 0)) : undefined };
  };
  // El horario se guarda al verlo, solo si cambió. Uno vacío no borra el que ya había.
  const anotar = () => {
    try { // el promedio y lo que se debe se muestran en Hoy; se olvidan al terminar la sesión
      const { prom, debe } = cifrasDe(barra()); if (prom != null) sessionStorage.setItem('uax-prom', prom); if (debe != null) sessionStorage.setItem('uax-debe', debe);
      if (/^(login|vencida)$/.test(modelo.tipo)) { sessionStorage.removeItem('uax-prom'); sessionStorage.removeItem('uax-debe'); }
    } catch { /* sin espacio */ }
    if (!UAX.enApp) return;
    const b = modelo.bloques?.find(UAX.esHorario), clases = b ? UAX.leerHorario(b) : [];
    if (clases.length && JSON.stringify(clases) !== JSON.stringify(horarioU?.clases)) UAX.guardar({ horarioU: horarioU = { leido: Date.now(), clases } });
    // Si entra otra persona, lo guardado no es suyo. Se comparan huellas de las palabras del nombre, no el nombre.
    const quien = modelo.tipo === 'academico' && plano(modelo.nombre).split(' ').filter((x) => x.length > 2).map((x) => [...x].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7));
    if (quien?.length > 1) UAX.api.storage.local.get('dueno').then(({ dueno }) => {
      if (dueno && dueno.filter((x) => quien.includes(x)).length < 2) UAX.guardar({ avisos: null, horarioU: null, programa: null, copias: null, dueno: quien }), localStorage.removeItem('uax-ultimas'); else if (!dueno) UAX.guardar({ dueno: quien });
    });
  };
  const verRecordatorios = () => UAX.recordatorios(avisos, horarioU, permiso, borrado, {
    nuevo: () => { borrador = UAX.nuevoAviso(); abrirHoja('aviso')(); }, editar: (p) => { const f = new Date(p.fecha), y = new Date(); borrador = { ...UAX.nuevoAviso(), id: p.id, titulo: p.titulo, dia: new Date(f.getFullYear(), f.getMonth(), f.getDate()).getTime(), min: f.getHours() * 60 + f.getMinutes(), antes: [p.antes].flat(), mes: Math.max(0, (f.getFullYear() - y.getFullYear()) * 12 + f.getMonth() - y.getMonth()) }; abrirHoja('aviso')(); },
    bateria: cuenta && cuenta.libre === false && (() => UAX.nativo({ segundoPlano: 1 })), guardar: (x) => UAX.guardar({ avisos: x }), activar: () => UAX.nativo({ pedirAvisos: 1 }), ajustes: () => UAX.nativo({ ajustesAvisos: 1 }),
    probar: () => { UAX.nativo({ probarAviso: 1 }); UAX.nativo({ mensaje: 'Cierra la app: el aviso llega en 10 segundos.' }); },
    borrar: () => { if (!borrado) { borrado = true; return pintar(); } borrado = false; UAX.guardar({ avisos: null, horarioU: null }); }
  });
  globalThis.UAXNativo?.addEventListener?.('message', (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if ('entrar' in m) return ponerCuenta(m.entrar);
    if ('cuenta' in m) { const igual = JSON.stringify(cuenta) === JSON.stringify(m.cuenta); cuenta = m.cuenta; return alSaberCuenta(igual); }
    if ('permisos' in m) permisos = m.permisos; else if ('avisos' in m) permiso = m.avisos; else if ('guardado' in m) { excel = m.guardado ? 'listo' : 'error'; if (a.sonido) UAX.sonar(m.guardado ? 'si' : 'no'); } else return;
    if (modelo) pintar();
  });

  // ---------- Recordar mi cuenta ----------
  // Android guarda la contraseña cifrada y decide cuándo toca entrar sola. Aquí solo se llena la entrada del portal.
  let cuenta = null, entrando = false;
  const pedirCuenta = () => { if (UAX.enApp) UAX.nativo?.({ cuenta: 'estado' }); };
  // La pantalla de carga: aquí se dibuja una y Android pone otra igual encima, que sigue mientras el portal pasa de página en página.
  const empezarCarga = () => { if (entrando) return; entrando = true; pintar(); UAX.nativo?.({ entrando: 1 }); setTimeout(() => { if (entrando) { entrando = false; pintar(); } }, 15e3); };
  const usarCuenta = () => { empezarCarga(); UAX.nativo({ cuenta: 'usar' }); };
  const enCarga = location.pathname === '/uniatlantico/uax-carga';
  const pEntrando = () => { const c = ciel('Preparando tu campus', 'Un momento, por favor', 'plena'); c.querySelector('.alto').remove(); c.querySelector('.dice').append(h('div', { class: 'viaje', role: 'status', 'aria-label': 'Cargando' }, h('i'), h('span', {}, UAX.marca(a)))); return { hijos: [c] }; };
  function ponerCuenta(c) {
    const f = modelo?.form; if (!c || !f) { entrando = false; cuenta = { ...cuenta, usuario: '', auto: false }; if (modelo) pintar(); return; }
    f.dataset.sola = 1; f.querySelector('[name=usuario]').value = c.usuario; f.querySelector('[type=password]').value = c.clave; f.querySelector('[type=submit]').click(); delete f.dataset.sola;
  }
  function alSaberCuenta(igual) {
    if (!modelo) return;
    if (modelo.tipo === 'login') { if (a.cuenta && cuenta.auto && !modelo.error && !entrando) return usarCuenta(); }
    // Una sola vez por minuto: si volver a entrar no sirvió, queda el botón.
    else if (modelo.tipo === 'vencida' && a.cuenta && cuenta.auto && Date.now() - (+sessionStorage.getItem('uax-paso') || 0) > 60000) { sessionStorage.setItem('uax-paso', Date.now()); return entrar(); }
    if (!igual) pintar();
  }
  const cerrarSesion = () => { if (UAX.enApp) UAX.nativo({ cuenta: 'parar' }); fondo = null; UAX.guardar({ copias: null }); pulsar(modelo.salir); };

  // ---------- Hoy ----------
  const irA = (re) => { const i = items().find((x) => re.test(plano(x.texto))); return i && (() => abrir(i)); };
  const textoHoy = () => {
    const q = horarioU?.clases.length ? UAX.queSigue(horarioU.clases.map((c) => (c.hasta ? c : { ...c, hasta: new Date(horarioU.leido + 140 * 864e5).toISOString().slice(0, 10) }))) : null, hola = nombre() ? `Hola, ${nombre()}` : 'Hola';
    return [dicho(q?.titulo || hola, q ? q.sub || (q.titulo ? '' : 'No tienes clases esta semana') : '¿Qué necesitas hoy?'), q];
  };
  function tuDia(q) {
    const semana = irA(/^horario$/); if (!semana && !q) return null;
    if (!q) return UAX.enApp ? h('button', { class: 'puerta', type: 'button', id: 'dia', onclick: semana }, icono('horario'), h('span', {}, 'Abre tu semana', h('small', {}, 'Así sabremos qué clase te toca y a qué hora.')), flecha()) : null;
    const t = q.tira;
    return h('button', { class: 'carta tudia', type: 'button', id: 'dia', disabled: !semana, onclick: semana }, h('span', { class: 'par' }, h('b', {}, 'Tu día'), h('span', { class: 'rot' }, q.libre)),
      t && h('span', { class: 'tira', 'aria-hidden': 'true' }, t.clases.map((c) => h('i', { class: c.sigue ? 'p' : '', style: `left:${c.x}%;width:${c.w}%` })), h('u', { style: `left:${t.ahora}%` }, UAX.marca(a))), t && h('span', { class: 'hs' }, t.horas.map((x) => h('span', {}, x))));
  }
  let turno = UAX.esNoche(a);
  const alDia = () => { // el reloj del inicio y el cambio de luz
    if (document.hidden || !activo || !modelo || !a.on) return;
    if (UAX.esNoche(a) !== turno) return pintar();
    const v = vista === 'inicio' && sombra.querySelector('.hoy .dice'); if (!v || modelo.tipo !== 'academico') return;
    const [t, q] = textoHoy(), viejo = sombra.querySelector('#dia'), n = tuDia(q); if (v.textContent !== t.textContent) v.replaceWith(t); if (viejo && n && viejo !== sombra.activeElement) viejo.replaceWith(n);
  };
  setInterval(alDia, 20e3);

  // Todo, repartido en carpetas: cada una abre un panel con sus opciones.
  const CARPETAS = [['Materias', 'libro'], ['Pagos y papeles', 'pagos'], ['Grado y cuenta', 'grado'], ['Más opciones', 'lista']];
  const opcion = (i) => ({ t: i.texto, i: ico(i.texto), f: () => abrir(i), extra: items().filter((x) => x.grupo === i.texto).map((x) => x.texto).join(' ') });
  function carpetas() {
    const usados = new Set(), l = GRUPOS.map(([t, re], k) => ({ t, i: CARPETAS[k][1], l: items().filter((i) => !i.grupo && !usados.has(i) && re.test(plano(i.texto)) && usados.add(i)).map(opcion) }));
    l.push({ t: 'Ajustes de la app', i: 'paleta', l: [UAX.enApp && { t: 'Recordatorios', i: 'campana', f: abrirRecordatorios }, { t: 'Apariencia', i: 'paleta', f: abrirHoja('ajustes'), extra: 'tema color letra foto cuenta sesion' }, { t: 'Mapa de la Sede Norte', i: 'edificio', f: abrirMapa, extra: 'salon bloque ubicacion campus' }].filter(Boolean) });
    return l.filter((c) => c.l.length);
  }
  const renglon = (o) => h('button', { class: 'ren op', type: 'button', onclick: o.f }, h('i', { class: 'cuadro' }, icono(o.i)), h('span', { lang: 'es' }, o.t), flecha());
  function pAcademico() {
    const it = items(), busca = (re) => it.find((i) => re.test(plano(i.texto)));
    const sinMenu = !it.length; // mientras llega el menú, cada pieza ya ocupa su lugar
    const inicio = () => {
      const [t, q] = textoHoy(), gp = guardada('prom'), gd = guardada('debe'), prom = dato('uax-prom') ?? gp?.prom, debe = dato('uax-debe') ?? gd?.debe, vieja = Math.min(...[dato('uax-prom') == null && gp?.cuando, dato('uax-debe') == null && gd?.cuando].filter(Boolean)), pagos = irA(/^liquidacion|^pagos?$/);
      const cifra = (rot, v, falta, f) => (f || sinMenu) && h('button', { class: 'carta cifra', type: 'button', disabled: !f, onclick: f }, h('span', { class: 'rot' }, rot), h('b', { class: v ? '' : 'sin' }, v || falta));
      const cielo = ciel('', '', 'hoy', true); cielo.querySelector('.dice').replaceWith(t);
      return [cielo, h('div', { class: 'cuerpo' }, fuera() && h('div', { class: 'carta sinred' }, h('p', {}, h('b', {}, 'Sin conexión'), 'Ves la copia guardada en este celular.'), modelo.fuera && h('button', { class: 'btn', type: 'button', onclick: entrar }, 'Reintentar')), tuDia(q) || sinMenu && h('div', { class: 'esq dia' }, h('i')), h('div', { class: 'cifras' }, cifra('Promedio', prom, sinMenu || buscando('notas') ? 'Buscando…' : 'Ver notas', padreNotas() || notasDe() ? irNotas : null), cifra('Por pagar', debe && (debe === '0' ? 'Nada' : dinero(debe)), sinMenu || buscando('pagos') ? 'Buscando…' : 'Ver pagos', pagos)),
        UAX.enApp && h('div', { class: 'lista' }, h('button', { class: 'ren', type: 'button', onclick: abrirRecordatorios }, icono('campana'), h('span', {}, 'Recordatorios'), flecha())), vieja < Infinity && h('p', { class: 'nota-l' }, `Actualizado ${cuandoFue(vieja)}`))]; // al final: aparece y se va sin mover nada
    };
    const todo = () => {
      const cs = carpetas(), de = cs.flatMap((c) => c.l), ult = ultimas().map((t) => items().find((i) => i.texto === t)).filter(Boolean).map(opcion);
      const pr = dato('uax-prom') ?? guardada('prom')?.prom, de2 = dato('uax-debe') ?? guardada('debe')?.debe, sabe = { Materias: pr && `Promedio ${pr}`, 'Pagos y papeles': de2 && (de2 === '0' ? 'Nada por pagar' : `Debes ${dinero(de2)}`) };
      const nada = h('p', { class: 'nota-l', role: 'status', hidden: true }, 'No hay ninguna opción con ese nombre.'), hallado = h('div', { class: 'lista', hidden: true });
      const quietas = [h('div', { class: 'carpetas' }, cs.map((c) => h('button', { class: 'carta carpeta', type: 'button', onclick: () => { abierto = c.t; hoja = 'carpeta'; pintar(); } }, h('span', { class: 'tapa' }, h('i', { class: 'cuadro' }, icono(c.i)), h('b', { class: 'cuantas', 'aria-label': `${c.l.length} opciones` }, c.l.length)), h('b', {}, c.t), sabe[c.t] && h('span', { class: 'clave' }, sabe[c.t]), h('small', {}, c.l.slice(0, 3).map((o) => o.t).join(', '))))),
        ult.length > 0 && h('section', { class: 'sec' }, h('h2', {}, 'Lo último que abriste'), h('div', { class: 'lista' }, ult.map(renglon))), modelo.salir && h('button', { class: 'btn q x', type: 'button', onclick: cerrarSesion }, icono('salir'), 'Cerrar sesión')].filter(Boolean);
      const filtrar = () => { const q = plano(buscado).trim(), l = q ? de.filter((o) => plano(o.t + ' ' + (o.extra ?? '')).includes(q)) : []; hallado.replaceChildren(...l.map(renglon)); hallado.hidden = !l.length; nada.hidden = !q || !!l.length; quietas.forEach((x) => { x.hidden = !!q; }); };
      const cuerpo = h('div', { class: 'cuerpo todas' }, h('label', { class: 'busca' }, icono('buscar'), h('input', { type: 'search', value: buscado, placeholder: 'Buscar una opción', 'aria-label': 'Buscar una opción', enterKeyHint: 'search', oninput: (e) => { buscado = e.target.value; filtrar(); } })), hallado, nada, quietas);
      if (buscado) filtrar(); return cuerpo;
    };
    const ir = (v) => () => { sentido = v === 'inicio' ? -1 : 1; quiereNotas = 0; buscado = ''; pasarA(v); pintar(); }, enPagina = (re) => vista === 'pagina' && re(actual), esHor = (t) => /^horario$/.test(plano(t));
    const SITIOS = [['Hoy', 'inicio', ir('inicio'), vista === 'inicio'], (sinMenu || irA(/^horario$/)) && ['Semana', 'horario', irA(/^horario$/), enPagina(esHor)], (sinMenu || padreNotas() || notasDe()) && ['Notas', 'notas', sinMenu ? null : irNotas, enPagina(deNotas)], ['Todo', 'menu', ir('todo'), vista === 'todo' || enPagina((t) => !esHor(t) && !deNotas(t))]].filter(Boolean);
    const otra = vista === 'pagina' && sigueElViejo(), sinLinea = vista === 'pagina' && fuera() && rotulos.get(modelo.marco) !== actual, sube = vista === 'pagina' && !otra && !sinLinea && modelo.marco, vieja = otra || !!sube && !marcoListo(sube), cop = (vieja || sinLinea) && copias[actual], conMarco = !vieja && sube, fijas = SITIOS.slice(1, -1).some((x) => x[3]);
    const cab = vista !== 'inicio' && cabecera(vista === 'todo' ? 'Todo' : esHor(actual) ? 'Tu semana' : deNotas(actual) ? 'Tus notas' : actual, vista === 'todo' || fijas ? null : () => { volver(); pintar(); });
    const medio = h('div', { class: 'fijo medio' + (vista === 'inicio' ? ' vistazo' : '') }, vista === 'inicio' ? inicio() : vista === 'todo' ? todo() : h('div', { class: 'cuerpo' }, cop && sinLinea && h('p', { class: 'nota-l', role: 'status' }, `Sin conexión. Copia guardada ${cuandoFue(cop.cuando)}`), cop && bloques(cop.bs), cop && !sinLinea && !dejado?.tarda && !lento && h('p', { class: 'flota', role: 'status' }, h('span', {}, `Buscando lo más reciente. Copia guardada ${cuandoFue(cop.cuando)}`)), sinLinea ? !cop && h('div', { class: 'carta' }, h('p', {}, 'No hay conexión y esta página aún no tiene copia. Se guarda la primera vez que la abres con internet.')) : !vieja ? bloques(modelo.bloques) : !(dejado?.tarda || lento) ? !cop && esqueleto() : h('div', { class: 'carta sec' }, h('p', {}, 'La universidad está tardando en responder.'), h('button', { class: 'btn p', type: 'button', onclick: () => { const i = items().find((x) => x.texto === actual); if (i) { pedir(i); pintar(); } } }, 'Intentar otra vez'))));
    const partes = [h('div', { class: 'fijo arriba' + (cab ? '' : ' vacia') + (cargando ? ' carga' : '') }, cab, h('i', { class: 'avance' })), !conMarco && medio,
      ancha ? h('div', { class: 'fijo lado' }, SITIOS.filter((x) => x[0] !== 'Todo' || vista === 'todo').map(([t, i, f, si]) => fila(t, i, f, 'item sitio', { disabled: !f, 'aria-current': si ? 'page' : null })), h('hr'), listaMenu(), h('hr'), fila('Mapa de la Sede Norte', 'edificio', abrirMapa), UAX.enApp && fila('Recordatorios', 'campana', abrirRecordatorios), fila('Apariencia', 'paleta', abrirHoja('ajustes')), modelo.salir && fila('Cerrar sesión', 'salir', cerrarSesion))
        : h('div', { class: 'fijo abajo' }, h('nav', { class: 'nav', 'aria-label': 'Principal' }, SITIOS.map(([t, i, f, si]) => h('button', { type: 'button', disabled: !f, 'aria-current': si ? 'page' : null, onclick: f }, h('i', { class: 'pil' }), icono(i), h('span', {}, t)))))];
    mostrado = sube ? !!conMarco : null;
    return { hijos: partes, conMarco, sube, copia: cop, medio, fija: true };
  }
  function pLogin() {
    const f = modelo.form;
    if (f.parentElement !== host) {
      f.slot = 'login';
      const u = f.querySelector('[name=usuario]'), c = f.querySelector('[type=password]');
      u.autocomplete = 'username'; u.autocapitalize = 'none'; u.setAttribute('autocorrect', 'off'); c.autocomplete = 'current-password'; u.placeholder = c.placeholder = '';
      const l = f.querySelectorAll('label.control-label'); if (l[0]) l[0].textContent = 'Usuario'; if (l[1]) l[1].textContent = 'Contraseña';
      if (UAX.enApp) { // se entrega al enviar; Android la guarda solo si el portal deja entrar
        f.addEventListener('submit', () => { if (!f.dataset.sola) UAX.nativo({ cuenta: 'escrita', usuario: u.value.trim(), clave: a.cuenta ? c.value : '' }); }, true);
        // El portal revisa los campos y después envía él mismo; si no los acepta, no hay nada que cargar.
        f.addEventListener('submit', (e) => setTimeout(() => { if (!e.defaultPrevented) empezarCarga(); }));
        f.submit = () => { empezarCarga(); HTMLFormElement.prototype.submit.call(f); };
        if (modelo.error) UAX.nativo({ cuenta: 'parar' });
      }
      host.append(f);
      document.head.append(h('style', {}, UAX.CSS_LOGIN));
    }
    if (entrando) return pEntrando();
    return { hijos: [h('div', { class: 'centro' }, ciel('Mi Campus UA', 'Entra con tu usuario del Campus IT', 'corto'),
      h('div', { class: 'carta caja' }, cuenta?.usuario && h('button', { class: 'btn p ancho', type: 'button', onclick: usarCuenta }, 'Entrar como ' + cuenta.usuario), h('slot', { name: 'login' }),
        h('p', { class: 'nota-l' }, UAX.enApp ? (a.cuenta ? 'Tu contraseña va directo a la universidad y queda cifrada en este celular para entrar sola. Lo cambias en Temas.' : 'Tu contraseña va directo a la universidad.') + ' Esta app no es oficial.' : 'Tu contraseña va directo a la universidad. Esta extensión no la guarda y no es oficial.')))] };
  }
  const ir = (u) => { const l = document.createElement('a'); l.href = u; l.target = '_top'; document.body.append(l); l.click(); };
  const entrar = () => ir(UAX.ENTRAR);
  function pVencida() {
    return { hijos: [h('div', { class: 'centro' }, ciel('Tu sesión terminó'), h('div', { class: 'carta caja' }, h('p', {}, 'La universidad cerró la sesión. No hiciste nada malo: pasa cuando dejas el portal quieto un rato.'), h('button', { class: 'btn p ancho', type: 'button', onclick: entrar }, 'Entrar de nuevo')))] };
  }
  const leerPagina = () => { const m = UAX.leerPagina(); if (sinRed) { // con copia guardada, la app se usa igual, solo para mirar
    const ts = Object.keys(copias); m.tipo = 'sinred'; if (ts.length) Object.assign(m, { tipo: 'academico', fuera: true, menu: { items: ts.map((texto) => ({ texto, el: null })) }, marco: undefined, apps: [], bloques: [], aviso: [], salir: null });
  } if (enCarga) m.tipo = 'entrando'; return m; };
  function pSinRed() {
    return { hijos: [h('div', { class: 'centro' }, ciel('No hay conexión', '', 'corto'), h('div', { class: 'carta caja' }, h('p', {}, 'Revisa tu internet. Si tienes, puede que la página de la universidad esté caída.'), h('button', { class: 'btn p ancho', type: 'button', onclick: entrar }, 'Reintentar'), h('button', { class: 'btn ancho', type: 'button', onclick: abrirMapa }, icono('edificio'), 'Mapa de la Sede Norte'), h('p', { class: 'nota-l' }, 'El mapa funciona sin internet.')))] };
  }
  // Ventana emergente del portal: la app la cierra sola con el mismo botón "Cerrar" del portal.
  const cerrarAviso = () => { if (modelo.cerrar) pulsar(modelo.cerrar); setTimeout(() => window.close(), 250); };
  function pOtroEquipo() {
    return { hijos: [h('div', { class: 'centro' }, ciel('Ya entraste'), h('div', { class: 'carta caja' }, h('p', {}, 'Se cerró la sesión que tenías abierta en otro equipo.'), h('button', { class: 'btn p ancho', type: 'button', onclick: cerrarAviso }, 'Continuar')))] };
  }
  function pCampus() {
    return { hijos: [saludo('Bienvenido a tu campus'), h('div', { class: 'cuerpo' }, h('section', { class: 'sec' }, h('h2', {}, 'Entrar a'), h('div', { class: 'puertas' }, modelo.apps.length ? modelo.apps.map((p) => h('button', { class: 'puerta', type: 'button', onclick: () => pulsar(p.el) }, icono(ico(p.texto)), h('span', {}, p.texto), flecha()))
        : h('button', { class: 'puerta', type: 'button', onclick: () => ir('/uniatlantico/academusoft/academicoEstudiante/inicioSeguro.jsp') }, icono('libro'), h('span', {}, 'Académico Estudiante'), flecha()))),
      modelo.acciones?.length > 0 && h('section', { class: 'sec' }, h('h2', {}, 'Tu cuenta'), h('div', { class: 'lista' }, modelo.acciones.map((x) => h('button', { class: 'ren', type: 'button', onclick: () => pulsar(x.el) }, icono({ a: 'alerta', c: 'editar', p: 'menu' }[plano(x.texto)[0]]), h('span', {}, x.texto), flecha())))),
      h('div', { class: 'ps' }, UAX.enApp && h('button', { class: 'btn', type: 'button', onclick: abrirRecordatorios }, icono('campana'), 'Recordatorios'), modelo.salir && h('button', { class: 'btn x', type: 'button', onclick: cerrarSesion }, 'Cerrar sesión')))] };
  }
  function pPagina() { if (paso) return { hijos: [h('div', { class: 'cuerpo' }, esqueleto())] }; return { hijos: [principal && cabecera(modelo.titulo || 'Mi Campus UA'), h('div', { class: 'cuerpo' }, bloques(modelo.bloques))] }; }

  // El panel se baja con el dedo, como en las apps del celular.
  function arrastrar(e) {
    if (ancha || !hoja || e.target.closest('button')) return;
    const cab = e.currentTarget, j = cab.parentElement, y0 = e.clientY, t0 = e.timeStamp; let d = 0;
    cab.setPointerCapture(e.pointerId); j.style.transition = 'none';
    cab.onpointermove = (m) => { d = Math.max(0, m.clientY - y0); j.style.transform = `translateY(${d}px)`; };
    cab.onpointerup = cab.onpointercancel = (u) => {
      cab.onpointermove = cab.onpointerup = cab.onpointercancel = null;
      if (u.type === 'pointerup' && (d > 110 || (d > 24 && d / (u.timeStamp - t0) > .5))) return abrirHoja(null)();
      j.style.transition = 'transform .3s var(--cajon)'; j.style.transform = '';
    };
  }
  function verHoja() {
    const marco = (t, ...c) => h('div', { class: 'velo', onclick: (e) => { if (e.target === e.currentTarget && !modelo.aviso?.length) abrirHoja(null)(); } }, h('div', { class: 'hoja', role: 'dialog', 'aria-modal': 'true', 'aria-label': t }, h('header', { onpointerdown: arrastrar }, h('h2', {}, t), hoja && h('button', { class: 'redondo', type: 'button', 'aria-label': 'Cerrar', onclick: abrirHoja(hoja === 'aviso' ? 'recordatorios' : null) }, icono('quitar'))), ...c));
    if (hoja === 'ajustes') return marco('Apariencia', UAX.ajustes(a, { alternar: () => UAX.guardar({ on: false }), programa, cambiarPrograma, cuenta, olvidar: () => { UAX.nativo({ cuenta: 'olvidar' }); } }));
    if (hoja === 'permisos') return marco('Antes de empezar', verPermisos());
    if (hoja === 'recordatorios') return marco('Recordatorios', verRecordatorios());
    if (hoja === 'aviso') return marco(borrador.id ? 'Cambiar recordatorio' : 'Nuevo recordatorio', UAX.editarAviso(avisos, borrador, permiso, { pintar, guardar: (x) => UAX.guardar({ avisos: x }), activar: () => UAX.nativo({ pedirAvisos: 1 }), listo: abrirHoja('recordatorios') }));
    if (hoja === 'carpeta' && modelo.menu) { const c = carpetas().find((x) => x.t === abierto); if (c) return marco(c.t, h('div', { class: 'lista' }, c.l.map(renglon))); }
    if (hoja === 'grupo' && modelo.menu) {
      const l = modelo.menu.items.filter((i) => i.grupo === abierto);
      return marco(abierto, l.length ? h('div', { class: 'lista' }, l.map((i) => h('button', { class: 'ren', type: 'button', onclick: () => abrir(i) }, icono(ico(i.texto)), h('span', {}, i.texto), flecha()))) : esqueleto());
    }
    if (modelo.aviso?.length) return marco('Aviso', bloques(modelo.aviso));
    return null;
  }

  // ---------- Dibujo ----------
  let activo = true, claveVista = '', hojaAntes = null, temaAntes = '';
  let relojPinta, conCopia = false; // si lo que se ve es la copia guardada
  const pintarLuego = () => { clearTimeout(relojPinta); relojPinta = setTimeout(pintar, 90); }; // lo que se lee por detrás junta sus cambios en un dibujo
  function pintar() {
    clearTimeout(relojPinta); if (!activo) return;
    if (toca()) saludar();
    ponerBordes();
    if (!a.on) { raizHtml.dataset.uax = 'off'; soltarMarco(); if (modelo?.form?.slot) return location.reload(); delete host.dataset.hueco;
      lienzo.replaceChildren(...(principal ? [h('button', { class: 'volver', type: 'button', onclick: () => UAX.guardar({ on: true }) }, 'Volver a Mi Campus')] : [])); return; }
    raizHtml.dataset.uax = 'on';
    ancha = a.modo === 'telefono' ? false : a.modo === 'escritorio' || innerWidth >= 820;
    const foco = [...lienzo.querySelectorAll('input,select,textarea,button')].indexOf(sombra.activeElement), sc = lienzo.firstChild?.scrollTop ?? 0, sm = sombra.querySelector('.medio')?.scrollTop ?? 0, sh = sombra.querySelector('.hoja')?.scrollTop ?? 0;
    const pilAntes = sombra.querySelector('.nav [aria-current]')?.getBoundingClientRect().left;
    const p = { entrando: pEntrando, login: pLogin, vencida: pVencida, sinred: pSinRed, otroEquipo: pOtroEquipo, campus: pCampus, academico: vista === 'inicio' && fondo?.elige ? pPrograma : conociendo() ? pEntrando : pAcademico, pagina: pPagina }[modelo.tipo]();
    const app = h('div', { class: 'app' + (ancha ? ' ancha' : '') + (p.conMarco ? ' hueco' : '') }, p.hijos, verHoja());
    UAX.vestir(app, a); UAX.vestir(host, a);
    if (a.modo === 'telefono' && innerWidth > 520 && principal && !p.conMarco) { app.style.width = '430px'; app.style.margin = '0 auto'; lienzo.style.cssText = `position:absolute;inset:0;background:${UAX.colores(a).linea}`; } else lienzo.style.cssText = 'position:absolute;inset:0' + (p.conMarco ? ';pointer-events:none' : '');
    host.toggleAttribute('data-hueco', !!p.conMarco);
    // Se anima solo al llegar a una pantalla o abrir un panel, no en cada redibujo.
    const clave = [modelo.tipo, modelo.tipo === 'academico' ? '' : modelo.titulo, vista, vista === 'pagina' ? actual : fondo?.elige ? 'programa' : ''].join('|'), abierta = hoja || (modelo.aviso?.length ? 'aviso' : null), vieja = !abierta && hojaAntes && sombra.querySelector('.velo');
    const nueva = clave !== claveVista; if (claveVista) pos.set(claveVista, [sc, sm]); app.style.setProperty('--s', sentido);
    if (nueva && principal) app.classList.add(modelo.tipo === 'pagina' || vista !== 'inicio' || (claveVista && modelo.tipo === 'academico') ? 'pasa' : 'entra');
    const otra = abierta !== hojaAntes;
    if (abierta && otra) app.classList.add('abre');
    turno = UAX.esNoche(a); fondear(a); const ropa = a.tema + turno; if (temaAntes && temaAntes !== ropa) app.classList.add('cambia');
    if (mapa && (ropa !== temaAntes || ancha !== mapa.el.classList.contains('ancha'))) mapa.vestir(a, ancha);
    claveVista = clave; hojaAntes = abierta; temaAntes = ropa;
    lienzo.append(app); UAX.heredarEscena(app); while (lienzo.firstChild !== app) lienzo.firstChild.remove();
    if (vieja) { vieja.classList.add('sale'); vieja.inert = true; app.append(vieja); setTimeout(() => vieja.remove(), 250); }
    const pil = app.querySelector('.nav [aria-current]'); // la marca de la barra viaja hasta la pestaña nueva
    if (pil && pilAntes != null && !calma.matches) { const x = pilAntes - pil.getBoundingClientRect().left; if (x) { pil.querySelector('.pil').animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 320, easing: CURVA }); pil.querySelector('.ico').animate([{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 320, easing: CURVA }); } }
    if (esTope) UAX.nativo?.({ dibujada: 1 });
    const llego = () => principal && !pasando && !conociendo() && !(modelo.tipo === 'login' && entrando) && !/^(pagina|entrando)$/.test(modelo.tipo);
    if (llego()) requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { if (llego()) UAX.nativo?.({ listo: 1 }); }, 120))); // ya dibujada; las páginas de paso no cuentan
    if (p.fija) {
      const arr = p.medio.isConnected && vista === 'inicio' ? 0 : app.querySelector('.arriba').offsetHeight, ab = app.querySelector('.abajo')?.offsetHeight ?? 0, lado = app.querySelector('.lado'), izq = lado ? 280 + (parseFloat(host.style.getPropertyValue('--si')) || 0) : 0;
      if (lado) { lado.style.cssText = `top:0;bottom:0;left:0;width:${izq}px`; app.querySelector('.arriba').style.left = izq + 'px'; }
      p.medio.style.top = arr + 'px'; p.medio.style.left = izq + 'px'; p.medio.style.setProperty('--ab', ab + 'px'); // el contenido pasa por debajo de la barra
      if (p.sube) levantar(modelo.marco, !!p.conMarco, conCopia, sm, arr, izq, innerWidth - izq, innerHeight - arr - ab); else soltarMarco();
      if (vista !== 'pagina' || !p.conMarco) conCopia = !!p.copia;
    } else soltarMarco();
    const [s1, s2] = nueva ? pos.get(clave) ?? [0, 0] : [sc, sm]; // cada pantalla recuerda por dónde ibas
    app.scrollTop = s1; const m = app.querySelector('.medio'); if (m) m.scrollTop = s2; const j = app.querySelector('.hoja'); if (j) j.scrollTop = otra ? 0 : sh; // un panel nuevo empieza arriba
    if (foco >= 0) lienzo.querySelectorAll('input,select,textarea,button')[foco]?.focus({ preventScroll: true });
  }
  function soltarMarco() { document.querySelectorAll('[data-uax-marco]').forEach((f) => f.removeAttribute('data-uax-marco')); }
  // El que aún no está listo toma ya su lugar, debajo de la app, para que la página se dibuje con su tamaño final.
  function levantar(f, listo, copia, sm, t, l, w, al) {
    const v = listo ? '' : 'espera';
    if (f.getAttribute('data-uax-marco') !== v) { soltarMarco(); f.setAttribute('data-uax-marco', v); if (listo) {
      // Si se estaba viendo la copia, la página la reemplaza en el mismo sitio y por donde iba; si no, aparece sin moverse.
      if (copia) { if (sm) try { f.contentDocument.querySelector('uax-app').shadowRoot.querySelector('.app').scrollTop = sm; } catch { /* otro sitio */ } } else if (!calma.matches) f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: CURVA });
    } }
    f.dataset.uaxTitulo = actual; rotulos.set(f, actual);
    for (const [k, v] of Object.entries({ t, l, w, h: al })) f.style.setProperty('--uax-' + k, v + 'px');
  }
  const huella = (m) => JSON.stringify(m, (k, v) => (v?.nodeType === 1 ? (k === 'el' && /^(SELECT|INPUT|TEXTAREA)$/.test(v.tagName) ? [v.value, v.checked, v.disabled, v.options?.length] : k === 'marco' ? v.name + v.id : 0) : k === 'x' ? 0 : v));
  const avisarLeida = () => { if (principal || paso || modelo.tipo !== 'pagina' || !modelo.bloques.some((b) => b.t === 'datos' && b.filas.length) || UAX.leerPrograma(modelo)) return; try { frameElement.dispatchEvent(new CustomEvent('uax-leida', { bubbles: true })); } catch { /* otro sitio */ } };
  let espera;
  function revisar() { clearTimeout(espera); espera = setTimeout(leerYpintar, 60); }
  const mirados = new WeakSet();
  function mirarMenu() { // el menú vive en otro documento: hay que vigilarlo aparte
    const d = modelo?.menu?.caja?.contentDocument;
    if (d?.body && !mirados.has(d)) { mirados.add(d); new MutationObserver(revisar).observe(d.body, { childList: true, subtree: true }); }
  }
  function leerYpintar() {
    if (!activo || modelo?.tipo === 'login') return;
    const n = leerPagina(), f = huella(n); setTimeout(mirarMenu);
    if (f === firma && modelo) { modelo = n.menu ? n : modelo; if (dejado && vista === 'pagina' && !sigueElViejo()) pintar(); seguirNotas(); seguirReabrir(); return; }
    const escribe = sombra.activeElement?.matches('input.ent,textarea.ent');
    if (escribe && modelo && Date.now() - ultimaTecla < 900) { clearTimeout(espera); espera = setTimeout(leerYpintar, 950); return; }
    firma = f; modelo = n; excel = ''; if (n.nombre) sessionStorage.setItem(recuerdo, n.nombre); pasarPrograma(); anotar(); pintar(); avisarLeida(); anotarSesion(); seguirNotas(); seguirReabrir(); ponerseAlDia();
  }
  // En la app: dónde retomar la sesión al reabrir. La respuesta al formulario no se puede volver a pedir; su inicio es index.jsp.
  let anotada;
  function anotarSesion() {
    if (!UAX.enApp || !principal || !/^(campus|login)$/.test(modelo.tipo)) return;
    const s = modelo.tipo === 'login' ? '' : location.pathname.replace(/val_user\.jsp$/, 'index.jsp') + (/val_user\.jsp$/.test(location.pathname) ? '' : location.search);
    if (s !== anotada) { anotada = s; UAX.nativo({ sesion: s, marco: !esTope }); }
  }
  let ultimaTecla = 0; host.addEventListener('input', () => { ultimaTecla = Date.now(); });

  // Algunas páginas (Matrícula en Línea) llegan vacías y el portal las llena después.
  const llegaContenido = (hay) => new Promise((r) => {
    let reloj; const mirar = () => { clearTimeout(reloj); reloj = setTimeout(() => { if (!hay()) return; o.disconnect(); r(); }, 60); }, o = new MutationObserver(mirar);
    o.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class'] }); addEventListener('load', mirar, { once: true });
  });
  await cargarAvisos();
  try {
    modelo = leerPagina();
    const sinNada = () => modelo.tipo === 'pagina' && !modelo.bloques.length;
    let vacia = sinNada();
    if (modelo.tipo === 'vencida' && principal && a.on && !document.referrer.includes('/academusoft/') && Date.now() - (+sessionStorage.getItem('uax-paso') || 0) > 60000) {
      sessionStorage.setItem('uax-paso', Date.now()); entrar(); return; // primera entrada: el aviso no significa nada malo
    }
    // Ese aviso es una página con solo una imagen: se deja oculta hasta que el portal pase a la siguiente.
    const hayLetras = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.data.trim() && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.tagName)) return true; return false; };
    const aviso = vacia && (/cargando su configuraci/i.test(document.body.textContent) || (!!document.querySelector('img') && !document.querySelector('a,input,select,textarea,button,iframe,object,embed') && !hayLetras()));
    if (vacia && !document.querySelector('iframe')) { raizHtml.dataset.uax = aviso ? 'espera' : 'off'; if (!principal) { await llegaContenido(() => { modelo = leerPagina(); return !sinNada(); }); vacia = false; } }
    if (modelo.tipo === 'otroEquipo' && a.on) {
      UAX.nativo?.({ mensaje: 'Se cerró tu sesión anterior en otro equipo.' });
      document.body.append(host); if (!UAX.enApp) pintar();
      setTimeout(cerrarAviso, UAX.enApp ? 0 : 1800); setTimeout(pintar, 1500); return; // si no se dejó cerrar, queda el botón
    }
    firma = huella(modelo); if (modelo.nombre) sessionStorage.setItem(recuerdo, modelo.nombre);
    document.body.append(host); mirarMenu(); pasarPrograma(); anotar(); sincronizar();
    if (principal) { document.addEventListener('uax-aviso', avisoPortal); document.addEventListener('uax-estado', estadoMarco); retomar(); document.addEventListener('uax-recordatorios', abrirRecordatorios); document.addEventListener('uax-programa', preguntaron); document.addEventListener('uax-leida', yaLlego); if (UAX.enApp) { addEventListener('online', alConectar); addEventListener('offline', () => pintar()); } }
    document.addEventListener('uax-copiar', (e) => copiar(e.detail)); avisarLeida();
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; alDia(); if (hoja === 'recordatorios') UAX.nativo?.({ estadoAvisos: 1 }); if (/^(ajustes|recordatorios)$/.test(hoja)) pedirCuenta(); });
    if (!vacia) pintar(); seguirReabrir();
    anotarSesion(); if (/^(login|vencida)$/.test(modelo.tipo)) pedirCuenta(); ponerseAlDia();
    new MutationObserver((ms) => { if (ms.some((m) => m.target !== host && !host.contains(m.target) && m.attributeName !== 'data-uax-marco' && !(m.target.hasAttribute?.('data-uax-marco')))) { clearTimeout(espera); espera = setTimeout(leerYpintar, 220); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'disabled', 'value', 'src'] });
  } catch (e) { console.error('[Mi Campus UA]', e); raizHtml.dataset.uax = 'off'; host.remove(); return; }

  addEventListener('resize', () => { if (!sombra.activeElement?.matches('input,textarea')) pintar(); });
  document.addEventListener('load', (e) => { if (e.target.tagName === 'IFRAME') revivir(e.target); if (e.target.tagName === 'IFRAME' && !docDe(e.target)?.documentElement?.dataset.uaxPaso) { if (e.target.hasAttribute('data-uax-marco')) ponerCarga(false); llegoMarco(e.target); const m = e.target; setTimeout(() => { if (vista === 'pagina' && modelo.marco === m && rotulos.get(m) === actual && !sigueElViejo()) copiarDe(m, actual); }, 900); } if (e.target.tagName === 'IFRAME') estadoMarco(e); if (e.target.tagName === 'IFRAME' || e.target.tagName === 'IMG') revisar(); }, true);
  document.addEventListener('uax-carga', () => ponerCarga(true));
  if (!principal) addEventListener('beforeunload', () => { try { frameElement.dispatchEvent(new CustomEvent('uax-carga', { bubbles: true })); } catch { /* otro sitio */ } });
  UAX.api.storage.onChanged.addListener(async (ch) => {
    // Guardar el horario o un recordatorio no cambia la apariencia: no hay que leer ni dibujar todo otra vez.
    if (Object.keys(ch).every((k) => ['avisos', 'horarioU', 'dueno', 'programa', 'copias', 'bienvenida'].includes(k))) {
      await cargarAvisos(); sincronizar(); if (fondo?.elige && programa?.t) { fondo.elige = null; pintar(); leerSiguiente(); } else if (hoja === 'recordatorios' || hoja === 'ajustes' && 'programa' in ch || ch.copias && !ch.copias.newValue) pintar(); else alDia(); return;
    }
    a = await UAX.leer(); anotarRopa(); ponerVista(); firma = ''; if (modelo.tipo === 'login') pintar(); else { modelo = leerPagina(); firma = huella(modelo); pintar(); } });

})();
