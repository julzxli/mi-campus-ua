import test from 'node:test'; import assert from 'node:assert/strict';
import { CLASES, PERIODO, horarioDe } from '../lib/inventados.js'; import { CELULARES, VACIO, anotar, juntar, mismaClave, revisar } from '../lib/reglas.js';
const id = (n) => n.toString(16).padStart(32, '0'), envio = (n = 1) => ({ v: 1, id: id(n * 7919), periodo: PERIODO, ...horarioDe(id(n * 7919)) });
const con = (f) => { const e = structuredClone(envio()); f(e); return revisar(e).mal; };
test('acepta un horario inventado', () => { const e = envio(); assert.equal(e.clases.length, 6); assert.deepEqual(revisar(e).bien, e); });
test('rechaza lo que no conoce', () => {
  assert.equal(con((e) => { e.nombre = 'ANA'; }), 'campos'); assert.equal(con((e) => { e.clases[0].docente = 'X'; }), 'campos de la clase');
  for (const m of ['<img src=x onerror=alert(1)>', 'x"}', 'A'.repeat(90), '', 5, null, 'A\nB']) assert.equal(con((e) => { e.clases[0].materia = m; }), 'materia');
  for (const s of ['507Z', '1507H', '<b>', '../x', 507]) assert.equal(con((e) => { e.clases[0].salon = s; }), 'salon');
  assert.equal(con((e) => { e.clases[0].fin = 2000; }), 'hora'); assert.equal(con((e) => { e.clases[0].dia = 1.5; }), 'hora'); assert.equal(con((e) => { e.id = '../../x'; }), 'id');
  assert.equal(con((e) => { e.clases = Array(41).fill(e.clases[0]); }), 'clases'); assert.equal(con((e) => { e.clases.push(e.clases[0]); }), 'repetida'); assert.equal(con((e) => { e.periodo = '2020-1'; }), 'periodo');
  for (const x of [null, [], 'a', 1]) assert.equal(revisar(x).mal, 'campos');
});
test('un envío confirma las clases y repetirlo no suma', () => {
  const e = envio(), n = (d, t) => { const l = juntar(d, t).clases; return e.clases.map((c) => l.find((x) => x[0] === c.salon && x[1] === c.dia && x[2] === c.ini)[4]); };
  assert.deepEqual(n(VACIO(), 0), [1, 1, 1, 1, 1, 1]); const a = anotar(VACIO(), e, 1e6).datos; assert.deepEqual(n(a, 1e6), [2, 2, 2, 2, 2, 2]);
  assert.equal(anotar(a, e, 1e6 + 10).mal, 'espera'); const b = anotar(a, e, 2e6).datos; assert.equal(Object.keys(b.celulares).length, 1); assert.equal(b.envios, 2);
  assert.deepEqual(n(b, 2e6 + 15 * 864e5), [1, 1, 1, 1, 1, 1], 'a los 14 días deja de contar');
});
test('la lista no lleva identificadores', () => { const e = envio(), a = anotar(VACIO(), e, 1e6).datos, l = JSON.stringify(juntar(a, 1e6)); assert.ok(!l.includes(e.id)); assert.ok(!JSON.stringify(a).includes(e.id)); for (const k of Object.keys(a.celulares)) assert.ok(!l.includes(k)); });
test('tiene tope de celulares', () => { let d = VACIO(); for (let i = 1; i <= CELULARES; i++) d = anotar(d, envio(i), i * 1e6).datos; assert.equal(anotar(d, envio(99), 1e9).mal, 'lleno'); });
test('clave', () => { assert.ok(mismaClave('a', 'a')); assert.ok(!mismaClave('a', 'b')); assert.ok(!mismaClave(null, undefined)); assert.ok(!mismaClave('', '')); });
test('hay de los tres estados en cada franja', () => { for (const ini of [390, 1110]) for (const dia of [1, 6]) for (const n of [1, 2]) assert.ok(CLASES.some((c) => c.ini === ini && c.dia === dia && c.n === n)); });
