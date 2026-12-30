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
    /** En las demás aplicaciones basta pedir cualquier .jsp de su carpeta, aunque no exista: el portal renueva la sesión antes de buscarlo. */
    static final String TOQUE = "/activa.jsp";
    /** El marco que el portal abre al entrar. */
    static final String MARCO = BASE + CAMPUS + "/iniciarSesion.jsp";
    /** El que abre dentro de aquel después de comprobar la contraseña. */
    private static final String DENTRO = BASE + CAMPUS + "/miVortal/inicioSeguro.jsp";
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
        if (!ajustes.getBoolean("marco", true)) return BASE + ajustes.getString("inicio", "");
        vuelta = MARCO;
        return MARCO;
    }

    /**
     * Los marcos en los que el portal deja al estudiante después de entrar, sin pasar por el formulario. Cada uno se entrega una vez.
     * El portal devuelve a la web a quien pide index.jsp sin venir de su página de carga (miVortal_gen.jsp), así que se retoma
     * por ahí: ella prepara la sesión y abre el inicio, o avisa (sessionActiva.jsp) que la sesión terminó.
     */
    String marco(Uri u) {
        String pide = BASE + u.getPath();
        if (!pide.equals(vuelta)) return null;
        boolean fuera = pide.equals(MARCO);
        vuelta = fuera ? DENTRO : null;
        return "<html><head><title>Vortal Hermesoft 2.1</title>" + (fuera ? "<script>window.name='miVortal'</script>" : "") + "</head><frameset rows=\"0,*\" framespacing=\"0\" frameborder=\"NO\" border=\"0\">"
                + "<frame name=\"topFrame\" scrolling=\"NO\" noresize src=\"blank.htm\"><frame name=\"mainFrame\" id=\"mainFrame\" src=\"" + (fuera ? "miVortal/inicioSeguro.jsp" : "miVortal_gen.jsp") + "\"></frameset></html>";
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
        CookieManager m = CookieManager.getInstance();
        List<String> todas;
        synchronized (carpetas) { todas = new ArrayList<>(carpetas); }
        ajustes.edit().putLong("uso", System.currentTimeMillis()).putStringSet("carpetas", new LinkedHashSet<>(todas)).apply();
        for (String carpeta : todas) for (String g : galletas(m, BASE + carpeta + "/", carpeta)) m.setCookie(BASE + carpeta + "/", g + "; Max-Age=" + HORAS * 3600);
        m.flush();
        if (viva()) Latido.programar(app); else Latido.parar(app);
    }

    /** Las aplicaciones abiertas la última vez, para avisarles aunque la app ya no esté en memoria. */
    Set<String> guardadas() { return ajustes.getStringSet("carpetas", Collections.singleton(CAMPUS)); }

    void olvidar() {
        ajustes.edit().remove("carpetas").remove("inicio").remove("marco").remove("galletas").remove("donde").apply();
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
                    // «domain» sin punto significa "solo este servidor"; al volver a ponerlo crearía otra cookie para los subdominios.
                    if (!p.toLowerCase(Locale.ROOT).matches("(expires|max-age)=.*|domain=[^.].*")) b.append(b.length() > 0 ? "; " : "").append(p);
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
