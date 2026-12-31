import { createHash } from 'node:crypto';
import { mismaClave } from './reglas.js';
const CAB = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' };
export const decir = (o, status = 200, mas = {}) => new Response(o == null ? null : JSON.stringify(o), { status, headers: { ...CAB, ...mas } });
/** La app de prueba manda una clave que no está en el repositorio: frena a los curiosos, no a quien abra el APK. */
export const puerta = (f) => async (q) => {
  if (!mismaClave(q.headers.get('x-prueba'), process.env.CLAVE_PRUEBA)) return decir({ error: 'clave' }, 401);
  try { return await f(q); } catch (e) { console.error(e?.name, e?.message); return decir({ error: 'servidor' }, 500); }
};
export const conEtag = (q, o) => { const t = JSON.stringify(o), e = `"${createHash('sha256').update(t).digest('hex').slice(0, 20)}"`; return q.headers.get('if-none-match')?.replace('W/', '') === e ? decir(null, 304, { etag: e }) : new Response(t, { headers: { ...CAB, etag: e } }); };
