"""Crea los paquetes de Chrome y Firefox en dist/. Uso: python empaquetar.py"""
import json, pathlib, shutil, zipfile
R = pathlib.Path(__file__).parent; D = R / 'dist'; D.mkdir(exist_ok=True)
for nav in ('chrome', 'firefox'):
    c = D / nav
    if c.exists(): shutil.rmtree(c)
    shutil.copytree(R / 'src', c)
    m = json.loads((c / 'manifest.json').read_text('utf-8'))
    if nav == 'chrome': del m['background']['scripts'], m['browser_specific_settings']
    else: del m['background']['service_worker']
    (c / 'manifest.json').write_text(json.dumps(m, ensure_ascii=False, indent=2), 'utf-8')
    with zipfile.ZipFile(D / f"mi-campus-ua-{nav}-{m['version']}.zip", 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(c.rglob('*')):
            if f.is_file(): z.write(f, f.relative_to(c).as_posix())
    print('listo', nav)
