// La app llega hasta los bordes: nada útil queda bajo la hora ni bajo la barra de gestos. Uso: node bordes.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'), D = path.join(H, 'bordes'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, /\.(woff2|webp)$/.test(n) ? '../src/fuentes' : 'paginas', n); r.setHeader('content-type', { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' }[path.extname(n)] ?? 'text/html; charset=utf-8'); fs.existsSync(f) ? r.end(fs.readFileSync(f)) : r.writeHead(404).end(); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/uniatlantico/hermesoft/vortal/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, dormir = (t) => new Promise((r) => setTimeout(r, t)), S = 'document.querySelector("uax-app").shadowRoot';
const clic = (p, re) => p.evaluate(`[...${S}.querySelectorAll('button')].filter(b=>${re}.test(b.innerText+'|'+(b.getAttribute('aria-label')||''))).pop()?.click()`);
// Todo botón, campo o título visible debe quedar fuera de las barras; los fondos deben tocar los bordes.
const revisar = (p, sa, sb, sl) => p.evaluate(`(()=>{const s=${S},m=[],W=innerWidth,H=innerHeight,mapa=s.querySelector('.mapa'),velo=s.querySelector('.velo'),raiz=mapa||velo||s.querySelector('.app');
  for(const e of raiz.querySelectorAll('button,h1,input')){const b=e.getBoundingClientRect(),n=(e.innerText||e.ariaLabel||e.className||'').slice(0,24);if(!b.width||e.closest('.medio')&&!e.closest('.ciel')&&b.top>200)continue;
    if(b.top<${sa}-1&&b.bottom>0&&!e.closest('.rotulos'))m.push('bajo la hora: '+n+' '+b.top);if(b.left<${sl}-1&&!e.closest('.rotulos'))m.push('bajo la cámara: '+n+' '+b.left)}
  for(const e of raiz.querySelectorAll('.nav button,.mbot button')){const b=e.getBoundingClientRect();if(b.width&&b.bottom>H-${sb}+1)m.push('bajo los gestos: '+(e.innerText||e.ariaLabel)+' '+b.bottom)}
  for(const [x,y] of [[W/2,1],[W/2,H-2],[1,H/2]]){const e=s.elementFromPoint(x,y);if(!e)m.push('borde vacío en '+x+','+y)}
  for(const c of s.querySelectorAll('.app,.medio,.hoja')){if(c.closest('.velo')||!velo&&!mapa){c.scrollTop=1e6;const u=[...c.querySelectorAll('button,p,input')].pop()?.getBoundingClientRect();if(u&&c.matches('.medio,.hoja')&&u.bottom>H-${sb}+1&&u.height&&!u.top<0)m.push('el final queda tapado '+u.bottom);c.scrollTop=0}}
  return m})()`);
const TEMAS = ['ua', 'rosa', 'osito', 'noche', 'caribe', 'lavanda', 'tablero', 'gatito', 'emo'];
try {
  // Cada tamaño va en su propio contexto, todos a la vez; el de 390 reparte los temas en tres.
  const CASOS = [[390, 844, 40, 0, 24, 0], [360, 640, 24, 0, 48, 0], [844, 390, 24, 0, 24, 40], [1024, 768, 28, 0, 24, 0]].flatMap((c) => c[0] === 390 ? [0, 3, 6].map((k) => [c, TEMAS.slice(k, k + 3)]) : [[c, ['ua', 'noche', 'emo']]]);
  await Promise.all(CASOS.map(async ([[w, h, sa, sd, sb, si], temas]) => {
    const p = await (await nav.createBrowserContext()).newPage(); p.on('pageerror', (e) => ok('sin errores', false, e.message)); await p.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.evaluateOnNewDocument(`globalThis.__uaxPrueba=1;for(const k of ['uax-pasa','uax-dia'])try{sessionStorage.setItem(k,1)}catch{};globalThis.UAXNativo={postMessage(){}};globalThis.__uaxBordes=[${[sa, sd, sb, si].map((x) => x / w)}];` + guion);
    for (const tema of temas) {
      const t = `${w}x${h} ${tema}`, foto = (n) => p.screenshot({ path: path.join(D, `${tema}-${w}-${n}.png`) });
      await p.goto(B + 'login.html'); await p.evaluate((x) => localStorage.setItem('mi-campus:tema', JSON.stringify(x)), tema); await p.reload(); await dormir(700);
      const ve = async (n) => { const m = await revisar(p, sa, sb, si); ok(t + ' ' + n, !m.length, m.slice(0, 4).join(' | ')); await foto(n); };
      await ve('entrada'); await p.goto(B + 'academico.html'); await dormir(800); await ve('hoy');
      await p.evaluate(`${S}.querySelector('.medio').scrollTop=220`); await dormir(100); await foto('hoy-bajado');
      await clic(p, '/Notas/'); await dormir(500); await ve('notas'); await clic(p, '/^Todo/'); await dormir(500); await ve('todo'); await clic(p, '/Ajustes de la app/'); await dormir(400); await ve('carpeta'); await clic(p, '/^Recordatorios/'); await dormir(300); await clic(p, '/Nuevo recordatorio/'); await dormir(450); await ve('aviso'); await p.evaluate('uaxAtras()'); await p.evaluate('uaxAtras()'); await dormir(300);
      await clic(p, '/Cambiar apariencia/'); await dormir(600); await ve('panel'); await p.evaluate('uaxAtras()'); await dormir(300);
      await clic(p, '/Sede Norte/'); await dormir(900); await ve('mapa');
    }
    // El teclado o un giro cambian los bordes sin recargar.
    await p.goto(B + 'academico.html'); await dormir(600); await p.evaluate('uaxBordes([0,0,0,0])'); await dormir(200);
    ok(`${w}x${h} los bordes cambian al vuelo`, await p.evaluate(`getComputedStyle(document.querySelector('uax-app')).getPropertyValue('--sa')`) === '0.00px'); await p.close();
  }));
} catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
