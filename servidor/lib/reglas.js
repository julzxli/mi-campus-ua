// Qué se acepta y cómo se junta. No toca la red ni el almacenamiento.
import { createHash, timingSafeEqual } from 'node:crypto';
import { CLASES, LEIDOS, PERIODO, PROGRAMAS } from './inventados.js';

export const TOPE = 16000, CELULARES = 40, ENVIOS = 1500, ESPERA = 5000; // ENVIOS queda por debajo de las 2.000 escrituras gratuitas de Blob al mes
const DIAS14 = 14 * 864e5, CAMPOS = ['dia', 'fin', 'grupo', 'ini', 'materia', 'salon'];
const entero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const solo = (o, campos) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === campos.join();
export const esId = (v) => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);

/** Devuelve el envío limpio o una razón de rechazo. Se niega ante cualquier campo de más, para que nunca entren datos personales. */
export const revisar = (o) => {
  if (!solo(o, ['clases', 'id', 'periodo', 'programa', 'v'])) return { mal: 'campos' };
  if (o.v !== 1) return { mal: 'version' }; if (!esId(o.id)) return { mal: 'id' };
  if (o.periodo !== PERIODO) return { mal: 'periodo' }; if (!PROGRAMAS.includes(o.programa)) return { mal: 'programa' };
  if (!Array.isArray(o.clases) || !o.clases.length || o.clases.length > 40) return { mal: 'clases' };
  for (const c of o.clases) {
    if (!solo(c, CAMPOS)) return { mal: 'campos de la clase' };
    if (typeof c.materia !== 'string' || !/^[A-ZÁÉÍÓÚÜÑ0-9][A-ZÁÉÍÓÚÜÑ0-9 .,()-]{1,59}$/.test(c.materia)) return { mal: 'materia' };
    if (typeof c.salon !== 'string' || !/^[1-9]\d{2}[A-I]$/.test(c.salon)) return { mal: 'salon' };
    if (!entero(c.grupo, 1, 99) || !entero(c.dia, 1, 7) || !entero(c.ini, 360, 1290) || !entero(c.fin, c.ini + 30, Math.min(c.ini + 300, 1320))) return { mal: 'hora' };
  }
  const claves = o.clases.map(clave); if (new Set(claves).size !== claves.length) return { mal: 'repetida' };
  return { bien: o };
};
const clave = (c) => [c.salon, c.dia, c.ini, c.fin, c.grupo, c.materia].join('|');
export const huella = (id) => createHash('sha256').update(PERIODO + id).digest('hex').slice(0, 24); // el identificador no se guarda tal cual
export const mismaClave = (a, b) => { const h = (x) => createHash('sha256').update(String(x ?? '')).digest(); return !!b && timingSafeEqual(h(a), h(b)); };

export const VACIO = () => ({ envios: 0, celulares: {} });
/** Agrega el envío de un celular; el nuevo reemplaza al anterior del mismo celular. */
export const anotar = (d, o, ahora) => {
  const k = huella(o.id), antes = d.celulares[k], clases = o.clases.map((c) => [c.salon, c.dia, c.ini, c.fin, c.grupo, c.materia]);
  if (antes && ahora - antes.cuando < ESPERA) return { mal: 'espera', estado: 429 };
  if (!antes && Object.keys(d.celulares).length >= CELULARES || d.envios >= ENVIOS) return { mal: 'lleno', estado: 429 };
  return { datos: { envios: d.envios + 1, celulares: { ...d.celulares, [k]: { cuando: ahora, programa: o.programa, clases } } } };
};

/** La lista que baja la app: clases inventadas más lo recibido, sin identificadores. */
export const juntar = (d, ahora) => {
  const m = new Map(CLASES.map((c) => [clave(c), { ...c }])), programas = new Set(PROGRAMAS.slice(0, LEIDOS)); let celulares = 0;
  for (const x of Object.values(d.celulares)) {
    if (ahora - x.cuando > DIAS14) continue; celulares++; programas.add(x.programa);
    for (const [salon, dia, ini, fin, grupo, materia] of x.clases) { const c = { salon, dia, ini, fin, grupo, materia }, k = clave(c), y = m.get(k); if (y) y.n++; else m.set(k, { ...c, n: 1 }); }
  }
  return { v: 1, prueba: true, periodo: PERIODO, programas: [programas.size, PROGRAMAS.length], celulares, clases: [...m.values()].map((c) => [c.salon, c.dia, c.ini, c.fin, Math.min(c.n, 2), c.materia, c.grupo]).sort((a, b) => (a.join() < b.join() ? -1 : 1)) };
};
