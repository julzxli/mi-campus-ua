// Uso: node probar.mjs <carpeta con node_modules> [local|real|app|app-real]   (datos inventados; en "real" solo llega al login)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const [, , H, modo = 'local'] = process.argv, aqui = path.dirname(fileURLToPath(import.meta.url));
const pp = createRequire(path.join(H, 'x.js'))('puppeteer-core');
const ext = path.join(H, 'ext-' + modo), fotos = path.join(H, 'fotos'); fs.mkdirSync(fotos, { recursive: true });
fs.rmSync(ext, { recursive: true, force: true }); fs.cpSync(path.join(aqui, '../src'), ext, { recursive: true });
const m = JSON.parse(fs.readFileSync(ext + '/manifest.json', 'utf8')); delete m.background.scripts; if (!fs.existsSync(ext + '/icons')) delete m.icons;
if (modo === 'local') { m.content_scripts.slice(-2).forEach((c) => c.matches.push('http://localhost/*')); m.host_permissions.push('http://localhost/*'); m.web_accessible_resources[0].matches.push('http://localhost/*'); }
fs.writeFileSync(ext + '/manifest.json', JSON.stringify(m));
const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = path.join(aqui, n.endsWith('.woff2') ? '../src/fuentes' : 'paginas', n); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': f.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)); });
await new Promise((r) => srv.listen(0, r)); const B = `http://localhost:${srv.address().port}/`;
const app = modo.startsWith('app'), real = modo.endsWith('real');
const nav = await pp.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, pipe: true, args: process.env.CHROME ? ['--no-sandbox'] : [], enableExtensions: true });
let mal = 0; const ok = (n, v, x = '') => { if (!v) mal++; console.log(v ? 'OK  ' : 'MAL ', n, v ? '' : x); };
const dormir = (t) => new Promise((r) => setTimeout(r, t));
const S = 'document.querySelector("uax-app")?.shadowRoot';
const txt = (f) => f.evaluate(`${S}?.querySelector(".app")?.innerText ?? ""`);
const clic = (f, t) => f.evaluate(`(()=>{const b=[...${S}.querySelectorAll("button")].filter(b=>[b.innerText.trim(),b.getAttribute("aria-label")].includes(${JSON.stringify(t)})).pop(); if(!b) return false; b.click(); return true})()`);
try {
  const x0 = app ? null : await nav.installExtension(ext), id = x0?.id ?? x0; await dormir(600);
  const p = await nav.newPage(); if (app) await p.evaluateOnNewDocument((real ? '' : 'globalThis.__uaxPrueba=1;') + fs.readFileSync(path.join(aqui, '../android/app/src/main/assets/campus.js'), 'utf8')); p.on('console', (c) => /Mi Campus|error/i.test(c.text()) && console.log('  consola:', c.text().slice(0, 200))); p.on('pageerror', (e) => console.log('  error:', e.message));
  const cel = () => p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  const foto = (n) => p.screenshot({ path: path.join(fotos, n + '.png') });
  if (real) {
    await cel(); if (app) await p.evaluateOnNewDocument("if (window === top && location.hostname === 'www.uniatlantico.edu.co' && location.hash === '#mi-campus') location.replace('https://campusit.uniatlantico.edu.co/uniatlantico/hermesoft/vortal/login.jsp')");
    const ruta = []; p.on('response', (r) => { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) ruta.push(r.status() + ' ' + new URL(r.url()).hostname + new URL(r.url()).pathname); }); setTimeout(() => console.log('  ruta:', ruta.join(' > ')), 9000);
    await p.goto(app ? 'https://www.uniatlantico.edu.co/#mi-campus' : 'https://campusit.uniatlantico.edu.co/uniatlantico/hermesoft/vortal/login.jsp', { waitUntil: 'load', timeout: 25000 }).catch((e) => console.log('  nav:', e.message));
    let f; for (let i = 0; i < 40 && !f; i++) { await dormir(300); f = p.frames().find((x) => x.url().includes('logueo.jsp')); }
    console.log('  llegó a:', p.url().replace(/\?.*/, '')); ok('entra directo al login desde un favorito', !!f); if (f) { await dormir(1500);
      ok('login propio visible', (await txt(f)).includes('Mi Campus UA'), await txt(f)); ok('campos reales dentro de la app', await f.evaluate('!!document.querySelector("uax-app form.val-login #password")'));
      const an = await f.evaluate('innerWidth'); ok('ancho de celular', an <= 430, an);
      await f.evaluate('document.querySelector("#login-submit").click()'); await dormir(400); ok('validación original funciona (vacío)', await f.evaluate('document.querySelectorAll("uax-app .error-login").length>0'));
      await foto('real-login-error'); }
    if (app) { ok('sin enlaces a la web ni al formulario sin tema', !!f && !/Web de la universidad|Olvidé mi contraseña/.test(await txt(f))); await dormir(3000); throw 'fin'; } const q = await nav.newPage(); await q.setViewport({ width: 390, height: 844, isMobile: true }); await q.goto('https://campusit.uniatlantico.edu.co/uniatlantico/academusoft/academicoEstudiante/inicioSeguro.jsp', { waitUntil: 'load' }).catch(() => {}); await dormir(4000); console.log('  desde Académico sin sesión:', q.url().replace(/\?.*/, ''), (await txt(q.mainFrame())).slice(0, 80));
  } else {
    await cel(); await p.goto(B + 'marcos.html'); await dormir(900); let f = p.frames().find((x) => x.url().includes('campus.html'));
    let t = await txt(f); ok('campus dentro de frameset', t.includes('Hola, Luisa') && t.includes('Académico Estudiante') && t.includes('Inscripción a grados'), t); await foto('campus');
    await clic(f, 'Inscripción a grados'); await dormir(300); ok('ícono con javascript: funciona', (await f.evaluate('document.title')) === 'GRADOS');
    await p.goto(B + 'aviso.html'); await dormir(900); ok('el aviso de carga del portal no se ve', (await p.evaluate('getComputedStyle(document.querySelector("img")).visibility')) === 'hidden', await p.evaluate('document.documentElement.dataset.uax'));
    await p.goto(B + 'academico.html'); await dormir(1100); f = p.mainFrame(); t = await txt(f); ok('inicio académico con módulos', ['Mi semestre', 'Horario', 'Calificaciones', 'Pagos', 'Certificados'].every((x) => t.includes(x)), t); await foto('inicio');
    const marco = () => p.frames().find((x) => x.name() === 'c');
    await clic(f, 'Horario'); await dormir(1000); t = await txt(marco()); ok('horario por días', t.includes('Lun') && /CÁLCULO|FINANCIERA|No tienes clases/.test(t), t); await clic(marco(), 'Lun'); await dormir(200); t = await txt(marco()); ok('lunes con dos clases ordenadas', t.indexOf('06:31') >= 0 && t.indexOf('06:31') < t.indexOf('10:31'), t); await foto('horario');
    ok('marco visible y bien puesto', await f.evaluate('(()=>{const r=document.querySelector("#c").getBoundingClientRect();return r.left===0&&r.width===innerWidth&&r.top>40&&r.bottom<innerHeight})()'));
    ok('se puede tocar el marco', await f.evaluate('document.elementFromPoint(195,400)?.id==="c"'), await f.evaluate('document.elementFromPoint(195,400)?.outerHTML.slice(0,80)'));
    await clic(f, 'Menú'); await dormir(300); await clic(f, 'Calificaciones'); await dormir(600); t = await txt(f); ok('submenú se despliega', t.includes('Notas del Semestre'), t); await foto('menu'); await clic(f, 'Notas del Semestre'); await dormir(900);
    t = await txt(marco()); ok('notas en tarjetas', t.includes('CÁLCULO DIFERENCIAL') && t.includes('Definitiva') && t.includes('ÉTICA'), t); ok('nota perdida marcada', await marco().evaluate(`${S}.querySelectorAll(".def.baja,.cortes .baja").length===2`)); await foto('notas');
    await clic(f, 'Menú'); await dormir(200); await clic(f, 'Matrícula en Línea'); await dormir(900); const mm = marco();
    await mm.evaluate(`(()=>{const r=${S};r.querySelector("input[type=checkbox]").click();const s=r.querySelector("select");s.selectedIndex=1;s.dispatchEvent(new Event("change",{bubbles:true}))})()`); await dormir(700);
    t = await txt(mm); ok('cambio dinámico (cupos 12→3)', /Cupos\s*3/.test(t), t); await foto('matricula');
    const h = await mm.evaluateHandle(`${S}.querySelector("input:not([type=checkbox])")`); await h.click(); await p.keyboard.type('Holaa'); await p.keyboard.press('Backspace'); await dormir(1500);
    await clic(mm, 'Continuar'); await dormir(300); ok('envía el formulario original con lo escrito', (await mm.evaluate('document.title')) === 'ENVIO A 2026-2 Hola', await mm.evaluate('document.title'));
    await clic(f, 'Pagos'); await dormir(900); t = await txt(marco()); ok('pagos', t.includes('8812150') && t.includes('Pendiente') && t.includes('$ 84.500') && t.includes('Imprimir'), t); await foto('pagos');
    await clic(f, 'Menú'); await dormir(200); await clic(f, 'Hoja de Vida'); await dormir(500); await clic(f, 'Datos Personales'); await dormir(900); t = await txt(marco()); ok('datos personales rótulo/valor', /Segundo Apellido\s*GOMEZ/.test(t) && /Tipo de Documento\s*CC/.test(t) && /Lugar\s*BARRANQUILLA/.test(t), t); await foto('datos');
    await clic(f, 'Volver al inicio'); await dormir(300); await clic(f, 'Apariencia y foto'); await dormir(400); await foto('apariencia');
    for (const [n, k] of [['Rosa', 'rosa'], ['Osito', 'osito'], ['Noche', 'noche'], ['Caribe', 'caribe'], ['Lavanda', 'lavanda']]) { await clic(f, n); await dormir(350); ok('tema ' + n, (await f.evaluate(`[...${S}.querySelectorAll(".temas:not(.letras) .tema[aria-pressed=true]")].map(x=>x.innerText)+""`)).trim() === n); await clic(f, 'Cerrar'); await dormir(150); await foto('tema-' + k); await clic(f, 'Apariencia y foto'); await dormir(150); }
    ok('cambia la letra', await clic(f, 'Letra Clásica')); await dormir(500); ok('la letra se carga y se aplica', await f.evaluate(`document.fonts.check('16px "uax-lora"') && getComputedStyle(${S}.querySelector('.app')).fontFamily.includes('uax-lora')`)); await foto('letra'); await clic(f, 'Letra Del tema'); await dormir(200);
    const ent = await f.evaluateHandle(`${S}.querySelector("input[type=file]")`); const png = path.join(fotos, 'inicio.png'); await ent.asElement().uploadFile(png); await dormir(600); await foto('recorte'); ok('guarda la foto', await clic(f, 'Usar esta foto')); await dormir(500); ok('foto en la cabecera', await f.evaluate(`!!${S}.querySelector(".cab .foto img,.saludo .foto img")`));
    if (app) ok('en la app no se vuelve a la página vieja', !(await txt(f)).includes('Ver la página original')); else { await clic(f, 'Ver la página original'); await dormir(400); ok('ver original', (await f.evaluate('getComputedStyle(document.querySelector("#arbol")).visibility')) === 'visible'); ok('volver', await clic(f, 'Volver a Mi Campus')); await dormir(400); }
    await p.reload(); await dormir(1000); ok('foto y tema persisten', await f.evaluate(`!!${S}.querySelector(".foto img") && ${S}.querySelector(".app").style.getPropertyValue("--cab")==="#6b4bbd"`));
    await p.setViewport({ width: 1280, height: 800 }); await p.reload(); await dormir(900); await clic(f, 'Horario'); await dormir(900); await foto('pc-horario'); await clic(f, 'Calificaciones'); await dormir(400); await clic(f, 'Notas del Semestre'); await dormir(800); await foto('pc-notas');
    ok('tabla en escritorio', await marco().evaluate(`!!${S}.querySelector("table")`)); await clic(f, 'Volver al inicio'); await dormir(300); await foto('pc-inicio');
    if (app) { await clic(f, 'Horario'); await dormir(900); ok('retroceder vuelve al inicio', await f.evaluate('window.uaxAtras()')); await dormir(400); ok('en el inicio no queda a dónde retroceder', !(await f.evaluate('window.uaxAtras()'))); }
    await clic(f, 'Cerrar sesión'); await dormir(300); ok('cerrar sesión usa el botón original', (await p.title()) === 'SALIO');
    if (app) throw 'fin'; const o = await nav.newPage(); await o.setViewport({ width: 360, height: 560 }); await o.goto(`chrome-extension://${id}/panel.html?popup`); await dormir(400); await o.screenshot({ path: path.join(fotos, 'panel.png') }); ok('panel', (await o.evaluate('document.body.innerText')).includes('Entrar al Campus'));
    // Cookie: con la opción apagada no se toca; encendida gana vencimiento.
    const c = async () => (await nav.cookies()).find((x) => x.name === 'JSESSIONID'); const base = { name: 'JSESSIONID', value: 'prueba', domain: 'campusit.uniatlantico.edu.co', path: '/uniatlantico/hermesoft/vortal', secure: true, httpOnly: true };
    await nav.setCookie(base); await dormir(300); ok('cookie intacta si está apagado', (await c())?.session === true); await o.evaluate('chrome.storage.local.set({recordar:true})'); await dormir(500); let k = await c(); ok('cookie dura si está encendido', k && !k.session && k.httpOnly && k.value === 'prueba', JSON.stringify(k)); await o.evaluate('chrome.storage.local.set({recordar:false})'); await dormir(500); ok('al apagar vuelve a ser temporal', (await c())?.session === true);
  }
} catch (e) { if (e !== 'fin') { mal++; } if (e !== 'fin') console.log('FALLO', e.stack); } finally { await nav.close(); srv.close(); }
console.log(mal ? `${mal} con problemas` : 'TODO BIEN'); process.exit(mal ? 1 : 0);
