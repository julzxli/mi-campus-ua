// RECORDATORIOS: el panel para elegirlos y la lista que se le entrega a Android, que es quien notifica.
(() => {
  const { h, icono } = UAX;
  UAX.AVISOS = { clases: false, antes: [15], propios: [] };
  const MIN = 6e4, DIA = 864e5, NOCHE = -1, dos = (n) => String(n).padStart(2, '0'), lista = (x) => [x].flat();
  UAX.hora = (min) => `${(Math.floor(min / 60) + 11) % 12 + 1}:${dos(min % 60)} ${min < 720 ? 'a.\u00a0m.' : 'p.\u00a0m.'}`;
  const deMs = (ms) => { const f = new Date(ms); return UAX.hora(f.getHours() * 60 + f.getMinutes()); };
  const cuando = (ms) => `${new Date(ms).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}, ${deMs(ms)}`;
  const mayus = (t) => t[0].toUpperCase() + t.slice(1);
  const dura = (m) => { const [n, u] = m % 10080 === 0 ? [m / 10080, 'semana'] : m % 1440 === 0 ? [m / 1440, 'día'] : m % 60 === 0 ? [m / 60, 'hora'] : [m, 'min']; return m ? `${n} ${u}${n > 1 && u !== 'min' ? 's' : ''}` : 'A la hora'; };
  const junta = (l) => { const a = l.filter(Boolean).map(dura), y = a.length && a.length < l.length; const t = a.length > 1 && !y ? `${a.slice(0, -1).join(', ')} y ${a.at(-1)}` : a.join(', '); return l.length ? `Aviso: ${t}${a.length ? ' antes' : ''}${a.length < l.length ? `${y ? ' y ' : ''}a la hora` : ''}` : 'Sin avisos pendientes'; };
  const PROPIOS = [0, 30, 60, 180, 1440, 2880, 10080], CLASES = [5, 15, 30, 60, 120, NOCHE], TOPE = 60 * 1440;
  const dia0 = (ms = Date.now(), mas = 0) => { const f = new Date(ms); return new Date(f.getFullYear(), f.getMonth(), f.getDate() + mas).getTime(); }; // por fecha y no sumando horas
  UAX.nuevoAviso = () => ({ id: '', titulo: '', dia: dia0(Date.now(), 1), min: 480, antes: [60], mes: 0, otro: false, cuanto: '', unidad: 1440 });
  const fechaDe = (b) => { const f = new Date(b.dia); return new Date(f.getFullYear(), f.getMonth(), f.getDate(), Math.floor(b.min / 60), b.min % 60).getTime(); };

  // Las clases se repiten cada semana hasta que termina el curso; si la tabla no trae fechas, 20 semanas desde que se leyó.
  // Los avisos de una misma cosa comparten id: el más nuevo reemplaza al anterior en las notificaciones.
  UAX.listaAvisos = (av, hor, ahora = Date.now()) => {
    const fecha = (ms) => { const f = new Date(ms); return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`; };
    const clases = av.clases && hor ? hor.clases.flatMap((c, i) => lista(av.antes).map((x) => ({ id: 'clase' + i, dia: c.dia, min: c.ini, antes: x === NOCHE ? c.ini + 240 : x, desde: c.desde || '', hasta: c.hasta || fecha(hor.leido + 140 * DIA), titulo: c.materia, texto: `${x === NOCHE ? 'Mañana' : 'Empieza'} a las ${UAX.hora(c.ini)}${c.salon ? `, salón ${c.salon}` : ''}` }))) : [];
    return [...clases, ...av.propios.flatMap((p) => lista(p.antes).filter((x) => p.fecha - x * MIN > ahora).map((x) => ({ id: 'propio' + p.id, cuando: p.fecha - x * MIN, titulo: p.titulo, texto: mayus(cuando(p.fecha)) })))];
  };

  const ficha = (t, si, f, x = {}) => h('button', { class: 'ficha', type: 'button', 'aria-pressed': String(si), onclick: f, ...x }, t);

  // acc: { guardar(avisos), activar(), ajustes(), probar(), borrar(), nuevo(), editar(aviso), bateria }
  UAX.recordatorios = (av, hor, permiso, borrado, acc) => {
    const cambiar = (x) => acc.guardar({ ...av, ...x }), antes = lista(av.antes), n = hor?.clases.length ?? 0, ahora = Date.now();
    const alternar = (x) => { const l = antes.includes(x) ? antes.filter((y) => y !== x) : [...antes, x]; if (l.length) cambiar({ antes: l }); };
    const propios = [...av.propios.filter((p) => p.fecha >= ahora), ...av.propios.filter((p) => p.fecha < ahora)];
    const uno = (p) => { const f = new Date(p.fecha), ya = p.fecha < ahora, quedan = lista(p.antes).filter((x) => p.fecha - x * MIN > ahora).sort((x, y) => y - x);
      return h('div', { class: 'ren aviso' + (ya ? ' pasado' : '') }, h('button', { class: 'cuerpo-av', type: 'button', 'aria-label': `Cambiar ${p.titulo}`, onclick: () => acc.editar(p) },
        h('span', { class: 'hojita', 'aria-hidden': 'true' }, h('b', {}, f.getDate()), h('i', {}, f.toLocaleDateString('es-CO', { month: 'short' }).replace('.', ''))),
        h('span', {}, p.titulo, h('small', {}, mayus(`${f.toLocaleDateString('es-CO', { weekday: 'long' })}, ${deMs(p.fecha)}`)), h('small', {}, ya ? 'Ya pasó' : junta(quedan)))),
        h('button', { class: 'redondo', type: 'button', 'aria-label': 'Quitar ' + p.titulo, onclick: () => cambiar({ propios: av.propios.filter((x) => x.id !== p.id) }) }, icono('quitar'))); };
    return [
      permiso === false && h('div', { class: 'carta sec' }, h('p', {}, 'Las notificaciones están apagadas. Sin ellas no te podemos avisar.'), h('div', { class: 'ps' }, h('button', { class: 'btn p', type: 'button', onclick: acc.activar }, icono('campana'), 'Activarlas'), h('button', { class: 'enl', type: 'button', onclick: acc.ajustes }, 'Abrir los ajustes del celular'))),
      permiso && acc.bateria && h('div', { class: 'carta sec' }, h('p', {}, 'El ahorro de batería puede retrasar o frenar tus avisos.'), h('div', { class: 'ps' }, h('button', { class: 'btn', type: 'button', onclick: acc.bateria }, 'Permitir en segundo plano'))),
      h('button', { class: 'btn p ancho', type: 'button', onclick: acc.nuevo }, icono('mas'), 'Nuevo recordatorio'),
      h('section', { class: 'sec' }, h('h2', {}, 'Parciales, entregas y lo demás'),
        propios.length ? h('div', { class: 'lista' }, propios.map(uno)) : h('p', { class: 'carta nota-l' }, 'Aún no tienes ninguno. Agrega un parcial o una entrega y te avisamos a tiempo.')),
      h('section', { class: 'sec' }, h('h2', {}, 'Tus clases'), h('div', { class: 'carta sec' },
        n ? h('label', { class: 'sw' }, h('span', {}, 'Avisarme antes de cada clase'), h('small', {}, `${n} ${n === 1 ? 'clase' : 'clases'} por semana. Horario leído el ${new Date(hor.leido).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}.`), h('input', { type: 'checkbox', checked: av.clases, onchange: (e) => { cambiar({ clases: e.target.checked }); if (e.target.checked && !permiso) acc.activar(); } }))
          : h('p', { class: 'nota-l' }, 'Abre tu horario una vez y aquí podrás activar el aviso de cada clase.'),
        n > 0 && av.clases && h('div', { class: 'fichas', role: 'group', 'aria-label': 'Cuánto antes de clase' }, CLASES.map((x) => ficha(x === NOCHE ? 'La noche anterior' : dura(x), antes.includes(x), () => alternar(x)))))),
      h('div', { class: 'ps' }, permiso && h('button', { class: 'btn', type: 'button', onclick: acc.probar }, icono('campana'), 'Probar en 10 segundos'), (n > 0 || av.propios.length > 0) && h('button', { class: 'btn x', type: 'button', onclick: acc.borrar }, borrado ? 'Toca otra vez para borrar' : 'Borrar horario y recordatorios')),
      h('p', { class: 'nota-l' }, 'Los avisos se guardan en este celular. Llegan aunque cierres la app o tu sesión, y sin internet.')
    ];
  };

  // El formulario: b es el borrador; cada cambio redibuja con acc.pintar.
  UAX.editarAviso = (av, b, permiso, acc) => {
    const ahora = Date.now(), hoy = dia0(), pon = (x) => () => { Object.assign(b, x); acc.pintar(); }, fecha = fechaDe(b);
    const quedan = b.antes.filter((x) => fecha - x * MIN > ahora).sort((x, y) => y - x);
    const error = h('p', { class: 'error', role: 'alert' });
    // --- el mes ---
    const base = new Date(), m = new Date(base.getFullYear(), base.getMonth() + b.mes, 1), corre = (m.getDay() + 6) % 7, dias = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const ocupados = new Set(av.propios.filter((p) => p.id !== b.id).map((p) => dia0(p.fecha)));
    const elegir = (d) => { const f = new Date(d); return pon({ dia: d, mes: (f.getFullYear() - base.getFullYear()) * 12 + f.getMonth() - base.getMonth(), giro: 0 }); };
    const celdas = Array.from({ length: dias }, (_, k) => { const d = new Date(m.getFullYear(), m.getMonth(), k + 1).getTime();
      return h('button', { type: 'button', class: (d === hoy ? 'hoy' : '') + (ocupados.has(d) ? ' con' : ''), style: k ? null : `grid-column:${corre + 1}`, disabled: d < hoy, 'aria-pressed': String(d === b.dia), 'aria-label': new Date(d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }) + (ocupados.has(d) ? ', ya tienes un recordatorio' : ''), onclick: elegir(d) }, k + 1); });
    const giro = b.giro || 0; b.giro = 0;
    const flecha = (paso, t) => h('button', { class: 'redondo' + (paso < 0 ? ' izq' : ''), type: 'button', 'aria-label': t, disabled: b.mes + paso < 0 || b.mes + paso > 18, onclick: pon({ mes: b.mes + paso, giro: paso }) }, icono('abrir'));
    const manana = dia0(ahora, 1), sem = new Date(ahora).getDay(), aViernes = (5 - sem + 7) % 7, aLunes = (1 - sem + 7) % 7 || 7;
    const [nomDia, saltos] = aViernes > 1 ? ['El viernes', aViernes] : ['El lunes', aLunes];
    const atajos = [['Mañana', manana], [nomDia, dia0(ahora, saltos)], ['En una semana', dia0(ahora, 7)]].filter(([, d], i, l) => l.findIndex((x) => x[1] === d) === i);
    // --- la hora ---
    const mover = (x) => pon({ min: (Math.floor(b.min / 30) * 30 + (x < 0 && b.min % 30 ? 0 : x) + 1440) % 1440 });
    const reloj = h('input', { type: 'time', 'aria-label': 'Hora exacta', value: `${dos(Math.floor(b.min / 60))}:${dos(b.min % 60)}`, onclick: (e) => { try { e.target.showPicker(); } catch { /* el navegador abre el suyo */ } }, onchange: (e) => { const [x, y] = e.target.value.split(':').map(Number); if (x >= 0 && y >= 0) pon({ min: x * 60 + y })(); } });
    // --- cuánto antes ---
    const alternar = (x) => pon({ antes: b.antes.includes(x) ? b.antes.filter((y) => y !== x) : [...b.antes, x] });
    const tiempos = [...new Set([...PROPIOS, ...b.antes])].sort((x, y) => x - y);
    const sumar = () => { const x = Math.round(+b.cuanto) * b.unidad; if (!(x > 0) || x > TOPE) { error.textContent = 'Escribe un tiempo de hasta 60 días.'; return; } pon({ antes: [...new Set([...b.antes, x])], otro: false, cuanto: '' })(); };
    const guardar = () => {
      const t = b.titulo.trim(), otros = av.propios.filter((p) => p.id !== b.id && p.fecha > ahora - DIA);
      const mal = !t ? 'Escribe qué quieres recordar.' : fechaDe(b) <= Date.now() ? 'Esa hora ya pasó. Elige una más tarde.' : !b.antes.length ? 'Elige al menos un aviso.' : !b.antes.some((x) => fechaDe(b) - x * MIN > Date.now()) ? 'Ese aviso ya habría pasado. Elige uno más cerca de la hora.' : otros.length >= 60 ? 'Ya tienes 60 recordatorios. Quita alguno para agregar otro.' : '';
      if (mal) { error.textContent = mal; error.scrollIntoView({ block: 'nearest' }); return; }
      acc.guardar({ ...av, propios: [...otros, { id: b.id || Date.now().toString(36), titulo: t, fecha: fechaDe(b), antes: [...b.antes].sort((x, y) => x - y) }].sort((x, y) => x.fecha - y.fecha) }); if (!permiso) acc.activar(); acc.listo();
    };
    return [
      h('label', { class: 'campo' }, h('span', { class: 'rot' }, '¿Qué te recordamos?'), h('input', { class: 'ent', value: b.titulo, maxLength: 80, placeholder: 'Parcial de cálculo', oninput: (e) => { b.titulo = e.target.value; error.textContent = ''; } })),
      h('section', { class: 'sec' }, h('span', { class: 'rot' }, '¿Qué día es?'), h('div', { class: 'fichas' }, atajos.map(([t, d]) => ficha(t, d === b.dia, elegir(d)))),
        h('div', { class: 'carta almanaque' }, h('div', { class: 'mesde' }, flecha(-1, 'Mes anterior'), h('b', { 'aria-live': 'polite' }, mayus(m.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }))), flecha(1, 'Mes siguiente')),
          h('div', { class: 'sem', 'aria-hidden': 'true' }, [...'LMMJVSD'].map((x) => h('i', {}, x))), h('div', { class: 'dds' + (giro ? ' gira-mes' : ''), style: `--g:${giro}` }, celdas))),
      h('section', { class: 'sec' }, h('span', { class: 'rot' }, '¿A qué hora?'), h('div', { class: 'relojito' }, h('button', { class: 'redondo', type: 'button', 'aria-label': 'Media hora menos', onclick: mover(-30) }, '−'), h('label', {}, h('b', {}, UAX.hora(b.min)), reloj), h('button', { class: 'redondo', type: 'button', 'aria-label': 'Media hora más', onclick: mover(30) }, '+'))),
      h('section', { class: 'sec' }, h('span', { class: 'rot' }, '¿Cuánto antes te avisamos? Puedes elegir varios.'), h('div', { class: 'fichas', role: 'group' }, tiempos.map((x) => ficha(dura(x), b.antes.includes(x), alternar(x), { disabled: !b.antes.includes(x) && fecha - x * MIN <= ahora })), ficha('Otro…', b.otro, pon({ otro: !b.otro }))),
        b.otro && h('div', { class: 'otro' }, h('input', { class: 'ent', type: 'number', inputMode: 'numeric', min: 1, value: b.cuanto, placeholder: '4', 'aria-label': 'Cuánto tiempo antes', oninput: (e) => { b.cuanto = e.target.value; } }), h('div', { class: 'seg', role: 'group' }, [[1, 'min'], [60, 'horas'], [1440, 'días']].map(([x, t]) => h('button', { type: 'button', 'aria-pressed': String(x === b.unidad), onclick: pon({ unidad: x }) }, t))), h('button', { class: 'btn', type: 'button', onclick: sumar }, 'Sumar'))),
      quedan.length > 0 && h('div', { class: 'resumen' }, icono('campana'), h('div', {}, h('b', {}, 'Te avisamos'), quedan.map((x) => h('span', {}, mayus(cuando(fecha - x * MIN)))))),
      error, h('button', { class: 'btn p ancho', type: 'button', onclick: guardar }, b.id ? 'Guardar cambios' : 'Guardar recordatorio')
    ];
  };
})();
