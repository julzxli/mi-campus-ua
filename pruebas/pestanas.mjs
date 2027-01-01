// Las pestañas del portal no se acumulan ni se ve su aviso de límite, y las que llegan tarde también llevan el tema. Uso: node pestanas.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'); let tarde = false, lenta = 0;
const srv = http.createServer((q, r) => { let n = path.basename(q.url.split('?')[0]); if (tarde && n === 'matricula.html') n = 'tarde.html'; const f = path.join(aqui, 'paginas', n); if (!fs.existsSync(f)) return r.writeHead(404).end(); setTimeout(() => r.writeHead(200, { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)), /^(liquidacion|horario)/.test(n) ? lenta : 0); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, dormir = (t) => new Promise((r) => setTimeout(r, t)), S = "document.querySelector('uax-app').shadowRoot";
const abrir = async (pag, lee) => {
  const p = await (await nav.createBrowserContext()).newPage(); p.avisos = []; p.on('dialog', (d) => { p.avisos.push(d.message()); d.accept(); }); p.on('pageerror', (e) => ok('sin errores en la página', false, e.message)); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await p.evaluateOnNewDocument(`globalThis.__uaxPrueba=1;try{localStorage.setItem("mi-campus:programa",'{"t":"","de":[]}')}catch{};for(const k of ['uax-pasa'${lee ? '' : ",'uax-dia'"}])sessionStorage.setItem(k,1);` + guion); await p.goto(B + pag); await dormir(900); return p;
};
const clic = (p, t) => p.evaluate(`(()=>{const b=[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop();b?.click();return !!b})()`);
const ver = (p) => p.evaluate(`(()=>{const f=document.querySelector('[data-uax-marco]');return [${S}.querySelector('.cabe h1')?.innerText||'Hoy',f?f.contentDocument.location.pathname.split('/').pop()+' '+f.contentDocument.documentElement.dataset.uax:'']+''})()`);
const opcion = async (p, carpeta, t) => { await clic(p, 'Todo'); await dormir(250); await p.evaluate(`[...${S}.querySelectorAll('.carpeta')].find(b=>b.querySelector(':scope>b').innerText===${JSON.stringify(carpeta)})?.click()`); await dormir(300); await clic(p, t); await dormir(900); };
const abiertas = (p) => p.evaluate('abiertas.length'), maximo = (p) => p.evaluate('top.__maximo');
const recorrer = async (p, n) => {
  await clic(p, 'Semana'); await dormir(900); ok(n + ': Semana', (await ver(p)) === 'Tu semana,horario.html on', await ver(p));
  await opcion(p, 'Pagos y papeles', 'Liquidación'); ok(n + ': Liquidación', (await ver(p)) === 'Liquidación,liquidacion.html on', await ver(p));
  await opcion(p, 'Pagos y papeles', 'Deudas'); ok(n + ': Deudas', (await ver(p)) === 'Deudas,vacio.html on', await ver(p));
  await opcion(p, 'Materias', 'Consultar Matrícula'); ok(n + ': Consultar Matrícula', (await ver(p)) === 'Consultar Matrícula,matricula.html on', await ver(p));
  await clic(p, 'Notas'); await dormir(2300); ok(n + ': Notas, la quinta', (await ver(p)) === 'Tus notas,notas.html on', await ver(p));
};
const casos = {
  async cierra() {
    const p = await abrir('pestanas.html'); await recorrer(p, 'con botón'); ok('nunca hay más de dos', (await maximo(p)) === 2 && (await abiertas(p)) === 2, `${await maximo(p)} ${await abiertas(p)}`);
    await p.evaluate('window.uaxAtras()'); await dormir(900); ok('atrás vuelve a la anterior', (await ver(p)).startsWith('Consultar Matrícula,matricula'), await ver(p)); await clic(p, 'Semana'); await dormir(900); ok('una cerrada se vuelve a abrir', (await ver(p)) === 'Tu semana,horario.html on' && (await abiertas(p)) === 2, await ver(p));
    ok('sin avisos ni salir de la sesión', !p.avisos.length && (await p.title()) !== 'SALIO', p.avisos.join());
  },
  async lee() { const p = await abrir('pestanas.html', true); await dormir(8000); ok('lo que se lee por detrás tampoco las acumula', (await maximo(p)) === 2 && !p.avisos.length, await maximo(p)); ok('y lee todo', (await p.evaluate(`Object.keys(JSON.parse(localStorage.getItem('mi-campus:copias'))).length`)) >= 4); },
  async recarga() { const p = await abrir('pestanas.html?sin-cerrar'); await recorrer(p, 'sin botón'); ok('sin botón: recarga y deja solo la pedida', (await abiertas(p)) === 1 && !p.avisos.length, `${await abiertas(p)} ${p.avisos}`); await p.evaluate('window.uaxAtras()'); await dormir(900); ok('sin botón: atrás conserva el recorrido', (await ver(p)).startsWith('Consultar Matrícula,matricula'), await ver(p)); },
  async tarde() { tarde = true; let p = await abrir('pestanas.html'); await opcion(p, 'Materias', 'Consultar Matrícula'); await dormir(900); ok('la que se llena después lleva el tema', (await ver(p)) === 'Consultar Matrícula,tarde.html on'.replace('tarde', 'matricula'), await ver(p));
    p = await abrir('pestanas.html?oculta'); await opcion(p, 'Pagos y papeles', 'Liquidación'); await dormir(700); ok('la que carga oculta lleva el tema', (await ver(p)) === 'Liquidación,liquidacion.html on', await ver(p)); if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO }); },
  // Se mira cada cuadro: el marco nunca queda al frente sin estar dibujado, y mientras tanto hay copia o carga del tema.
  // Un documento recién llegado, aún sin <html>, no cuenta: el navegador conserva la imagen anterior (destellos.mjs lo mira en la grabación).
  async blanco() {
    tarde = false; lenta = 1200; const p = await abrir('pestanas.html'), vigila = () => p.evaluate(`window.__malos=0;window.__espera=0;window.__fin=0;(function m(){const f=document.querySelector('[data-uax-marco]'),h=document.querySelector('uax-app');if(h.hasAttribute('data-hueco')){const d=f?.contentDocument;if(!f||(d.documentElement?d.documentElement.dataset.uax!=='on':d.readyState!=='loading'))__malos++}else if(${S}.querySelector('.medio .esq,.medio .filas,.medio .carta'))__espera++;if(!__fin)requestAnimationFrame(m)})()`), cuenta = () => p.evaluate('__fin=1,[__malos,__espera]');
    await vigila(); await opcion(p, 'Pagos y papeles', 'Liquidación'); if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO + '-carga.png' }); await dormir(1200); let [m, e] = await cuenta(); ok('al abrir no se ve el recuadro blanco', !m && e > 5 && (await ver(p)) === 'Liquidación,liquidacion.html on', `${m} ${e} ${await ver(p)}`);
    await vigila(); await p.evaluate("document.querySelector('[data-uax-marco]').contentWindow.location.reload()"); await dormir(2200); [m, e] = await cuenta(); ok('tampoco cuando la página pasa a otra', !m && (await ver(p)) === 'Liquidación,liquidacion.html on', `${m} ${e} ${await ver(p)}`);
  }
};
try { await Promise.all(['cierra', 'lee', 'recarga'].map((k) => casos[k]())); await casos.tarde(); await casos.blanco(); } catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
