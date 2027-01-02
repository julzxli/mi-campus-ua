// Bloques de información de las páginas de consulta. Uso: node pruebas/bloques.mjs <carpeta con node_modules> (después de android/preparar.py)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(path.resolve(process.argv[2]), 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8');
const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, /\.(woff2|webp)$/.test(n) ? '../src/fuentes' : 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'image/svg+xml' }).end(fs.readFileSync(f)); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME, headless: true, args: ['--no-sandbox'] }), p = await nav.newPage();
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); };
await p.evaluateOnNewDocument('globalThis.__uaxPrueba=1;(()=>{const D=Date,z=new D(2026,8,21,9,41)-D.now();globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+z)}static now(){return D.now()+z}}})();' + guion);
const S = 'document.querySelector("uax-app").shadowRoot', ver = async (pag, ancho, toca) => {
  await p.setViewport({ width: ancho, height: 800, isMobile: true, hasTouch: true }); await p.goto(B + pag + '.html'); await new Promise((r) => setTimeout(r, 700));
  if (toca) { await p.evaluate(`[...${S}.querySelectorAll("button")].find((b)=>b.innerText.trim()===${JSON.stringify(toca)}).click()`); await new Promise((r) => setTimeout(r, 300)); }
  const r = await p.evaluate(`(()=>{const s=${S},c=s.querySelector(".cuerpo");return{t:c.innerText.replace(/\\s+/g," "),sale:[...c.querySelectorAll(".saber,.hecho,.dato,.cortes>div,.avisa,.falta")].filter((e)=>e.getBoundingClientRect().right>innerWidth+1||e.scrollWidth>e.clientWidth+2).map((e)=>e.innerText)}})()`);
  ok(`${pag} a ${ancho}: nada se sale`, !r.sale.length, JSON.stringify(r.sale)); return r.t;
};
for (const w of [280, 390, 1100]) {
  const casos = [['liquidacion', /Por pagar \$ 84\.500 1 recibo pendiente y 1 pagado/], ['horario', /Lo que sigue Cálculo Diferencial a las 10:31 .*Hoy 2 clases Semestre 2 materias Semana 9 horas/], ['pensum', /En esta lista 4 materias Suman 12 créditos/],
    ['notas', /Promedio ponderado 3\.7 8 créditos en 3 materias Tu mejor nota 4\.6 Ética Por debajo de 3\.0 1 materia/], ['notas-abiertas', /1 de 4 en verde 2 materias necesitan que las mires, 1 sin notas todavía .*Necesitas 0\.8 en lo que queda\..*Ni con 5\.0 .*Todavía no te han subido notas/, 'Semáforo'], ['matricula', /^(?!.*En esta lista)/]];
  for (const [pag, re, toca] of casos) { const t = await ver(pag, w, toca); ok(`${pag} a ${w}: dice lo que hay que saber`, re.test(t), t); }
}
// Hoy entra completo, sin desplazarse, en los nueve temas
await p.evaluateOnNewDocument("globalThis.UAXNativo={postMessage(){}};for(const k of ['uax-pasa','uax-dia'])try{sessionStorage.setItem(k,1)}catch{}");
for (const tema of ['ua', 'rosa', 'osito', 'noche', 'caribe', 'lavanda', 'tablero', 'gatito', 'emo']) {
  const sobra = [];
  for (const [w, h] of [[320, 568], [360, 640], [390, 800], [740, 360], [1024, 768]]) {
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true }); await p.evaluate((x) => localStorage.setItem('mi-campus:tema', JSON.stringify(x)), tema); await p.goto(B + 'academico.html'); await new Promise((r) => setTimeout(r, 450));
    if (h > w) { await p.evaluate(`uaxBordes([${30 / w},0,${20 / w},0])`); await new Promise((r) => setTimeout(r, 100)); }
    const r = await p.evaluate(`(()=>{const m=${S}.querySelector(".vistazo");return [m?.scrollHeight??9999,m?.clientHeight??0,m?.querySelectorAll(".cuerpo>*").length]})()`); if (r[0] > r[1] + 1 || r[2] < 2) sobra.push([w, h, ...r]);
  }
  ok(`Hoy en ${tema}: se ve todo sin desplazarse`, !sobra.length, JSON.stringify(sobra));
}
await nav.close(); srv.close(); console.log(mal ? mal + ' FALLAS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
