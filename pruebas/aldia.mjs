// Al abrir, la app pasa sola a Académico y lee horario, notas y pagos por detrás. Uso: node aldia.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'), pedidas = []; let lenta = 0, juntas = 0, maximo = 0;
const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end(); const dato = /^(horario|notas|liquidacion|matricula)/.test(n); if (dato) { pedidas.push(n.split('.')[0]); maximo = Math.max(maximo, ++juntas); } setTimeout(() => { if (dato) juntas--; r.writeHead(200, { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)); }, dato ? lenta : 0); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, dormir = (t) => new Promise((r) => setTimeout(r, t)), S = "document.querySelector('uax-app').shadowRoot";
const abrir = async (pag, viejo) => { const c = await nav.createBrowserContext(), p = await c.newPage(); p.on('pageerror', (e) => ok('sin errores en la página', false, e.message)); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(`globalThis.__uaxPrueba=1;top.__m??=[];globalThis.UAXNativo={addEventListener(){},postMessage:(s)=>top.__m.push(JSON.parse(s))};${viejo ? "if(!localStorage.getItem('mi-campus:avisos'))localStorage.setItem('mi-campus:avisos',JSON.stringify({clases:true}));" : ''}` + guion); pedidas.length = 0; maximo = 0; await p.goto(B + pag); return p; };
const texto = (p) => p.evaluate(`${S}.querySelector('.app').innerText`), clic = (p, t) => p.evaluate(`(()=>{const b=[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop();b?.click();return !!b})()`);
const ver = (p) => p.evaluate(`(()=>{const f=document.querySelector('[data-uax-marco]');return [${S}.querySelector('.cabe h1')?.innerText||'Hoy',f?f.contentDocument.location.pathname.split('/').pop():'']+''})()`);
try {
  for (const pag of ['campus.html', 'ctr.html']) {
    lenta = 300; const p = await abrir(pag, true); if (pag === 'campus.html') { await dormir(2300); ok('pasa solo del Campus a Académico', p.url().endsWith('academico.html'), p.url()); } else await dormir(900);
    ok(pag + ': mientras tanto dice que busca', (await texto(p)).includes('Buscando…'), await texto(p)); await dormir(7500); const t = await texto(p);
    ok(pag + ': promedio y deuda sin entrar', t.includes('3.7') && /84\.500/.test(t) && !t.includes('Buscando'), t); ok(pag + ': una vez cada página y de a una', pedidas.join() === 'horario,notas,liquidacion' && maximo === 1, pedidas.join() + ' ' + maximo);
    ok(pag + ': sigue en Hoy', (await ver(p)).startsWith('Hoy'), await ver(p)); ok(pag + ': guarda el horario', await p.evaluate(() => JSON.parse(localStorage.getItem('mi-campus:horarioU'))?.clases.length > 0));
    const l = await p.evaluate(() => top.__m.filter((m) => m.recordatorios).pop()?.recordatorios.length); ok(pag + ': los recordatorios de clase se actualizan', l > 0, l);
    await clic(p, 'Semana'); await dormir(1300); ok(pag + ': Semana abre bien después', (await ver(p)) === 'Tu semana,horario.html', await ver(p)); await clic(p, 'Todo'); await dormir(300); await clic(p, 'Liquidación'); await dormir(1300); ok(pag + ': Liquidación abre bien después', (await ver(p)) === 'Liquidación,liquidacion.html', await ver(p));
    pedidas.length = 0; await p.reload(); await dormir(2500); ok(pag + ': no se repite al recargar', !pedidas.length, pedidas.join()); await p.browserContext().close();
  }
  lenta = 1500; let p = await abrir('academico.html'); await dormir(1300); await clic(p, 'Notas'); await dormir(500); ok('lo tocado espera sin mostrar otra página', (await ver(p)) === 'Tus notas,', await ver(p)); await dormir(4500); ok('y llega lo que se tocó', (await ver(p)) === 'Tus notas,notas.html', await ver(p)); ok('se detiene mientras se usa otra pantalla', !pedidas.includes('liquidacion'), pedidas.join());
  await clic(p, 'Hoy'); await dormir(8500); ok('y sigue al volver a Hoy', /84\.500/.test(await texto(p)), pedidas.join()); await p.browserContext().close();
  p = await abrir('academico.html'); await dormir(1300); await clic(p, 'Semana'); await dormir(3500); ok('tocar lo mismo que se está leyendo no lo pide dos veces', (await ver(p)) === 'Tu semana,horario.html' && pedidas.join() === 'horario', await ver(p) + ' ' + pedidas.join());
} catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
