// Prueba los cálculos y arma un Excel de muestra, sin navegador. Uso: node calculos.mjs [archivo.xlsx]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const src = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/lib');
const c = vm.createContext({ TextEncoder, navigator: {}, document: {}, console });
for (const f of ['base', 'temas', 'academico', 'excel']) vm.runInContext(fs.readFileSync(`${src}/${f}.js`, 'utf8'), c);
const { UAX } = c, igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const t = (x) => (x === '' ? [] : [{ c: 'texto', texto: x }]);
const tabla = (cab, filas) => ({ t: 'datos', cab: cab.map((texto) => ({ texto })), filas: filas.map((f) => ({ grupo: f.grupo || '', celdas: (f.celdas ?? f).map(t) })) });

// Pesos: los del encabezado, o 30/40/30 si no aparecen
const CAB = ['Código', 'Materia', 'Créditos', 'Primer Corte 30%', 'Segundo Corte 40%', 'Examen Final 30%', 'Definitiva'];
const d = UAX.leerNotas(tabla(CAB, [
  ['10020', 'ÉTICA', '2', '4.5', '4.7', '', ''], ['22145', 'CÁLCULO DIFERENCIAL', '3', '3.8', '4,1', '', ''], ['70313', 'INGENIERÍA FINANCIERA', '3', '2.5', '3.1', '', ''], ['33120', 'FÍSICA MECÁNICA', '4', '1.0', '1.5', '', ''],
  ['40010', 'PROGRAMACIÓN & <LÓGICA>', '3', '3.0', '2.9', '3.0', ''], ['40011', 'QUÍMICA', '3', '2.0', '3.0', '2.8', '2.6'], ['40012', 'INGLÉS', '2', '', '', '', ''], ['40013', 'ESTADÍSTICA', '3', '3.5', 'NP', '', ''], ['40014', 'DEPORTE', '1', '', '', '', '4.2'], ['40015', 'HISTORIA', '2', '0.0', '1.0', '1.0', '']]));
igual(d.cortes, [{ nombre: 'Primer Corte', peso: .3 }, { nombre: 'Segundo Corte', peso: .4 }, { nombre: 'Examen Final', peso: .3 }]);
const r = d.materias.map((m) => UAX.calcular(m, d.cortes));
igual(r.map((x) => [x.falta, x.estado]), [[0, 'Ya la pasaste'], [.8, 'Vas bien'], [3.4, 'Necesitas subir'], [7, 'Ya no alcanza'], [null, 'Aprobada'], [null, 'Podrías habilitar'], [null, 'Sin notas'], [null, 'Revisar'], [null, 'Aprobada'], [null, 'No alcanzó']]);
igual(UAX.leerNotas(tabla(['Materia', 'Parcial 1', 'Parcial 2', 'Definitiva'], [['X', '3.0', '', '']])).cortes.map((x) => x.peso), [.3, .4, .3]);
igual(UAX.leerNotas(tabla(['Materia', 'Nota 1', 'Nota 2', 'Nota 3', 'Nota 4'], [['X', '3.0', '', '', '']])).cortes.map((x) => x.peso), [null, null, null, null]);
// Sin columna de examen final: con la nota ya cerrada manda la definitiva; si solo es lo acumulado, el final sigue pendiente
const cerrada = UAX.leerNotas(tabla(['Materia', 'Parcial 1', 'Parcial 2', 'Definitiva'], [['X', '2.5', '3.1', '2.8'], ['Y', '4.0', '4.0', '']]));
igual(cerrada.materias.map((m) => UAX.calcular(m, cerrada.cortes).estado), ['Podrías habilitar', 'Faltan pesos']);
const abierta = UAX.leerNotas(tabla(['Materia', 'Parcial 1', 'Parcial 2', 'Definitiva'], [['X', '2.5', '3.1', '2.0']]));
assert.equal(UAX.calcular(abierta.materias[0], abierta.cortes).falta, 3.4);
if (process.argv[2]) fs.writeFileSync(process.argv[2].replace('.xlsx', '-cerrada.xlsx'), UAX.excelNotas(cerrada, 'rosa'));
assert.equal(UAX.leerNotas(tabla(['Materia', 'Grupo', 'Cupos'], [['X', '1', '3']])), null);
for (const x of ['Primer Corte 30%', 'Parcial 1', 'Definitiva', 'Nota final']) assert.ok(UAX.esNota(x), x);
assert.ok(!UAX.esNota('Créditos'));

// Horario
const h = UAX.leerHorario(tabla(['Materia', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], [
  { grupo: '70313 - INGENIERÍA FINANCIERA', celdas: ['Grupo : 1', 'Grupo : 1\n507H\n06:31 - 08:30\n26-08-2026\n07-12-2026', '', '', '', 'Grupo : 1\n306H\n02:00 pm - 04:00 pm', '', ''] }]));
igual(h, [{ dia: 1, ini: 391, fin: 510, materia: 'INGENIERÍA FINANCIERA', salon: '507H', desde: '2026-08-26', hasta: '2026-12-07' }, { dia: 5, ini: 840, fin: 960, materia: 'INGENIERÍA FINANCIERA', salon: '306H' }]);

// Qué sigue: en clase, antes de clase, al terminar y fuera de fechas
const q = (...f) => UAX.queSigue(h, new Date(...f)), plana = (s) => s.replace(/\u00a0/g, ' ');
igual([q(2026, 8, 21, 6, 0), q(2026, 8, 21, 7, 0), q(2026, 8, 21, 20, 0), q(2026, 7, 25, 6, 0)].map((x) => [plana(x.titulo), x.sub, x.libre]), [
  ['Ingeniería Financiera a las 6:31', 'Salón 507H, en 31 min', 'Libre hasta las 6:31'], ['Ingeniería Financiera hasta las 8:30', 'Salón 507H, en clase ahora', 'En clase hasta las 8:30'],
  ['Ingeniería Financiera el viernes a las 14:00', 'Salón 306H', 'Terminaste por hoy'], ['Ingeniería Financiera el viernes a las 14:00', 'Salón 306H', 'Hoy no tienes clases']]);
assert.equal(UAX.titulo('INTRODUCCIÓN A LA ADMINISTRACIÓN II'), 'Introducción a la Administración II'); assert.equal(UAX.titulo('Ética'), 'Ética');
const pg = (...f) => UAX.leerPagos(tabla(['Referencia', 'Total Liquidado', 'Estado'], f));
assert.equal(pg(['1', '84500', 'PENDIENTE'], ['2', '$ 1.200.000,00', 'Pendiente'], ['3', '5000', 'PAGADO']), 1284500); assert.equal(pg(['1', '84500', 'PAGADO']), 0); assert.equal(pg(['1', '', 'PENDIENTE']), null);

const x = UAX.excelNotas(d, process.argv[3] ?? 'ua', new Date(2026, 11, 29)); assert.equal(x[0], 0x50);
if (process.argv[2]) { fs.writeFileSync(process.argv[2], x); fs.writeFileSync(process.argv[2] + '.json', JSON.stringify({ r, promedio: UAX.promedio(d) })); }
console.log('TODO BIEN', x.length, 'bytes');
