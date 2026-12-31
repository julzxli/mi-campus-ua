package co.micampus.ua;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Message;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.JsResult;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.Deque;
import java.util.Set;

/** Un navegador para la Universidad del Atlántico: su web completa y el Campus IT con la interfaz de Mi Campus UA. */
public class MainActivity extends Activity {
    static final String HOST = "campusit.uniatlantico.edu.co";
    static final String ENTRADA = "https://" + HOST + "/uniatlantico/hermesoft/vortal/login.jsp";
    static final String DOMINIO = "uniatlantico.edu.co";
    /** No existe en el portal: la responde la app (shouldInterceptRequest). */
    static final String CARGA = "/uniatlantico/uax-carga";
    static final String WEB = "https://www." + DOMINIO + "/";
    /** Recorrido oficial: se entra por la web de la universidad y desde ella al Campus IT. */
    static final String INICIO = WEB + "#mi-campus";
    static final String PASO = "if (window === top && location.hash === '#mi-campus') location.replace('" + ENTRADA + "');";
    static final Set<String> ORIGEN = Collections.singleton("https://" + HOST);
    /** Fondos, separadores y logos de Academusoft: la interfaz no los muestra (lector.js los salta), así que no se descargan. */
    private static final java.util.regex.Pattern ADORNOS = java.util.regex.Pattern.compile("^/uniatlantico/academusoft/.*(trans|blank|spacer|_sep|sep_|_cab|_cen|_log|fondo|logo|banner)[^/]*\\.(gif|png|jpe?g)$|/favicon\\.ico$", java.util.regex.Pattern.CASE_INSENSITIVE);
    private static final byte[] VACIA = android.util.Base64.decode("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", android.util.Base64.DEFAULT);
    private static final int ARCHIVO = 7, AVISOS = 8, UBICACION = 9, BIENVENIDA = 10;
    private static final long DOCE_HORAS = 12 * 3600_000L;

