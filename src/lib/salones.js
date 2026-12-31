// SALONES LIBRES (prueba): qué salón está libre según la lista del servidor. Solo entra en los APK compilados con SALONES_PRUEBA.
// Los horarios que envía y recibe son inventados; el horario real del estudiante no se toca.
(() => {
  const LLAVE = 'uax-salones', DIA = 864e5, CADA = 56 * 36e5; // una lectura y dos revisiones por semana
  const ABRE = 390, CIERRA = 1290, MINIMO = .9, VIEJA = 14 * DIA;
  const SALON = /^[1-9]\d{2}[A-I]$/, MATERIA = /^[A-ZÁÉÍÓÚÜÑ0-9][A-ZÁÉÍÓÚÜÑ0-9 .,()-]{1,59}$/, entero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const valida = ([salon, dia, ini, fin, n, materia, grupo]) => SALON.test(salon) && entero(dia, 1, 7) && entero(ini, 0, 1439) && entero(fin, ini + 1, 1440) && entero(n, 1, 2) && MATERIA.test(materia) && entero(grupo, 1, 99);

  /** Lo que llega de internet se revisa entero antes de usarlo; si algo no cuadra, se conserva la copia anterior. */
  const leerLista = (o) => {
    if (o?.v !== 1 || !Array.isArray(o.clases) || o.clases.length > 20000 || !Array.isArray(o.programas) || !entero(o.programas[1], 1, 500) || !entero(o.programas[0], 0, o.programas[1])) return null;
    if (!o.clases.every((c) => Array.isArray(c) && typeof c[0] === 'string' && typeof c[5] === 'string' && valida(c))) return null;
    const salones = new Map(); for (const [salon, dia, ini, fin, n, materia, grupo] of o.clases) { if (!salones.has(salon)) salones.set(salon, []); salones.get(salon).push({ salon, dia, ini, fin, n, materia, grupo }); }
    return { salones, leidos: o.programas[0] / o.programas[1] };
  };
  const ahora = (f = new Date()) => ({ dia: f.getDay() || 7, min: f.getHours() * 60 + f.getMinutes() });
  const abierto = ({ dia, min }) => dia < 7 && min >= ABRE && min < CIERRA;

  /** 'libre', 'ocupado' o 'nose'. Un solo reporte basta para dejar de decir «libre», pero no para decir «ocupado». */
  const estado = (lista, salon, cuando, vieja = false) => {
    const del = (lista.salones.get(salon) ?? []).filter((c) => c.dia === cuando.dia), hay = del.filter((c) => c.ini <= cuando.min && cuando.min < c.fin).sort((a, b) => b.n - a.n), sigue = del.filter((c) => c.ini > cuando.min).sort((a, b) => a.ini - b.ini)[0];
    if (vieja || !abierto(cuando)) return { que: 'nose', porque: vieja ? 'vieja' : 'cerrado' };
    if (hay[0]) return hay[0].n > 1 ? { que: 'ocupado', clase: hay[0] } : { que: 'nose', porque: 'uno', clase: hay[0] };
    return lista.leidos >= MINIMO ? { que: 'libre', hasta: sigue?.ini ?? CIERRA } : { que: 'nose', porque: 'faltan' };
  };
  const contar = (lista, cuando, vieja, letra) => { const r = { libre: 0, nose: 0, ocupado: 0 }; for (const s of lista.salones.keys()) if (!letra || s.endsWith(letra)) r[estado(lista, s, cuando, vieja).que]++; return r; };
  const pisos = (lista, letra) => { const p = {}; for (const s of [...lista.salones.keys()].filter((x) => x.endsWith(letra)).sort()) (p[s[0]] ??= []).push(s); return Object.entries(p).sort((a, b) => b[0] - a[0]); };

  // ---------- Hablar con el servidor, siempre por medio de Android ----------
  const pedir = (ruta, mas = {}) => new Promise((listo, mal) => {
    const n = globalThis.UAXNativo; if (!n?.addEventListener) return mal(new Error('app'));
    const oir = (e) => { let m; try { m = JSON.parse(e.data).salones; } catch { return; } if (m?.ruta !== ruta) return; fin(); if (m.estado) listo(m); else mal(new Error('red')); };
    const fin = () => { clearTimeout(reloj); n.removeEventListener('message', oir); }, reloj = setTimeout(() => { fin(); mal(new Error('red')); }, 45e3);
    n.addEventListener('message', oir); UAX.nativo({ salones: { ruta, ...mas } });
  });
  const ERRORES = { espera: 'Espera unos segundos antes de enviar otra vez.', lleno: 'La prueba llegó a su tope de envíos.' };

  UAX.Salones = {
    leerLista, estado, contar, pisos, ahora, abierto,
    crear: (cambio) => {
      let g = {}; try { g = JSON.parse(localStorage.getItem(LLAVE)) ?? {}; } catch { /* sin copia */ }
      let lista = g.lista ? leerLista(g.lista) : null, fase = '', error = '';
      const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(g)); } catch { /* sin espacio */ } };
      const s = {
        get acepto() { return !!g.acepto; }, get lista() { return lista; }, get fase() { return fase; }, get error() { return error; }, get ultimo() { return g.ultimo; }, get cuando() { return g.cuando; },
        get vieja() { return !(Date.now() - g.cuando < VIEJA); },
        aceptar: () => { g.acepto = true; g.id ??= [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''); guardar(); return s.sincronizar(true); },
        dejar: () => { g = {}; lista = null; error = ''; guardar(); cambio(); },
        sincronizar: async (ya) => {
          if (!g.acepto || fase || !ya && Date.now() - g.cuando < CADA) return;
          const mio = g; error = ''; const paso = (f) => { fase = f; cambio(); };
          try {
            paso('leyendo'); const h = await pedir('horario', { id: g.id }); if (h.estado !== 200) throw new Error('servidor'); const o = JSON.parse(h.datos);
            paso('enviando'); const e = await pedir('enviar', { cuerpo: JSON.stringify({ v: 1, id: g.id, periodo: o.periodo, programa: o.programa, clases: o.clases }) });
            const mal = e.estado === 200 ? '' : ERRORES[JSON.parse(e.datos).error] ?? 'El servidor no aceptó el envío.';
            paso('bajando'); const r = await pedir('lista', { etag: lista ? g.etag : '' });
            if (g !== mio) return; // dejó de compartir mientras tanto
            if (r.estado === 200) { const cruda = JSON.parse(r.datos), l = leerLista(cruda); if (!l) throw new Error('servidor'); const antes = lista; lista = l; g.lista = cruda; g.etag = r.etag;
              if (!mal) g.ultimo = { programa: o.programa, clases: o.clases, nuevas: o.clases.filter((c) => !antes || antes.salones.get(c.salon)?.some((x) => x.dia === c.dia && x.ini === c.ini && x.n < 2)).length }; }
            else if (r.estado !== 304) throw new Error('servidor'); else if (g.ultimo) g.ultimo.nuevas = 0;
            g.cuando = Date.now(); error = mal; guardar();
          } catch (x) { if (g === mio) error = x.message === 'red' ? 'No hay conexión con el servidor.' : x.message === 'app' ? 'Esto solo funciona en la app.' : 'El servidor respondió algo que no esperábamos.'; }
          finally { fase = ''; cambio(); }
        }
      };
      return s;
    }
  };

  UAX.CSS += `
.rt.l i{font-style:normal;display:inline-grid;place-items:center;min-width:1.7em;padding:0 .4em;margin-left:6px;border-radius:99px;background:var(--carta);color:var(--marca);font-size:.92em}.rt.l.cero{background:var(--suave);color:var(--fondo)}.rt.l.cero i{color:var(--suave)}.rt.l.nose{background:var(--carta);color:var(--texto);outline:2px dashed var(--suave);outline-offset:-2px}.rt.l.nose i{background:var(--tinte);color:var(--texto)}
.mabajo>.carta.salones{max-height:min(54vh,470px);overflow:auto;overscroll-behavior:contain;gap:12px}.ancha.mapa .mabajo>.carta.salones{max-height:calc(100vh - 160px)}
.scuando{display:flex;flex-wrap:wrap;gap:8px}.scuando .ent{flex:1 1 7.4em;width:auto;min-height:44px;padding:6px 10px}.scuando .btn{flex:0 1 auto;min-height:44px;padding:6px 14px}.scuando .btn[aria-pressed=true]{background:var(--marca);color:var(--sobre);border-color:var(--marca)}
.spiso{display:grid;grid-template-columns:3.1em minmax(0,1fr);gap:6px;align-items:center}.spiso>span{color:var(--suave);font-size:.88em}.spiso>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(2.8em,1fr));gap:6px}
.sal{position:relative;min-width:0;min-height:44px;padding:4px;border-radius:calc(var(--radio)*.5);border:2px solid transparent;font-weight:700;font-variant-numeric:tabular-nums;transition:transform .16s var(--sale),background-color .2s,color .2s}.sal:active{transform:scale(.94)}.sal.libre{background:var(--marca);color:var(--sobre)}.sal.ocupado{background:color-mix(in srgb,var(--suave) 24%,var(--carta));color:var(--texto)}.sal.nose{background:var(--carta);color:var(--texto);border:2px dashed var(--suave)}.sal[aria-pressed=true]{box-shadow:0 0 0 2px var(--carta),0 0 0 5px var(--acento)}
.sley{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:.86em}.sley span{display:flex;align-items:center;gap:6px}.sley .sal{display:grid;place-items:center;width:1.7em;height:1.7em;min-height:0;padding:0;font-size:.9em}
.sbot{display:flex;flex-wrap:wrap;gap:8px}.sbot .btn{flex:1 1 9em}.sbot .btn.q{flex:1 1 100%;min-height:44px}.spru{border-top:1px solid var(--linea);padding-top:12px;display:grid;gap:8px}.sal.nose{line-height:1.05}.sal b{display:block}.mabajo .carta p.sdet{position:sticky;bottom:calc(-1*var(--pie,18px));padding:10px 0 16px;margin-bottom:-12px;background:var(--carta);border-top:1px solid var(--linea);color:var(--texto);font-weight:600}
@media (prefers-reduced-motion:reduce){.sal{transition:none}}`;
})();
