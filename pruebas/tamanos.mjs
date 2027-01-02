// Mide desbordes en varios anchos y tamaños de letra. Uso: node tamanos.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const D = path.join(H, 'tam'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8');
const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, /\.(woff2|webp)$/.test(n) ? '../src/fuentes' : 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
const CASOS = [[280, 653, 3, 1], [320, 568, 2, 1], [320, 640, 1.5, 1.3], [360, 740, 3, 1], [360, 740, 3, 1.5], [393, 851, 2.75, 1], [412, 915, 2.6, 1.3], [480, 960, 2, 1], [600, 960, 1.5, 1], [740, 360, 3, 1], [800, 1280, 1.5, 1], [840, 1200, 2, 1.3], [1024, 768, 1, 1], [360, 800, 3, 2], [280, 653, 3, 1.3], [411, 731, 2.6, .85]];
const medir = () => { const r = document.querySelector('uax-app')?.shadowRoot, m = []; if (!r) return ['sin app']; if (Math.abs(visualViewport.scale - 1) > .01) m.push('escala ' + visualViewport.scale);
  const sel = '.op,.carpeta,.ficha,.relojito,.almanaque,.dds button,.resumen,.otro,.cuerpo-av,.cifra,.tudia,.dice h1,.dice p,.cabe h1,.accesos,.alto,.prom,.falta,.busca,.sdias button,.ren,.puerta,.cl,.def,.cortes>div,.est,.monto,.enc,.btn,.carta,.fila,.nav button,.item,.ent,.seg button,.tema,.dias button,.ciel,.cabe,.kv>div,.par,.caja,.mbot,.mbot button,.mabajo .carta,.saber,.hecho,.dato,.clave,.avisa';
  for (const e of r.querySelectorAll(sel)) { const b = e.getBoundingClientRect(); if (!b.width) continue; const n = e.className + ' «' + e.innerText?.slice(0, 22).replace(/\n/g, ' ') + '»';
    if (b.right > innerWidth + 1 || b.left < -1) m.push('sale: ' + n); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible') m.push('texto desborda: ' + n); if (e.scrollHeight > e.clientHeight + 3 && !e.matches('.ent,.ciel,h1,.prom,.def,select')) m.push('alto desborda: ' + n); }
  return [...new Set(m)].slice(0, 5); };
let mal = 0; const dormir = (t) => new Promise((r) => setTimeout(r, t));
{ // Inicio real: servicios con nombre, nada de "Abrir"
  const p = await nav.newPage(); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.evaluateOnNewDocument("globalThis.__uaxPrueba=1;for(const k of ['uax-pasa','uax-dia'])sessionStorage.setItem(k,1);" + 'globalThis.UAXNativo={postMessage(m){(globalThis.__m??=[]).push(m)}};' + guion);
  await p.goto(B + 'campus-real.html'); await dormir(900); await p.screenshot({ path: path.join(D, 'real.png') });
  const r = await p.evaluate(async () => { const s = document.querySelector('uax-app').shadowRoot, t = s.querySelector('.app').innerText, b = [...s.querySelectorAll('.puerta')]; b[0]?.click(); await new Promise((r) => setTimeout(r, 200)); return { t, n: b.length, abrio: document.body.dataset.abrio || '', inf: globalThis.__m?.some((m) => m.includes('listo')) }; });
  const bien = r.n === 3 && !/Abrir/.test(r.t) && /Académico Estudiante/.test(r.t) && /Inscripción a grados/.test(r.t) && /Hola, Luisa/.test(r.t) && /Cambiar Contraseña/.test(r.t) && r.abrio === '2' && r.inf;
  if (!bien) { mal++; console.log('MAL inicio real', r); } else console.log('OK inicio real'); 
  await p.goto(B + 'login.html'); await dormir(900); await p.screenshot({ path: path.join(D, 'login.png') });
  // El encabezado no puede tapar el formulario
  const tapa = await p.evaluate(() => { const s = document.querySelector('uax-app').shadowRoot, c = s.querySelector('.caja').getBoundingClientRect(), e = s.elementFromPoint(c.left + c.width / 2, c.top + 8); return e?.closest('.caja') ? '' : e?.className || 'nada'; });
  if (tapa) { mal++; console.log('MAL login tapado por', tapa); } else console.log('OK login visible');
  await p.goto(B + 'academico.html');
  for (const tema of ['ua', 'rosa', 'osito', 'noche', 'caribe', 'lavanda', 'tablero', 'gatito', 'emo']) {
    await p.evaluate((x) => localStorage.setItem('mi-campus:tema', JSON.stringify(x)), tema); await p.goto(B + 'academico.html'); await dormir(950); await p.screenshot({ path: path.join(D, 'tema-' + tema + '.png'), clip: { x: 0, y: 0, width: 390, height: 480 } });
    await p.mouse.click(200, 215); await dormir(60);
    // Se lee antes de capturar (las chispas duran menos de 1 s) y se congela a mitad para la foto.
    const e = await p.evaluate(() => { const s = document.querySelector('uax-app').shadowRoot, r = { toca: !!s.querySelector('.escena.toca'), chispas: s.querySelectorAll('.chispa').length, reduce: matchMedia('(prefers-reduced-motion:reduce)').matches }; s.querySelectorAll('.escena.toca *,.chispa').forEach((x) => x.getAnimations().forEach((a) => { a.pause(); a.currentTime = 380; })); return r; });
    await p.screenshot({ path: path.join(D, 'toque-' + tema + '.png'), captureBeyondViewport: false });
    if (!e.toca || e.chispas !== 8) { mal++; console.log('MAL toque', tema, e); }
  }
  await p.evaluate(() => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('.foto')][0].click()); await dormir(700); await p.screenshot({ path: path.join(D, 'selector.png') });
  // Academusoft real: marcos, menú en árbol y una librería que reemplaza Element y Event
  await p.goto(B + 'academusoft.html'); await dormir(1500); await p.screenshot({ path: path.join(D, 'aca1.png') });
  const m = p.frames().find((f) => f.name() === 'mainFrame'), raiz = "document.querySelector('uax-app')?.shadowRoot";
  const toca = (sel, t) => m.evaluate((sel, t) => { const b = [...document.querySelector('uax-app').shadowRoot.querySelectorAll(sel)].find((x) => x.innerText.trim() === t); b?.click(); return !!b; }, sel, t);
  const a1 = await m.evaluate(`document.documentElement.dataset.uax + '|' + (${raiz}?.querySelector('.app')?.innerText ?? '')`);
  const a2 = await toca('.nav button', 'Notas'); await dormir(2200); const a3 = true; await p.screenshot({ path: path.join(D, 'aca3.png') });
  const c1 = p.frames().find((f) => f.name() === 'c1'), a4 = c1 && await c1.evaluate(`document.documentElement.dataset.uax + (frameElement.hasAttribute('data-uax-marco') ? ' al frente' : ' oculto')`);
  if (!/^on\|[\s\S]*Hola, Luisa[\s\S]*Semana[\s\S]*Notas/.test(a1) || !a2 || !a3 || a4 !== 'on al frente') { mal++; console.log('MAL academusoft', { a1, a2, a3, a4 }); } else console.log('OK academusoft');
  // Aviso de "sesión finalizada en otro equipo": se cierra solo con el botón del portal
  await p.goto(B + 'vacio.html'); const hija = new Promise((r) => p.once('popup', r)); await p.evaluate(() => { window.open('alerta.html'); });
  const w = await hija; await dormir(200); if (!w.isClosed()) { await w.evaluateOnNewDocument('globalThis.__uaxPrueba=1;' + guion).catch(() => {}); await w.reload().catch(() => {}); } await dormir(1500);
  const cerro = [w.isClosed(), await p.title()]; if (!cerro[0] || cerro[1] !== 'CERRO') { mal++; console.log('MAL aviso de sesión', cerro); } else console.log('OK aviso de sesión se cierra solo');
  await p.evaluate(() => sessionStorage.setItem('uax-nombre', 'LUISA MARIA PEREZ GOMEZ')); await p.goto(B + 'relleno.html'); await dormir(700);
  const re = await p.evaluate(() => document.querySelector('uax-app').shadowRoot.querySelector('.cuerpo').innerText); if (/LUISA|1000000001|Pamplona/.test(re) || !/INGENIERIA/.test(re) || !/Tu matrícula académica no está activa/.test(re)) { mal++; console.log('MAL relleno', re); } else console.log('OK sin relleno');
  await p.close();
}
await Promise.all([0, 1, 2, 3].map(async (k) => { for (const [i, [w, h, d, l]] of CASOS.entries()) { if (i % 4 !== k) continue;
  const c = await nav.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: d, isMobile: true, hasTouch: true }); await p.evaluateOnNewDocument(`globalThis.__uaxPrueba=1;for(const k of ['uax-pasa','uax-dia'])sessionStorage.setItem(k,1);globalThis.__uaxEscala=${l};` + guion);
  for (const pag of ['campus', 'campus-real', 'academico', 'todo', 'login', 'horario', 'matricula', 'notas', 'datos', 'ajustes', 'recordatorios', 'aviso', 'carpeta', 'marcos', 'mapa']) {
    await p.goto(B + (['todo', 'aviso', 'carpeta'].includes(pag) ? 'academico' : ['ajustes', 'recordatorios', 'mapa'].includes(pag) ? 'campus' : pag) + '.html'); await dormir(350); let f = p.mainFrame();
    if (pag === 'todo') { await f.evaluate(() => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((b) => /^\s*Todo/.test(b.innerText))?.click()); await dormir(150); }
    if (pag === 'ajustes') { await f.evaluate(() => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((b) => /Cambiar apariencia/.test(b.ariaLabel)).click()); await dormir(150); }
    if (pag === 'recordatorios') { await f.evaluate(() => { const D = Date.now(); localStorage.setItem('mi-campus:horarioU', JSON.stringify({ leido: D, clases: [{ dia: 1, ini: 391, fin: 510, materia: 'X', salon: '' }] })); localStorage.setItem('mi-campus:avisos', JSON.stringify({ clases: true, antes: 15, propios: [{ id: 'a', titulo: 'Entrega del proyecto de administración financiera', fecha: D + 9e7, antes: 0 }] })); }); await p.reload(); await dormir(350); f = p.mainFrame();
      await f.evaluate(() => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((b) => /Recordatorios/.test(b.innerText)).click()); await dormir(150); }
    if (pag === 'aviso') { const t = (re) => f.evaluate((re) => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((b) => new RegExp(re).test(b.innerText)).click(), re); await t('Recordatorios'); await dormir(150); await t('Nuevo recordatorio'); await dormir(120); await t('1 día'); await t('Otro'); await dormir(120); }
    if (pag === 'carpeta') { await f.evaluate(() => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((b) => /^\s*Todo/.test(b.innerText))?.click()); await dormir(120); await f.evaluate(() => document.querySelector('uax-app').shadowRoot.querySelector('.carpeta')?.click()); await dormir(120); }
    if (pag === 'mapa') { await f.evaluate(() => { const b = (re) => [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((x) => re.test(x.innerText)); [...document.querySelector('uax-app').shadowRoot.querySelectorAll('button')].find((x) => /Sede Norte/.test(x.ariaLabel)).click(); }); await dormir(900); await f.evaluate(() => { const i = document.querySelector('uax-app').shadowRoot.querySelector('.mapa input'); i.value = 'bloque'; i.dispatchEvent(new Event('input')); }); await dormir(150); }
    if (pag === 'marcos') f = p.frames().find((x) => x.url().includes('campus.html'));
    const m = await f.evaluate(medir); if (m.length) { mal++; console.log(`${w}x${h} letra ${l} ${pag}: ${m.join(' | ')}`); }
    if (['campus-real', 'academico', 'todo', 'login', 'horario', 'matricula', 'notas', 'ajustes', 'recordatorios', 'aviso', 'carpeta', 'mapa'].includes(pag)) await p.screenshot({ path: path.join(D, `${pag}-${w}x${h}-${l}.png`) });
  } await c.close(); } }));
await nav.close(); srv.close(); console.log(mal ? mal + ' con problemas' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
