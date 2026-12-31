import { guardar, leer } from '../lib/guardado.js'; import { PERIODO, horarioDe } from '../lib/inventados.js'; import { decir, puerta } from '../lib/puerta.js'; import { TOPE, anotar, esId, revisar } from '../lib/reglas.js';

/** El horario inventado que le toca a este celular. En la app de verdad saldría del portal. */
export const GET = puerta(async (q) => { const id = q.headers.get('x-celular'); return esId(id) ? decir({ periodo: PERIODO, ...horarioDe(id) }) : decir({ error: 'id' }, 400); });

export const POST = puerta(async (q) => {
  if (+q.headers.get('content-length') > TOPE) return decir({ error: 'tamaño' }, 413);
  const t = await q.text(); if (t.length > TOPE) return decir({ error: 'tamaño' }, 413);
  let o; try { o = JSON.parse(t); } catch { return decir({ error: 'json' }, 400); }
  const r = revisar(o); if (r.mal) return decir({ error: r.mal }, 400);
  for (let i = 0; i < 4; i++) {
    const { datos, etag } = await leer(), a = anotar(datos, r.bien, Date.now()); if (a.mal) return decir({ error: a.mal }, a.estado);
    if (await guardar(a.datos, etag)) return decir({ recibidas: r.bien.clases.length });
  }
  return decir({ error: 'ocupado' }, 503);
});