    private final Deque<WebView> ventanas = new ArrayDeque<>();
    private FrameLayout raiz;
    private SharedPreferences ajustes;
    private Sesion sesion;
    private Cuenta cuenta;
    /** La pantalla de carga después de entrar: una página de la app, con el tema elegido, encima de las del portal. */
    private WebView espera;
    private static final long LOGO = 2500, LOGO_CORTO = 1700, MINIMO = 1400;
    /** Desde cuándo se ve esa pantalla (0: todavía no) y si el Campus ya está listo debajo. */
    private long asomada;
    private boolean lista;
    private final Runnable irse = this::soltarEspera;
    private ValueCallback<Uri[]> esperaArchivo;
    private String interfaz;
    private float letra = 1;
    private Carga carga;
    private View avance;
    /** Lo que tapan las barras del sistema y el recorte de la cámara: arriba, derecha, abajo, izquierda. */
    private int[] bordes = new int[4];
    private int teclado;
    private final java.util.Map<WebView, androidx.webkit.ScriptHandler> guiones = new java.util.WeakHashMap<>();
    private androidx.webkit.JavaScriptReplyProxy esperaAvisos, esperaPermisos;
    private Ubicacion ubicacion;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        ajustes = getSharedPreferences("app", MODE_PRIVATE);
        sesion = new Sesion(this);
        cuenta = new Cuenta(this);
        ubicacion = new Ubicacion(this);
        raiz = new FrameLayout(this);
        raiz.setBackgroundColor(Carga.AZUL);
        raiz.setOnApplyWindowInsetsListener((v, in) -> { medirBordes(in); return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : in.consumeSystemWindowInsets(); });
        raiz.addOnLayoutChangeListener((v, a, b1, c, d, e, f, g, h) -> { if (c - a != g - e) contarBordes(); }); // al girar cambia el ancho
        hastaElBorde();
        setContentView(raiz);
        if (Build.VERSION.SDK_INT >= 33) // Android 13 en adelante ya no llama a onBackPressed
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::atras);
        // La letra grande del sistema se la pasamos a la interfaz para que cuadros y texto crezcan juntos.
        letra = Math.max(0.85f, Math.min(2f, getResources().getConfiguration().fontScale));
        interfaz = "globalThis.__uaxEscala=" + letra + ";\n" + leer("campus.js");
        interfaz = "globalThis.__uaxVersion='" + BuildConfig.VERSION_NAME + "';\n" + interfaz;
        if (reciente()) interfaz = "globalThis.__uaxNueva=true;\n" + interfaz;
        WebView principal = nuevaVentana();
        avance = new View(this);
        avance.setBackgroundColor(Carga.NARANJA);
        avance.setPivotX(0);
        avance.setAlpha(0);
        raiz.addView(avance, new FrameLayout.LayoutParams(-1, Math.round(3 * getResources().getDisplayMetrics().density)));
        carga = new Carga(this);
        raiz.addView(carga, new FrameLayout.LayoutParams(-1, -1));
        raiz.postDelayed(this::terminarCarga, 10_000); // si el portal no responde, se muestra lo que haya
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))
            Toast.makeText(this, "Actualiza \"Android System WebView\" en Play Store para ver Mi Campus UA.", Toast.LENGTH_LONG).show();

        // Sin "recordar", cada arranque empieza limpio. Con él se vuelve al inicio del Campus; si el portal ya cerró la sesión, la interfaz pide entrar.
        if (sesion.hay()) { principal.loadUrl(sesion.retomar()); esperar(); } // al reabrir también se ve la carga del tema
        else {
            sesion.olvidar();
            CookieManager.getInstance().removeAllCookies(x -> principal.loadUrl(INICIO));
        }
    }

    /** La app se dibuja detrás de la hora y de la barra de gestos: esas barras quedan transparentes, sin franjas de color. */
    @SuppressWarnings("deprecation")
    private void hastaElBorde() {
        android.view.Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setStatusBarContrastEnforced(false);
        w.setNavigationBarContrastEnforced(false); // sin el velo que Android pone detrás de los tres botones
        android.view.WindowManager.LayoutParams p = w.getAttributes();
        p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        w.setAttributes(p);
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        else raiz.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @SuppressWarnings("deprecation")
    private void medirBordes(WindowInsets in) {
        int[] b; int t;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            b = new int[]{i.top, i.right, i.bottom, i.left};
            t = in.getInsets(WindowInsets.Type.ime()).bottom;
        } else {
            b = new int[]{in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getStableInsetBottom(), in.getSystemWindowInsetLeft()};
            t = in.getSystemWindowInsetBottom() > b[2] ? in.getSystemWindowInsetBottom() : 0;
        }
        if (t > 0) b[2] = 0; // con el teclado abierto, la barra queda sobre él
        if (t == teclado && java.util.Arrays.equals(b, bordes)) return;
        teclado = t;
        bordes = b;
        for (WebView w : ventanas) acomodar(w);
        ((FrameLayout.LayoutParams) avance.getLayoutParams()).topMargin = b[0];
        avance.requestLayout();
        raiz.invalidate();
        contarBordes();
    }

    /** El Campus se acomoda solo a los bordes; una página de fuera no sabe de ellos y se deja entre las barras. */
    private void acomodar(WebView w) {
        FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) w.getLayoutParams();
        if (p == null) return;
        boolean fuera = Boolean.TRUE.equals(w.getTag());
        int[] m = fuera ? new int[]{bordes[3], bordes[0], bordes[1], Math.max(bordes[2], teclado)} : new int[]{0, 0, 0, teclado};
        if (p.leftMargin == m[0] && p.topMargin == m[1] && p.rightMargin == m[2] && p.bottomMargin == m[3]) return;
        p.setMargins(m[0], m[1], m[2], m[3]);
        w.setLayoutParams(p);
    }

    private String guionBordes() {
        float an = Math.max(1, raiz.getWidth());
        return "globalThis.__uaxBordes=[" + bordes[0] / an + "," + bordes[1] / an + "," + bordes[2] / an + "," + bordes[3] / an + "];";
    }

    /** A las páginas abiertas se les dice ya; a las siguientes, antes de que empiecen. */
    private void contarBordes() {
        if (raiz.getWidth() == 0) return;
        for (WebView w : ventanas) contarBordes(w);
        if (espera != null) contarBordes(espera);
    }

    private void contarBordes(WebView w) {
        if (raiz.getWidth() == 0) return;
        String g = guionBordes();
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            androidx.webkit.ScriptHandler antes = guiones.put(w, WebViewCompat.addDocumentStartJavaScript(w, g, ORIGEN));
            if (antes != null) antes.remove();
        }
        w.evaluateJavascript("(function r(w,b){try{w.uaxBordes?w.uaxBordes(b):w.__uaxBordes=b;for(var i=0;i<w.frames.length;i++)r(w.frames[i],b)}catch(e){}})(window,(function(){" + g + "return __uaxBordes})())", null);
    }

    /** Quita la pantalla de carga y solo entonces busca versiones nuevas. */
    private void terminarCarga() {
        Carga c = carga;
        if (c == null) return;
        carga = null;
        pintarFondo(ajustes.getString("color", "#0b3a78"));
        c.salir(espera == null ? LOGO : LOGO_CORTO, () -> { raiz.removeView(c); Actualizador.buscar(this, false); });
    }

    private void mostrarAvance(int por) {
        if (carga != null || espera != null) return;
        if (por < 100 && avance.getAlpha() == 0) { avance.animate().cancel(); avance.setScaleX(0); avance.setAlpha(1); }
        avance.bringToFront();
        avance.animate().scaleX(por / 100f).alpha(por < 100 ? 1 : 0).setStartDelay(0).setDuration(por < 100 ? 220 : 380).start();
    }

    private String leer(String nombre) {
        try (InputStream in = getAssets().open(nombre); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] t = new byte[8192];
            for (int n; (n = in.read(t)) > 0; ) out.write(t, 0, n);
            return out.toString("UTF-8");
        } catch (java.io.IOException e) { throw new IllegalStateException(e); }
    }

    @SuppressWarnings("deprecation")
    private void pintarFondo(String color) {
        if (carga != null) return;
        try {
            int c = Color.parseColor(color), f = Build.VERSION.SDK_INT >= 30 ? Color.parseColor(ajustes.getString("fondo", color)) : c;
            // La interfaz ocupa toda la pantalla; esto solo asoma en las páginas de fuera del Campus y detrás del teclado.
            raiz.setBackground(new android.graphics.drawable.ColorDrawable(f) {
                private final android.graphics.Paint p = new android.graphics.Paint();
                @Override public void draw(android.graphics.Canvas l) { super.draw(l); p.setColor(c); l.drawRect(0, 0, l.getWidth(), bordes[0], p); }
            });
            if (Build.VERSION.SDK_INT >= 30) {
                int abajo = android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS, arriba = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
                getWindow().getInsetsController().setSystemBarsAppearance((Color.luminance(f) > .5f ? abajo : 0) | (Color.luminance(c) > .5f ? arriba : 0), abajo | arriba);
            }
        } catch (IllegalArgumentException ignorado) { }
    }

    private void esperar() {
        lista = false;
        raiz.removeCallbacks(irse);
        if (espera != null) return;
        asomada = 0;
        WebView w = espera = nuevaVista();
        w.setAlpha(0);
        raiz.addView(w, carga == null ? raiz.getChildCount() : raiz.indexOfChild(carga), new FrameLayout.LayoutParams(-1, -1));
        contarBordes(w);
        w.loadUrl("https://" + HOST + CARGA);
        w.postDelayed(() -> { if (espera == w) irse.run(); }, 25_000); // si el portal no responde, se muestra lo que haya
    }

    /** Entra cuando ya está dibujada, sin destellos, y releva a la entrada de la app si sigue ahí. */
    private void asomarEspera() {
        WebView w = espera;
        w.postVisualStateCallback(2, new WebView.VisualStateCallback() {
            @Override public void onComplete(long id) { if (espera != w || asomada > 0) return;
                asomada = android.os.SystemClock.uptimeMillis() + (carga == null ? 0 : carga.falta(LOGO_CORTO));
                w.animate().alpha(1).setDuration(carga == null ? 200 : 0).start();
                terminarCarga();
                if (lista) quitarEspera();
            }
        });
    }

    /** Se va cuando el Campus está listo, pero no antes de alcanzar a verse: un destello parecería un error. */
    private void quitarEspera() {
        lista = true;
        if (asomada == 0) return; // aún no se dibuja; al asomar se vuelve aquí
        raiz.removeCallbacks(irse);
        raiz.postDelayed(irse, Math.max(0, asomada + MINIMO - android.os.SystemClock.uptimeMillis()));
    }

    private void soltarEspera() {
        WebView w = espera;
        if (w == null) return;
        espera = null;
        w.animate().cancel();
        w.animate().alpha(0).setStartDelay(180).setDuration(260).withEndAction(() -> { raiz.removeView(w); w.destroy(); }).start();
    }

    private WebView nuevaVentana() {
        WebView w = nuevaVista();
        raiz.addView(w, ventanas.size(), new FrameLayout.LayoutParams(-1, -1));
        if (!ventanas.isEmpty()) { // las ventanas del portal esperan ocultas a estar dibujadas; si se cierran antes, no se ven
            w.setAlpha(0);
            w.setTranslationY(48 * getResources().getDisplayMetrics().density);
            w.postDelayed(() -> mostrar(w), 4000);
        }
        ventanas.push(w);
        acomodar(w);
        contarBordes(w);
        return w;
    }

    private WebView nuevaVista() {
        WebView w = new WebView(this);
        WebSettings s = w.getSettings();
        s.setTextZoom(100);
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, false);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
            WebViewCompat.addWebMessageListener(w, "UAXNativo", ORIGEN, (v, m, origen, principal, resp) -> {
                try {
                    JSONObject o = new JSONObject(m.getData());
                    if (o.has("entrando")) { esperar(); return; }
                    if (o.has("listo")) {
                        if (espera != null) { mostrar(v); quitarEspera(); }
                        // La carga se va solo cuando el login ya está dibujado debajo.
                        if (carga != null && espera == null) v.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                            @Override public void onComplete(long id) { terminarCarga(); }
                        });
                        return;
                    }
                    if (o.has("sesion")) { if (!o.getString("sesion").isEmpty()) cuenta.entro(); sesion.anotar(o.getString("sesion"), o.optBoolean("marco")); return; }
                    if (o.has("dibujada")) { if (v == espera) asomarEspera(); else mostrar(v); return; }
                    if (o.has("mensaje")) { Toast.makeText(this, o.getString("mensaje"), Toast.LENGTH_SHORT).show(); return; }
                    if (o.has("copiar")) {
                        getSystemService(android.content.ClipboardManager.class).setPrimaryClip(android.content.ClipData.newPlainText("Informe", o.getString("copiar")));
                        Toast.makeText(this, "Informe copiado. Pégalo en un mensaje.", Toast.LENGTH_LONG).show();
                        return;
                    }
                    if (o.has("actualizar")) { Actualizador.buscar(this, true); return; }
                    if (atender(o, resp)) return;
                    ajustes.edit().putBoolean("recordar", o.getBoolean("recordar")).putBoolean("viva", o.optBoolean("viva", true)).putString("color", o.getString("color")).putString("fondo", o.getString("fondo"))
                            .putString("panel", o.optString("panel")).putInt("radio", o.optInt("radio", 16)).apply();
                    pintarFondo(o.getString("color"));
                } catch (org.json.JSONException ignorado) { }
            });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(w, interfaz, ORIGEN);
            WebViewCompat.addDocumentStartJavaScript(w, PASO, Collections.singleton("https://www." + DOMINIO));
        }
        w.setBackgroundColor(Color.parseColor(ajustes.getString("fondo", "#f3f6fb"))); // sin destello blanco entre páginas
        w.setWebViewClient(new Cliente());
        w.setWebChromeClient(new Cromo());
        w.setDownloadListener((url, agente, disp, mime, tam) -> descargar(url, agente, disp, mime));
        return w;
    }

    /** Excel y recordatorios: lo que la interfaz no puede hacer sola. Devuelve false si el mensaje es de otra cosa. */
    private boolean atender(JSONObject o, androidx.webkit.JavaScriptReplyProxy resp) throws org.json.JSONException {
        if (o.has("guardar")) {
            JSONObject g = o.getJSONObject("guardar");
            resp.postMessage("{\"guardado\":" + Archivos.guardar(this, g.getString("nombre"), g.getString("datos")) + "}");
        } else if (o.has("abrirArchivo")) Archivos.abrir(this, false);
        else if (o.has("compartirArchivo")) Archivos.abrir(this, true);
        else if (o.has("recordatorios")) Recordatorios.guardar(this, o.getJSONArray("recordatorios"));
        else if (o.has("probarAviso")) Recordatorios.probar(this);
        else if (o.has("estadoAvisos")) decirAvisos(resp);
        else if (o.has("pedirAvisos")) {
            esperaAvisos = resp;
            if (Build.VERSION.SDK_INT >= 33 && !Recordatorios.permitidas(this)) requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, AVISOS);
            else decirAvisos(resp);
        } else if (o.has("ajustesAvisos")) startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName()));
        else if (o.has("ubicar")) {
            if (o.getInt("ubicar") == 0) ubicacion.parar();
            else if (ubicacion.empezar(resp, o.has("sinPreguntar"))) requestPermissions(Ubicacion.PERMISOS, UBICACION);
        } else if (o.has("ajustesUbicacion")) Ubicacion.ajustes(this, o.getString("ajustesUbicacion"));
        else if (o.has("cuenta")) atenderCuenta(o, resp);
        else if (o.has("salones") && !BuildConfig.SALONES.isEmpty()) Salones.pedir(this, o.getJSONObject("salones"), resp);
        else if (o.has("segundoPlano")) segundoPlano();
        else if (o.has("permisos")) {
            esperaPermisos = resp;
            if ("pedir".equals(o.getString("permisos"))) pedirPermisos(); else decirPermisos();
        }
        else return false;
        return true;
    }

    /** ¿Es la primera instalación? Al actualizar, las dos fechas dejan de coincidir. */
    private boolean reciente() {
        try {
            android.content.pm.PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
            return p.firstInstallTime == p.lastUpdateTime;
        } catch (android.content.pm.PackageManager.NameNotFoundException e) { return false; }
    }

    /** El anuncio de permisos de la primera vez: primero notificaciones y ubicación juntas, después el ahorro de batería. */
    private void pedirPermisos() {
        java.util.List<String> faltan = new java.util.ArrayList<>();
        if (Build.VERSION.SDK_INT >= 33 && !Recordatorios.permitidas(this)) faltan.add(android.Manifest.permission.POST_NOTIFICATIONS);
        if (!ubicacion.permitida()) java.util.Collections.addAll(faltan, Ubicacion.PERMISOS);
        if (faltan.isEmpty()) pedirBateria(); else requestPermissions(faltan.toArray(new String[0]), BIENVENIDA);
    }

    private boolean sinFreno() { return getSystemService(android.os.PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()); }
    private void pedirBateria() { if (sinFreno()) decirPermisos(); else segundoPlano(); }

    private void decirPermisos() {
        if (esperaPermisos != null) esperaPermisos.postMessage("{\"permisos\":{\"avisos\":" + Recordatorios.permitidas(this) + ",\"ubicacion\":" + ubicacion.permitida() + ",\"bateria\":" + sinFreno() + "}}");
    }

    private void atenderCuenta(JSONObject o, androidx.webkit.JavaScriptReplyProxy resp) throws org.json.JSONException {
        switch (o.getString("cuenta")) {
            case "escrita": cuenta.escrita(o.getString("usuario"), o.optString("clave")); return;
            case "parar": cuenta.parar(); return;
            case "usar": resp.postMessage(new JSONObject().put("entrar", java.util.Objects.requireNonNullElse(cuenta.entregar(), JSONObject.NULL)).toString()); return;
            case "olvidar": cuenta.olvidar();
        }
        resp.postMessage(new JSONObject().put("cuenta", cuenta.estado().put("libre", getSystemService(android.os.PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()))).toString());
    }

    /** Pide que el ahorro de batería no frene los avisos que mantienen viva la sesión. */
    @android.annotation.SuppressLint("BatteryLife")
    private void segundoPlano() {
        try { startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); }
        catch (android.content.ActivityNotFoundException e) { startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
    }

    private void decirAvisos(androidx.webkit.JavaScriptReplyProxy resp) { resp.postMessage("{\"avisos\":" + Recordatorios.permitidas(this) + "}"); }

    @Override public void onRequestPermissionsResult(int cod, String[] permisos, int[] res) {
        super.onRequestPermissionsResult(cod, permisos, res);
        if (cod == BIENVENIDA) { pedirBateria(); return; }
        if (cod == UBICACION) { ubicacion.respondido(); return; }
        if (cod != AVISOS || esperaAvisos == null) return;
        decirAvisos(esperaAvisos);
        esperaAvisos = null;
    }

    private void mostrar(WebView w) {
        if (w.getAlpha() > 0 || !ventanas.contains(w)) return;
        w.animate().alpha(1).translationY(0).setDuration(280).setInterpolator(new android.view.animation.PathInterpolator(.23f, 1, .32f, 1)).start();
    }

    private void cerrar(WebView w) {
        if (ventanas.size() < 2 || !ventanas.remove(w)) return;
        w.animate().cancel();
        w.animate().alpha(0).translationY(48 * getResources().getDisplayMetrics().density).setDuration(w.getAlpha() > 0 ? 180 : 0)
                .withEndAction(() -> { raiz.removeView(w); w.destroy(); }).start();
    }

    private void descargar(String url, String agente, String disp, String mime) {
        if (!url.startsWith("https://")) { Toast.makeText(this, "No se pudo descargar este archivo.", Toast.LENGTH_LONG).show(); return; }
        String nombre = URLUtil.guessFileName(url, disp, mime);
        DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url)).setMimeType(mime).addRequestHeader("User-Agent", agente)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, nombre);
        String c = CookieManager.getInstance().getCookie(url);
        if (c != null) r.addRequestHeader("Cookie", c);
        WebView w = ventanas.peek();
        if (w != null && w.getUrl() != null) r.addRequestHeader("Referer", w.getUrl());
        getSystemService(DownloadManager.class).enqueue(r);
        Toast.makeText(this, "Descargando " + nombre, Toast.LENGTH_SHORT).show();
    }

    private boolean esCampus(Uri u) { return "https".equals(u.getScheme()) && HOST.equalsIgnoreCase(u.getHost()); }

    /** Cualquier página segura de la universidad: uniatlantico.edu.co y sus subdominios. */
    private static boolean esDeLaU(Uri u) {
        String h = String.valueOf(u.getHost()).toLowerCase(java.util.Locale.ROOT);
        return "https".equals(u.getScheme()) && (h.equals(DOMINIO) || h.endsWith("." + DOMINIO));
    }

    /** Los avisos del portal, sin la dirección técnica encima. */
    private boolean aviso(WebView w, String url, String texto, JsResult r, boolean pregunta) {
        if (!esCampus(Uri.parse(String.valueOf(url))) || isFinishing()) return false;
        android.app.AlertDialog.Builder b = new android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Light_Dialog_Alert)
                .setMessage(texto).setPositiveButton(pregunta ? "Aceptar" : "Entendido", (d, i) -> r.confirm()).setOnCancelListener(d -> r.cancel());
        if (pregunta) b.setNegativeButton("Cancelar", (d, i) -> r.cancel());
        b.show();
        return true;
    }

    private class Cliente extends WebViewClient {
        /** Las fuentes de la interfaz y el marco para retomar la sesión salen de la app, no de internet. */
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String p = String.valueOf(r.getUrl().getPath());
            if (!esCampus(r.getUrl())) return null;
            sesion.visita(r.getUrl());
            if (p.equals(CARGA)) return new WebResourceResponse("text/html", "UTF-8", new java.io.ByteArrayInputStream("<!DOCTYPE html><html><head><title>Mi Campus UA</title></head><body></body></html>".getBytes()));
            String marco = "GET".equals(r.getMethod()) ? sesion.marco(r.getUrl()) : null;
            if (marco != null) return new WebResourceResponse("text/html", "UTF-8", 200, "OK", Collections.singletonMap("Cache-Control", "no-store"),
                    new java.io.ByteArrayInputStream(marco.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
            if (ADORNOS.matcher(p).find()) return new WebResourceResponse("image/gif", null, 200, "OK", Collections.singletonMap("Cache-Control", "max-age=31536000"), new java.io.ByteArrayInputStream(VACIA));
            if (!p.matches("/uniatlantico/uax-fuentes/[a-z]+\\.(woff2|webp)")) return null;
            try {
                return new WebResourceResponse(p.endsWith("webp") ? "image/webp" : "font/woff2", null, 200, "OK", Collections.singletonMap("Cache-Control", "max-age=31536000"),
                        getAssets().open("fuentes/" + p.substring(p.lastIndexOf('/') + 1)));
            } catch (java.io.IOException e) { return null; }
        }

        @Override public void onPageFinished(WebView v, String url) { v.postDelayed(() -> mostrar(v), 900); }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (esDeLaU(u) || !r.isForMainFrame()) return false;
            if (u.getPort() == -1 && "http".equals(u.getScheme()) && esDeLaU(u.buildUpon().scheme("https").build())) { v.loadUrl(u.buildUpon().scheme("https").build().toString()); return true; }
            if ("about".equals(u.getScheme())) return false;
            // Lo que no es de la universidad se abre en el navegador normal, donde se ve la dirección.
            String esquema = String.valueOf(u.getScheme());
            if (esquema.equals("https") || esquema.equals("http") || esquema.equals("mailto") || esquema.equals("tel")) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); }
                catch (android.content.ActivityNotFoundException e) { Toast.makeText(MainActivity.this, "No hay una app para abrir este enlace.", Toast.LENGTH_LONG).show(); }
            }
            if (v.copyBackForwardList().getSize() == 0) v.post(() -> cerrar(v));
            return true;
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            // Al retomar la sesión, la dirección de arriba la responde la app y quien falla es un marco de adentro.
            if (!r.isForMainFrame() && !(esCampus(r.getUrl()) && String.valueOf(r.getUrl().getPath()).matches(Sesion.CAMPUS + "/miVortal/(miVortal_gen|inicioSeguro|index)\\.jsp"))) return;
            terminarCarga();
            String h = "<meta name=uax-sin-red><meta name=viewport content='width=device-width'><style>body{font:17px/1.5 sans-serif;background:#f3f6fb;color:#14233b;padding:28px}a{display:inline-block;background:#0b3a78;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font-weight:bold}</style>"
                    + "<h2>No se pudo abrir la página</h2><p>Revisa tu conexión. Si tienes internet, puede que la página de la universidad esté caída.</p><a href='" + INICIO + "'>Reintentar</a> <p><a href='" + ENTRADA + "'>Ir directo al Campus</a></p>";
            v.loadDataWithBaseURL("https://" + HOST + "/", h.replace("<h2>", "<body><h2>"), "text/html", "UTF-8", null);
        }

        @Override public void onPageStarted(WebView v, String url, Bitmap icono) {
            v.setTag(!esCampus(Uri.parse(url)) && !url.startsWith("about:"));
            acomodar(v);
            v.setBackgroundColor(esCampus(Uri.parse(url)) ? Color.parseColor(ajustes.getString("fondo", "#f3f6fb")) : Color.WHITE);
            v.getSettings().setTextZoom(esCampus(Uri.parse(url)) ? 100 : Math.round(letra * 100));
            CookieManager.getInstance().flush();
        }
    }

    private class Cromo extends WebChromeClient {
        @Override public boolean onCreateWindow(WebView v, boolean dialogo, boolean gesto, Message m) {
            if (ventanas.size() >= 6) return false;
            WebView w = nuevaVentana();
            ((WebView.WebViewTransport) m.obj).setWebView(w);
            m.sendToTarget();
            return true;
        }
        @Override public void onProgressChanged(WebView w, int por) { if (w == ventanas.peek()) mostrarAvance(por); }
        @Override public boolean onJsAlert(WebView w, String url, String m, JsResult r) { return aviso(w, url, m, r, false); }
        @Override public boolean onJsConfirm(WebView w, String url, String m, JsResult r) { return aviso(w, url, m, r, true); }
        @Override public void onCloseWindow(WebView w) { cerrar(w); }
        @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (esperaArchivo != null) esperaArchivo.onReceiveValue(null);
            esperaArchivo = cb;
            try { startActivityForResult(p.createIntent(), ARCHIVO); return true; }
            catch (android.content.ActivityNotFoundException e) { esperaArchivo = null; return false; }
        }
    }

    @Override protected void onActivityResult(int cod, int res, Intent datos) {
        super.onActivityResult(cod, res, datos);
        if (cod != ARCHIVO || esperaArchivo == null) return;
        esperaArchivo.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, datos));
        esperaArchivo = null;
    }

    /** El gesto de retroceder nunca saca de la app: cierra paneles, vuelve al inicio o cierra la ventana del portal. */
    private void atras() {
        WebView w = ventanas.peek();
        if (w == null) return;
        w.evaluateJavascript("(function r(w){try{if(w.uaxAtras&&w.uaxAtras())return true;for(var i=0;i<w.frames.length;i++)if(r(w.frames[i]))return true}catch(e){}return false})(window)", hecho -> {
            if ("true".equals(hecho)) return;
            if (ventanas.size() > 1) cerrar(w);
            else if (w.getUrl() != null && !esCampus(Uri.parse(w.getUrl())) && w.canGoBack()) w.goBack();
        });
    }

    @SuppressWarnings("deprecation")
    @android.annotation.SuppressLint("MissingSuperCall")
    @Override public void onBackPressed() { atras(); } // Android 12 o menor

    @Override protected void onResume() {
        super.onResume();
        decirPermisos(); // al volver de los diálogos de Android
    }

    @Override protected void onPause() {
        super.onPause();
        ubicacion.pausar(); // con la app en segundo plano no se usa el GPS
        sesion.guardar();
        CookieManager.getInstance().flush();
    }

    @Override protected void onDestroy() {
        ubicacion.parar();
        if (espera != null) { espera.destroy(); espera = null; }
        for (WebView w : ventanas) w.destroy();
        ventanas.clear();
        super.onDestroy();
    }
}
