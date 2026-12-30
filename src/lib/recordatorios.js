// RECORDATORIOS: el panel para elegirlos y la lista que se le entrega a Android, que es quien notifica.
(() => {
  const { h, icono } = UAX;
  UAX.AVISOS = { clases: false, antes: 15, propios: [] };
  const DIA = 864e5, dos = (n) => String(n).padStart(2, '0');
  UAX.hora = (min) => `${(Math.floor(min / 60) + 11) % 12 + 1}:${dos(min % 60)} ${min < 720 ? 'a.\u00a0m.' : 'p.\u00a0m.'}`;
  const cuando = (ms) => { const f = new Date(ms); return `${f.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}, ${UAX.hora(f.getHours() * 60 + f.getMinutes())}`; };
  const ANTES = [[0, 'A la hora'], [60, '1 hora antes'], [1440, '1 día antes']];

  // Las clases se repiten cada semana hasta que termina el curso; si la tabla no trae fechas, 20 semanas desde que se leyó.
  UAX.listaAvisos = (av, hor, ahora = Date.now()) => {
    const fecha = (ms) => { const f = new Date(ms); return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`; };
    const clases = av.clases && hor ? hor.clases.map((c, i) => ({ id: 'clase' + i, dia: c.dia, min: c.ini, antes: av.antes, desde: c.desde || '', hasta: c.hasta || fecha(hor.leido + 140 * DIA), titulo: c.materia, texto: `Empieza a las ${UAX.hora(c.ini)}${c.salon ? `, salón ${c.salon}` : ''}` })) : [];
    return [...clases, ...av.propios.filter((p) => p.fecha - p.antes * 6e4 > ahora).map((p) => ({ id: 'propio' + p.id, cuando: p.fecha - p.antes * 6e4, titulo: p.titulo, texto: cuando(p.fecha) }))];
  };

  // acc: { guardar(avisos), activar(), ajustes(), probar(), borrar(), abrirHorario }
  UAX.recordatorios = (av, hor, permiso, borrador, acc) => {
    const cambiar = (x) => acc.guardar({ ...av, ...x });
    const seg = (ops, v, f) => h('div', { class: ops.length === 4 ? 'seg cuatro' : 'seg', role: 'group' }, ops.map(([x, t]) => h('button', { type: 'button', 'aria-pressed': String(x === v), onclick: () => f(x) }, t)));
    const error = h('p', { class: 'error', role: 'alert' });
    const titulo = h('input', { class: 'ent', value: borrador.titulo, maxLength: 80, placeholder: 'Parcial de cálculo', oninput: (e) => { borrador.titulo = e.target.value; } });
    const fecha = h('input', { class: 'ent', type: 'datetime-local', value: borrador.fecha, oninput: (e) => { borrador.fecha = e.target.value; } });
    const agregar = () => {
      const f = new Date(borrador.fecha).getTime(), t = borrador.titulo.trim();
      const mal = !t ? 'Escribe qué quieres recordar.' : !f ? 'Elige el día y la hora.' : f - borrador.antes * 6e4 <= Date.now() ? 'Ese aviso ya habría pasado. Elige una hora más tarde.' : av.propios.length >= 60 ? 'Ya tienes 60 recordatorios. Quita alguno para agregar otro.' : '';
      if (mal) { error.textContent = mal; return; }
      const propios = [...av.propios.filter((p) => p.fecha > Date.now() - DIA), { id: Date.now().toString(36), titulo: t, fecha: f, antes: borrador.antes }].sort((x, y) => x.fecha - y.fecha);
      Object.assign(borrador, { titulo: '', fecha: '' }); cambiar({ propios }); if (!permiso) acc.activar();
    };
    const n = hor?.clases.length ?? 0;
    return [
      permiso === false && h('div', { class: 'carta sec' }, h('p', {}, 'Las notificaciones están apagadas. Sin ellas no te podemos avisar.'), h('div', { class: 'ps' }, h('button', { class: 'btn p', type: 'button', onclick: acc.activar }, icono('campana'), 'Activarlas'), h('button', { class: 'enl', type: 'button', onclick: acc.ajustes }, 'Abrir los ajustes del celular'))),
      h('section', { class: 'sec' }, h('h2', {}, 'Tus clases'), h('div', { class: 'carta sec' },
        n ? h('label', { class: 'sw' }, h('span', {}, 'Avisarme antes de cada clase'), h('small', {}, `${n} ${n === 1 ? 'clase' : 'clases'} por semana. Horario leído el ${new Date(hor.leido).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}.`), h('input', { type: 'checkbox', checked: av.clases, onchange: (e) => { cambiar({ clases: e.target.checked }); if (e.target.checked && !permiso) acc.activar(); } }))
          : h('p', { class: 'nota-l' }, 'Abre tu horario una vez y aquí podrás activar el aviso de cada clase.'),
        n > 0 && av.clases && seg([[5, '5 min'], [15, '15 min'], [30, '30 min'], [60, '1 hora']], av.antes, (antes) => cambiar({ antes })))),
      h('section', { class: 'sec' }, h('h2', {}, 'Parciales, entregas y lo demás'), h('div', { class: 'carta sec' },
        h('label', { class: 'campo' }, h('span', { class: 'rot' }, '¿Qué te recordamos?'), titulo), h('label', { class: 'campo' }, h('span', { class: 'rot' }, '¿Cuándo es?'), fecha),
        seg(ANTES, borrador.antes, (x) => { borrador.antes = x; acc.pintar(); }), error, h('button', { class: 'btn p ancho', type: 'button', onclick: agregar }, 'Agregar recordatorio')),
        av.propios.length > 0 && h('div', { class: 'lista' }, av.propios.map((p) => h('div', { class: 'ren aviso' + (p.fecha < Date.now() ? ' pasado' : '') }, icono('campana'), h('span', {}, p.titulo, h('small', {}, cuando(p.fecha))), h('button', { class: 'redondo', type: 'button', 'aria-label': 'Quitar ' + p.titulo, onclick: () => cambiar({ propios: av.propios.filter((x) => x.id !== p.id) }) }, icono('quitar')))))),
      h('div', { class: 'ps' }, permiso && h('button', { class: 'btn', type: 'button', onclick: acc.probar }, icono('campana'), 'Probar en 10 segundos'), (n > 0 || av.propios.length > 0) && h('button', { class: 'btn x', type: 'button', onclick: acc.borrar }, borrador.borrar ? 'Toca otra vez para borrar' : 'Borrar horario y recordatorios')),
      h('p', { class: 'nota-l' }, 'Los avisos salen de esta app, aunque esté cerrada. El horario y los recordatorios se guardan solo en este celular.')
    ];
  };
})();
