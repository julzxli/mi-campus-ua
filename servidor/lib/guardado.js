// Un solo archivo privado en Vercel Blob. Basta para la prueba; con muchos celulares iría en una base de datos.
import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { VACIO } from './reglas.js';
const RUTA = 'prueba/lecturas.json';
export const leer = async () => {
  const r = await get(RUTA, { access: 'private', useCache: false }); if (!r || r.statusCode !== 200) return { datos: VACIO(), etag: null };
  return { datos: JSON.parse(await new Response(r.stream).text()), etag: r.blob.etag };
};
/** Guarda solo si nadie escribió en medio. Devuelve false si hay que volver a leer. */
export const guardar = async (datos, etag) => {
  try { await put(RUTA, JSON.stringify(datos), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }) }); return true; }
  catch (e) { if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message)) return false; throw e; }
};
