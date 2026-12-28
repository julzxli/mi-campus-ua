// LECTOR: convierte una página del portal en datos. No dibuja nada.
// Cada control guarda en `el` el elemento original, para que la app lo accione.
(() => {
  const { limpio, plano } = UAX;
  const SALTAR = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'LINK', 'META', 'UAX-APP', 'IFRAME', 'FRAME', 'OBJECT', 'MAP', 'SVG', 'svg']);
  const BLOQUE = new Set(['DIV', 'P', 'TABLE', 'TR', 'UL', 'OL', 'LI', 'FORM', 'CENTER', 'SECTION', 'FIELDSET', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BR', 'HR', 'DL', 'DT', 'DD']);
  const visto = (el) => (el.checkVisibility ? el.checkVisibility() : true);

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
  function rotulo(el) {
    const t = (txt(el) || limpio(el.value)) || limpio(el.title || el.alt || el.getAttribute('aria-label') || '');
    if (t) return t;
    const im = el.matches('img,input[type=image]') ? el : el.querySelector('img,input[type=image]');
    if (im) {
      const a = limpio(im.alt || im.title); if (a) return a;
      const src = plano((im.getAttribute('src') || '').split('/').pop());
      for (const [re, n] of NOMBRES) if (re.test(src)) return n;
    }
    const cod = plano((el.getAttribute('onclick') || '') + (el.getAttribute('href') || ''));
    for (const [re, n] of NOMBRES) if (re.test(cod)) return n;
    return 'Abrir';
  }
  const pulsable = (el) => el.tagName === 'BUTTON' || (el.tagName === 'A' && (el.hasAttribute('href') || el.hasAttribute('onclick'))) || el.hasAttribute('onclick') || el.getAttribute('role') === 'button';

  function control(el) {
    if (el.tagName === 'SELECT') return { c: 'lista', el };
    if (el.tagName === 'TEXTAREA') return { c: 'area', el };
    if (el.tagName === 'INPUT') {
      const t = el.type;
      if (t === 'hidden') return null;
      if (t === 'radio' || t === 'checkbox') return { c: 'marca', el };
      if (t === 'submit' || t === 'button' || t === 'reset' || t === 'image') return { c: 'boton', el, texto: limpio(el.value) && t !== 'image' ? limpio(el.value) : rotulo(el) };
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
      if (n !== raiz && pulsable(n) && !n.querySelector('input:not([type=hidden]),select,textarea,table')) { cortar(); out.push({ c: 'boton', el: n, texto: rotulo(n), enlace: n.tagName === 'A' }); return; }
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
    else if (w >= 60 && h >= 60 && w / h < 3) out.push({ c: 'foto', src: n.src, texto: limpio(n.alt || n.title) });
    else out.push({ c: 'icono', src: n.src, texto: limpio(n.alt || n.title) });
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

  // Íconos del Campus IT (Académico Estudiante, Inscripción a grados…)
  function leerApps() {
    const apps = [];
    for (const im of document.querySelectorAll('a img, [onclick] img, img[onclick]')) {
      const el = im.closest('a,[onclick]'); if (!visto(im) || apps.some((a) => a.el === el)) continue;
      const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
      let texto = txt(el) || limpio(im.alt || im.title);
      if (!texto) { const td = el.closest('td'), f = td?.parentElement?.nextElementSibling?.cells?.[td.cellIndex]; texto = txt(td) || txt(f); }
      if (!texto || texto.length > 60 || w < 28 || w > 160 || h < 28 || /^(editar|ver mas|salir|ayuda|cerrar)/.test(plano(texto))) continue;
      apps.push({ texto, el });
    }
    return apps;
  }

  UAX.leerPagina = () => {
    const ruta = location.pathname, cuerpo = document.body;
    if (!cuerpo || cuerpo.tagName === 'FRAMESET') return { tipo: 'marcos' };
    const login = document.querySelector('form.val-login, form[action*="val_user"]');
    if (login?.querySelector('input[type=password]')) return { tipo: 'login', form: login, error: txt(document.querySelector('#error-in')) };
    const texto = plano(leerTexto(cuerpo));
    if (/valida\.jsp$/.test(ruta) || /su sesion ha finalizado/.test(texto)) return { tipo: 'vencida' };
    const menu = leerMenu(), omitir = new Set();
    const nombre = (leerTexto(cuerpo).replace(/[\n\t\u00a0]/g, ' ').match(/Bienvenido(?:\(a\))?\s*,?\s*([\p{L} .]{3,60}?)(?=,|\s{2}|_|$| Inicio| Últim)/u) || [])[1] || '';
    if (menu) omitir.add(menu.caja);
    const marcos = [...document.querySelectorAll('iframe')].filter((f) => visto(f) && f.offsetWidth > 250 && f.offsetHeight > 80);
    marcos.sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight);
    const apps = !menu && /bienvenido/.test(texto) ? leerApps() : [];
    const dialogo = [...document.querySelectorAll('.ui-dialog,.modal.in,.modal.show,.x-window,[role=dialog]')].filter(visto).pop();
    if (dialogo) omitir.add(dialogo);
    const bloques = []; recorrer(cuerpo, bloques, omitir);
    const aviso = []; if (dialogo) recorrer(dialogo, aviso);
    return { tipo: menu ? 'academico' : apps.length ? 'campus' : 'pagina', titulo: limpio(document.title), nombre: limpio(nombre), menu, apps, marco: marcos[0], bloques, aviso, salir: buscarSalir() };
  };
  function buscarSalir() {
    return [...document.querySelectorAll('a,[onclick],input[type=image]')].find((e) => visto(e) && !e.closest('uax-app') && /^(salir|cerrar sesion|salir de la aplicacion)$/.test(plano(rotulo(e))));
  }
})();
