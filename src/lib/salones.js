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
.mabajo>.carta.salones{max-height:min(54vh,470px);overflow:auto;overscroll-behavior:contain;gap:10px;padding:12px 14px}.ancha.mapa .mabajo>.carta.salones{max-height:calc(100vh - 90px)}.mabajo .mbot small{flex:1 1 6.5em}.salones .linea{align-items:center;gap:8px}.mabajo .salones .linea>div{overflow-wrap:break-word}.mabajo .salones .linea b{font-size:min(1.08em,4.8vw)}.mabajo .salones .linea .redondo{margin:0 -4px 0 0}
.schip,.sley button{border:0;background:none;color:var(--marca);font-weight:700;min-height:44px;padding:0 4px;white-space:nowrap}.schip{display:flex;align-items:center;gap:8px;padding:0 12px;font-size:min(.92em,4vw);border-radius:99px;background:var(--tinte);flex:none;transition:transform .16s var(--sale)}.schip:active{transform:scale(.95)}.schip i{width:7px;height:7px;border:solid;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg);transition:transform .2s var(--sale)}.schip[aria-expanded=true] i{transform:translateY(2px) rotate(225deg)}
.scuando{display:flex;flex-wrap:wrap;gap:8px;animation:aparece .2s ease}.scuando .ent{flex:1 1 7em;width:auto;min-height:44px;padding:6px 10px}.scuando .btn{flex:1 1 100%;min-height:44px;padding:6px 14px}
.spisos{display:flex;border-radius:calc(var(--radio)*.6);background:var(--tinte)}.spisos button{position:relative;flex:1 1 0;min-width:0;min-height:44px;padding:0 0 4px;border:0;border-radius:inherit;background:none;color:var(--texto);font-size:min(.88em,3.9vw);font-weight:600;white-space:nowrap;transition:background-color .18s,color .18s}.spisos button[aria-pressed=true]{background:var(--marca);color:var(--sobre)}.spisos .hay::after{content:'';position:absolute;left:50%;bottom:6px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor}
.sfila{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.sfila.cambia{animation:aparece .2s ease}
.sal{min-width:0;min-height:50px;padding:4px 1px;display:grid;align-content:center;justify-items:center;border-radius:calc(var(--radio)*.5);border:2px solid transparent;font-variant-numeric:tabular-nums;transition:transform .16s var(--sale),background-color .2s,color .2s}.sal:active{transform:scale(.94)}.mabajo .carta .sal b{font-size:1em;line-height:1.2}.sal small{font-size:min(.72em,3.1vw);line-height:1.25;font-weight:600}.sal.vacio{background:var(--marca);color:var(--sobre)}.sal.ocupado{background:color-mix(in srgb,var(--suave) 24%,var(--carta));color:var(--texto)}.sal.nose{background:var(--carta);color:var(--texto);border:2px dashed var(--suave)}.sal[aria-pressed=true]{box-shadow:0 0 0 2px var(--carta),0 0 0 4px var(--acento)}
.mabajo .carta p.sdet{min-height:2.9em;line-height:1.45;color:var(--texto)}
.sley{display:flex;align-items:center;gap:0 14px;font-size:.88em;margin:-6px 0 -8px}.sley span{display:flex;align-items:center;gap:6px}.sley i{display:grid;place-items:center;width:1.35em;height:1.35em;border-radius:50%;font-style:normal;font-weight:700;font-size:.9em}.sley .vacio{background:var(--marca)}.sley .nose{border:2px dashed var(--suave)}.sley button{margin-left:auto}
.sbot{display:flex;flex-wrap:wrap;gap:8px}.sbot .btn{flex:1 1 9em;min-height:44px}.spru{border-top:1px solid var(--linea);padding-top:10px;display:grid;gap:8px;animation:aparece .2s ease}
@media (prefers-reduced-motion:reduce){.sal,.schip,.schip i,.spisos button{transition:none}}`;
})();
