// La pantalla «Programas» del portal: se elige una vez al entrar y después se pasa sola. Uso: node programa.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8');
let programas = [], enviados = [], tarda = 1500, terco = false;
const PIDEN = /^(horario|notas|liquidacion)\.html$/, dormir = (t) => new Promise((r) => setTimeout(r, t));
const srv = http.createServer(async (q, r) => {
  const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end();
  let html = fs.readFileSync(f); const cab = { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' };
  if (PIDEN.test(n) && programas.length) {
    let c = ''; for await (const x of q) c += x;
    if (q.method === 'POST') { enviados.push(n.split('.')[0] + ':' + new URLSearchParams(c).get('programa')); await dormir(tarda); } // más lento que la espera de una lectura
    if (q.method === 'GET' || terco) html = fs.readFileSync(path.join(aqui, 'paginas/programa.html'), 'utf8').replace('<!--opciones-->', programas.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''));
  }
  r.writeHead(200, cab).end(html);
});
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, S = "document.querySelector('uax-app').shadowRoot";
const abrir = async (pag = 'ctr.html', c) => { c ??= await nav.createBrowserContext(); const p = await c.newPage(); p.on('pageerror', (e) => ok('sin errores en la página', false, e.message)); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument('globalThis.__uaxPrueba=1;top.__m??=[];globalThis.UAXNativo={addEventListener(){},postMessage:(s)=>top.__m.push(JSON.parse(s))};' + guion); enviados = []; await p.goto(B + pag); return p; };
const texto = (p) => p.evaluate(`${S}.querySelector('.app').innerText`), clic = (p, t) => p.evaluate(`(()=>{const b=[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop();b?.click();return !!b})()`);
const hasta = async (f, t = 15000) => { for (const y = Date.now() + t; Date.now() < y; await dormir(100)) if (await f().catch(() => false)) return true; return false; };
const marco = (p) => p.evaluate(`(()=>{const f=document.querySelector('[data-uax-marco]');return f?f.contentDocument.location.pathname.split('/').pop()+' '+(f.contentDocument.querySelector('select')?'programa':'datos'):''})()`);
const listo = (p) => p.evaluate(() => top.__m.some((m) => m.listo)), foto = (p, n) => { fs.mkdirSync(path.join(H, 'programa'), { recursive: true }); return p.screenshot({ path: path.join(H, 'programa', n + '.png') }); };
const UNO = [['714', 'INGENIERIA MECANICA DIURNA']], DOS = [['0', 'Seleccione'], ['714', 'INGENIERIA MECANICA DIURNA'], ['820', 'LICENCIATURA EN MATEMATICAS']];
const casos = {
  async uno() {
    programas = UNO; const p = await abrir(); ok('uno: mientras averigua sigue la pantalla de carga', !(await listo(p)));
    ok('uno: promedio y pagos en Hoy', await hasta(async () => { const t = await texto(p); return t.includes('3.7') && t.includes('84.500'); }, 20000), await texto(p)); ok('uno: nunca pregunta', !(await texto(p)).includes('programa'));
    ok('uno: cada ventana una vez', enviados.join() === 'horario:714,notas:714,liquidacion:714', enviados.join()); ok('uno: Android recibe el aviso de listo', await listo(p));
    for (const [b, f] of [['Semana', 'horario'], ['Notas', 'notas']]) { await clic(p, 'Hoy'); await dormir(300); await clic(p, b); ok(`uno: ${b} abre directo`, await hasta(async () => (await marco(p)) === f + '.html datos', 6000), await marco(p)); }
    await p.browserContext().close();
  },
  async dos() {
    programas = DOS; let p = await abrir(); ok('dos: pregunta antes de Hoy', await hasta(async () => (await texto(p)).includes('¿Cuál es tu programa?'))); await dormir(500); const t = await texto(p);
    ok('dos: solo los programas de verdad y sin barra', t.includes('Ingenieria Mecanica Diurna') && !t.includes('Seleccione') && !t.includes('Semana'), t); ok('dos: no envía nada antes de elegir', !enviados.length, enviados.join()); ok('dos: la pantalla de carga deja ver la pregunta', await listo(p)); await foto(p, 'elegir');
    await clic(p, 'Licenciatura en Matematicas'); ok('dos: con el elegido llegan promedio y pagos', await hasta(async () => { const x = await texto(p); return x.includes('3.7') && x.includes('84.500'); }, 20000), await texto(p));
    ok('dos: siempre el elegido', enviados.length === 3 && enviados.every((x) => x.endsWith(':820')), enviados.join());
    await clic(p, 'Semana'); ok('dos: Semana abre directo', await hasta(async () => (await marco(p)) === 'horario.html datos', 6000), await marco(p));
    await p.evaluate(() => sessionStorage.clear()); enviados = []; await p.reload(); ok('dos: al volver a entrar no pregunta', await hasta(async () => enviados.length === 3) && enviados.every((x) => x.endsWith(':820')) && !(await texto(p)).includes('¿Cuál'), enviados.join());
    await clic(p, 'Cambiar apariencia'); await dormir(300); ok('dos: se puede cambiar en Apariencia', (await texto(p)).includes('Tu programa')); await clic(p, 'Ingenieria Mecanica Diurna'); await dormir(300); await clic(p, 'Cerrar'); await dormir(300); enviados = []; await clic(p, 'Notas'); ok('dos: el cambio se usa enseguida', await hasta(async () => enviados.includes('notas:714'), 9000) && enviados.every((x) => x.endsWith(':714')), enviados.join());
    await p.browserContext().close();
  },
  async terco() { // si el portal vuelve a mostrar la misma pantalla, no se insiste
    programas = UNO; tarda = 100; terco = true; const p = await abrir('academico.html'); await dormir(5000); ok('terco: una sola vez por visita', enviados.length <= 3 && new Set(enviados).size === enviados.length, enviados.join());
    await hasta(async () => !(await texto(p)).includes('Buscando')); await clic(p, 'Semana'); await dormir(1500); const m = await p.evaluate(`(()=>{const f=document.querySelector('[data-uax-marco]');return f?.contentDocument.querySelector('uax-app').shadowRoot.querySelector('.app').innerText??''})()`); ok('terco: queda a la vista para continuar a mano', m.includes('Continuar'), m); terco = false; await p.browserContext().close();
  },
  async sin() {
    programas = []; const p = await abrir(); ok('sin pantalla de programa todo sigue igual', await hasta(async () => { const t = await texto(p); return t.includes('3.7') && t.includes('84.500'); }, 12000), await texto(p)); await p.browserContext().close();
  }
};
try { for (const [n, f] of Object.entries(casos)) if (!process.argv[3] || process.argv[3] === n) await f(); }
catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
