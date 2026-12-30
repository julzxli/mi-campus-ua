// Excel y recordatorios en el modo app, con un Android de mentira. Uso: node avisos.mjs <carpeta con node_modules>
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const H = process.argv[2], aqui = path.dirname(fileURLToPath(import.meta.url)), pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const guion = fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8'), fotos = path.join(H, 'avisos'); fs.mkdirSync(fotos, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(aqui, 'paginas', path.basename(q.url.split('?')[0])); if (!fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: process.env.CHROME ? ['--no-sandbox'] : [] });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); }, dormir = (t) => new Promise((r) => setTimeout(r, t)), S = 'document.querySelector("uax-app").shadowRoot';
const NATIVO = `(()=>{const o=[];top.__m??=[];globalThis.UAXNativo={addEventListener:(_,f)=>o.push(f),postMessage(s){const m=JSON.parse(s);top.__m.push(m);const di=(x)=>setTimeout(()=>o.forEach(f=>f({data:JSON.stringify(x)})),20);
  if(m.pedirAvisos){top.__si=true;di({avisos:true})}if(m.estadoAvisos)di({avisos:!!top.__si});if(m.guardar)di({guardado:true})}}})();`;
const texto = (f) => f.evaluate(`${S}.querySelector('.app').innerText`), clic = (f, t) => f.evaluate(`(()=>{const b=[...${S}.querySelectorAll('button')].filter(b=>[b.innerText.trim(),b.getAttribute('aria-label')].includes(${JSON.stringify(t)})).pop();b?.click();return !!b})()`);
try {
  const p = await nav.newPage(); p.on('pageerror', (e) => ok('sin errores en la página', false, e.message));
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await p.evaluateOnNewDocument("globalThis.__uaxPrueba=1;for(const k of ['uax-pasa','uax-dia'])sessionStorage.setItem(k,1);" + /* sin ponerse al día: eso lo prueba aldia.mjs */ NATIVO + guion);
  const men = (k) => p.evaluate(`top.__m.filter(m=>'${k}' in m)`), foto = (n) => p.screenshot({ path: `${fotos}/${n}.png` }), marco = () => p.frames().find((x) => x.name() === 'c');
  await p.goto(B + 'academico.html'); await dormir(900); const f = p.mainFrame();
  await clic(f, 'Recordatorios'); await dormir(400); ok('sin horario, lo pide', /Abre tu horario una vez/.test(await texto(f)), await texto(f)); ok('avisa que están apagadas', /están apagadas/.test(await texto(f)));
  await clic(f, 'Nuevo recordatorio'); await dormir(400); await clic(f, 'Guardar recordatorio'); ok('valida el título', /Escribe qué quieres recordar/.test(await texto(f)));
  // Se elige el día 15 del mes que viene en el calendario, a las 9:00 a. m., con avisos de 1 semana, 1 día y 1 hora.
  await p.evaluate(`(()=>{const t=${S}.querySelector('.hoja input.ent');t.value='Parcial de cálculo';t.dispatchEvent(new Event('input'))})()`);
  await clic(f, 'Mes siguiente'); await dormir(400); await p.evaluate(`[...${S}.querySelectorAll('.dds button')][14].click()`); await dormir(100); await clic(f, 'Media hora más'); await dormir(80); await clic(f, 'Media hora más'); await dormir(80); await clic(f, '1 día'); await dormir(80); await clic(f, '1 semana'); await dormir(150);
  ok('lo escrito no se pierde al cambiar de opción', await p.evaluate(`${S}.querySelector('.hoja input.ent').value`) === 'Parcial de cálculo');
  const fecha = await p.evaluate(`(()=>{const h=new Date();return new Date(h.getFullYear(),h.getMonth()+1,15,9).getTime()})()`), H1 = 36e5;
  ok('dice cuándo avisa', (await p.evaluate(`${S}.querySelectorAll('.resumen span').length`)) === 3 && /9:00/.test(await texto(f))); await foto('nuevo');
  await clic(f, 'Otro…'); await dormir(100); await p.evaluate(`(()=>{const t=${S}.querySelector('.otro input');t.value='4';t.dispatchEvent(new Event('input'))})()`); await clic(f, 'Sumar'); await dormir(100); ok('se puede sumar otro tiempo', /4 días/.test(await texto(f)));
  await clic(f, 'Guardar recordatorio'); await dormir(500); let l = (await men('recordatorios')).pop().recordatorios;
  ok('llega a Android con sus cuatro avisos', l.map((x) => x.cuando).sort().join() === [168, 96, 24, 1].map((x) => fecha - x * H1).join() && new Set(l.map((x) => x.id)).size === 1 && l[0].titulo === 'Parcial de cálculo', JSON.stringify(l)); ok('pide permiso', (await men('pedirAvisos')).length === 1); ok('se quita el aviso de apagadas', !/están apagadas/.test(await texto(f)));
  await foto('propio'); await clic(f, 'Cambiar Parcial de cálculo'); await dormir(400); ok('se puede cambiar', /Cambiar recordatorio[\s\S]*9:00/.test(await texto(f))); await clic(f, '4 días'); await dormir(80); await clic(f, 'Guardar cambios'); await dormir(400); l = (await men('recordatorios')).pop().recordatorios; ok('el cambio no lo repite', l.length === 3 && l.every((x) => x.cuando < fecha));
  await clic(f, 'Nuevo recordatorio'); await dormir(300); await p.evaluate('uaxAtras()'); await dormir(300); ok('atrás vuelve a la lista', /Tus clases/.test(await texto(f)) && !/¿Qué día es/.test(await texto(f)));
  // Uno guardado por la versión anterior, con un solo aviso.
  await p.evaluate(`localStorage.setItem('mi-campus:avisos',JSON.stringify({clases:false,antes:15,propios:[{id:'v',titulo:'Viejo',fecha:${fecha},antes:60},...JSON.parse(localStorage['mi-campus:avisos']).propios]}))`); await p.reload(); await dormir(900); l = (await men('recordatorios')).pop().recordatorios; ok('los de la versión anterior siguen', l.some((x) => x.titulo === 'Viejo' && x.cuando === fecha - H1));
  // La lista vive en Android y en la app: al volver al formulario de entrada se entrega igual.
  await p.goto(B + 'login.html'); await dormir(900); l = (await men('recordatorios')).pop()?.recordatorios; ok('con la sesión cerrada siguen puestos', l?.length === 4, JSON.stringify(l)); await p.goto(B + 'academico.html'); await dormir(900);
  await p.evaluate('top.__si=true');
  await clic(f, 'Semana'); await dormir(1100); ok('ofrece recordar las clases', await clic(marco(), 'Recordarme mis clases')); await dormir(500); ok('abre el panel en la pantalla principal', /Avisarme antes de cada clase/.test(await texto(f)), await texto(f));
  await p.evaluate(`${S}.querySelector('.hoja .sw input').click()`); await dormir(400); await clic(f, '30 min'); await dormir(300); await clic(f, '15 min'); await dormir(400); l = (await men('recordatorios')).pop().recordatorios.filter((x) => /^clase/.test(x.id));
  ok('las clases llegan con día, hora y salón', l.length === 4 && l[0].dia === 1 && l[0].min === 391 && l[0].antes === 30 && l[0].hasta === '2026-12-07' && /6:31 a\.\sm\., salón 507H/.test(l[0].texto), JSON.stringify(l)); await foto('clases');
  await clic(f, 'La noche anterior'); await dormir(400); l = (await men('recordatorios')).pop().recordatorios.filter((x) => x.id === 'clase0'); ok('también la noche anterior, a las 8', l.length === 2 && l.some((x) => x.min - x.antes === -240 && /^Mañana a las 6:31/.test(x.texto)), JSON.stringify(l));
  const cuantos = (await men('recordatorios')).length; await dormir(1500); ok('guardar no entra en bucle', (await men('recordatorios')).length === cuantos);
  await clic(f, 'Probar en 10 segundos'); ok('prueba', (await men('probarAviso')).length === 1); await clic(f, 'Cerrar'); await dormir(300);
  await clic(f, 'Notas'); await dormir(1200); const n = marco(); await clic(n, 'Semáforo'); await dormir(300);
  ok('lo que falta en cada materia', /Aprobada[\s\S]*Podrías habilitar/.test(await texto(n)), await texto(n)); await clic(n, 'Descargar en Excel'); await dormir(500);
  const g = (await men('guardar')).pop()?.guardar; ok('el Excel llega a Android', g && /^[\w -]{1,60}\.xlsx$/.test(g.nombre) && Buffer.from(g.datos, 'base64').subarray(0, 2).toString() === 'PK'); fs.writeFileSync(`${fotos}/notas.xlsx`, Buffer.from(g.datos, 'base64'));
  ok('ofrece abrir y compartir', /Abrir[\s\S]*Compartir/.test(await texto(n))); await foto('notas');
  await p.evaluate(() => localStorage.setItem('mi-campus:dueno', '[1,2,3,4]')); await p.reload(); await dormir(1200); ok('si entra otra persona se borra', (await p.evaluate(() => localStorage.getItem('mi-campus:horarioU'))) === 'null' && (await men('recordatorios')).pop().recordatorios.length === 0);
} catch (e) { mal++; console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
