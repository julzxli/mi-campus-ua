// Portal de mentira para probar la sesión en un Android virtual: node pruebas/portal.mjs <puerto> [dónde dejar el certificado]
// Imita lo que se ve del portal real sin entrar: la cookie va atada a su carpeta, el inicio vive en un marco
// y volver a pedir el marco vuelve a pedir usuario y contraseña. Los datos son inventados.
// Se usa como proxy HTTPS del Android virtual. En el mismo puerto: /registro, /conexiones, /caducar (el portal olvida las sesiones) y /solo (entra sin teclear).
import http from 'node:http'; import https from 'node:https'; import net from 'node:net'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const puerto = +(process.argv[2] ?? 8899), aqui = path.dirname(fileURLToPath(import.meta.url)), t = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-'));
const openssl = (...x) => execFileSync('openssl', x, { cwd: t, stdio: 'ignore' }); // certificados de usar y botar: una autoridad y el del portal
openssl('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=Prueba Mi Campus UA', '-keyout', 'ak', '-out', 'autoridad.pem');
openssl('req', '-newkey', 'rsa:2048', '-nodes', '-subj', '/CN=campusit.uniatlantico.edu.co', '-keyout', 'k', '-out', 'pedido');
fs.writeFileSync(t + '/ext', 'subjectAltName=DNS:campusit.uniatlantico.edu.co,DNS:www.uniatlantico.edu.co\nextendedKeyUsage=serverAuth\n');
openssl('x509', '-req', '-in', 'pedido', '-CA', 'autoridad.pem', '-CAkey', 'ak', '-CAcreateserial', '-days', '2', '-extfile', 'ext', '-out', 'c');
if (process.argv[3]) fs.copyFileSync(t + '/autoridad.pem', process.argv[3]);
const V = '/uniatlantico/hermesoft/vortal/', A = '/uniatlantico/academusoft/academicoEstudiante/', dentro = new Set(); let registro = [], conexiones = [], solo = false;
const pagina = (n) => fs.readFileSync(path.join(aqui, 'paginas', n), 'utf8');
const portal = https.createServer({ key: fs.readFileSync(t + '/k'), cert: fs.readFileSync(t + '/c') }, (q, r) => {
  const u = new URL(q.url, 'https://' + q.headers.host), c = (q.headers.cookie ?? '').split('; ').filter((x) => x.startsWith('JSESSIONID=')).map((x) => x.slice(11))[0];
  if (u.hostname.startsWith('www.')) return conexiones.push('web'), r.writeHead(200, { 'content-type': 'text/html' }).end('<html><body>web</body></html>');
  const raiz = u.pathname.startsWith(V) ? V : u.pathname.startsWith(A) ? A : null, n = path.basename(u.pathname); if (!raiz) return r.writeHead(404).end();
  if (raiz === A && n !== 'valida.jsp') { registro.push('Académico ' + n); const f = path.join(aqui, 'paginas', n === 'inicioSeguro.jsp' ? 'ctr.html' : n); if (!fs.existsSync(f)) return r.writeHead(404).end(); return r.writeHead(200, { 'content-type': n.endsWith('svg') ? 'image/svg+xml' : 'text/html; charset=utf-8' }).end(fs.readFileSync(f)); }
  let id = c?.startsWith(raiz === V ? 'V' : 'A') ? c : null; const cab = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' };
  if (!id || !dentro.has(id) && n !== 'val_user.jsp') { id ??= (raiz === V ? 'V' : 'A') + randomBytes(8).toString('hex'); cab['set-cookie'] = `JSESSIONID=${id}; Path=${raiz.slice(0, -1)}; Secure; HttpOnly`; }
  const si = dentro.has(id), va = (a) => { registro.push(`${q.method} ${n} -> ${a}`); r.writeHead(302, { ...cab, location: a }).end(); }, da = (h) => { registro.push(`${q.method} ${n} ${si ? 'dentro' : 'fuera'}`); r.writeHead(200, cab).end(h); };
  if (n === 'login.jsp') return da("<script>window.open('iniciarSesion.jsp?control=0.5','miVortal');setTimeout('window.close()',500)</script>");
  if (n === 'iniciarSesion.jsp') return da('<html><head><title>Vortal Hermesoft 2.1</title></head><frameset rows="0,*"><frame name="topFrame" src="blank.htm"><frame name="mainFrame" src="miVortal/logueo.jsp"></frameset></html>');
  if (n === 'logueo.jsp') return da(pagina('login.html').replace(' onsubmit="return false"', '') + (solo ? '<script>setTimeout(()=>document.forms[0].submit(),2500)</script>' : ''));
  // Visto en un teléfono: tres formularios que se envían solos, otro marco y una página de carga que abre el inicio.
  const sigue = (a) => da(`<form name="form1" method="post" action="${a}"></form><script>document.form1.submit()</script>`), viene = path.basename((q.headers.referer ?? '').split('?')[0]);
  if (n === 'val_user.jsp') { q.resume(); dentro.add(id); return sigue('entradaSegura.jsp'); }
  if (/^(entradaSegura|inicioSeguro|index)\.jsp$/.test(n) && !si) return va('../valida.jsp');
  if (n === 'entradaSegura.jsp') return sigue('inicioSeguro.jsp');
  if (n === 'inicioSeguro.jsp') return da('<html><frameset rows="0,*"><frame name="topFrame" src="blank.htm"><frame name="mainFrame" src="miVortal_gen.jsp"></frameset></html>');
  if (n === 'miVortal_gen.jsp') return !si ? va('../sessionActiva.jsp') : da('<html><head><title>Campus IT - Cargando Configuracion </title></head><body><form name="form1" method="post" action="index.jsp"></form><iframe src="cargarConfiguracion.jsp" width="0" height="0"></iframe></body></html>');
  if (n === 'cargarConfiguracion.jsp') return da(`<script>${si ? '' : "parent.document.form1.action='../sessionActiva.jsp';"}parent.document.form1.submit()</script>`);
  if (n === 'index.jsp') return /^(miVortal_gen|index)\.jsp$/.test(viene) ? da(pagina('campus-real.html').replace(/abrirPopAplicacion\(n\)\{/, `$&window.open('${A}inicioSeguro.jsp');`)) : va('https://www.uniatlantico.edu.co/');
  if (n === 'sessionActiva.jsp') return da(pagina('sesion-activa.html'));
  if (n === 'valida.jsp') return da('<html><body><p>El Sistema detecta que su sesión ha finalizado</p></body></html>');
  if (n.endsWith('.jsp')) da(''); else r.writeHead(404).end();
}).on('tlsClientError', (x) => conexiones.push('TLS: ' + x.code)).listen(0, '127.0.0.1');
http.createServer((q, r) => {
  if (q.url === '/conexiones') return r.end(conexiones.join(' ') + '\n');
  if (q.url === '/caducar') dentro.clear(); if (q.url.startsWith('/solo')) solo = q.url === '/solo?1';
  r.end(registro.join('\n') + '\n'); if (q.url !== '/registro') registro = [];
}).on('connect', (q, s) => { conexiones.push(q.url); if (!/^(campusit|www)\.uniatlantico\.edu\.co:443$/.test(q.url)) return s.end('HTTP/1.1 403 No\r\n\r\n'); const d = net.connect(portal.address().port, '127.0.0.1', () => { s.write('HTTP/1.1 200 OK\r\n\r\n'); s.pipe(d).pipe(s); }); d.on('error', () => s.destroy()); s.on('error', () => d.destroy()); }).listen(puerto, '127.0.0.1');
