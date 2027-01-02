<p align="center">
  <img src="docs/portada.png" alt="Mi Campus UA: notas, inicio y mapa del campus en tres celulares">
</p>

<p align="center">
  <a href="https://github.com/julzxli/mi-campus-ua/releases/latest"><img src="https://img.shields.io/github/v/release/julzxli/mi-campus-ua?label=versi%C3%B3n&color=0b3a78&style=flat-square" alt="Versión"></a>
  <a href="https://github.com/julzxli/mi-campus-ua/actions"><img src="https://img.shields.io/github/actions/workflow/status/julzxli/mi-campus-ua/compilar.yml?branch=main&label=compilaci%C3%B3n&style=flat-square" alt="Compilación"></a>
  <img src="https://img.shields.io/badge/Android-10%20o%20superior-e8730c?style=flat-square&logo=android&logoColor=white" alt="Android 10 o superior">
  <img src="https://img.shields.io/github/downloads/julzxli/mi-campus-ua/total?label=descargas&color=00707a&style=flat-square" alt="Descargas">
</p>

<p align="center">
  <a href="#descargar">Descargar</a> ·
  <a href="#cómo-se-ve">Cómo se ve</a> ·
  <a href="#cómo-funciona">Cómo funciona</a> ·
  <a href="#tu-cuenta-y-tus-datos">Tus datos</a> ·
  <a href="#para-meterle-mano-al-código">Código</a>
</p>

El Campus IT de la Universidad del Atlántico se hizo para una pantalla de computador. En el celular toca ampliar, arrastrar y atinarle a enlaces diminutos para saber a qué hora es la clase.

Mi Campus UA es una app para Android que abre ese mismo portal, lee lo que trae cada página y lo vuelve a dibujar para el celular.

> UA Application by Cestia. Es un proyecto estudiantil independiente: la Universidad del Atlántico no lo hizo, no lo avala y no responde por él.

## Descargar

<a href="https://github.com/julzxli/mi-campus-ua/releases/latest"><img src="docs/descargar.png" width="300" alt="Descargar para Android"></a>

