"""Convierte un extracto de OpenStreetMap en src/lib/sede-norte.js. Uso: python herramientas/mapa.py mapa.osm
El extracto sale de https://api.openstreetmap.org/api/0.6/map?bbox=-74.8800,11.0120,-74.8660,11.0240
Datos © colaboradores de OpenStreetMap, licencia ODbL (openstreetmap.org/copyright)."""
import json, math, pathlib, sys, xml.etree.ElementTree as ET
LAT, LON, MURO = 11.01765, -74.87400, '408489583'
raiz = ET.parse(sys.argv[1]).getroot()
nodos = {n.get('id'): ((float(n.get('lon')) - LON) * 111320 * math.cos(math.radians(LAT)), (float(n.get('lat')) - LAT) * 110574) for n in raiz.iter('node')}
lineas = {w.get('id'): ([nodos[x.get('ref')] for x in w.iter('nd') if x.get('ref') in nodos], {x.get('k'): x.get('v') for x in w.iter('tag')}) for w in raiz.iter('way')}
muro = lineas[MURO][0][:-1]

def dentro(p, q):
    r = False
    for a, b in zip(q, q[-1:] + q[:-1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]: r = not r
    return r
def limpia(p, m=.35):
    """Quita puntos repetidos o casi en línea; las distancias van en metros."""
    q = list(p); i = 0
    while i < len(q) and len(q) > 4:
        a, b, c = q[i - 1], q[i], q[(i + 1) % len(q)]; ux, uy = c[0] - a[0], c[1] - a[1]
        t = max(0, min(1, ((b[0] - a[0]) * ux + (b[1] - a[1]) * uy) / max(1e-6, ux * ux + uy * uy)))
        if math.dist(a, b) < m or math.dist(b, (a[0] + ux * t, a[1] + uy * t)) < m: q.pop(i)
        else: i += 1
    return q
plana = lambda p: [round(v * 10) for xy in p for v in xy]  # en decímetros

# OpenStreetMap tiene A y C al revés: el plano oficial y el letrero del edificio ponen la A junto al CELTI.
LETRA = {'Bloque A': 'C', 'Bloque C': 'A', 'Bloque B - Laboratorios': 'B', 'Bloque G - Biblioteca': 'G', 'Bloque I - CICIT': 'I', **{f'Bloque {x}': x for x in 'DEFH'}}
NOMBRE = {'B': 'Bloque B, laboratorios', 'G': 'Bloque G, biblioteca', 'I': 'Bloque I, CICIT', 'Coliseo Chelo de Castro': 'Coliseo Chelo de Castro'}
CORTO = {'Bloque CELTI': 'CELTI', 'Coliseo Chelo de Castro': 'Coliseo'}
PISOS = {'I': 4, 'E': 2, 'Coliseo Chelo de Castro': 3, 'Centro Cultural': 3, 'Cafetería Central': 2}  # estimados: OpenStreetMap no los trae
BAJO_PLAZA = 'ABCD'  # estos cuatro tienen un piso por debajo de la plaza
CALLES = {'footway': 'pie', 'path': 'pie', 'steps': 'pie', 'service': 'carro'}
ZONAS = {'water': 'agua', 'piscina': 'agua', 'parqueadero': 'parqueo', 'basketball': 'cancha', 'futsal': 'cancha', 'tennis': 'cancha', 'running': 'cancha', 'baseball': 'pasto', 'soccer': 'pasto', 'garden': 'pasto', 'grass': 'pasto', 'forest': 'arboles', 'wood': 'arboles', 'park': 'plaza'}
ORDEN = ['arboles', 'plaza', 'pasto', 'parqueo', 'agua', 'cancha']
s = {'lat': LAT, 'lon': LON, 'predio': plana(muro), 'edificios': [], 'zonas': [], 'vias': []}
for i, (p, t) in lineas.items():
    if len(p) < 2 or i == MURO or not dentro((sum(a[0] for a in p) / len(p), sum(a[1] for a in p) / len(p)), muro): continue
    n = t.get('name', '')
    if 'highway' in t:
        if t['highway'] in CALLES: s['vias'].append([('camellon' if n else CALLES[t['highway']]), plana(p)])
    elif t.get('barrier') == 'wall' or p[0] != p[-1]: continue
    elif 'building' in t:
        l = LETRA.get(n, ''); k = l or n; pisos = int(t['building:levels']) if 'building:levels' in t else None
        e = {'forma': plana(limpia(p[:-1], 1.3 if l == 'F' else .35))}
        if n: e |= {'nombre': NOMBRE.get(k, f'Bloque {l}' if l else n), 'corto': l or CORTO.get(n, n)}
        if l: e['letra'] = l
        if pisos or k in PISOS: e['pisos'] = pisos or PISOS[k]
        if n and not pisos: e['aprox'] = 1
        e['alto'] = 34 if t['building'] == 'roof' else round(((e.get('pisos') or 1) - (l in BAJO_PLAZA and l != '')) * 36)
        s['edificios'].append(e)
    else:
        z = t.get('natural') or ('piscina' if t.get('leisure') == 'swimming_pool' else 'parqueadero' if t.get('amenity') == 'parking' else t.get('sport') if t.get('leisure') in ('pitch', 'track') else t.get('leisure') or t.get('landuse'))
        if z in ZONAS: s['zonas'].append([ZONAS[z], n, plana(limpia(p[:-1], .1))])
s['zonas'].sort(key=lambda z: ORDEN.index(z[0]))
f = pathlib.Path(__file__).parent.parent / 'src/lib/sede-norte.js'
f.write_text('// Generado por herramientas/mapa.py. Decímetros desde lat/lon, con el norte en +Y.\n// Datos © colaboradores de OpenStreetMap, licencia ODbL (openstreetmap.org/copyright).\nUAX.SEDE_NORTE = ' + json.dumps(s, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf-8', newline='\n')
print({k: len(v) for k, v in s.items() if isinstance(v, list)}, f.stat().st_size)
