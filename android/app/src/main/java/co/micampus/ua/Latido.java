package co.micampus.ua;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.webkit.CookieManager;
import android.webkit.WebSettings;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * El portal cierra las sesiones quietas a la media hora. Con la app cerrada, esto le pide una página pequeña cada 14 minutos
 * hasta 12 horas después del último uso. Lo lanza una alarma, que también suena con el celular en reposo; la tarea periódica
 * queda de respaldo por si el fabricante quita las alarmas. Cada aplicación del portal tiene su propia sesión y se avisa a todas.
 */
public class Latido extends JobService {
    private static final int ID = 1, ESPERA = 8_000;
    private static final long CADA = 14 * 60_000L, JUNTOS = 6 * 60_000L;

    /** La alarma. Android da menos de un minuto para responder; por eso las esperas son cortas. */
    public static class Pulso extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            Map<String, String> galletas = galletas(c);
            if (galletas == null) { parar(c); return; }
            alarma(c, true);
            String agente = WebSettings.getDefaultUserAgent(c);
            PendingResult r = goAsync();
            new Thread(() -> { try { if (!avisar(c, galletas, agente)) parar(c); } finally { r.finish(); } }).start();
        }
    }

    static void programar(Context c) {
        alarma(c, true);
        try { c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(ID, new ComponentName(c, Latido.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15 * 60_000L, 5 * 60_000L).build());
        } catch (RuntimeException e) { android.util.Log.w("MiCampus", "latido", e); } // sin avisos la sesión dura menos, pero la app sigue
    }

    static void parar(Context c) { alarma(c, false); c.getSystemService(JobScheduler.class).cancel(ID); }

    private static void alarma(Context c, boolean poner) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, new Intent(c, Pulso.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long t = System.currentTimeMillis() + CADA;
        if (!poner) a.cancel(p);
        else if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
    }

    private volatile Thread hilo;

    @Override public boolean onStartJob(JobParameters p) {
        Map<String, String> galletas = galletas(this);
        if (galletas == null) { parar(this); return false; }
        String agente = WebSettings.getDefaultUserAgent(this);
        hilo = new Thread(() -> {
            if (!avisar(this, galletas, agente)) parar(this);
            jobFinished(p, false);
        });
        hilo.start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters p) { Thread h = hilo; if (h != null) h.interrupt(); return false; }

    /** Página que se pide en cada aplicación → su cookie. Null si no hay sesión que cuidar. */
    private static Map<String, String> galletas(Context c) {
        Sesion s = new Sesion(c);
        if (!s.viva()) return null;
        Map<String, String> r = new LinkedHashMap<>();
        for (String carpeta : s.guardadas()) {
            String g = CookieManager.getInstance().getCookie(Sesion.BASE + carpeta + "/");
            if (g != null && g.contains("JSESSIONID=")) r.put(Sesion.BASE + carpeta + (carpeta.equals(Sesion.CAMPUS) ? "/miVortal/ventanas/hms_alert.jsp" : Sesion.TOQUE), g);
        }
        return r.keySet().stream().anyMatch((u) -> u.startsWith(Sesion.BASE + Sesion.CAMPUS + "/")) ? r : null;
    }

    /** Avisa a todas las aplicaciones. Devuelve false si el Campus ya cerró la sesión. */
    private static boolean avisar(Context c, Map<String, String> galletas, String agente) {
        SharedPreferences p = c.getSharedPreferences("app", MODE_PRIVATE);
        synchronized (Latido.class) { // la alarma y la tarea de respaldo pueden coincidir
            long pasado = System.currentTimeMillis() - p.getLong("latido", 0);
            if (pasado >= 0 && pasado < JUNTOS) return true;
            p.edit().putLong("latido", System.currentTimeMillis()).apply();
        }
        boolean sigue = true;
        for (Map.Entry<String, String> g : galletas.entrySet())
            if (cerrada(g.getKey(), g.getValue(), agente) && g.getKey().startsWith(Sesion.BASE + Sesion.CAMPUS + "/")) sigue = false;
        return sigue;
    }

    /** El portal solo entrega otra cookie de sesión cuando ya no reconoce la que recibió. */
    private static boolean cerrada(String url, String galletas, String agente) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setInstanceFollowRedirects(false); c.setConnectTimeout(ESPERA); c.setReadTimeout(ESPERA); c.setUseCaches(false);
            c.setRequestProperty("Cookie", galletas); c.setRequestProperty("User-Agent", agente);
            c.getResponseCode();
            for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet())
                if ("set-cookie".equalsIgnoreCase(e.getKey())) for (String g : e.getValue() == null ? Collections.<String>emptyList() : e.getValue()) if (g.startsWith("JSESSIONID=")) return true;
        } catch (java.io.IOException sinRed) { /* se intenta en el siguiente */ } finally { if (c != null) c.disconnect(); }
        return false;
    }
}
