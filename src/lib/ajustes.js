// Contenido de "Apariencia": lo usan la app y el panel de la extensión.
(() => {
  const { h, icono, guardar } = UAX;
  UAX.avatar = (a, clase = '', props = {}) => {
    const n = a.apodo || a.nombre || '';
    return h(props.onclick ? 'button' : 'div', { class: 'foto ' + clase, ...props }, a.foto ? h('img', { src: a.foto, alt: '' }) : n ? n.trim()[0].toUpperCase() : icono('persona'));
  };

  function recortar(archivo, listo) {
    const caja = h('div', { class: 'recorte' }), L = 320, c = h('canvas', { width: L, height: L }), x = c.getContext('2d');
    const img = new Image(), url = URL.createObjectURL(archivo);
    let z = 1, dx = 0, dy = 0, base = 1, prev = null;
    const pintar = () => {
      const k = base * z, w = img.width * k, al = img.height * k, mx = (w - L) / 2, my = (al - L) / 2;
      dx = Math.max(-mx, Math.min(mx, dx)); dy = Math.max(-my, Math.min(my, dy));
      x.clearRect(0, 0, L, L); x.drawImage(img, (L - w) / 2 + dx, (L - al) / 2 + dy, w, al);
    };
    img.onload = () => { base = L / Math.min(img.width, img.height); pintar(); URL.revokeObjectURL(url); };
    img.onerror = () => caja.replaceChildren(h('p', { class: 'error' }, 'No se pudo abrir esa imagen. Prueba con una foto JPG o PNG.'));
    img.src = url;
    c.addEventListener('pointerdown', (e) => { prev = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!prev) return; const f = L / c.clientWidth; dx += (e.clientX - prev[0]) * f; dy += (e.clientY - prev[1]) * f; prev = [e.clientX, e.clientY]; pintar(); });
    c.addEventListener('pointerup', () => { prev = null; });
    caja.append(c, h('label', { class: 'campo' }, h('span', { class: 'rot' }, 'Acercar'), h('input', { type: 'range', min: 1, max: 4, step: 0.02, value: 1, oninput: (e) => { z = +e.target.value; pintar(); } })),
      h('div', { class: 'ps' }, h('button', { class: 'btn', type: 'button', onclick: () => listo(null) }, 'Cancelar'), h('button', { class: 'btn p', type: 'button', onclick: () => listo(c.toDataURL('image/jpeg', 0.86)) }, 'Usar esta foto')));
    return caja;
  }

  UAX.ajustes = (a, { enPanel, alternar, programa, cambiarPrograma, cuenta, olvidar } = {}) => {
    const seg = (clave, ops) => h('div', { class: 'seg', role: 'group' }, ops.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(a[clave] === v), onclick: () => guardar({ [clave]: v }) }, t)));
    const sw = (clave, t, d) => h('label', { class: 'sw' }, h('span', {}, t), h('small', {}, d), h('input', { type: 'checkbox', checked: a[clave], onchange: (e) => guardar({ [clave]: e.target.checked }) }));
    const foto = h('div', { class: 'carta sec' });
    const verFoto = () => {
      const ent = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { if (ent.files[0]) foto.replaceChildren(recortar(ent.files[0], (r) => { if (r) guardar({ foto: r }); else verFoto(); })); } });
      foto.replaceChildren(h('div', { class: 'ps' }, UAX.avatar(a, 'gr'),
        h('div', { class: 'ps' }, h('button', { class: 'btn', type: 'button', onclick: () => (enPanel ? UAX.api.runtime.openOptionsPage() : ent.click()) }, icono('camara'), a.foto ? 'Cambiar foto' : 'Poner foto'),
          a.foto && h('button', { class: 'enl', type: 'button', onclick: () => guardar({ foto: '' }) }, 'Quitar')), ent),
        h('label', { class: 'campo' }, h('span', { class: 'rot' }, '¿Cómo quieres que te saludemos?'), h('input', { class: 'ent', value: a.apodo, maxLength: 24, onchange: (e) => guardar({ apodo: e.target.value.trim() }) })),
        h('p', { class: 'nota-l' }, 'La foto y el nombre se guardan solo en este dispositivo. No cambian tu foto oficial.'));
    };
    verFoto();
    return [
      h('section', { class: 'sec' }, h('h2', {}, 'Tema'), h('div', { class: 'temas' }, Object.entries(UAX.TEMAS).map(([id, t]) => {
        const de = { ...a, tema: id }, c = UAX.colores(de), i = h('i', {}, UAX.miniatura(de)); i.style.background = `linear-gradient(${c.c1},${c.cm} 55%,${c.c2})`;
        return h('button', { class: 'tema', type: 'button', 'aria-pressed': String(a.tema === id), onclick: () => guardar({ tema: id }) }, i, t.nombre);
      })), h('h3', {}, 'Luz'), seg('luz', [['auto', 'Automática'], ['dia', 'Día'], ['noche', 'Noche']]), h('p', { class: 'nota-l' }, 'En automática se oscurece de 6 de la tarde a 6 de la mañana.')),
      h('section', { class: 'sec' }, h('h2', {}, 'Letra'), h('div', { class: 'temas letras' }, Object.entries(UAX.FUENTES).map(([id, [n]]) => {
        const m = h('span', { class: 'ag', 'aria-hidden': 'true' }, 'Aa'), b = h('button', { class: 'tema', type: 'button', 'aria-label': 'Letra ' + n, 'aria-pressed': String(a.fuente === id), onclick: () => guardar({ fuente: id }) }, m, n);
        b.style.fontFamily = UAX.familia({ ...a, fuente: id }); return b;
      })), seg('letra', [[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Muy grande']])),
      programa?.de.length > 1 && h('section', { class: 'sec' }, h('h2', {}, 'Tu programa'), h('div', { class: 'fichas' }, programa.de.map((t) => h('button', { class: 'ficha', type: 'button', 'aria-pressed': String(t === programa.t), onclick: () => cambiarPrograma(t) }, UAX.titulo(t))))),
      h('section', { class: 'sec' }, h('h2', {}, 'Tu foto'), foto),
      h('section', { class: 'sec' }, h('h2', {}, 'Vista'), seg('modo', [['auto', 'Automática'], ['telefono', 'Teléfono'], ['escritorio', 'Escritorio']])),
      h('section', { class: 'sec' }, h('h2', {}, 'Sesión'), h('div', { class: 'carta sec' },
        sw('viva', 'Mantener activo el Campus IT', 'Evita el cierre por inactividad mientras el portal está abierto, hasta 3 horas sin usarlo.' + (UAX.enApp ? ' Con la app cerrada sigue hasta 12 horas, si tu celular lo permite.' : '')),
        sw('sonido', 'Sonidos', 'Un toque corto en cada acción.'),
        sw('recordar', UAX.enApp ? 'Recordar al cerrar la app' : 'Recordar al cerrar el navegador', 'Conserva tu sesión hasta 12 horas si la universidad no la cierra antes. No lo actives en equipos compartidos.'),
        UAX.enApp && h('label', { class: 'sw' }, h('span', {}, 'Recordar mi cuenta'), h('small', {}, (cuenta?.usuario ? `Guardada: ${cuenta.usuario}. ` : '') + 'Tu contraseña queda cifrada en este celular y la app entra sola si la sesión vence. Al apagarlo se borra.'), h('input', { type: 'checkbox', checked: a.cuenta, onchange: (e) => { if (!e.target.checked) olvidar?.(); guardar({ cuenta: e.target.checked }); } })),
        cuenta && !cuenta.libre && a.viva && h('div', { class: 'ps' }, h('button', { class: 'btn', type: 'button', onclick: () => UAX.nativo({ segundoPlano: 1 }) }, 'Permitir en segundo plano'), h('small', { class: 'nota-l' }, 'Así el ahorro de batería no frena los avisos que mantienen tu sesión.')))),
      UAX.enApp && h('section', { class: 'sec' }, h('h2', {}, 'Actualizaciones'), h('div', { class: 'carta sec' }, h('p', {}, 'Versión ' + (globalThis.__uaxVersion || '')),
        h('button', { class: 'btn', type: 'button', onclick: () => UAX.nativo({ actualizar: 1 }) }, 'Buscar actualizaciones'))),
      UAX.enApp && UAX.informe && h('section', { class: 'sec' }, h('h2', {}, '¿Algo se ve mal?'), h('div', { class: 'carta sec' }, h('p', { class: 'nota-l' }, 'Copia un informe de esta página y pégalo en un mensaje. Lleva la estructura; tus textos y números van tapados.'),
        h('button', { class: 'btn', type: 'button', onclick: () => UAX.nativo({ copiar: UAX.informe() }) }, 'Copiar informe'))),
      !UAX.enApp && alternar && h('button', { class: 'btn ancho', type: 'button', onclick: alternar }, icono('ojo'), a.on ? 'Ver la página original' : 'Volver a Mi Campus'),
      h('p', { class: 'nota-l', style: 'text-align:center' }, 'Diseño e ingeniería: equipo de Cestia')
    ];
  };
})();
