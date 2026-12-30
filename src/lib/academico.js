// ACADÉMICO: saca el horario y las notas de lo que leyó lector.js y calcula cuánto falta para pasar. No dibuja nada.
(() => {
  const { plano } = UAX;
  const tx = (ps) => (ps ?? []).filter((p) => p.c === 'texto').map((p) => p.texto).join(' ');
  UAX.DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
  UAX.esHorario = (b) => b.t === 'datos' && b.cab.filter((c) => UAX.DIAS.includes(plano(c.texto))).length >= 5;

  // ---- Horario ----
  const HORA = /(\d{1,2}):(\d{2})\s*([ap])?\.?\s*(?:m\b\.?)?\s*(?:-|a)\s*(\d{1,2}):(\d{2})\s*([ap])?/i, FECHA = /\b(\d{2})-(\d{2})-(\d{4})\b/g;
  const minutos = (h, m, ap) => ((+h % (ap ? 12 : 24)) + (/p/i.test(ap || '') ? 12 : 0)) * 60 + +m;
  UAX.leerHorario = (b) => {
    const cols = b.cab.map((c, i) => [UAX.DIAS.indexOf(plano(c.texto)), i]).filter((c) => c[0] >= 0), clases = [];
    for (const f of b.filas) for (const [d, i] of cols) {
      const t = tx(f.celdas[i]), m = t.match(HORA); if (!m) continue;
      const ini = minutos(m[1], m[2], m[3]), fin = minutos(m[4], m[5], m[6]); if (fin <= ini) continue;
      const otras = f.celdas.filter((_, k) => !cols.some((c) => c[1] === k)).map(tx).find(Boolean) || '';
      const lineas = t.split('\n').map((l) => l.trim()).filter((l) => l && !HORA.test(l) && !/^\d{2}-\d{2}-\d{4}$/.test(l));
      const fechas = [...t.matchAll(FECHA)].map((x) => `${x[3]}-${x[2]}-${x[1]}`).sort();
      const materia = (f.grupo || otras || lineas[0] || '').replace(/^\d+\s*-\s*/, ''); if (!materia) continue;
      clases.push({ dia: d + 1, ini, fin, materia, salon: lineas.find((l) => !/^grupo/i.test(l) && l !== (f.grupo || otras) && l.length < 24 && l !== materia) || '', ...(fechas.length > 1 && { desde: fechas[0], hasta: fechas[fechas.length - 1] }) });
    }
    return clases.sort((x, y) => x.dia - y.dia || x.ini - y.ini);
  };

  // ---- Notas ----
  const CORTE = /^((primer|segundo|tercer|cuarto|1er|2do|3er|4to|1|2|3|4)\.?[ao]? )?(corte|parcial|nota|calificacion)\b|^(examen )?final\b/;
  const DEFINITIVA = /^(definitiva|def\b|(nota|calificacion) (final|definitiva)|promedio)/;
  UAX.esNota = (t) => { const p = plano(t); return !/^nota(s)? (de|del|minima)/.test(p) && (CORTE.test(p) || DEFINITIVA.test(p) || /^(notas|habilitacion)\b/.test(p)); };
  const numero = (t) => (/^[0-5]([.,]\d+)?$/.test(t) ? parseFloat(t.replace(',', '.')) : null);
  UAX.META = 3;

  // Devuelve { cortes: [{ nombre, peso }], materias: [...] } o null si la tabla no es de notas.
  UAX.leerNotas = (b) => {
    if (b.t !== 'datos' || UAX.esHorario(b)) return null;
    const cab = b.cab.map((c) => plano(c.texto)), col = (re) => cab.findIndex((c) => re.test(c));
    const mat = col(/^(materia|asignatura|curso|nombre)/), cod = col(/^cod/), cre = col(/^(cred|cr\b)/);
    let def = col(DEFINITIVA);
    let cortes = cab.map((c, i) => i).filter((i) => i !== def && CORTE.test(cab[i]) && !DEFINITIVA.test(cab[i]));
    if (def < 0 && cortes.length > 1 && cab[cortes[cortes.length - 1]] === 'final') def = cortes.pop();
    if (mat < 0 || (!cortes.length && def < 0)) return null;
    let lista = cortes.map((i) => ({ col: i, nombre: b.cab[i].texto.replace(/\s*\(?\d{1,3}\s*%\)?/, '').trim() || b.cab[i].texto, peso: +(b.cab[i].texto.match(/(\d{1,3})\s*%/) ?? [])[1] / 100 || null }));
    const suma = Math.round(lista.reduce((s, c) => s + (c.peso ?? 0), 0) * 100);
    // Sin porcentajes a la vista se usan los del reglamento: 30, 40 y 30.
    if (lista.length && !(lista.every((c) => c.peso) && suma === 100)) {
      const faltaFinal = !lista.some((c) => /final/.test(plano(c.nombre)));
      if (lista.every((c) => c.peso) && suma < 100) lista.push({ col: -1, nombre: faltaFinal ? 'Examen final' : 'Lo demás', peso: (100 - suma) / 100 });
      else if (lista.length === 2 && faltaFinal) { lista.push({ col: -1, nombre: 'Examen final' }); lista.forEach((c, i) => { c.peso = [.3, .4, .3][i]; }); }
      else if (lista.length === 3) lista.forEach((c, i) => { c.peso = [.3, .4, .3][i]; });
      else lista.forEach((c) => { c.peso = null; });
    }
    const materias = b.filas.map((f) => ({
      materia: tx(f.celdas[mat]) || f.grupo, codigo: cod < 0 ? '' : tx(f.celdas[cod]), creditos: cre < 0 ? null : parseFloat(tx(f.celdas[cre])) || null,
      // Un número, null si está vacía, o el código del portal (PE, NP, AN) tal cual.
      notas: lista.map((c) => { const t = c.col < 0 ? '' : tx(f.celdas[c.col]); return t ? numero(t) ?? t : null; }),
      definitiva: def < 0 ? null : numero(tx(f.celdas[def]))
    })).filter((m) => m.materia);
    // El examen final que no aparece en la tabla es una suposición. Si la definitiva no coincide con lo acumulado, el portal ya cerró la nota sin él.
    if (lista.length && lista[lista.length - 1].col < 0 && materias.some((m) => m.definitiva && m.notas.some((n) => typeof n === 'number') && Math.abs(m.definitiva - m.notas.reduce((s, n, i) => s + (+n || 0) * lista[i].peso, 0)) > .11)) {
      lista.pop(); materias.forEach((m) => m.notas.pop()); lista.forEach((c) => { c.peso = null; });
    }
    return materias.length ? { cortes: lista.map(({ nombre, peso }) => ({ nombre, peso })), materias } : null;
  };

  const red = (x, n) => Math.round(x * 10 ** n + 1e-7) / 10 ** n;
  // Lo que falta se redondea hacia arriba: más vale pedir una décima de más que quedar en 2.9.
  UAX.calcular = (m, cortes, meta = UAX.META) => {
    const r = { acumulado: null, vas: null, falta: null, estado: 'Sin notas' };
    const nums = m.notas.filter((n) => typeof n === 'number');
    if (m.notas.some((n) => typeof n === 'string')) return { ...r, estado: 'Revisar' };
    const cerrar = (n) => { r.vas = n; r.falta = null; r.estado = n >= meta ? 'Aprobada' : n >= 2.5 ? 'Podrías habilitar' : 'No alcanzó'; return r; };
    if (!nums.length) return m.definitiva ? cerrar(m.definitiva) : r;
    if (cortes.some((c) => !c.peso)) return m.definitiva ? cerrar(m.definitiva) : { ...r, estado: 'Faltan pesos' };
    let hecho = 0, pend = 0; r.acumulado = 0;
    m.notas.forEach((n, i) => { if (n == null) pend += cortes[i].peso; else { hecho += cortes[i].peso; r.acumulado += n * cortes[i].peso; } });
    r.acumulado = red(r.acumulado, 4);
    if (pend < 1e-9) return cerrar(m.definitiva ?? red(r.acumulado, 1));
    r.vas = red(r.acumulado / hecho, 4);
    r.falta = Math.ceil(red(Math.max(0, meta - r.acumulado) / pend, 4) * 10 - 1e-6) / 10;
    r.estado = r.falta === 0 ? 'Ya la pasaste' : r.falta <= 3 ? 'Vas bien' : r.falta <= 5 ? 'Necesitas subir' : 'Ya no alcanza';
    return r;
  };
  UAX.promedio = (d, meta) => {
    let s = 0, k = 0;
    const con = d.materias.every((m) => m.creditos);
    for (const m of d.materias) { const v = UAX.calcular(m, d.cortes, meta).vas; if (v != null) { const c = con ? m.creditos : 1; s += v * c; k += c; } }
    return k ? red(s / k, 4) : null;
  };
})();
