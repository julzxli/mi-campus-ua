# Publicar en Firefox

Solo Mozilla puede firmar la extensión, y lo hace desde una cuenta de desarrollador.

1. Entra a https://addons.mozilla.org/developers/ y crea o abre tu cuenta.
2. Elige **Submit a New Add-on** y luego **On this site** (publicarla en la tienda).
3. Sube `dist/mi-campus-ua-firefox-<versión>.zip` y marca **Firefox** y **Firefox for Android**.
4. Si preguntan por código minificado o generado, responde **No**.
5. Usa los textos de abajo y envía. Mozilla puede revisarla antes o después de publicarla.
6. En el celular, abre la página de la extensión en Firefox y pulsa **Agregar**.

**Nombre:** Mi Campus UA (no oficial)

**Resumen:** Una app cómoda para el celular sobre el Campus IT de la Universidad del Atlántico: horario por días, notas en tarjetas, temas y foto. Proyecto estudiantil no oficial.

**Notas para el revisor:** The extension redraws pages of campusit.uniatlantico.edu.co with its own UI and forwards clicks and input to the original controls. It sends no data anywhere else and never reads or stores the password. `cookies` is used only by the opt-in "Recordar al cerrar el navegador" setting, which adds an expiry date (12 h) to the university's own session cookie. `puente.js` runs in the page world because the site relies on `javascript:` links. The site requires a student account; the login screen can be seen without one.

