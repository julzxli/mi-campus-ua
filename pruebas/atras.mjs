// El botón atrás recorre los apartados y nunca se ve la página anterior bajo el título nuevo. Uso: node atras.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'); let lenta = 0;
const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, /\.(woff2|webp)$/.test(n) ? '../src/fuentes' : 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end(); setTimeout(() => r.writeHead(200, { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)), /^(liquidacion|datos|horario|matricula)/.test(n) ? lenta : 0); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, dormir = (t) => new Promise((r) => setTimeout(r, t));
const S = "document.querySelector('uax-app').shadowRoot";
try {
  const p = await nav.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.evaluateOnNewDocument("globalThis.__uaxPrueba=1;for(const k of ['uax-pasa','uax-dia'])sessionStorage.setItem(k,1);" + guion);
  await p.goto(B + 'academico.html'); await dormir(900);
  const carpeta = (t) => p.evaluate(`[...${S}.querySelectorAll('.carpeta')].find(b=>b.querySelector(':scope>b').innerText===${JSON.stringify(t)})?.click()`).then(() => dormir(400));
  const clic = (t) => p.evaluate(`(()=>{const b=[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop();b?.click();return !!b})()`);
  // Título de arriba y qué página se ve en el marco ('' si no hay ninguna al frente).
  const ver = () => p.evaluate(`(()=>{const f=document.querySelector('[data-uax-marco]');return [${S}.querySelector('.cabe h1')?.innerText||'Hoy', f?f.contentDocument.location.pathname.split('/').pop():'']+''})()`);
  const atras = async () => { const r = await p.evaluate('window.uaxAtras()'); await dormir(700); return r; };
  await clic('Todo'); await dormir(300); await carpeta('Pagos y papeles'); await clic('Liquidación'); await dormir(700); await clic('Notas'); await dormir(1000);
  ok('llega a notas', (await ver()) === 'Tus notas,notas.html', await ver());
  await atras(); ok('atrás vuelve al apartado anterior', (await ver()) === 'Liquidación,liquidacion.html', await ver());
  await atras(); ok('luego al menú', (await ver()) === 'Todo,', await ver());
  await atras(); ok('luego al inicio', (await ver()) === 'Hoy,', await ver());
  ok('en el inicio no hay más atrás', !(await atras()));
  // Con el portal lento
  await clic('Todo'); await dormir(300); await carpeta('Materias'); await clic('Matrícula en Línea'); await dormir(700); await atras(); lenta = 1500;
  await carpeta('Pagos y papeles'); await clic('Liquidación'); await dormir(500); ok('mientras carga no reaparece el apartado que dejaste', (await ver()) === 'Liquidación,' && await p.evaluate(`!!${S}.querySelector('.medio .esq')||/^Buscando lo más reciente\\. Copia guardada[^]*8812150/.test(${S}.querySelector('.medio').innerText)`), await ver());
  await dormir(1600); ok('y entra la página pedida', (await ver()) === 'Liquidación,liquidacion.html', await ver());
  await clic('Semana'); await dormir(100); await clic('Notas'); await dormir(2300); ok('dos toques seguidos: queda el último', (await ver()) === 'Tus notas,notas.html', await ver());
  await clic('Hoy'); await dormir(300); ok('Hoy vacía el recorrido', !(await atras()));
} catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
