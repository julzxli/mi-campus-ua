"""Une la interfaz (src/) en un solo archivo para la app: assets/campus.js"""
import json, pathlib
R = pathlib.Path(__file__).parent.parent; S = R / 'src'
t = lambda p: (S / p).read_text('utf-8')
base = t('lib/base.js').replace('UAX.api = globalThis.browser ?? globalThis.chrome;', 'UAX.api = UAX_API;').replace('var UAX = globalThis.UAX = {};', 'const UAX = { enApp: true };').replace("ENTRAR = 'https://campusit.uniatlantico.edu.co/uniatlantico/hermesoft/vortal/login.jsp'", "ENTRAR = 'https://www.uniatlantico.edu.co/#mi-campus'")
assert 'UAX_API' in base and 'enApp' in base and '#mi-campus' in base
js = f"""(() => {{
if (location.hostname !== 'campusit.uniatlantico.edu.co' && !globalThis.__uaxPrueba) return;
if (/\\/vortal\\/login\\.jsp$/.test(location.pathname)) {{ {t('entrada.js')} }}
{t('puente.js')}
const iniciar = () => {{
const velo = document.createElement('style'); velo.textContent = {json.dumps(t('velo.css'))}; document.documentElement.append(velo);
{(R / 'android/puente-app.js').read_text('utf-8')}
{base}
{t('lib/temas.js')}
{t('lib/escenas.js')}
{t('lib/estilos.js')}
{t('lib/ajustes.js')}
{t('lib/lector.js')}
UAX.nativo = (o) => globalThis.UAXNativo?.postMessage(JSON.stringify(o));
if (window === top && globalThis.UAXNativo) {{
  const contar = async () => {{ const a = await UAX.leer(); UAXNativo.postMessage(JSON.stringify({{ recordar: a.recordar, color: (UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua).cab, fondo: (UAX.TEMAS[a.tema] ?? UAX.TEMAS.ua).fondo }})); }};
  UAX.api.storage.onChanged.addListener(contar); contar();
}}
{t('app.js')}
}};
if (document.documentElement) iniciar();
else new MutationObserver((_, o) => {{ if (document.documentElement) {{ o.disconnect(); iniciar(); }} }}).observe(document, {{ childList: true }});
}})();
"""
d = R / 'android/app/src/main/assets/campus.js'; d.parent.mkdir(parents=True, exist_ok=True); d.write_text(js, 'utf-8', newline='\n'); print('campus.js', len(js))
