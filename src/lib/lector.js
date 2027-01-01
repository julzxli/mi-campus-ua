// LECTOR: convierte una página del portal en datos. No dibuja nada.
// Cada control guarda en `el` el elemento original, para que la app lo accione.
(() => {
  const { limpio, plano } = UAX;
  const SALTAR = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'LINK', 'META', 'UAX-APP', 'IFRAME', 'FRAME', 'OBJECT', 'MAP', 'SVG', 'svg']);
  const BLOQUE = new Set(['DIV', 'P', 'TABLE', 'TR', 'UL', 'OL', 'LI', 'FORM', 'CENTER', 'SECTION', 'FIELDSET', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BR', 'HR', 'DL', 'DT', 'DD']);
  // Los enlaces a la web pública de la universidad no se muestran: la app se queda en el Campus.
  const afuera = (el) => el.tagName === 'A' && /^(https?:)?\/\/(www\.)?uniatlantico\.edu\.co/i.test(el.getAttribute('href') || '');
  const visto = (el) => !afuera(el) && (el.checkVisibility ? el.checkVisibility() : true);

  // innerText sale vacío en elementos ocultos (y la página original lo está), así que leemos nosotros.
  function leerTexto(raiz) {
    let t = '';
    (function ir(n) {
      if (n.nodeType === 3) { t += n.data; return; }
      if (n.nodeType !== 1 || SALTAR.has(n.tagName) || n.tagName === 'SELECT' || !visto(n)) return;
      const b = BLOQUE.has(n.tagName) || n.tagName === 'TD'; if (b) t += '  '; n.childNodes.forEach(ir); if (b) t += '  ';
    })(raiz);
    return t;
  }
  const txt = (el) => (el ? limpio(leerTexto(el)) : '');

  const rgb = (c) => { const m = (c || '').match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  // 'barra' = azul/amarillo del portal, 'gris' = rótulo secundario, '' = contenido
  function tono(el, tope) {
    for (let e = el, n = 0; e && n < 3; e = e.parentElement, n++) {
      const s = getComputedStyle(e), [r, g, b, a = 1] = rgb(s.backgroundColor);
      if (a > 0.1) {
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        if (max - min > 50) return 'barra';
        return max - min <= 20 && min >= 185 && max <= 246 ? 'gris' : '';
      }
      if (s.backgroundImage !== 'none') { const t = rgb(getComputedStyle(el).color); if (Math.min(t[0], t[1], t[2]) > 220) return 'barra'; }
      if (e === tope) break;
    }
    return '';
  }

  const NOMBRES = [[/imprim|print/, 'Imprimir'], [/excel|xls/, 'Descargar Excel'], [/pdf/, 'Ver PDF'], [/volver|atras|back|regres|flecha/, 'Volver'], [/salir|exit|puerta|logout/, 'Salir'], [/ayuda|help/, 'Ayuda'], [/calend|cal\.gif|fecha/, 'Elegir fecha'], [/busc|search|lupa/, 'Buscar'], [/edit|modif/, 'Editar'], [/elimin|borr|delete/, 'Eliminar'], [/recarg|refres|actualiz/, 'Actualizar'], [/cerrar|close/, 'Cerrar'], [/inicio|home/, 'Inicio']];
  const SIN_NOMBRE = 'Abrir';
  const boton = (el, mas) => ({ c: 'boton', el, texto: rotulo(el), ...mas });
  // "btn_consultar-notas2.gif" → "Consultar notas"
  function deArchivo(src) {
    if (/^(data|blob):/.test(src || '')) return '';
    const t = limpio((src || '').split(/[?#]/)[0].split('/').pop().replace(/\.\w+$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.\d]+/g, ' ').replace(/\b(btn|bt|boton|ico|icono|img|imagen|on|off|over|up|down|small|big|gif|png|new)\b/gi, ' '));
    return /^[a-záéíóúñ]{4,}( [a-záéíóúñ]{2,}){0,3}$/i.test(t) && /[aeiou]/i.test(t) ? t[0].toUpperCase() + t.slice(1).toLowerCase() : '';
  }
  function rotulo(el) {
    const t = (txt(el) || limpio(el.value)) || limpio(el.title || el.alt || el.getAttribute('aria-label') || '');
    if (t) return t;
    const im = el.matches('img,input[type=image]') ? el : el.querySelector('img,input[type=image]');
    if (im) {
      const a = limpio(im.alt || im.title); if (a) return a;
      const src = plano((im.getAttribute('src') || '').split('/').pop());
      for (const [re, n] of NOMBRES) if (re.test(src)) return n;
      const d = deArchivo(im.getAttribute('src')); if (d) return d;
    }
    const cod = plano((el.getAttribute('onclick') || '') + (el.getAttribute('href') || ''));
    for (const [re, n] of NOMBRES) if (re.test(cod)) return n;
    return SIN_NOMBRE;
  }
  const pulsable = (el) => el.tagName === 'BUTTON' || (el.tagName === 'A' && (el.hasAttribute('href') || el.hasAttribute('onclick'))) || el.hasAttribute('onclick') || el.getAttribute('role') === 'button';

  function control(el) {
    if (el.tagName === 'SELECT') return { c: 'lista', el };
    if (el.tagName === 'TEXTAREA') return { c: 'area', el };
    if (el.tagName === 'INPUT') {
      const t = el.type;
      if (t === 'hidden') return null;
      if (t === 'radio' || t === 'checkbox') return { c: 'marca', el };
      if (t === 'submit' || t === 'button' || t === 'reset' || t === 'image') return limpio(el.value) && t !== 'image' ? { c: 'boton', el, texto: limpio(el.value) } : boton(el);
      return { c: 'campo', el };
    }
    return null;
  }

  // Texto y controles de una celda o un tramo de línea, en orden.
  function partes(raiz) {
    const out = []; let txt = '';
    const cortar = () => { const t = txt.split('\n').map(limpio).filter(Boolean).join('\n'); if (t) out.push({ c: 'texto', texto: t }); txt = ''; };
    (function ir(n) {
      if (n.nodeType === 3) { txt += n.data.replace(/\s+/g, ' '); return; }
      if (n.nodeType !== 1 || SALTAR.has(n.tagName)) return;
      if (n.tagName === 'BR') { txt += '\n'; return; }
      if (n !== raiz && !visto(n)) return;
      const k = control(n);
      if (k) { cortar(); out.push(k); return; }
      if (n.tagName === 'INPUT') return;
      if (n !== raiz && pulsable(n) && !n.querySelector('input:not([type=hidden]),select,textarea,table')) { cortar(); out.push(boton(n, { enlace: n.tagName === 'A' })); return; }
      if (n.tagName === 'IMG') { imagen(n, () => cortar(), out); return; }
      const b = BLOQUE.has(n.tagName) || n.tagName === 'TD';
      if (b) txt += '\n';
      n.childNodes.forEach(ir);
      if (b) txt += '\n';
    })(raiz);
    cortar();
    return out;
  }
  function imagen(n, antes, out) {
    const w = n.naturalWidth || n.width, h = n.naturalHeight || n.height, s = plano((n.getAttribute('src') || '').split('/').pop());
    if (w < 8 || h < 8 || /trans|blank|spacer|sep|_cab|_cen|_log|fondo|logo|banner/.test(s)) return;
    antes();
    if (/visto|check|chulo|_ok|^ok|aprob/.test(s)) out.push({ c: 'texto', texto: limpio(n.alt || n.title) || 'Sí', bien: true });
    else if (w >= 60 && h >= 60 && w / h > 0.5 && w / h < 1.25) out.push({ c: 'foto', src: n.src, texto: limpio(n.alt || n.title) });
    else if (limpio(n.alt || n.title) && w / h < 4) out.push({ c: 'icono', src: n.src, texto: limpio(n.alt || n.title) });
  }
  const aTexto = (ps) => ps.filter((p) => p.c === 'texto').map((p) => p.texto).join(' ');

  function filas(tabla) {
    const res = [], arrastre = {};
    for (const tr of tabla.rows) {
      if (tr.closest('table') !== tabla || !visto(tr)) continue;
      let col = 0; const celdas = [];
      for (const td of tr.cells) {
        while (arrastre[col] > 0) { arrastre[col]--; col++; }
        const span = td.colSpan || 1, ps = partes(td);
        if (td.rowSpan > 1) for (let i = 0; i < span; i++) arrastre[col + i] = td.rowSpan - 1;
        celdas.push({ td, ps, col, span, texto: aTexto(ps), ctl: ps.some((p) => p.c !== 'texto'), tono: td.tagName === 'TH' ? 'barra' : tono(td, tabla), clase: td.className });
        col += span;
      }
      const llenas = celdas.filter((c) => c.ps.length);
      if (celdas.length) res.push({ tr, celdas, llenas, ancho: col });
    }
    return res;
  }

  // Una tabla de datos: barras = títulos; varias barras/rótulos grises seguidos = encabezado.
  function leerTabla(tabla, out) {
    const fs = filas(tabla); let act = null, tipo = '', cab = null, grupo = '';
    const cerrar = () => { act = null; tipo = ''; grupo = ''; };
    fs.forEach((f, i) => {
      const { llenas, celdas } = f;
      if (!llenas.length) return;
      const texto = llenas.every((c) => !c.ctl), una = llenas.length === 1 && (celdas.length === 1 || llenas[0].span > 1);
      const todas = (t) => llenas.every((c) => c.tono === t);
      const sig = fs.slice(i + 1).find((x) => x.llenas.length);
      if (una && texto && todas('barra')) { cerrar(); out.push({ t: 'titulo', texto: llenas[0].texto }); return; }
      if (una && texto && todas('gris') && llenas[0].texto.length < 140) {
        if (act && act.cab.length > 1) { grupo = llenas[0].texto; return; }
        cerrar(); out.push({ t: 'subtitulo', texto: llenas[0].texto }); return;
      }
      const barra = texto && llenas.length > 1 && todas('barra');
      const gris = texto && llenas.length > 1 && todas('gris') && sig && !sig.llenas.every((c) => c.tono === 'gris') && llenas.every((c) => !/\d{3,}|\d[:/-]\d/.test(c.texto)) &&
        (!act || (tipo === 'gris' && act.filas.length === 1 && llenas[0].clase === cab.clase));
      if (barra || gris) {
        act = { t: 'datos', cab: celdas.map((c) => ({ texto: c.texto, col: c.col, span: c.span, el: c.td })), filas: [], ancho: f.ancho };
        tipo = barra ? 'barra' : 'gris'; cab = llenas[0]; grupo = ''; out.push(act); return;
      }
      if (act && f.ancho === act.ancho && !(una && celdas.length === 1 && act.cab.length > 1)) {
        act.filas.push({ grupo, tr: pulsable(f.tr) ? f.tr : null, celdas: act.cab.map((h) => celdas.filter((c) => c.col >= h.col && c.col < h.col + h.span).flatMap((c) => c.ps)) });
        return;
      }
      cerrar();
      // Filas sueltas "Rótulo: valor"
      const pares = [];
      for (let k = 0; k < celdas.length; k++) {
        const c = celdas[k], v = celdas[k + 1];
        if (!c.ctl && /:\s*$/.test(c.texto) && v) { pares.push({ rot: c.texto.replace(/\s*:\s*$/, ''), ps: v.ps }); k++; } else if (c.ps.length) pares.push({ rot: '', ps: c.ps });
      }
      const ult = out[out.length - 1];
      if (pares.some((p) => p.rot)) { if (ult?.t === 'pares') ult.pares.push(...pares); else out.push({ t: 'pares', pares }); } else out.push({ t: 'linea', ps: pares.flatMap((p) => p.ps) });
    });
  }

  function recorrer(nodo, out, omitir) {
    let suelto = [];
    const soltar = () => {
      if (!suelto.length) return;
      const caja = suelto; suelto = [];
      const ps = caja.flatMap((n) => (n.nodeType === 3 ? (limpio(n.data) ? [{ c: 'texto', texto: limpio(n.data) }] : []) : partes(envolver(n))));
      const juntas = []; for (const p of ps) { const u = juntas[juntas.length - 1]; if (p.c === 'texto' && u?.c === 'texto' && !p.bien) u.texto += ' ' + p.texto; else juntas.push({ ...p }); }
      if (juntas.length) out.push({ t: 'linea', ps: juntas });
    };
    const envolver = (n) => ({ nodeType: 1, tagName: 'SPAN', childNodes: [n] });
    for (const n of nodo.childNodes) {
      if (n.nodeType === 3) { if (limpio(n.data)) suelto.push(n); continue; }
      if (n.nodeType !== 1 || SALTAR.has(n.tagName) || omitir?.has(n) || !visto(n)) continue;
      const hondo = n.querySelector('table,div,p,form,ul,h1,h2,h3,h4,fieldset');
      if (n.tagName === 'TABLE') { soltar(); tabla(n, out, omitir); }
      else if (/^H[1-6]$/.test(n.tagName) && !n.querySelector('input,select,a')) { soltar(); const x = txt(n); if (x) out.push({ t: +n.tagName[1] < 4 ? 'titulo' : 'subtitulo', texto: x }); }
      else if ((n.tagName === 'A' || n.tagName === 'BUTTON' || !BLOQUE.has(n.tagName)) && !hondo) { if (n.tagName === 'BR') soltar(); else suelto.push(n); }
      else { soltar(); recorrer(n, out, omitir); }
    }
    soltar();
  }
  function tabla(t, out, omitir) {
    const maqueta = t.querySelector('table,div table') || (omitir && [...omitir].some((o) => t.contains(o)));
    if (!maqueta) return leerTabla(t, out);
    for (const tr of t.rows) {
      if (tr.closest('table') !== t || !visto(tr)) continue;
      for (const td of tr.cells) {
        if (omitir?.has(td)) continue;
        if (!td.querySelector('table,input,select,textarea,a,button') && tono(td, t) === 'barra') { const x = txt(td); if (x) out.push({ t: 'titulo', texto: x }); continue; }
        recorrer(td, out, omitir);
      }
    }
  }

  // ---- Menú de Academusoft ----
  const MODULOS = ['horarios por materia', 'oferta de materias', 'hoja de vida', 'datos personales', 'liquidacion', 'matricula en linea', 'consultar matricula', 'horario', 'calificaciones', 'deudas', 'demanda', 'consultar pensum', 'cancelar materia', 'practica empresarial', 'inclusion de materias', 'vacacional', 'propuesta proyecto de grado', 'liquidacion de procesos', 'documentos digitales para grado', 'certificados', 'consultar correo'];
  function leerMenu() {
    const hojas = [...document.querySelectorAll('a,span,li,div,td')].filter((e) => e.childElementCount < 3 && MODULOS.includes(plano(e.textContent)) && visto(e));
    const finos = hojas.filter((e) => !hojas.some((o) => o !== e && e.contains(o)));
    if (new Set(finos.map((e) => plano(e.textContent))).size < 5) return null;
    let caja = finos[0];
    while (caja && finos.filter((f) => caja.contains(f)).length < finos.length * 0.8) caja = caja.parentElement;
    if (!caja || caja === document.body || caja === document.documentElement) caja = caja && finos[0].closest('td,ul') || caja;
    const items = [];
    for (const e of caja.querySelectorAll('*')) { // cada opción es el elemento que contiene el texto directamente
      const texto = limpio([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' '));
      if (!texto || texto.length > 60 || SALTAR.has(e.tagName) || !visto(e)) continue;
      const cl = e.closest('a,[onclick]');
      items.push({ texto, el: cl && cl !== caja && caja.contains(cl) ? cl : e, x: Math.round(e.getBoundingClientRect().left) });
    }
    const x0 = Math.min(...items.map((i) => i.x)); let grupo = '';
    for (const i of items) { if (i.x > x0 + 10) i.grupo = grupo; else grupo = i.texto; }
    return { caja, items };
  }

  // En Academusoft real el menú es un árbol dentro de un marco; los grupos cargan sus hijos al abrirlos.
  const ARBOL = 'iframe#seccionArbol';
  function leerArbol() {
    const caja = document.querySelector(ARBOL), items = [];
    if (!caja) return null;
    const ir = (nodo, grupo) => {
      let abre = null, ultimo = null;
      for (const n of nodo.childNodes) {
        const t = limpio(n.textContent);
        if (n.nodeType === 3) { if (t && abre) { ultimo = { texto: t, el: abre, esGrupo: true, ...(grupo && { grupo }) }; items.push(ultimo); abre = null; } continue; }
        if (n.tagName === 'A') { if (/verifyContent/.test(n.getAttribute('href') || '')) abre = n; else if (t) items.push({ texto: t, el: n, ...(grupo && { grupo }) }); }
        else if (n.tagName === 'DIV' && ultimo) ir(n, grupo || ultimo.texto);
      }
    };
    try { const r = caja.contentDocument?.getElementById('dFunctionalities'); if (r) ir(r, ''); } catch { /* aún no carga */ }
    return { caja, items };
  }

  // Las pestañas abiertas de Academusoft: su nombre y el control que las cierra, de la más vieja a la más nueva.
  // Solo cuentan las que llevan el nombre de una opción del menú, así que la inicial y «Cerrar sesión» quedan fuera.
  UAX.leerPestanas = (items) => {
    const nombres = new Map(items.filter((i) => !i.esGrupo).map((i) => [plano(i.texto), i.texto])), menu = leerArbol()?.caja ?? leerMenu()?.caja, out = [];
    const deOpcion = (t) => nombres.get(t) ?? (/^.{4,}(\.\.\.|…)$/.test(t) ? [...nombres].find(([n]) => n.startsWith(t.replace(/\s*(\.\.\.|…)$/, '')))?.[1] : undefined);
    for (const e of document.body.querySelectorAll('a,img,span,button,input,i,b,div,td,li')) {
      if (e.childElementCount > 1 || e.closest('uax-app') || menu?.contains(e)) continue;
      const t = plano(e.textContent || (e.type === 'button' ? e.value : '')); if (t && !/^(x|×|✕|✖|\[x\]|cerrar)$/.test(t)) continue;
      const s = plano([e.id, e.getAttribute('class'), e.title, e.alt, e.getAttribute('onclick'), e.getAttribute('href'), (e.getAttribute('src') || '').split('/').pop()].join(' '));
      if (!(t || /cerrar|close(?!d)|remove_?tab/.test(s)) || /sesion|salir|logout|(window|self|top)\.close/.test(s) || e.querySelector('iframe')) continue;
      let c = e.parentElement, n = ''; for (let k = 0; c && c !== document.body && k < 6 && !n; k++, c = c.parentElement) n = plano(c.textContent).replace(/^(x|×|✕|✖|\[x\]|cerrar) | ?(x|×|✕|✖|\[x\]|cerrar)$/g, '').trim();
      const texto = n && deOpcion(n); if (!texto) continue;
      const ya = out.findIndex((o) => o.el.contains(e)); if (ya >= 0) out[ya].el = e; else out.push({ texto, el: e });
    }
    return out;
  };

  // Accesos del Campus IT. El portal los pone como imágenes, a veces con el nombre dibujado y sin texto:
  // entonces el nombre sale del enlace o del nombre del archivo.
  const APPS = [[/academicoestudiante|academico_?est/, 'Académico Estudiante'], [/inscripciongrado|segurogrado|grados/, 'Inscripción a grados'], [/evaluacion|encuesta/, 'Evaluación docente'], [/inscripcionlinea|ind_ins_pub/, 'Inscripción en línea'], [/correo|mail/, 'Correo'], [/biblioteca/, 'Biblioteca'], [/moodle|sicvi|aula/, 'Aula virtual']];
  // Números de aplicación del portal, con el nombre que trae dibujado cada imagen.
  const POR_NUMERO = { 2: 'Académico Estudiante', 44500: 'Pedido IG', 45000: 'Inscripción a grados' };
  const PROPIOS = /^(editar|ver mas|salir|ayuda|cerrar|cerrar sesion|personalizar|cambiar (contrasena|clave)|inicio|volver)/;
  const ACCION = 'a,button,[onclick],[role=button],input[type=image]';
  function leerApps() {
    const apps = [];
    for (const im of document.querySelectorAll('img,input[type=image]')) {
      const el = im.closest(ACCION); if (!el || !visto(im) || apps.some((a) => a.el === el) || el.closest('uax-app')) continue;
      const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
      if (w < 28 || w > 220 || h < 28 || h > 220 || w / h > 2.6) continue; // los "Editar" son bajitos y anchos
      let texto = txt(el) || limpio(im.alt || im.title || el.title);
      if (!texto) { const td = el.closest('td'), f = td?.parentElement?.nextElementSibling?.cells?.[td.cellIndex], t = txt(td) || (f && !f.querySelector(ACCION) ? txt(f) : ''); if (t.length < 60) texto = t; }
      if (PROPIOS.test(plano(texto))) continue;
      const dibujada = !texto || texto.length > 60;
      if (dibujada) { const cod = plano([el.getAttribute('href'), el.getAttribute('onclick'), el.id, im.getAttribute('src')].join(' ')); texto = POR_NUMERO[(el.getAttribute('onclick') || '').match(/abrirPopAplicacion\('(\d+)'/)?.[1]] || (APPS.find(([re]) => re.test(cod)) ?? [0, deArchivo(im.getAttribute('src')) || 'Otro servicio'])[1]; }
      apps.push({ texto, el });
    }
    return apps;
  }
  function leerAcciones() {
    const vistos = new Set();
    return [...document.querySelectorAll(ACCION)].filter(visto).map((el) => ({ el, texto: rotulo(el) })).filter((x) => /^(personalizar|cambiar (contrasena|clave)|ayuda)$/.test(plano(x.texto)) && !vistos.has(x.texto) && vistos.add(x.texto));
  }

  // Informe técnico para corregir una página: solo estructura. Letras y números del contenido se tapan.
  UAX.informe = () => {
    const tapar = (t) => (MODULOS.includes(plano(t)) || /^[\p{L} ]{3,30}:$/u.test(t) ? t : t.replace(/\p{L}/gu, 'x').replace(/\d/g, '9').slice(0, 60));
    const url = (u) => (u || '').replace(/'[^']*@[^']*'/g, "'x'").replace(/([?&;][\w.-]+=)[^&'"\s]*/g, '$1…').replace(/\d{4,}/g, '9999').slice(0, 160);
    let out = '';
    const doc = (d, ruta) => {
      out += `\n## ${ruta}\n`;
      (function ir(n, s) {
        if (out.length > 60000) return;
        if (n.nodeType === 3) { const t = limpio(n.data); if (t) out += ' '.repeat(s) + '"' + tapar(t) + '"\n'; return; }
        if (n.nodeType !== 1 || ['SCRIPT', 'STYLE', 'UAX-APP', 'META', 'LINK', 'OPTION'].includes(n.tagName)) return;
        const at = ['id', 'class', 'type', 'colspan', 'rowspan'].map((k) => n.getAttribute(k) && `${k}=${url(n.getAttribute(k))}`), im = n.tagName === 'IMG' || n.type === 'image';
        for (const k of ['href', 'onclick', 'src']) if (n.getAttribute(k)) at.push(`${k}=${url(n.getAttribute(k))}`);
        if (im) at.push(`${n.naturalWidth}x${n.naturalHeight}`, (n.alt || n.title) && 'alt=' + tapar(limpio(n.alt || n.title)));
        out += ' '.repeat(s) + [n.tagName.toLowerCase(), ...at.filter(Boolean)].join(' ') + (visto(n) ? '' : ' (oculto)') + '\n';
        n.childNodes.forEach((c) => ir(c, s + 1));
        if (/^I?FRAME$/.test(n.tagName)) { try { if (n.contentDocument) doc(n.contentDocument, url(n.contentWindow.location.pathname)); } catch { /* otro sitio */ } }
      })(d.body ?? d.documentElement, 0);
    };
    doc(document, location.pathname);
    return `Mi Campus UA ${globalThis.__uaxVersion || ''} ${innerWidth}x${innerHeight}` + out;
  };

  // Relleno del portal que no le sirve al estudiante: marcas, derechos, requisitos del navegador, títulos repetidos y sus propios datos en cada página.
  const RELLENO = /^(hermesoft|academusoft|campus (it|ti)\b|universidad (del atlantico|de pamplona)|copyright|©|\(c\)|todos los derechos|derechos reservados|vigilad[ao] |optimizad[ao] para|resolucion (minima|recomendada)|se recomienda (usar|utilizar) (internet|mozilla|firefox|google|chrome|el navegador)|powered by|desarrollado por|version \d|\?\?\?|alerta$)/;
  const VACIAS = /^(consult\w*|ver|de|del|la|el|los|las|en|y|a|mi|mis|estudiantes?|actual(es)?|academic[oa]s?|linea)$/;
  const claves = (t) => plano(t).split(/[^a-z0-9ñ]+/).filter((x) => x && !VACIAS.test(x));
  const soloTexto = (ps) => ps.length > 0 && ps.every((p) => p.c === 'texto');
  UAX.podar = (bloques, barra, nombre) => {
    const esRelleno = (b) => { const t = b.t === 'titulo' || b.t === 'subtitulo' ? b.texto : b.t === 'linea' && soloTexto(b.ps) ? aTexto(b.ps) : ''; return t && t.length < 160 && RELLENO.test(plano(t)); };
    let bs = bloques.filter((b) => !esRelleno(b));
    const enBarra = claves(barra), prim = bs[0]?.t === 'titulo' ? claves(bs[0].texto) : [];
    if (bs[0]?.t === 'titulo' && (plano(bs[0].texto) === plano(barra) || (prim.length && prim.every((x) => enBarra.includes(x))))) bs = bs.slice(1);
    // Nombre e identificación propios: ya sabes quién eres. Se conservan donde son el contenido.
    const yo = plano(nombre).split(' ').filter(Boolean);
    if (yo.length < 2 || /hoja de vida|datos|perfil|certific|usuario/.test(plano(barra + ' ' + document.title))) return bs;
    const soyYo = (ps) => { const v = plano(aTexto(ps)).split(' ').filter(Boolean); return soloTexto(ps) && v.length > 1 && v.every((x) => yo.includes(x)); };
    const DE_ID = /^(nombres?|nombres? y apellidos?|nombre completo|estudiante|identificacion|(numero|tipo) de (documento|identificacion)|documento|cedula)$/;
    const sin = bs.map((b) => {
      const pares = b.t === 'pares' ? b.pares : b.t === 'datos' && b.filas.length === 1 && !b.filas[0].tr ? b.cab.map((c, i) => ({ rot: c.texto, ps: b.filas[0].celdas[i] })) : null;
      if (!pares?.some((p) => DE_ID.test(plano(p.rot)) && soyYo(p.ps))) return b;
      const quedan = pares.filter((p) => !(DE_ID.test(plano(p.rot)) && (soloTexto(p.ps) || !p.ps.length)) && (p.rot || p.ps.length));
      return quedan.length ? { t: 'pares', pares: quedan } : null;
    }).filter(Boolean);
    return sin.some((b) => b.t !== 'titulo' && b.t !== 'subtitulo') ? sin : bs;
  };

  UAX.leerPagina = () => {
    const ruta = location.pathname, cuerpo = document.body;
    if (!cuerpo || cuerpo.tagName === 'FRAMESET') return { tipo: 'marcos' };
    const login = document.querySelector('form.val-login, form[action*="val_user"]');
    if (login?.querySelector('input[type=password]')) return { tipo: 'login', form: login, error: txt(document.querySelector('#error-in')) };
    const texto = plano(leerTexto(cuerpo));
    // Al entrar, el portal avisa en otra ventana que cerró la sesión ANTERIOR. La nueva sigue bien.
    if (/sesi.n ha sido finalizad[oa] en otro equipo/.test(texto)) return { tipo: 'otroEquipo', cerrar: [...document.querySelectorAll(ACCION)].find((e) => visto(e) && !e.closest('uax-app') && /^cerrar/.test(plano(rotulo(e)))) };
    // sessionActiva.jsp habla de otra sesión en el mismo equipo, pero es lo que responde la página de carga cuando la sesión ya venció.
    if (/(valida|sessionActiva)\.jsp$/.test(ruta) || /su sesion ha finalizado|sesion activa en este mismo equipo/.test(texto)) return { tipo: 'vencida' };
    const arbol = leerArbol(), menu = arbol ?? leerMenu(), omitir = new Set();
    const nombre = (leerTexto(cuerpo).replace(/[\n\t\u00a0]/g, ' ').match(/Bienvenido(?:\(a\))?\s*,?\s*([\p{L} .]{3,60}?)(?=,|\s{2}|_|$| Inicio| Últim)/u) || [])[1]?.replace(/ es$/, '') || '';
    if (menu) omitir.add(menu.caja);
    const marcos = [...document.querySelectorAll('iframe')].filter((f) => !f.matches(ARBOL) && visto(f) && f.offsetWidth > 250 && f.offsetHeight > 80);
    marcos.sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight);
    const campus = !menu && /bienvenido.{0,90}campus (ti|it)\b/.test(texto), apps = !menu && /bienvenido/.test(texto) ? leerApps() : [];
    const dialogo = [...document.querySelectorAll('.ui-dialog,.modal.in,.modal.show,.x-window,[role=dialog]')].filter(visto).pop();
    if (dialogo) omitir.add(dialogo);
    const bloques = []; if (arbol) bloques.push({ t: 'carga' }); else recorrer(cuerpo, bloques, omitir);
    const aviso = []; if (dialogo) recorrer(dialogo, aviso);
    return { tipo: menu ? 'academico' : campus || apps.length ? 'campus' : 'pagina', titulo: limpio(document.title), nombre: limpio(nombre), menu, apps, acciones: campus ? leerAcciones() : [], marco: marcos[0], bloques, aviso, salir: buscarSalir() };
  };
  // La pantalla «Programas» que el portal pone antes de casi todo: una lista, un botón para seguir y nada más.
  // Si hay cualquier otro control no es esa pantalla, y la decisión queda en manos del estudiante.
  UAX.leerPrograma = (m) => {
    if (m.tipo !== 'pagina' || m.aviso.length) return null;
    const textos = [], ps = [];
    for (const b of m.bloques) {
      if (b.t === 'titulo' || b.t === 'subtitulo') textos.push(b.texto); else if (b.t === 'linea') ps.push(...b.ps);
      else if (b.t === 'pares') b.pares.forEach((x) => { textos.push(x.rot); ps.push(...x.ps); });
      else if (b.t === 'datos') { b.cab.forEach((c) => textos.push(c.texto)); b.filas.forEach((f) => ps.push(...f.celdas.flat())); } else return null;
    }
    const ctl = ps.filter((x) => x.c !== 'texto'), lista = ctl.find((x) => x.c === 'lista')?.el, bot = ctl.find((x) => x.c === 'boton'), t = plano(textos.join(' ') + ' ' + aTexto(ps));
    if (ctl.length !== 2 || !lista || !bot || lista.multiple || lista.disabled || t.length > 160 || !/\bprogramas?\b/.test(t) || !/^(continuar|ingresar|siguiente|consultar|seleccionar)$/.test(plano(bot.texto))) return null;
    const opciones = [...lista.options].map((o, k) => ({ k, t: limpio(o.text), no: o.disabled || !o.value })).filter((o) => !o.no && o.t && !/^(-|\.|seleccion|elija|elige|escoja|escoge)/.test(plano(o.t))).map(({ k, t: n }) => ({ k, t: n }));
    return opciones.length ? { lista, boton: bot.el, opciones } : null;
  };
  function buscarSalir() {
    return [...document.querySelectorAll('a,[onclick],input[type=image]')].find((e) => visto(e) && !e.closest('uax-app') && /^(salir|cerrar sesion|salir de la aplicacion)$/.test(plano(rotulo(e))));
  }
})();
