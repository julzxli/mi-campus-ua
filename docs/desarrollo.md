# Guía de desarrollo

## Probar la extensión

Necesitas Python 3. Desde la raíz del repositorio:

```sh
python empaquetar.py
```

Eso crea `dist/chrome` y `dist/firefox`.

1. En Chrome, abre `chrome://extensions` y activa **Modo de desarrollador**.
2. Pulsa **Cargar descomprimida** y elige `dist/chrome`.
3. Pulsa el ícono de la extensión y luego **Entrar al Campus**.

Chrome para Android no admite extensiones. En el celular se usa Firefox, y ahí la extensión debe estar [firmada por Mozilla](firefox.md).

## Compilar la app

Necesitas Java 17, el SDK de Android 36 y Gradle 8.13.

```sh
python android/preparar.py
cd android
gradle assembleRelease
```

`preparar.py` une todo `src/` en `assets/campus.js` y copia las fuentes. Ese archivo se genera; los cambios van en `src/`. Sin las variables `FIRMA_ARCHIVO` y `FIRMA_CLAVE`, el APK sale sin firmar y Android no lo instala.

## Pruebas

Las pruebas abren Chrome con réplicas del portal (`pruebas/paginas`) y revisan la interfaz. Los datos son inventados. Por defecto usan el Chrome de Windows; para otra ruta, define la variable `CHROME`.

Instala `puppeteer-core` en una carpeta aparte y pásala como primer argumento:

```sh
node pruebas/probar.mjs <carpeta> local     # la extensión con páginas de prueba
node pruebas/probar.mjs <carpeta> app       # el código de la app con las mismas páginas
node pruebas/probar.mjs <carpeta> app-real  # llega hasta el login real, sin entrar
node pruebas/avisos.mjs <carpeta>           # Excel y recordatorios, con un Android simulado
node pruebas/atras.mjs <carpeta>            # botón atrás, también con el portal lento
node pruebas/pestanas.mjs <carpeta>         # límite de pestañas del portal y páginas que llegan tarde
node pruebas/destellos.mjs <carpeta> app    # graba la carga con la red lenta y busca destellos blancos; también con «extension»
node pruebas/saltos.mjs <carpeta>           # comprueba que nada cambie de sitio cuando llegan los datos
node pruebas/mapa.mjs <carpeta>             # mapa y ubicación, con un Android simulado
node pruebas/cuenta.mjs <carpeta>           # recordar la cuenta, con un Android simulado
node pruebas/aldia.mjs <carpeta>            # pasa sola a Académico y lee horario, notas y pagos
node pruebas/programa.mjs <carpeta>         # la pantalla «Programas»: se elige una vez y después se pasa sola
node pruebas/copia.mjs <carpeta>            # copia para ver sin conexión y anuncio de permisos
node pruebas/bordes.mjs <carpeta>           # nada queda bajo la hora ni bajo la barra de gestos
node pruebas/bloques.mjs <carpeta>          # bloques de información de cada página y Hoy completo sin desplazarse
node pruebas/calculos.mjs                   # cálculo de notas y armado del Excel; no usa navegador
node pruebas/tamanos.mjs <carpeta>          # 16 pantallas, del celular pequeño a la tableta
```

Antes de `app`, `app-real`, `avisos.mjs`, `atras.mjs`, `pestanas.mjs`, `saltos.mjs`, `mapa.mjs`, `cuenta.mjs`, `aldia.mjs`, `programa.mjs`, `copia.mjs`, `bordes.mjs`, `bloques.mjs` y `tamanos.mjs` hay que correr `python android/preparar.py`.

### La sesión al cerrar la app

`node pruebas/portal.mjs 8899` imita el recorrido de entrada del portal (marcos, formularios que se envían solos, página de carga y cookies por carpeta) y sirve de proxy HTTPS para un emulador. Sirve para entrar, cerrar la app, volver a abrirla y ver en `localhost:8899/registro` si siguió adentro o pidió entrar. El emulador debe aceptar su certificado de prueba. Como el real, devuelve a la web a quien pide `index.jsp` sin venir de `miVortal_gen.jsp`; por eso la app retoma por esa página.

Cuando aparezca una página que se lee mal, agrega su estructura a `pruebas/paginas` con datos falsos y corrige el lector contra ella. Nunca subas una página real: trae nombre, documento y notas de alguien.

## El mapa

`src/lib/sede-norte.js` se genera con `python herramientas/mapa.py mapa.osm` a partir de un extracto de OpenStreetMap; el enlace para bajarlo está en ese archivo. Ahí también se corrigen los bloques A y C, que en OpenStreetMap están al revés, y se anotan los pisos estimados.

## Publicar una versión

1. Sube `version` en `src/manifest.json`. La app y la extensión toman el número de ahí.
2. Escribe los cambios en `NOVEDADES.md`. La app muestra ese texto al ofrecer la actualización y lo corta a los 600 caracteres.
3. Guarda los cambios y crea la etiqueta:

```sh
git tag v1.3.1
git push origin main v1.3.1
```

GitHub Actions compila, firma y publica el APK. Las versiones anteriores se conservan; si sobra alguna, se borra a mano en Releases.

La clave de firma no está en el repositorio. Si se pierde, Android rechazará las actualizaciones y habrá que desinstalar la app para seguir.
