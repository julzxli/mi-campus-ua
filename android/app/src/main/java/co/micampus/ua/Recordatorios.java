package co.micampus.ua;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.ZoneId;

/**
 * Notificaciones de clases y recordatorios. Las lanza la app, sin calendario ni servidor.
 * Solo hay una alarma puesta a la vez, la del próximo aviso; al sonar se pone la siguiente.
 */
public class Recordatorios extends BroadcastReceiver {
    private static final String CANAL = "recordatorios", SONAR = "co.micampus.ua.AVISO", PROBAR = "co.micampus.ua.PROBAR";
    /** Si el celular estaba apagado o el aviso se atrasó más que esto, ya no se muestra. */
    private static final long TARDE = 30 * 60_000L;

    @Override public void onReceive(Context c, Intent i) {
        if (PROBAR.equals(i.getAction())) { mostrar(c, "prueba", "Así te vamos a avisar", "Si ves esto, los recordatorios funcionan."); return; }
        // También llega al reiniciar el celular, al actualizar la app y al cambiar la hora: en todos hay que volver a poner la alarma.
        revisar(c);
        if (!SONAR.equals(i.getAction()) && new Sesion(c).viva()) Latido.programar(c);
    }

    private static SharedPreferences datos(Context c) { return c.getSharedPreferences("recordatorios", Context.MODE_PRIVATE); }

    /** Cambia la lista completa. Antes muestra lo que ya tocaba, para no perderlo. */
    static synchronized void guardar(Context c, JSONArray lista) {
        String nueva = lista.toString();
        if (!nueva.equals(datos(c).getString("lista", "[]"))) {
            revisar(c);
            datos(c).edit().putString("lista", nueva).apply();
        }
        programar(c, System.currentTimeMillis());
    }

    private static synchronized void revisar(Context c) {
        long ahora = System.currentTimeMillis(), visto = datos(c).getLong("visto", ahora);
        long desde = Math.max(Math.min(visto, ahora), ahora - TARDE);
        JSONArray l = lista(c);
        for (int k = 0; k < l.length(); k++) {
            JSONObject o = l.optJSONObject(k);
            if (o != null && proximo(o, desde) <= ahora) mostrar(c, o.optString("id"), o.optString("titulo"), o.optString("texto"));
        }
        programar(c, ahora);
    }

    private static JSONArray lista(Context c) {
        try { return new JSONArray(datos(c).getString("lista", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    private static long proximo(JSONObject o, long ahora) {
        if (o.has("cuando")) { long t = o.optLong("cuando"); return t > ahora ? t : Agenda.NUNCA; }
        try { return Agenda.proximo(ahora, o.optInt("dia"), o.optInt("min", -1), o.optInt("antes"), o.optString("desde"), o.optString("hasta"), ZoneId.systemDefault()); }
        catch (java.time.DateTimeException e) { return Agenda.NUNCA; }
    }

    private static void programar(Context c, long ahora) {
        datos(c).edit().putLong("visto", ahora).apply();
        long t = Agenda.NUNCA;
        JSONArray l = lista(c);
        for (int k = 0; k < l.length(); k++) if (l.optJSONObject(k) != null) t = Math.min(t, proximo(l.optJSONObject(k), ahora));
        PendingIntent p = alarma(c, SONAR);
        if (t == Agenda.NUNCA) c.getSystemService(AlarmManager.class).cancel(p); else poner(c, t, p);
    }

    private static PendingIntent alarma(Context c, String accion) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Recordatorios.class).setAction(accion), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void poner(Context c, long t, PendingIntent p) {
        AlarmManager a = c.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p);
        else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t, p); // sin alarmas exactas puede llegar unos minutos tarde
    }

    /** Un aviso dentro de 10 segundos: da tiempo de cerrar la app y comprobar que llega igual. */
    static void probar(Context c) { canal(c); poner(c, System.currentTimeMillis() + 10_000, alarma(c, PROBAR)); }

    static boolean permitidas(Context c) {
        canal(c);
        NotificationManager n = c.getSystemService(NotificationManager.class);
        return n.areNotificationsEnabled() && n.getNotificationChannel(CANAL).getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static void canal(Context c) {
        NotificationChannel n = new NotificationChannel(CANAL, "Recordatorios", NotificationManager.IMPORTANCE_HIGH);
        n.setDescription("Clases, parciales y entregas");
        c.getSystemService(NotificationManager.class).createNotificationChannel(n);
    }

    private static void mostrar(Context c, String id, String titulo, String texto) {
        canal(c);
        int color;
        try { color = Color.parseColor(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("color", "#0b3a78")); } catch (IllegalArgumentException e) { color = 0xff0b3a78; }
        PendingIntent abrir = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CANAL).setSmallIcon(R.drawable.ic_campana).setColor(color).setContentTitle(titulo).setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto)).setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PRIVATE)
                .setAutoCancel(true).setShowWhen(true).setContentIntent(abrir).build();
        c.getSystemService(NotificationManager.class).notify(id, 1, n);
    }
}
