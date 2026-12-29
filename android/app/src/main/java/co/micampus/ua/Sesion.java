package co.micampus.ua;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.webkit.CookieManager;

import androidx.webkit.CookieManagerCompat;
import androidx.webkit.WebViewFeature;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * La sesión del Campus entre un cierre y otro de la app.
 * El portal entrega cookies sin vencimiento, atadas a la carpeta de cada aplicación, y Android las borra al cerrar.
 * Aquí se les pone vencimiento sin tocar nada más y se anota la página de inicio, que vive dentro de un marco:
 * la dirección de arriba es siempre la misma y volver a pedirla lleva al formulario de entrada.
 */
final class Sesion {
    private static final long HORAS = 12;
    static final String CAMPUS = "/uniatlantico/hermesoft/vortal", BASE = "https://" + MainActivity.HOST;
    /** El marco que el portal abre al entrar. */
    static final String MARCO = BASE + CAMPUS + "/iniciarSesion.jsp";
    private static final String RUTA = "/uniatlantico/[\\w./-]+(\\?[\\w=&.%+-]*)?";

    private final Context app;
    private final SharedPreferences ajustes;
    /** Carpetas del portal visitadas: cada una es una aplicación con su propia cookie. */
    private final Set<String> carpetas = Collections.synchronizedSet(new LinkedHashSet<>(Collections.singleton(CAMPUS)));
    private volatile String vuelta;

    Sesion(Context c) { app = c.getApplicationContext(); ajustes = c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    /** ¿Hay una sesión reciente que el estudiante quiso conservar? */
    boolean hay() {
        long pasado = System.currentTimeMillis() - ajustes.getLong("uso", 0);
        return ajustes.getBoolean("recordar", false) && ajustes.contains("inicio") && pasado >= 0 && pasado < HORAS * 3600_000L;
    }

    /** ¿Además pidió mantenerla activa? */
    boolean viva() { return hay() && ajustes.getBoolean("viva", true); }

    /** Dirección con la que se retoma la sesión. */
    String retomar() {
        String inicio = ajustes.getString("inicio", "");
        if (!ajustes.getBoolean("marco", true)) return BASE + inicio;
        vuelta = inicio;
        return MARCO;
    }

    /** El mismo marco del portal, pero abierto en el inicio en vez del formulario de entrada. Solo sirve una vez. */
    String marco(Uri u) {
        String inicio = vuelta;
        if (inicio == null || !(BASE + u.getPath()).equals(MARCO)) return null;
        vuelta = null;
        return "<html><head><title>Vortal Hermesoft 2.1</title><script>window.name='miVortal'</script></head><frameset rows=\"0,*\" framespacing=\"0\" frameborder=\"NO\" border=\"0\">"
                + "<frame name=\"topFrame\" scrolling=\"NO\" noresize src=\"blank.htm\"><frame name=\"mainFrame\" id=\"mainFrame\" src=\"" + inicio.replace("&", "&amp;") + "\"></frameset></html>";
    }

    void visita(Uri u) {
        List<String> p = u.getPathSegments();
        if (p.size() > 3 && p.get(0).equals("uniatlantico") && carpetas.size() < 12) carpetas.add("/" + String.join("/", p.subList(0, 3)));
    }

    /** La interfaz avisa que está en el inicio del Campus (su ruta) o en el formulario de entrada (vacío). */
    void anotar(String ruta, boolean enMarco) {
        if (ruta.isEmpty()) { ajustes.edit().remove("inicio").apply(); Latido.parar(app); return; }
        if (!ruta.matches(RUTA)) return;
        ajustes.edit().putString("inicio", ruta).putBoolean("marco", enMarco).apply();
        guardar();
    }

    /** Se llama al entrar y al dejar la app: si el sistema la mata sin avisar, lo de la última vez ya quedó escrito. */
    void guardar() {
        if (!ajustes.getBoolean("recordar", false) || !ajustes.contains("inicio")) return;
        ajustes.edit().putLong("uso", System.currentTimeMillis()).apply();
        CookieManager m = CookieManager.getInstance();
        List<String> todas;
        synchronized (carpetas) { todas = new ArrayList<>(carpetas); }
        for (String carpeta : todas) for (String g : galletas(m, BASE + carpeta + "/", carpeta)) m.setCookie(BASE + carpeta + "/", g + "; Max-Age=" + HORAS * 3600);
        m.flush();
        if (viva()) Latido.programar(app); else Latido.parar(app);
    }

    void olvidar() {
        ajustes.edit().remove("inicio").remove("marco").remove("galletas").remove("donde").apply();
        Latido.parar(app);
    }

    /** Las cookies de una carpeta con sus atributos, sin el vencimiento. */
    private static List<String> galletas(CookieManager m, String url, String carpeta) {
        List<String> r = new ArrayList<>();
        if (WebViewFeature.isFeatureSupported(WebViewFeature.GET_COOKIE_INFO)) {
            for (String g : CookieManagerCompat.getCookieInfo(m, url)) {
                StringBuilder b = new StringBuilder();
                for (String parte : g.split(";")) {
                    String p = parte.trim();
                    if (!p.toLowerCase(Locale.ROOT).matches("(expires|max-age)=.*")) b.append(b.length() > 0 ? "; " : "").append(p);
                }
                r.add(b.toString());
            }
            return r;
        }
        // WebView viejo: no dice la carpeta. La de sesión siempre es de la aplicación, y la más específica va primero.
        String todas = m.getCookie(url);
        if (todas != null) for (String g : todas.split("; ")) if (g.startsWith("JSESSIONID=")) { r.add(g + "; Path=" + carpeta + "; Secure; HttpOnly"); break; }
        return r;
    }
}
