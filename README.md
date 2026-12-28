# Mi Campus UA

**UA Application by Cestia** · Diseño e ingeniería: equipo de Cestia

> Proyecto estudiantil independiente. No es una app oficial de la Universidad del Atlántico ni está avalada por ella.

App propia para el celular y el computador sobre el Campus IT / Academusoft de la Universidad del Atlántico.

## App para Android
1. En el celular, abre la sección **Releases** de este repositorio y descarga el archivo `.apk`.
2. Ábrelo y permite instalar apps desde ese origen cuando Android lo pida. Requiere Android 10 o superior.
3. Al abrirse, la app busca versiones nuevas aquí y ofrece instalarlas.

La app entra por la web oficial y navega en `uniatlantico.edu.co` y sus subdominios. Los sitios ajenos a la universidad se abren en tu navegador.

### Publicar una actualización
1. Sube el número de `version` en `src/manifest.json` y escribe los cambios en `NOVEDADES.md`.
2. Guarda los cambios y crea la etiqueta: `git tag v1.3.1` y `git push origin main v1.3.1`.
3. GitHub compila, firma y publica el APK.

La clave de firma no está en el repositorio. Si se pierde, los celulares no aceptarán más actualizaciones.

## Probar en Chrome (computador)
1. Abre `chrome://extensions` y activa **Modo de desarrollador**.
2. Pulsa **Cargar descomprimida** y elige la carpeta `dist/chrome`.
3. Pulsa el ícono de la extensión y luego **Entrar al Campus**.

Chrome para Android no admite extensiones. En el celular usa Firefox.

## Firmar para Firefox (computador y Android)
Solo Mozilla puede firmar, y lo hace desde tu cuenta.
1. Entra a https://addons.mozilla.org/developers/ y crea o abre tu cuenta.
2. Elige **Submit a New Add-on** y luego **On this site** (publicarla en la tienda).
3. Sube `dist/mi-campus-ua-firefox-1.3.0.zip` y marca **Firefox** y **Firefox for Android**.
4. Si preguntan por código minificado o generado, responde **No**.
5. Usa los textos de abajo y envía. Mozilla puede revisarla antes o después de publicarla.
6. En el celular, abre la página de la extensión en Firefox y pulsa **Agregar**.

**Nombre:** Mi Campus UA (no oficial)

**Resumen:** Una app cómoda para el celular sobre el Campus IT de la Universidad del Atlántico: horario por días, notas en tarjetas, temas y foto. Proyecto estudiantil no oficial.

**Notas para el revisor:** The extension redraws pages of campusit.uniatlantico.edu.co with its own UI and forwards clicks and input to the original controls. It sends no data anywhere else and never reads or stores the password. `cookies` is used only by the opt-in "Recordar al cerrar el navegador" setting, which adds an expiry date (12 h) to the university's own session cookie. `puente.js` runs in the page world because the site relies on `javascript:` links. The site requires a student account; the login screen can be seen without one.

## Sesión: qué hace y qué no
- Entra bien aunque abras el portal desde un favorito, sin ventanas emergentes.
- Mantiene activo el Campus IT mientras esté abierto. Académico (Academusoft) tiene una sesión aparte y todavía no la mantiene.
- "Recordar al cerrar el navegador" viene apagado. No lo uses en equipos compartidos.
- Si la universidad ya cerró la sesión, hay que entrar de nuevo.

## Para desarrollar
- `src/lib/lector.js` convierte las páginas en datos; `src/app.js` dibuja; `src/lib/temas.js` tiene los temas y las fuentes (`src/fuentes`, licencia OFL).
- `python empaquetar.py` crea los paquetes. Sube el número de `version` en `src/manifest.json` antes de cada envío.
- `pruebas/probar.mjs` prueba con páginas simuladas (datos inventados).
