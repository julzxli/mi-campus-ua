// APP: dibuja la interfaz propia con los datos del lector.
(async () => {
  const { h, icono, plano } = UAX, raizHtml = document.documentElement;
  if (!raizHtml || raizHtml.tagName !== 'HTML') return;
  if (window.name === 'seccionArbol') { raizHtml.dataset.uax = 'off'; return; } // el menú lo dibuja la página que lo contiene
  const esTope = window === top;
  // El ancho de celular lo decide la página superior, aunque sea un marco.
  let a = await UAX.leer();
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
  if (!document.body || document.body.tagName === 'FRAMESET') { raizHtml.dataset.uax = 'off'; return; }

  // ¿Somos la pantalla principal? (tope, o un marco cuyos padres son solo <frameset>)
  const principal = (() => { try { for (let w = window; w !== w.parent; w = w.parent) if (w.parent.document.body?.tagName !== 'FRAMESET') return false; return true; } catch { return false; } })();
  if (!principal && (innerHeight < 60 || innerWidth < 200)) { raizHtml.dataset.uax = 'off'; return; }

  UAX.ponerFuentes();
  const host = document.createElement('uax-app'), sombra = host.attachShadow({ mode: 'open' }), lienzo = h('div');
  sombra.append(h('style', {}, UAX.CSS), lienzo);
  host.addEventListener('click', (e) => {
    if (!a.sonido) return;
    const el = e.composedPath()[0], b = el.closest?.('button,a,select,summary,input[type=checkbox],input[type=radio],input[type=submit]');
    if (!b) { if (el.classList?.contains('velo')) UAX.sonar('volver'); return; }
    if (b.type === 'checkbox' || b.type === 'radio') return UAX.sonar(b.checked ? 'si' : 'no');
    const t = plano(b.getAttribute('aria-label') || b.textContent || '');
    UAX.sonar(/cerrar sesion|salir|eliminar|quitar/.test(t) ? 'salir' : /volver|cerrar|inicio/.test(t) ? 'volver' : b.type === 'submit' || /entrar|ingresar|continuar|guardar/.test(t) ? 'si' : /menu|apariencia|horario|notas|pagos|calificaciones/.test(t) ? 'abrir' : 'toque');
  }, true);
  // El gesto de retroceder del celular: cierra el panel o vuelve al inicio. Devuelve false si no había a dónde volver.
  window.uaxAtras = () => {
    if (!host.isConnected || !modelo) return false;
    if (hoja) { if (modelo.aviso?.length) return true; hoja = null; } else if (vista === 'pagina') { sentido = -1; vista = 'inicio'; } else return false;
    if (a.sonido) UAX.sonar('volver'); pintar(); return true;
  };
  // El portal bloquea Retroceso, Shift y F-teclas: que no alcance nuestros campos.
  for (const ev of ['keydown', 'keyup', 'keypress', 'mouseup', 'contextmenu']) host.addEventListener(ev, (e) => e.stopPropagation());

  let modelo, vista = 'inicio', hoja = null, ancha = false, firma = '', dia = null, actual = '', abierto = '';
  const recuerdo = 'uax-nombre', pos = new Map(), calma = matchMedia('(prefers-reduced-motion:reduce)'), CURVA = 'cubic-bezier(.23,1,.32,1)';
  let sentido = 1, giro = 0; // hacia dónde se desliza la pantalla y el día del horario
  // Línea de avance bajo la cabecera mientras la universidad responde.
  let cargando = false, relojCarga;
  const ponerCarga = (v) => { cargando = v; clearTimeout(relojCarga); if (v) relojCarga = setTimeout(() => ponerCarga(false), 9000); sombra.querySelector('.arriba')?.classList.toggle('carga', v); };
  const esqueleto = () => h('div', { class: 'esq', role: 'status', 'aria-label': 'Cargando' }, h('i'), h('i'), h('i'));

  // ---------- Controles: cada uno acciona el original ----------
  const avisar = (el, ...evs) => evs.forEach((e) => el.dispatchEvent(new Event(e, { bubbles: true })));
  // En la app corremos en la página misma y el clic es directo: el marco del menú puede no tener el puente.
  const pulsar = (el) => { if (UAX.enApp) el.click(); else el.dispatchEvent(new CustomEvent('uax-pulsar', { bubbles: true })); setTimeout(revisar, 120); };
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
  const dinero = (t) => (/^\d{4,}$/.test(t) ? '$ ' + t.replace(/\B(?=(\d{3})+$)/g, '.') : t);
  const flecha = () => h('span', { class: 'ch', 'aria-hidden': 'true' }, icono('atras'));

  // ---------- Bloques ----------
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
    const hoy = (new Date().getDay() + 6) % 7, conHoy = cols.findIndex((c) => c[0] === hoy);
    if (dia == null || dia >= cols.length) dia = clases[conHoy]?.length ? conHoy : Math.max(0, clases.findIndex((c) => c.length));
    const hr = (c) => c.m && h('time', {}, h('b', {}, c.m[1]), h('span', {}, c.m[2]));
    const min = (s) => { const [x, y] = s.split(':'); return x * 60 + +y; };
    const det = (k) => k.det.length > 0 && h('div', { class: 'det' }, k.det.map((d) => h('span', {}, d)));
    const libre = (k, sig) => { const g = k.m && sig?.m ? min(sig.m[1]) - min(k.m[2]) : 0; return g >= 30 && h('p', { class: 'libre' }, `Libre${g >= 60 ? ` ${Math.floor(g / 60)} h` : ''}${g % 60 > 1 ? ` ${g % 60} min` : ''}`); };
    if (ancha) {
      const s = h('div', { class: 'semana' }, cols.map((c, i) => h('div', { class: 'dia' }, h('h3', {}, c[2]), clases[i].map((k) => h('div', { class: 'bl' }, hr(k), h('b', {}, k.mat), det(k), k.extra.map((p) => control(p)))))));
      s.style.setProperty('--n', cols.length); return h('div', { class: 'carta' }, s);
    }
    return h('div', { class: 'carta sec' }, h('div', { class: 'dias', role: 'group', 'aria-label': 'Día' }, cols.map((c, i) => h('button', { type: 'button', 'aria-pressed': String(i === dia), 'data-n': String(clases[i].length), 'data-hoy': c[0] === hoy ? '' : null, 'aria-label': c[2] + (c[0] === hoy ? ', hoy' : ''), onclick: () => { giro = Math.sign(i - dia); dia = i; pintar(); giro = 0; } }, c[2].slice(0, 3)))),
      clases[dia].length ? h('div', { class: 'agenda' + (giro ? ' gira-dia' : ''), style: `--s:${giro}` }, clases[dia].flatMap((k, i, l) => [h('div', { class: 'clase' }, hr(k) || h('span'), h('div', { class: 'cl' }, h('b', {}, k.mat), det(k), k.extra.map((p) => control(p)))), libre(k, l[i + 1])])) : h('p', { class: 'nota-l' }, 'No tienes clases este día.'));
  }
  function datos(b) {
    if (UAX.esHorario(b)) return [horario(b), UAX.enApp && h('button', { type: 'button', class: 'btn', onclick: pedirRecordatorios }, icono('campana'), 'Recordarme mis clases')];
    if (!b.filas.length) return h('div', { class: 'carta' }, h('p', { class: 'nota-l' }, 'No hay información para mostrar aquí.'));
    if (b.filas.length === 1) return h('div', { class: 'carta kv' }, b.cab.map((c, i) => (c.texto || b.filas[0].celdas[i].length) ? h('div', {}, h('span', { class: 'rot' }, c.texto), b.filas[0].celdas[i].length ? h('b', {}, valor(b.filas[0].celdas[i], c.texto)) : h('span', {}, '–')) : null));
    if (ancha) {
      let g = '';
      return h('div', { class: 'carta tabla' }, h('table', {}, h('thead', {}, h('tr', {}, b.cab.map((c) => h('th', { scope: 'col' }, c.texto)))),
        h('tbody', {}, b.filas.flatMap((f) => { const t = f.grupo !== g && f.grupo ? h('tr', { class: 'g' }, h('td', { colSpan: b.cab.length }, f.grupo)) : null; g = f.grupo; return [t, h('tr', {}, f.celdas.map((c, i) => h('td', {}, valor(c, b.cab[i].texto))), )]; }))));
    }
    // Celular: una tarjeta por fila; encabeza la columna que mejor la identifica.
    let kt = b.cab.findIndex((c) => /^(materia|asignatura|nombre|programa|requisito|concepto|descripcion)/.test(plano(c.texto)));
    if (kt < 0) kt = b.cab.findIndex((c, i) => c.texto && tx(b.filas[0].celdas[i]));
    return h('div', { class: 'filas' }, b.filas.map((f) => {
      const sel = f.celdas.flat().find((p) => p.c === 'marca');
      const notas = f.celdas.map((c, i) => [i, tx(c)]).filter(([i, t]) => i !== kt && soloTexto(f.celdas[i]) && UAX.esNota(b.cab[i].texto) && /^[0-5]([.,]\d+)?$/.test(t));
      const de = notas.find(([i]) => /^(definitiva|def\b|nota final|nota definitiva|promedio)/.test(plano(b.cab[i].texto))), cortes = notas.filter((n) => n !== de);
      const con = (re) => f.celdas.findIndex((c, i) => i !== kt && soloTexto(c) && re.test(plano(b.cab[i].texto)));
      const est = con(/^estado/), tot = con(/^(total|valor|saldo)/), usadas = new Set([...notas.map((n) => n[0]), est, tot]);
      const meta = notas.length ? f.celdas.map((c, i) => i).filter((i) => i !== kt && !usadas.has(i) && soloTexto(f.celdas[i]) && b.cab[i].texto && tx(f.celdas[i]).length < 14) : []; meta.forEach((i) => usadas.add(i));
      const pie = f.celdas.map((c, i) => (i !== kt && c.length && c.every((p) => p.c === 'boton') ? i : -1)).filter((i) => i >= 0); pie.forEach((i) => usadas.add(i));
      return h('div', { class: 'fila' }, f.grupo && h('span', { class: 'rot' }, f.grupo),
        h('div', { class: 'enc' }, sel && control(sel, tx(f.celdas[kt] ?? [])),
          h('div', { class: 'cabt' }, h('span', { class: 'cabz' }, kt >= 0 ? tx(f.celdas[kt]) : ''), meta.length > 0 && h('div', { class: 'det' }, meta.map((i) => h('span', {}, b.cab[i].texto + ' ' + tx(f.celdas[i]))))),
          de && h('div', { class: 'def' + (parseFloat(de[1].replace(',', '.')) < 3 ? ' baja' : '') }, h('b', {}, de[1]), h('span', {}, b.cab[de[0]].texto)),
          est >= 0 && estado(tx(f.celdas[est]))),
        tot >= 0 && h('div', { class: 'monto' }, h('b', {}, dinero(tx(f.celdas[tot]))), h('span', { class: 'rot' }, b.cab[tot].texto)),
        cortes.length > 0 && h('div', { class: 'cortes' }, cortes.map(([i, t]) => h('div', {}, h('span', {}, b.cab[i].texto), h('b', { class: parseFloat(t.replace(',', '.')) < 3 ? 'baja' : '' }, t)))),
        f.celdas.map((c, i) => {
          if (usadas.has(i)) return null;
          const ps = c.filter((p) => p !== sel && !(i === kt && p.c === 'texto')); if (!ps.length) return null;
          return b.cab[i].texto ? h('div', { class: 'par' + (ps.some((p) => ['campo', 'lista', 'area'].includes(p.c)) ? ' ctl' : '') }, h('span', { class: 'rot' }, b.cab[i].texto), valor(ps, b.cab[i].texto)) : grupo(ps);
        }), pie.length > 0 && h('div', { class: 'ps' }, pie.flatMap((i) => f.celdas[i]).map((p) => control(p))), f.tr && h('button', { type: 'button', class: 'btn', onclick: () => pulsar(f.tr) }, 'Abrir'));
    }));
  }
  // Encima de la tabla de notas: cuánto falta en cada materia y el botón del Excel.
  let excel = ''; // '', 'listo' o 'error'
  function tarjetaNotas(d) {
    const TONO = { 'Aprobada': ' ok', 'Ya la pasaste': ' ok', 'Vas bien': ' ok', 'Sin notas': '' };
    const descargar = () => {
      const datos = UAX.excelNotas(d, a.tema), nombreArchivo = `Mis notas ${new Date().toISOString().slice(0, 10)}.xlsx`;
      if (UAX.enApp) { let s = ''; for (let i = 0; i < datos.length; i += 8192) s += String.fromCharCode(...datos.subarray(i, i + 8192)); UAX.nativo({ guardar: { nombre: nombreArchivo, datos: btoa(s) } }); return; }
      const u = URL.createObjectURL(new Blob([datos], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })), l = h('a', { href: u, download: nombreArchivo }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 9000);
    };
    const pesos = d.cortes.every((c) => c.peso) && d.cortes.map((c) => `${c.nombre} ${Math.round(c.peso * 100)} %`).join(', ');
    return h('section', { class: 'sec' }, h('h2', {}, d.materias.some((m) => UAX.calcular(m, d.cortes).falta != null) ? 'Lo que te falta' : 'Cómo vas'), h('div', { class: 'carta sec' },
      h('div', {}, d.materias.map((m) => { const r = UAX.calcular(m, d.cortes); return h('div', { class: 'falta' }, h('span', {}, m.materia), r.falta > 0 && r.falta <= 5 && h('b', {}, r.falta.toFixed(1)), h('span', { class: 'est' + (TONO[r.estado] ?? ' av') }, r.estado)); })),
      h('p', { class: 'nota-l' }, pesos ? `El número es la nota mínima que necesitas en lo que queda para terminar con 3.0. Es un estimado: ${pesos}.` : d.materias.every((m) => m.definitiva) ? 'Se calculó con la definitiva que ya aparece en tus notas.' : 'No sabemos cuánto vale cada nota. Descarga el Excel y escribe los pesos en la segunda hoja.'),
      h('div', { class: 'ps' }, h('button', { type: 'button', class: excel === 'listo' ? 'btn' : 'btn p', onclick: descargar }, icono('descargar'), excel === 'listo' ? 'Descargar otra vez' : 'Descargar en Excel'), excel === 'listo' && [h('button', { type: 'button', class: 'btn p', onclick: () => UAX.nativo({ abrirArchivo: 1 }) }, 'Abrir'), h('button', { type: 'button', class: 'btn', onclick: () => UAX.nativo({ compartirArchivo: 1 }) }, 'Compartir')]),
      excel && h('p', { class: excel === 'error' ? 'error' : 'nota-l', role: 'status' }, excel === 'error' ? 'No se pudo guardar el Excel. Revisa si tienes espacio libre.' : 'Quedó en Descargas. Lleva tus notas, así que mira bien con quién lo compartes.')));
  }
  function bloque(b) {
    if (b.t === 'carga') return esqueleto();
    if (b.t === 'titulo') return h('h2', {}, b.texto);
    if (b.t === 'subtitulo') return h('h3', {}, b.texto);
    if (b.t === 'datos') return datos(b);
    if (b.t === 'pares') return h('div', { class: 'carta kv' }, b.pares.map((p) => h('div', {}, p.rot && h('span', { class: 'rot' }, p.rot), p.ps.length ? grupo(p.ps, p.rot) : '–')));
    return b.ps.every((p) => p.c === 'boton') ? grupo(b.ps) : h('div', { class: 'carta' }, grupo(b.ps));
  }
  // El título de la página ya está en la barra: no se repite.
  const marcoTitulo = () => { try { return window.frameElement?.dataset.uaxTitulo; } catch { return ''; } };
  const barra = () => (modelo.menu ? actual : esTope ? modelo.titulo : marcoTitulo()) || '';
  const bloques = (bs) => UAX.podar(bs, barra(), modelo.nombre || sessionStorage.getItem(recuerdo)).map((b) => { const d = UAX.leerNotas(b); return d ? [tarjetaNotas(d), bloque(b)] : bloque(b); });

  // ---------- Navegación ----------
  const ICO = [[/horario/, 'horario'], [/consultar matricula/, 'lista'], [/deuda/, 'alerta'], [/calific|nota/, 'notas'], [/liquid|deuda|pago/, 'pagos'], [/hoja de vida|datos pers/, 'persona'], [/pensum|materia/, 'libro'], [/inclusion|matricula/, 'mas'], [/cancelar/, 'quitar'], [/grado/, 'grado'], [/correo/, 'correo'], [/practica/, 'maletin'], [/demanda/, 'lista'], [/academico/, 'libro']];
  const ico = (t) => (/cancelar/.test(plano(t)) ? 'quitar' : /horario/.test(plano(t)) ? 'horario' : (ICO.find(([re]) => re.test(plano(t))) ?? [0, 'lista'])[1]);
  const GRUPOS = [['Mi semestre', /^(horario$|calificaciones|consultar matricula|consultar pensum)/], ['Matrícula y materias', /matricula en|oferta|horarios por|inclusion|cancelar|vacacional|demanda/], ['Pagos', /liquidacion|deudas/], ['Grado y documentos', /grado|certificad|practica/]];
  const abrir = (i) => {
    if (i.esGrupo) { if (!i.grupo) { abierto = i.texto; hoja = 'grupo'; } if (i.grupo || !modelo.menu.items.some((x) => x.grupo === i.texto)) pulsar(i.el); pintar(); return; }
    sentido = 1; const orden = [/^horario$/, /^(calificaciones|consultar notas)/, /^liquidacion/], lugar = (t) => orden.findIndex((re) => re.test(plano(t)));
    if (vista === 'pagina' && lugar(i.texto) >= 0 && lugar(i.texto) < lugar(actual)) sentido = -1;
    setTimeout(() => { try { if (modelo.marco && modelo.marco.contentDocument?.readyState !== 'complete') ponerCarga(true); } catch { /* otro sitio */ } }, 160);
    actual = i.texto; hoja = null; const tieneHijos = modelo.menu.items.some((x) => x.grupo === i.texto); if (!tieneHijos && !/^(calificaciones|vacacional|certificados|hoja de vida)$/.test(plano(i.texto))) vista = 'pagina'; else { hoja = 'menu'; } pulsar(i.el); pintar(); };
  const nombre = () => a.apodo || (modelo.nombre || sessionStorage.getItem(recuerdo) || '').toLowerCase().split(' ').slice(0, 1).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('');
  const abrirHoja = (n) => () => { hoja = n; pintar(); };
  const foto = () => UAX.avatar({ ...a, nombre: nombre() }, '', { type: 'button', 'aria-label': 'Apariencia y foto', onclick: abrirHoja('ajustes') });
  const saludo = (t) => UAX.escena(a.tema, h('div', { class: 'saludo' }, UAX.avatar({ ...a, nombre: nombre() }, 'gr', { type: 'button', 'aria-label': 'Apariencia y foto', onclick: abrirHoja('ajustes') }), h('div', {}, h('h1', {}, nombre() ? `Hola, ${nombre()}` : 'Hola'), h('p', {}, t))));
  const salir = () => modelo.salir && h('button', { class: 'redondo', type: 'button', 'aria-label': 'Cerrar sesión', onclick: () => pulsar(modelo.salir) }, icono('salir'));
  const listaMenu = () => modelo.menu.items.map((i) => h('button', { class: 'item' + (i.grupo ? ' hijo' : ''), type: 'button', 'aria-current': actual === i.texto && vista === 'pagina' ? 'page' : null, onclick: () => abrir(i) }, icono(ico(i.texto)), i.texto));
  const cabecera = (t, atras) => h('div', { class: 'cab' }, atras && h('button', { class: 'redondo', type: 'button', 'aria-label': 'Volver al inicio', onclick: atras }, icono('atras')), h('div', { class: 't' }, h('b', {}, t)), atras ? foto() : salir());

  // ---------- Recordatorios ----------
  let avisos = UAX.AVISOS, horarioU = null, permiso = null;
  const borrador = { titulo: '', fecha: '', antes: 0, borrar: false };
  const cargarAvisos = async () => { const x = await UAX.api.storage.local.get(['avisos', 'horarioU']); avisos = { ...UAX.AVISOS, ...x.avisos }; horarioU = x.horarioU ?? null; };
  const sincronizar = () => { if (UAX.enApp && principal) UAX.nativo({ recordatorios: UAX.listaAvisos(avisos, horarioU) }); };
  const abrirRecordatorios = () => { borrador.borrar = false; hoja = 'recordatorios'; UAX.nativo?.({ estadoAvisos: 1 }); pintar(); };
  // Desde una página dentro de un marco se le pide a la pantalla principal.
  const pedirRecordatorios = () => { if (principal) return abrirRecordatorios(); try { frameElement.dispatchEvent(new CustomEvent('uax-recordatorios', { bubbles: true })); } catch { /* otro sitio */ } };
  // El horario se guarda al verlo, solo si cambió. Uno vacío no borra el que ya había.
  const anotar = () => {
    if (!UAX.enApp) return;
    const b = modelo.bloques?.find(UAX.esHorario), clases = b ? UAX.leerHorario(b) : [];
    if (clases.length && JSON.stringify(clases) !== JSON.stringify(horarioU?.clases)) UAX.guardar({ horarioU: horarioU = { leido: Date.now(), clases } });
    // Si entra otra persona, lo guardado no es suyo. Se comparan huellas de las palabras del nombre, no el nombre.
    const quien = modelo.tipo === 'academico' && plano(modelo.nombre).split(' ').filter((x) => x.length > 2).map((x) => [...x].reduce((s, c) => (s * 31 + c.charCodeAt(0)) | 0, 7));
    if (quien?.length > 1) UAX.api.storage.local.get('dueno').then(({ dueno }) => {
      if (dueno && dueno.filter((x) => quien.includes(x)).length < 2) UAX.guardar({ avisos: null, horarioU: null, dueno: quien }); else if (!dueno) UAX.guardar({ dueno: quien });
    });
  };
  const verRecordatorios = () => UAX.recordatorios(avisos, horarioU, permiso, borrador, {
    pintar, guardar: (x) => UAX.guardar({ avisos: x }), activar: () => UAX.nativo({ pedirAvisos: 1 }), ajustes: () => UAX.nativo({ ajustesAvisos: 1 }),
    probar: () => { UAX.nativo({ probarAviso: 1 }); UAX.nativo({ mensaje: 'Cierra la app: el aviso llega en 10 segundos.' }); },
    borrar: () => { if (!borrador.borrar) { borrador.borrar = true; return pintar(); } borrador.borrar = false; UAX.guardar({ avisos: null, horarioU: null }); }
  });
  globalThis.UAXNativo?.addEventListener?.('message', (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if ('avisos' in m) permiso = m.avisos; else if ('guardado' in m) { excel = m.guardado ? 'listo' : 'error'; if (a.sonido) UAX.sonar(m.guardado ? 'si' : 'no'); } else return;
    if (modelo) pintar();
  });

  function pAcademico() {
    const it = modelo.menu.items, busca = (re) => it.find((i) => re.test(plano(i.texto)));
    const usados = new Set();
    const inicio = () => {
      const gs = GRUPOS.map(([t, re]) => [t, it.filter((i) => !i.grupo && !usados.has(i) && re.test(plano(i.texto)) && usados.add(i))]);
      const campana = UAX.enApp && h('div', { class: 'lista' }, h('button', { class: 'ren', type: 'button', onclick: abrirRecordatorios }, icono('campana'), h('span', {}, 'Recordatorios'), flecha()));
      gs.push(['Más opciones', it.filter((i) => !i.grupo && !usados.has(i))]);
      return [saludo('¿Qué necesitas hoy?'), h('div', { class: 'cuerpo' }, !it.length && esqueleto(), gs.filter((g) => g[1].length).map(([t, l]) => h('section', { class: 'sec' }, h('h2', {}, t), t === 'Mi semestre' ? h('div', { class: 'modulos' }, l.map((i) => h('button', { class: 'mod', type: 'button', onclick: () => abrir(i) }, icono(ico(i.texto)), i.texto)), campana) : h('div', { class: 'lista' }, l.map((i) => h('button', { class: 'ren', type: 'button', onclick: () => abrir(i) }, icono(ico(i.texto)), h('span', {}, i.texto), flecha()))))))];
    };
    const nav = h('nav', { class: 'nav', 'aria-label': 'Principal' }, [['Inicio', 'inicio', null], ['Horario', 'horario', busca(/^horario$/)], ['Notas', 'notas', busca(/^calificaciones/)], ['Pagos', 'pagos', busca(/^liquidacion/)], ['Menú', 'menu', 'menu']].map(([t, i, x]) => x === undefined ? null :
      h('button', { type: 'button', 'aria-current': (x === null ? vista === 'inicio' : vista === 'pagina' && x.texto === actual) ? 'page' : null, onclick: () => { if (x === null) { sentido = -1; vista = 'inicio'; pintar(); } else if (x === 'menu') abrirHoja('menu')(); else abrir(x); } }, h('i', { class: 'pil' }), icono(i), t)));
    const cab = cabecera(vista === 'pagina' ? actual : 'Mi Campus UA', vista === 'pagina' ? () => { sentido = -1; vista = 'inicio'; pintar(); } : null);
    const conMarco = vista === 'pagina' && modelo.marco;
    const medio = h('div', { class: 'fijo medio', style: 'overflow:auto;background:var(--fondo);left:0;right:0' }, vista === 'inicio' ? inicio() : h('div', { class: 'cuerpo' }, bloques(modelo.bloques)));
    const partes = [h('div', { class: 'fijo arriba' + (cargando ? ' carga' : '') }, cab, h('i', { class: 'avance' })), !conMarco && medio, ancha ? h('div', { class: 'fijo lado' }, listaMenu()) : h('div', { class: 'fijo abajo' }, nav)];
    return { hijos: partes, conMarco, medio, fija: true };
  }
  function pLogin() {
    const f = modelo.form;
    if (f.parentElement !== host) {
      f.slot = 'login';
      const u = f.querySelector('[name=usuario]'), c = f.querySelector('[type=password]');
      u.autocomplete = 'username'; u.autocapitalize = 'none'; u.setAttribute('autocorrect', 'off'); c.autocomplete = 'current-password'; u.placeholder = c.placeholder = '';
      const l = f.querySelectorAll('label.control-label'); if (l[0]) l[0].textContent = 'Usuario'; if (l[1]) l[1].textContent = 'Contraseña';
      host.append(f);
      document.head.append(h('style', {}, UAX.CSS_LOGIN));
    }
    return { hijos: [h('div', { class: 'centro' }, UAX.escena(a.tema, h('div', { class: 'arte' }, h('h1', {}, 'Mi Campus UA'), h('p', {}, 'Entra con tu usuario del Campus IT'))),
      h('div', { class: 'carta caja' }, h('slot', { name: 'login' }), h('p', { class: 'nota-l' }, `Tu contraseña va directo a la universidad. ${UAX.enApp ? 'Esta app' : 'Esta extensión'} no la guarda y no es oficial.`)),
      h('div', { class: 'aparte' }, h('button', { class: 'btn q', type: 'button', onclick: abrirHoja('ajustes') }, icono('paleta'), 'Cambiar apariencia')))] };
  }
  const ir = (u) => { const l = document.createElement('a'); l.href = u; l.target = '_top'; document.body.append(l); l.click(); };
  const entrar = () => ir(UAX.ENTRAR);
  function pVencida() {
    return { hijos: [h('div', { class: 'centro' }, UAX.escena(a.tema, h('div', { class: 'arte' }, h('h1', {}, 'Tu sesión terminó'))), h('div', { class: 'carta caja' }, h('p', {}, 'La universidad cerró la sesión. No hiciste nada malo: pasa cuando dejas el portal quieto un rato.'), h('button', { class: 'btn p ancho', type: 'button', onclick: entrar }, 'Entrar de nuevo')))] };
  }
  // Ventana emergente del portal: la app la cierra sola con el mismo botón "Cerrar" del portal.
  const cerrarAviso = () => { if (modelo.cerrar) pulsar(modelo.cerrar); setTimeout(() => window.close(), 250); };
  function pOtroEquipo() {
    return { hijos: [h('div', { class: 'centro' }, UAX.escena(a.tema, h('div', { class: 'arte' }, h('h1', {}, 'Ya entraste'))), h('div', { class: 'carta caja' }, h('p', {}, 'Se cerró la sesión que tenías abierta en otro equipo.'), h('button', { class: 'btn p ancho', type: 'button', onclick: cerrarAviso }, 'Continuar')))] };
  }
  function pCampus() {
    return { hijos: [saludo('Bienvenido a tu campus'), h('div', { class: 'cuerpo' }, h('section', { class: 'sec' }, h('h2', {}, 'Entrar a'), h('div', { class: 'puertas' }, modelo.apps.length ? modelo.apps.map((p) => h('button', { class: 'puerta', type: 'button', onclick: () => pulsar(p.el) }, icono(ico(p.texto)), h('span', {}, p.texto), flecha()))
        : h('button', { class: 'puerta', type: 'button', onclick: () => ir('/uniatlantico/academusoft/academicoEstudiante/inicioSeguro.jsp') }, icono('libro'), h('span', {}, 'Académico Estudiante'), flecha()))),
      modelo.acciones?.length > 0 && h('section', { class: 'sec' }, h('h2', {}, 'Tu cuenta'), h('div', { class: 'lista' }, modelo.acciones.map((x) => h('button', { class: 'ren', type: 'button', onclick: () => pulsar(x.el) }, icono({ a: 'alerta', c: 'editar', p: 'menu' }[plano(x.texto)[0]]), h('span', {}, x.texto), flecha())))),
      h('div', { class: 'ps' }, UAX.enApp && h('button', { class: 'btn', type: 'button', onclick: abrirRecordatorios }, icono('campana'), 'Recordatorios'), h('button', { class: 'btn', type: 'button', onclick: abrirHoja('ajustes') }, icono('paleta'), 'Cambiar apariencia'), modelo.salir && h('button', { class: 'btn x', type: 'button', onclick: () => pulsar(modelo.salir) }, 'Cerrar sesión')))] };
  }
  function pPagina() { return { hijos: [principal && cabecera(modelo.titulo || 'Mi Campus UA'), h('div', { class: 'cuerpo' }, bloques(modelo.bloques))] }; }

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
    const marco = (t, ...c) => h('div', { class: 'velo', onclick: (e) => { if (e.target === e.currentTarget && !modelo.aviso?.length) abrirHoja(null)(); } }, h('div', { class: 'hoja', role: 'dialog', 'aria-modal': 'true', 'aria-label': t }, h('header', { onpointerdown: arrastrar }, h('h2', {}, t), hoja && h('button', { class: 'redondo', type: 'button', 'aria-label': 'Cerrar', onclick: abrirHoja(null) }, icono('quitar'))), ...c));
    if (hoja === 'ajustes') return marco('Apariencia', UAX.ajustes(a, { alternar: () => UAX.guardar({ on: false }) }));
    if (hoja === 'recordatorios') return marco('Recordatorios', verRecordatorios());
    if (hoja === 'menu' && modelo.menu) return marco('Menú', h('div', {}, listaMenu()), modelo.salir && h('button', { class: 'btn x', type: 'button', onclick: () => pulsar(modelo.salir) }, icono('salir'), 'Cerrar sesión'));
    if (hoja === 'grupo' && modelo.menu) {
      const l = modelo.menu.items.filter((i) => i.grupo === abierto);
      return marco(abierto, l.length ? h('div', { class: 'lista' }, l.map((i) => h('button', { class: 'ren', type: 'button', onclick: () => abrir(i) }, icono(ico(i.texto)), h('span', {}, i.texto), flecha()))) : esqueleto());
    }
    if (modelo.aviso?.length) return marco('Aviso', bloques(modelo.aviso));
    return null;
  }

  // ---------- Dibujo ----------
  let activo = true, claveVista = '', hojaAntes = null, temaAntes = '';
  function pintar() {
    if (!activo) return;
    if (!a.on) { raizHtml.dataset.uax = 'off'; soltarMarco(); if (modelo?.form?.slot) return location.reload(); delete host.dataset.hueco;
      lienzo.replaceChildren(...(principal ? [h('button', { class: 'volver', type: 'button', onclick: () => UAX.guardar({ on: true }) }, 'Volver a Mi Campus')] : [])); return; }
    raizHtml.dataset.uax = 'on';
    ancha = a.modo === 'telefono' ? false : a.modo === 'escritorio' || innerWidth >= 820;
    const foco = [...sombra.querySelectorAll('input,select,textarea,button')].indexOf(sombra.activeElement), sc = lienzo.firstChild?.scrollTop ?? 0, sm = sombra.querySelector('.medio')?.scrollTop ?? 0, sh = sombra.querySelector('.hoja')?.scrollTop ?? 0;
    const pilAntes = sombra.querySelector('.nav [aria-current]')?.getBoundingClientRect().left;
    const p = { login: pLogin, vencida: pVencida, otroEquipo: pOtroEquipo, campus: pCampus, academico: pAcademico, pagina: pPagina }[modelo.tipo]();
    const app = h('div', { class: 'app' + (ancha ? ' ancha' : '') + (p.conMarco ? ' hueco' : '') }, p.hijos, verHoja());
    UAX.vestir(app, a); UAX.vestir(host, a);
    if (a.modo === 'telefono' && innerWidth > 520 && principal && !p.conMarco) { app.style.width = '430px'; app.style.margin = '0 auto'; lienzo.style.cssText = `position:absolute;inset:0;background:${UAX.TEMAS[a.tema]?.linea}`; } else lienzo.style.cssText = 'position:absolute;inset:0' + (p.conMarco ? ';pointer-events:none' : '');
    host.toggleAttribute('data-hueco', !!p.conMarco);
    // Se anima solo al llegar a una pantalla o abrir un panel, no en cada redibujo.
    const clave = [modelo.tipo, modelo.titulo, vista, actual].join('|'), abierta = hoja || (modelo.aviso?.length ? 'aviso' : null), vieja = !abierta && hojaAntes && sombra.querySelector('.velo');
    const nueva = clave !== claveVista; if (claveVista) pos.set(claveVista, [sc, sm]); app.style.setProperty('--s', sentido);
    if (nueva) app.classList.add(modelo.tipo === 'pagina' || vista === 'pagina' || (claveVista && modelo.tipo === 'academico') ? 'pasa' : 'entra');
    if (abierta && abierta !== hojaAntes) app.classList.add('abre');
    if (temaAntes && temaAntes !== a.tema) app.classList.add('cambia');
    claveVista = clave; hojaAntes = abierta; temaAntes = a.tema;
    lienzo.replaceChildren(app);
    if (vieja) { vieja.classList.add('sale'); vieja.inert = true; app.append(vieja); setTimeout(() => vieja.remove(), 250); }
    const pil = app.querySelector('.nav [aria-current]'); // la marca de la barra viaja hasta la pestaña nueva
    if (pil && pilAntes != null && !calma.matches) { const x = pilAntes - pil.getBoundingClientRect().left; if (x) { pil.querySelector('.pil').animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 320, easing: CURVA }); pil.querySelector('.ico').animate([{ transform: 'scale(.8)' }, { transform: 'none' }], { duration: 320, easing: CURVA }); } }
    if (esTope) UAX.nativo?.({ dibujada: 1 });
    if (principal && modelo.tipo !== 'pagina') requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => UAX.nativo?.({ listo: 1 }), 120))); // ya dibujada; las páginas de paso no cuentan
    if (p.fija) {
      const arr = app.querySelector('.arriba').offsetHeight, ab = app.querySelector('.abajo')?.offsetHeight ?? 0, lado = app.querySelector('.lado'), izq = lado ? 280 : 0;
      if (lado) lado.style.cssText = `top:${arr}px;bottom:0;left:0;width:${izq}px`;
      p.medio.style.top = arr + 'px'; p.medio.style.bottom = ab + 'px'; p.medio.style.left = izq + 'px';
      if (p.conMarco) levantar(modelo.marco, arr, izq, innerWidth - izq, innerHeight - arr - ab); else soltarMarco();
    } else soltarMarco();
    const [s1, s2] = nueva ? pos.get(clave) ?? [0, 0] : [sc, sm]; // cada pantalla recuerda por dónde ibas
    app.scrollTop = s1; const m = app.querySelector('.medio'); if (m) m.scrollTop = s2; const j = app.querySelector('.hoja'); if (j) j.scrollTop = sh;
    if (foco >= 0) sombra.querySelectorAll('input,select,textarea,button')[foco]?.focus({ preventScroll: true });
  }
  function soltarMarco() { document.querySelectorAll('[data-uax-marco]').forEach((f) => f.removeAttribute('data-uax-marco')); }
  function levantar(f, t, l, w, al) {
    if (!f.hasAttribute('data-uax-marco')) { soltarMarco(); f.setAttribute('data-uax-marco', ''); if (!calma.matches) f.animate([{ opacity: 0, transform: `translateX(${sentido * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: CURVA }); }
    f.dataset.uaxTitulo = actual;
    for (const [k, v] of Object.entries({ t, l, w, h: al })) f.style.setProperty('--uax-' + k, v + 'px');
  }
  const huella = (m) => JSON.stringify(m, (k, v) => (v?.nodeType === 1 ? (k === 'el' && /^(SELECT|INPUT|TEXTAREA)$/.test(v.tagName) ? [v.value, v.checked, v.disabled, v.options?.length] : k === 'marco' ? v.name + v.id : 0) : k === 'x' ? 0 : v));
  let espera;
  function revisar() { clearTimeout(espera); espera = setTimeout(leerYpintar, 60); }
  const mirados = new WeakSet();
  function mirarMenu() { // el menú vive en otro documento: hay que vigilarlo aparte
    const d = modelo?.menu?.caja?.contentDocument;
    if (d?.body && !mirados.has(d)) { mirados.add(d); new MutationObserver(revisar).observe(d.body, { childList: true, subtree: true }); }
  }
  function leerYpintar() {
    if (!activo || modelo?.tipo === 'login') return;
    const n = UAX.leerPagina(), f = huella(n); setTimeout(mirarMenu);
    if (f === firma && modelo) { modelo = n.menu ? n : modelo; return; }
    const escribe = sombra.activeElement?.matches('input.ent,textarea.ent');
    if (escribe && modelo && Date.now() - ultimaTecla < 900) { clearTimeout(espera); espera = setTimeout(leerYpintar, 950); return; }
    firma = f; modelo = n; excel = ''; if (n.nombre) sessionStorage.setItem(recuerdo, n.nombre); anotar(); pintar(); anotarSesion();
  }
  // En la app: dónde retomar la sesión al reabrir. La respuesta al formulario no se puede volver a pedir; su inicio es index.jsp.
  let anotada;
  function anotarSesion() {
    if (!UAX.enApp || !principal || !/^(campus|login)$/.test(modelo.tipo)) return;
    const s = modelo.tipo === 'login' ? '' : location.pathname.replace(/val_user\.jsp$/, 'index.jsp') + (/val_user\.jsp$/.test(location.pathname) ? '' : location.search);
    if (s !== anotada) { anotada = s; UAX.nativo({ sesion: s, marco: !esTope }); }
  }
  let ultimaTecla = 0; host.addEventListener('input', () => { ultimaTecla = Date.now(); });

  await cargarAvisos();
  try {
    modelo = UAX.leerPagina();
    const vacia = modelo.tipo === 'pagina' && !modelo.bloques.length;
    if (modelo.tipo === 'vencida' && principal && a.on && !document.referrer.includes('/academusoft/') && Date.now() - (+sessionStorage.getItem('uax-paso') || 0) > 60000) {
      sessionStorage.setItem('uax-paso', Date.now()); entrar(); return; // primera entrada: el aviso no significa nada malo
    }
    // Ese aviso es una página con solo una imagen: se deja oculta hasta que el portal pase a la siguiente.
    const hayLetras = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.data.trim() && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.tagName)) return true; return false; };
    const aviso = vacia && (/cargando su configuraci/i.test(document.body.textContent) || (!!document.querySelector('img') && !document.querySelector('a,input,select,textarea,button,iframe,object,embed') && !hayLetras()));
    if (vacia && !document.querySelector('iframe')) { raizHtml.dataset.uax = aviso ? 'espera' : 'off'; if (!principal) return; }
    if (modelo.tipo === 'otroEquipo' && a.on) {
      UAX.nativo?.({ mensaje: 'Se cerró tu sesión anterior en otro equipo.' });
      document.body.append(host); if (!UAX.enApp) pintar();
      setTimeout(cerrarAviso, UAX.enApp ? 0 : 1800); setTimeout(pintar, 1500); return; // si no se dejó cerrar, queda el botón
    }
    firma = huella(modelo); if (modelo.nombre) sessionStorage.setItem(recuerdo, modelo.nombre);
    document.body.append(host); mirarMenu(); anotar(); sincronizar();
    if (principal) document.addEventListener('uax-recordatorios', abrirRecordatorios);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && hoja === 'recordatorios') UAX.nativo?.({ estadoAvisos: 1 }); });
    if (!vacia) pintar();
    anotarSesion();
    new MutationObserver((ms) => { if (ms.some((m) => m.target !== host && !host.contains(m.target) && m.attributeName !== 'data-uax-marco' && !(m.target.hasAttribute?.('data-uax-marco')))) { clearTimeout(espera); espera = setTimeout(leerYpintar, 220); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'disabled', 'value', 'src'] });
  } catch (e) { console.error('[Mi Campus UA]', e); raizHtml.dataset.uax = 'off'; host.remove(); return; }

  addEventListener('resize', () => { if (!sombra.activeElement?.matches('input,textarea')) pintar(); });
  document.addEventListener('load', (e) => { if (e.target.tagName === 'IFRAME' && e.target.hasAttribute('data-uax-marco')) ponerCarga(false); if (e.target.tagName === 'IFRAME' || e.target.tagName === 'IMG') revisar(); }, true);
  document.addEventListener('uax-carga', () => ponerCarga(true));
  if (!principal) addEventListener('beforeunload', () => { try { frameElement.dispatchEvent(new CustomEvent('uax-carga', { bubbles: true })); } catch { /* otro sitio */ } });
  UAX.api.storage.onChanged.addListener(async (ch) => {
    // Guardar el horario o un recordatorio no cambia la apariencia: no hay que leer ni dibujar todo otra vez.
    if (Object.keys(ch).every((k) => ['avisos', 'horarioU', 'dueno'].includes(k))) { await cargarAvisos(); sincronizar(); if (hoja === 'recordatorios') pintar(); return; }
    a = await UAX.leer(); ponerVista(); firma = ''; if (modelo.tipo === 'login') pintar(); else { modelo = UAX.leerPagina(); firma = huella(modelo); pintar(); } });

})();
