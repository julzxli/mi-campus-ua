package co.micampus.ua;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.webkit.CookieManager;
import android.webkit.WebSettings;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * El portal cierra las sesiones quietas. Con la app cerrada, esto le pide una página pequeña cada 15 minutos (lo mínimo que
 * permite Android) hasta 12 horas después del último uso. Si el celular entra en reposo profundo, Android lo aplaza.
 */
public class Latido extends JobService {
    private static final int ID = 1;

    static void programar(Context c) {
        try { c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(ID, new ComponentName(c, Latido.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15 * 60_000L, 5 * 60_000L).build());
        } catch (RuntimeException e) { android.util.Log.w("MiCampus", "latido", e); } // sin avisos la sesión dura menos, pero la app sigue
    }

    static void parar(Context c) { c.getSystemService(JobScheduler.class).cancel(ID); }

    private volatile Thread hilo;

    @Override public boolean onStartJob(JobParameters p) {
        String galletas = new Sesion(this).viva() ? CookieManager.getInstance().getCookie(Sesion.BASE + Sesion.CAMPUS + "/") : null;
        if (galletas == null) { parar(this); return false; }
        String agente = WebSettings.getDefaultUserAgent(this);
        hilo = new Thread(() -> {
            if (cerrada(galletas, agente)) parar(this);
            jobFinished(p, false);
        });
        hilo.start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters p) { Thread h = hilo; if (h != null) h.interrupt(); return false; }

    /** El portal solo entrega otra cookie de sesión cuando ya no reconoce la que recibió. */
    private static boolean cerrada(String galletas, String agente) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(Sesion.BASE + Sesion.CAMPUS + "/miVortal/ventanas/hms_alert.jsp").openConnection();
            c.setInstanceFollowRedirects(false); c.setConnectTimeout(20_000); c.setReadTimeout(20_000); c.setUseCaches(false);
            c.setRequestProperty("Cookie", galletas); c.setRequestProperty("User-Agent", agente);
            c.getResponseCode();
            for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet())
                if ("set-cookie".equalsIgnoreCase(e.getKey())) for (String g : e.getValue() == null ? Collections.<String>emptyList() : e.getValue()) if (g.startsWith("JSESSIONID=")) return true;
        } catch (java.io.IOException sinRed) { /* se intenta en el siguiente */ } finally { if (c != null) c.disconnect(); }
        return false;
    }
}