1. Abre la [última versión](https://github.com/julzxli/mi-campus-ua/releases/latest) y baja el archivo **MI CAMPUS UA**. Pesa unos 3 MB.
2. Ábrelo y acepta instalar apps de ese origen cuando Android lo pida.
3. Entra con tu usuario de siempre.

Al abrirse, la app consulta si hay una versión nueva en este repositorio y te ofrece instalarla.

## Cómo se ve

<img src="docs/demo.gif" width="270" align="right" alt="Recorrido por Hoy, Semana, Notas, Todo, el mapa y cuatro temas">

- **Hoy** te dice qué clase sigue, en qué salón y cuánto falta.
- **Semana** completa por horas; al tocar un día se ven los detalles y los huecos.
- **Notas** con promedio ponderado, barras y una raya en 3.0. Todo se puede bajar a un Excel con fórmulas.
- **Pagos** con el valor y el estado de cada liquidación.
- **Todo** lo demás del portal, en carpetas y con buscador.
- **Sin conexión**: la última copia de tus datos sigue disponible.
- **Ocho opciones de letra**, tres tamaños y foto de perfil.

Todo lo que ajustas se guarda en tu dispositivo.

<br clear="right">

<table>
  <tr>
    <td width="25%"><img src="docs/semana.png" alt="Semana con la próxima clase y el horario por horas"></td>
    <td width="25%"><img src="docs/semaforo.png" alt="Semáforo con el estado de cada materia"></td>
    <td width="25%"><img src="docs/mapa.png" alt="Mapa 3D con el Bloque H resaltado"></td>
    <td width="25%"><img src="docs/recordatorios.png" alt="Panel de recordatorios"></td>
  </tr>
  <tr>
    <td valign="top"><b>Semana</b><br>Abre con la clase que sigue y cuenta tus horas.</td>
    <td valign="top"><b>Semáforo</b><br>Calcula cuánto te falta en cada materia para llegar a 3.0.</td>
    <td valign="top"><b>Mapa de la Sede Norte</b><br>Escribe un salón y te muestra el bloque y el piso.</td>
    <td valign="top"><b>Recordatorios</b><br>Clases, parciales y entregas, con notificaciones de la app.</td>
  </tr>
</table>

### Nueve temas

Cada uno tiene su paisaje, sus formas y su versión de noche: UA, Rosa, Osito, Noche, Caribe, Lavanda, Tablero, Gatito y Alternativo.

![Los nueve temas en la pantalla Hoy](docs/temas.png)

### Antes y después

La misma tabla de notas en un celular, y al lado los pagos. La primera imagen es la réplica del portal que usamos en las pruebas. Los datos de todas las capturas son inventados.

<p align="center"><img src="docs/antes-y-despues.png" width="800" alt="Página de notas antes, notas después y pagos"></p>

## Cómo funciona

No hay servidor nuestro ni API de la universidad. La app carga la página real, la oculta y pone encima su propia interfaz.

```mermaid
flowchart LR
  P[Página del portal] -->|DOM| L[lector.js]
  L -->|datos| A[app.js]
  A -->|dibuja| U[Interfaz]
  U -->|clic o texto| P
```

`lector.js` recorre el HTML y devuelve un modelo: títulos, tablas, pares de rótulo y valor, y controles. `app.js` dibuja ese modelo dentro de un Shadow DOM, para que los estilos del portal no se mezclen con los nuestros. Cada botón nuevo guarda una referencia al original. Cuando lo tocas, el clic ocurre en la página de la universidad, con sus validaciones y su sesión.

Un `MutationObserver` vigila la página oculta. Si cambian los cupos de una materia, se lee otra vez y se redibuja solo cuando el modelo es distinto.

En Android esto corre en un `WebView`, con el código inyectado antes de que cargue la página. La interfaz es JavaScript sin frameworks ni dependencias, y la app usa una sola biblioteca: `androidx.webkit`.

### Lo que nos hizo sudar

**Tablas sin encabezados.** El portal casi no usa `<th>`. El lector mira el color de fondo de cada celda para saber cuál fila es título: azul o amarillo es encabezado, gris es subtítulo.

**Una librería que pisa funciones básicas.** Academusoft carga una biblioteca antigua que reemplaza `Element` y `Event` por objetos suyos. Nuestro `instanceof Element` explotaba y la app mostraba la página vieja. Ahora guardamos `Event` antes de que cargue y reconocemos los nodos por `nodeType`.

**El menú vive en otro documento.** Es un árbol dentro de un `iframe`, y cada grupo pide sus opciones al servidor cuando se abre. La app lo lee desde afuera, abre el grupo por ti y espera la respuesta.

**El aviso que asusta.** Al entrar, el portal a veces abre una ventana que dice que tu sesión finalizó. Habla de la sesión anterior, en otro equipo. La app pulsa "Cerrar" y te lo cuenta en una línea.

**Temas sin tirones.** Cada escena era un solo SVG, y mover una hoja obligaba a repintarlo completo. Ahora cada pieza que se mueve es una capa aparte y solo se animan posición, tamaño, giro y opacidad.

## Tu cuenta y tus datos

- La contraseña se escribe en el formulario original de la universidad. La app la guarda cifrada en tu celular (AES-GCM con una llave de Android Keystore) después de que el portal te deja entrar, y la usa para volver a entrar cuando la sesión vence. Viene activado; al apagar «Recordar mi cuenta» en Apariencia se borra.
- El tema, la letra, la foto, el apodo, el horario y los recordatorios se quedan en tu dispositivo. También queda una copia de lo que consultas (notas, pagos, deudas, matrícula y pensum) para verlo sin conexión; se borra al cerrar sesión o si entra otra persona. No sale del celular, salvo que descargues y compartas el Excel.
- «Mi ubicación» usa el GPS solo con el mapa abierto y después de que tocas el botón. La posición no se guarda ni sale del celular.
- No hay analítica ni anuncios. Aparte de la universidad, la app solo consulta GitHub para buscar versiones nuevas.
- Antes de instalar una actualización, la app compara el SHA-256 del archivo con el que publica GitHub.
- «Recordar al cerrar la app» conserva tu sesión hasta 12 horas, si la universidad no la cierra antes. Apágalo en un celular compartido.

## Lo que todavía no hace

- La universidad cierra las sesiones quietas a la media hora. La app avisa al Campus cada 14 minutos, pero algunos celulares frenan esos avisos con la app cerrada. Academusoft maneja una sesión aparte que no mantenemos. «Permitir en segundo plano», en Apariencia, ayuda.
- No hemos visto todas las páginas del portal. Las que no conocemos se dibujan con reglas generales y pueden quedar raras.
- El mapa cubre solo la Sede Norte. Los pisos marcados «aprox.» son estimados y faltan los salones por dentro.
- Si la universidad cambia el HTML, algo se puede romper hasta que lo ajustemos.

¿Una página se ve mal? En la app, ve a **Apariencia → Copiar informe** y pégalo en un [issue](https://github.com/julzxli/mi-campus-ua/issues). El informe lleva la estructura de la página con los textos y los números tapados. Los issues son públicos, así que dale una leída antes de enviarlo.

## Para meterle mano al código

| Archivo | Qué hace |
|---|---|
| `src/lib/lector.js` | Convierte cada página del portal en datos |
| `src/app.js` | Dibuja la interfaz y devuelve los clics al portal |
| `src/lib/academico.js`, `excel.js` | Horario, cálculo de notas y el `.xlsx`, sin librerías |
| `src/lib/recordatorios.js` | Panel de recordatorios; las alarmas están en `Recordatorios.java` |
| `src/lib/mapa.js`, `sede-norte.js` | Mapa 3D en WebGL y sus datos; el GPS y la brújula están en `Ubicacion.java` |
| `src/lib/temas.js`, `escenas.js` | Colores, fuentes y escenas animadas |
| `src/puente.js`, `entrada.js` | Atienden los avisos y la entrada del portal |
| `android/` | La app: `WebView`, ventanas, descargas y actualizaciones |
| `pruebas/` | Réplicas del portal con datos inventados |

La [guía de desarrollo](docs/desarrollo.md) explica cómo compilar, probar y publicar.

Los datos del mapa son © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), con licencia ODbL.

Las fuentes incluidas tienen licencia SIL OFL; los avisos están en [LICENCIAS.txt](src/fuentes/LICENCIAS.txt).

Diseño e ingeniería: equipo de Cestia.
