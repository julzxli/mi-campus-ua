import { leer } from '../lib/guardado.js'; import { conEtag, puerta } from '../lib/puerta.js'; import { juntar } from '../lib/reglas.js';
export const GET = puerta(async (q) => conEtag(q, juntar((await leer()).datos, Date.now())));
