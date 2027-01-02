// Graba la pantalla con el portal lento y un tema oscuro, y busca destellos blancos en cada cambio de página. Uso: node destellos.mjs <carpeta con node_modules> [app|extension]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], modo = process.argv[3] ?? 'app', aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core'), dormir = (t) => new Promise((r) => setTimeout(r, t));
const fotos = path.join(H, 'destellos-' + modo); fs.rmSync(fotos, { recursive: true, force: true }); fs.mkdirSync(fotos, { recursive: true });
// Cada página llega tarde y en dos pedazos, como en una red lenta: el navegador alcanza a dibujar lo que va entrando.
const srv = http.createServer(async (q, r) => {
  const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, /\.(woff2|webp)$/.test(n) ? '../src/fuentes' : 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end();
  const b = fs.readFileSync(f); if (!n.endsWith('.html')) return r.writeHead(200, { 'content-type': n.endsWith('svg') ? 'image/svg+xml' : 'font/woff2' }).end(b);
  await dormir(250); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); const s = b.toString(), k = s.indexOf('<body') + 1 || s.length; r.write(s.slice(0, k - 1) + ' '.repeat(2048)); await dormir(250); r.end(s.slice(k - 1));
});
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, pipe: true, enableExtensions: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, S = "document.querySelector('uax-app').shadowRoot";
const AJUSTES = { tema: 'noche', luz: 'noche', programa: { t: '', de: [] } };
try {
  if (modo === 'extension') {
    const ext = path.join(H, 'ext-destellos'); fs.rmSync(ext, { recursive: true, force: true }); fs.cpSync(path.join(aqui, '../src'), ext, { recursive: true });
    const m = JSON.parse(fs.readFileSync(ext + '/manifest.json', 'utf8')); delete m.background.scripts; m.content_scripts.slice(-2).forEach((c) => c.matches.push('http://localhost/*')); m.host_permissions.push('http://localhost/*'); m.web_accessible_resources[0].matches.push('http://localhost/*'); fs.writeFileSync(ext + '/manifest.json', JSON.stringify(m));
    const x = await nav.installExtension(ext), t = await nav.waitForTarget((y) => y.type() === 'service_worker' && y.url().includes(x?.id ?? x)); await (await t.worker()).evaluate((a) => chrome.storage.local.set(a), AJUSTES);
  }
  const p = await nav.newPage(), lector = await nav.newPage(); await p.bringToFront(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  if (modo === 'app') await p.evaluateOnNewDocument(`globalThis.__uaxPrueba=1;try{for(const [k,v] of Object.entries(${JSON.stringify(AJUSTES)}))localStorage.setItem('mi-campus:'+k,JSON.stringify(v))}catch{};` + fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'));
  const c = await p.createCDPSession(); let cuadros = [], paso = '';
  c.on('Page.screencastFrame', (e) => { cuadros.push({ paso, d: e.data }); c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
  await p.goto(B + 'login.html'); await dormir(1200); // el primer color lo conoce después de abrir una vez
  await c.send('Page.startScreencast', { format: 'png', maxWidth: 195, maxHeight: 422 });
  const hacer = async (n, f, t = 1700) => { paso = n; await f(); await dormir(t); };
  const clic = (t) => p.evaluate(`[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop()?.click()`), carpeta = (t) => p.evaluate(`[...${S}.querySelectorAll('.carpeta')].find(b=>b.querySelector(':scope>b').innerText===${JSON.stringify(t)})?.click()`);
  await hacer('login', () => p.goto(B + 'login.html')); await hacer('campus', () => p.goto(B + 'campus.html')); await hacer('academico', () => p.goto(B + 'pestanas.html'), 5000);
  await hacer('recargar', () => p.reload()); await hacer('Semana', () => clic('Semana')); await hacer('Notas', () => clic('Notas'), 3500);
  await hacer('Todo', () => clic('Todo'), 500); await hacer('carpeta', () => carpeta('Pagos y papeles'), 500); await hacer('Liquidación', () => clic('Liquidación'));
  await hacer('pasar de página', () => p.evaluate("document.querySelector('[data-uax-marco]')?.contentWindow.location.reload()")); await hacer('atrás', () => p.evaluate('history.length&&document.querySelector("uax-app").shadowRoot.querySelector("[aria-label=Volver]")?.click()')); await hacer('Hoy', () => clic('Hoy'), 600);
  await hacer('marcos', () => p.goto(B + 'academusoft.html'), 2500); await p.evaluate("sessionStorage.setItem('uax-paso',Date.now())"); await hacer('vencida', () => p.goto(B + 'sesion-activa.html'));
  await c.send('Page.stopScreencast');
  const blancos = {}; let i = 0;
  for (const q of cuadros) { // parte de la pantalla casi blanca
    const v = await lector.evaluate(async (d) => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + d)).blob()), k = new OffscreenCanvas(im.width, im.height).getContext('2d'); k.drawImage(im, 0, 0); const x = k.getImageData(0, 0, im.width, im.height).data; let n = 0; for (let j = 0; j < x.length; j += 4) if (Math.min(x[j], x[j + 1], x[j + 2]) > 200) n++; return n / (x.length / 4); }, q.d); i++;
    (blancos[q.paso] ??= { n: 0, max: 0, de: 0 }).de++; if (v > .12) { blancos[q.paso].n++; blancos[q.paso].max = Math.max(v, blancos[q.paso].max); fs.writeFileSync(path.join(fotos, `${String(i).padStart(3, '0')}-${q.paso}.png`), Buffer.from(q.d, 'base64')); }
  }
  for (const [n, b] of Object.entries(blancos)) ok(`${modo}: ${n} sin destellos`, !b.n, `${b.n} de ${b.de} cuadros, hasta ${Math.round(b.max * 100)} % en blanco`);
} catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
