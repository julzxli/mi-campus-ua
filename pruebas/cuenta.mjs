// «Recordar mi cuenta» en el modo app, con un Android de mentira. Uso: node cuenta.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'), fotos = path.join(H, 'cuenta'); fs.mkdirSync(fotos, { recursive: true });
const pag = (n) => fs.readFileSync(path.join(aqui, 'paginas', n), 'utf8'), toques = []; let entradas = [];
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), n = path.basename(u.pathname), f = path.join(aqui, 'paginas', n); r.setHeader('content-type', n.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8');
  if (/hms_alert|activa\.jsp/.test(n)) { toques.push(u.pathname); return r.writeHead(404).end(); }
  if (n === 'val_user.jsp') { let c = ''; q.on('data', (x) => { c += x; }).on('end', () => { const d = new URLSearchParams(c); entradas.push(d.get('usuario') + '/' + d.get('clave')); r.end(d.get('clave') === 'buena1' ? pag('campus-real.html') : pag('login.html').replace(' onsubmit="return false"', '').replace('<div id="error-in">', '<div id="error-in">Usuario o contraseña incorrectos')); }); return; }
  if (n === 'login.html') return r.end(pag(n).replace(' onsubmit="return false"', ''));
  if (!fs.existsSync(f)) return r.writeHead(404).end(); r.end(fs.readFileSync(f));
});
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/uniatlantico/hermesoft/vortal/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, dormir = (t) => new Promise((r) => setTimeout(r, t)), S = 'document.querySelector("uax-app").shadowRoot';
// Imita Cuenta.java; lo que en el celular va cifrado aquí queda en localStorage.
const NATIVO = `(()=>{const o=[],lee=()=>JSON.parse(localStorage.getItem('n')||'{}'),pon=(x)=>localStorage.setItem('n',JSON.stringify({...lee(),...x}));globalThis.UAXNativo={addEventListener:(_,f)=>o.push(f),postMessage(s){const m=JSON.parse(s),n=lee(),di=(x)=>setTimeout(()=>o.forEach(f=>f({data:JSON.stringify(x)})),20);
  if(m.sesion&&n.entrando)pon({entrando:0,alto:0,...(n.pend?(n.pend[1]?{u:n.pend[0],c:n.pend[1]}:{u:'',c:''}):{}),pend:null});
  if(m.cuenta==='escrita')pon({pend:[m.usuario,m.clave],entrando:1});if(m.cuenta==='parar')pon({pend:null,entrando:0,alto:1});if(m.cuenta==='olvidar')localStorage.removeItem('n');
  if(m.cuenta==='usar'){pon({pend:null,entrando:1});di({entrar:n.u?{usuario:n.u,clave:n.c}:null})}
  if(/estado|olvidar/.test(m.cuenta)){const k=lee();di({cuenta:{usuario:k.u||'',auto:!!k.u&&!k.alto,libre:false}})}}}})();`;
const texto = (p) => p.evaluate(`${S}.querySelector('.app').innerText`), clic = (p, t) => p.evaluate(`(()=>{const b=[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop();b?.click();return !!b})()`);
try {
  const p = await nav.newPage(); p.on('pageerror', (e) => ok('sin errores en la página', false, e.message)); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await p.evaluateOnNewDocument('globalThis.__uaxPrueba=1;' + NATIVO + guion);
  const guardado = () => p.evaluate(() => JSON.parse(localStorage.getItem('n') || '{}')), escribir = (u, c) => p.evaluate((u, c) => { document.querySelector('[name=usuario]').value = u; document.querySelector('[type=password]').value = c; document.querySelector('form.val-login [type=submit]').click(); }, u, c), marcar = () => p.evaluate(`${S}.querySelector('.sw input').click()`);
  await p.goto(B + 'login.html'); await dormir(900); ok('viene sin marcar', !(await p.evaluate(`${S}.querySelector('.sw input').checked`)) && !(await texto(p)).includes('Entrar como')); await p.screenshot({ path: fotos + '/entrada.png' });
  await escribir('lperez', 'buena1'); await dormir(1200); ok('sin marcar no se guarda nada', !(await guardado()).u && (await texto(p)).includes('Hola'), JSON.stringify(await guardado()));
  await p.goto(B + 'login.html'); await dormir(700); await marcar(); await escribir('lperez', 'mala'); await dormir(1000); ok('una contraseña mala no se guarda', !(await guardado()).u);
  await marcar(); await escribir('lperez', 'buena1'); await dormir(1200); ok('se guarda al entrar', (await guardado()).u === 'lperez');
  entradas = []; await p.goto(B + 'login.html'); await dormir(1500); ok('entra sola', entradas.join() === 'lperez/buena1' && (await texto(p)).includes('Hola'), entradas.join() + await texto(p));
  await p.evaluate(() => { const n = JSON.parse(localStorage.n); n.c = 'vieja'; localStorage.n = JSON.stringify(n); }); entradas = []; await p.goto(B + 'login.html'); await dormir(2500); ok('si la contraseña cambió, lo intenta una sola vez', entradas.length === 1 && /Entrar como lperez/.test(await texto(p)), entradas.join()); await p.screenshot({ path: fotos + '/fallo.png' });
  await escribir('lperez', 'buena1'); await dormir(1200); ok('escribir la nueva la reemplaza', (await guardado()).c === 'buena1');
  await clic(p, 'Cerrar sesión'); await dormir(300); entradas = []; await p.goto(B + 'login.html'); await dormir(1200); ok('después de cerrar sesión no entra sola', !entradas.length && (await texto(p)).includes('Entrar como lperez')); await clic(p, 'Entrar como lperez'); await dormir(1200); ok('pero entra con un toque', entradas.length === 1);
  await clic(p, 'Cambiar apariencia'); await dormir(500); ok('se ve la cuenta y el permiso de batería', /Guardada: lperez/.test(await texto(p)) && /Permitir en segundo plano/.test(await texto(p))); await p.evaluate(`[...${S}.querySelectorAll('h2')].find(x=>x.textContent==='Sesión').scrollIntoView()`); await dormir(300); await p.screenshot({ path: fotos + '/ajustes.png' });
  await clic(p, 'Olvidar mi cuenta'); await dormir(400); ok('se puede olvidar', !(await guardado()).u && /No hay una cuenta guardada/.test(await texto(p)));
  toques.length = 0; await p.goto(B.replace('hermesoft/vortal', 'academusoft/academicoEstudiante') + 'academico.html'); await dormir(900); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await dormir(400);
  ok('mantiene viva la sesión del Campus y la de Académico', toques.some((x) => x.endsWith('hms_alert.jsp')) && toques.includes('/uniatlantico/academusoft/academicoEstudiante/activa.jsp'), toques.join());
} catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
