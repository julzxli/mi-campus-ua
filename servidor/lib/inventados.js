// Horarios INVENTADOS para la prueba. Ningún salón, materia ni cupo sale de la universidad.
// Siempre salen iguales: el azar parte de una semilla fija.
export const PERIODO = '2027-1';
export const FRANJAS = [390, 510, 630, 750, 870, 990, 1110]; // 6:30 a. m. a 8:30 p. m., de dos en dos horas
export const PROGRAMAS = Array.from({ length: 20 }, (_, i) => `PROGRAMA DE PRUEBA ${i + 1}`);
export const LEIDOS = 19; // de los 20: por encima del 90 % que pide «libre»
const MATERIAS = ['CÁLCULO DIFERENCIAL', 'FÍSICA MECÁNICA', 'QUÍMICA GENERAL', 'ÁLGEBRA LINEAL', 'ESTADÍSTICA', 'INGLÉS II', 'BIOLOGÍA CELULAR', 'HISTORIA DEL CARIBE', 'MICROECONOMÍA', 'PROGRAMACIÓN I', 'DIBUJO TÉCNICO', 'ÉTICA'];
const BLOQUES = { A: 3, B: 3, C: 3, D: 3, F: 2, G: 3, H: 5 }; // E e I quedan sin datos a propósito

export const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// n: cuántos celulares inventados coinciden (1 = nadie más lo ha confirmado).
export const CLASES = (() => {
  const r = azar(20271), l = [];
  for (const [b, pisos] of Object.entries(BLOQUES)) for (let p = 1; p <= pisos; p++) for (let s = 1; s <= 5; s++) for (let dia = 1; dia <= 6; dia++) for (const ini of FRANJAS) {
    const x = r(), m = r(), g = r(); if (x > (dia === 6 ? .3 : .6)) continue;
    l.push({ materia: MATERIAS[Math.floor(m * MATERIAS.length)], grupo: 1 + Math.floor(g * 9), salon: `${p}0${s}${b}`, dia, ini, fin: ini + 120, n: x < .11 ? 1 : 2 });
  }
  return l;
})();

// Lo que «leería» el celular de un estudiante inventado: seis clases que todavía necesitan otra confirmación.
export const horarioDe = (id) => {
  const r = azar(parseInt(id.slice(0, 8), 16) | 0), libres = CLASES.filter((c) => c.n === 1), l = [], choca = (c) => l.some((o) => o.dia === c.dia && o.ini === c.ini);
  for (let i = 0; l.length < 6 && i < 500; i++) { const c = libres[Math.floor(r() * libres.length)]; if (!choca(c)) l.push(c); }
  return { programa: PROGRAMAS[Math.floor(r() * LEIDOS)], clases: l.map(({ n, ...c }) => c).sort((a, b) => a.dia - b.dia || a.ini - b.ini) };
};
