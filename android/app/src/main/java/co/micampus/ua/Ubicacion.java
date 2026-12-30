package co.micampus.ua;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.Surface;

import androidx.webkit.JavaScriptReplyProxy;

/** El punto «Mi ubicación» del mapa: GPS y brújula del celular, sin internet. La posición solo se le pasa al mapa; no se guarda ni se envía. */
final class Ubicacion implements LocationListener, SensorEventListener {
    static final String[] PERMISOS = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
    private static final long RECIENTE = 2 * 60_000L, GPS_FRESCO = 12_000L;

    private final MainActivity app;
    private final LocationManager lugar;
    private final SensorManager sensores;
    private JavaScriptReplyProxy mapa;
    private Location ultima;
    private boolean activa, preguntando;
    private float declinacion, rumboAntes = -999;
    private long rumboCuando;

    Ubicacion(MainActivity app) {
        this.app = app;
        lugar = app.getSystemService(LocationManager.class);
        sensores = app.getSystemService(SensorManager.class);
    }

    private boolean tiene(String permiso) { return app.checkSelfPermission(permiso) == PackageManager.PERMISSION_GRANTED; }
    private boolean permitida() { return tiene(PERMISOS[0]) || tiene(PERMISOS[1]); }

    /** Devuelve true si antes hay que pedir el permiso. */
    boolean empezar(JavaScriptReplyProxy resp, boolean sinPreguntar) {
        mapa = resp;
        // Con solo la ubicación aproximada el punto puede caer a más de un kilómetro: se vuelve a ofrecer la precisa.
        if (!tiene(PERMISOS[0]) && !sinPreguntar && !preguntando) { preguntando = true; return true; }
        if (!preguntando) escuchar();
        return false;
    }

    void respondido() { preguntando = false; if (mapa != null) escuchar(); }

    @SuppressWarnings("MissingPermission")
    private void escuchar() {
        if (!permitida()) { pausar(); decir("permiso"); return; }
        if (!lugar.isLocationEnabled()) { pausar(); decir("apagada"); return; }
        if (activa) return;
        ultima = null;
        for (String p : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
            if (!lugar.getAllProviders().contains(p) || LocationManager.GPS_PROVIDER.equals(p) && !tiene(PERMISOS[0])) continue;
            lugar.requestLocationUpdates(p, 1000, 0, this, app.getMainLooper());
            activa = true;
            Location l = lugar.getLastKnownLocation(p);
            if (l != null && edad(l) < RECIENTE) onLocationChanged(l);
        }
        if (!activa) { decir("nohay"); return; }
        if (ultima == null) decir("buscando");
        Sensor s = sensores.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (s != null) sensores.registerListener(this, s, SensorManager.SENSOR_DELAY_UI);
    }

    /** Deja de usar el GPS y la brújula, pero recuerda a quién responderle. */
    void pausar() {
        if (!activa) return;
        activa = false;
        lugar.removeUpdates(this);
        sensores.unregisterListener(this);
    }

    void parar() { pausar(); mapa = null; ultima = null; }

    private static long edad(Location l) { return (SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos()) / 1_000_000; }
    private static boolean gps(Location l) { return LocationManager.GPS_PROVIDER.equals(l.getProvider()); }

    @Override public void onLocationChanged(Location l) {
        // Mientras el GPS responda, no se cambia por una lectura menos exacta de antenas o wifi.
        if (ultima != null && gps(ultima) && !gps(l) && edad(ultima) < GPS_FRESCO && l.getAccuracy() > ultima.getAccuracy()) return;
        ultima = l;
        declinacion = new GeomagneticField((float) l.getLatitude(), (float) l.getLongitude(), (float) l.getAltitude(), System.currentTimeMillis()).getDeclination();
        responder("{\"ubicacion\":{\"lat\":" + l.getLatitude() + ",\"lon\":" + l.getLongitude() + ",\"error\":" + (l.hasAccuracy() ? l.getAccuracy() : 50) + ",\"hace\":" + Math.max(0, edad(l)) + "}}");
    }

    @Override public void onProviderDisabled(String p) { if (activa && !lugar.isLocationEnabled()) { pausar(); decir("apagada"); } }
    @Override public void onProviderEnabled(String p) { }
    @SuppressWarnings("deprecation")
    @Override public void onStatusChanged(String p, int estado, Bundle b) { } // Android 10 la exige

    @SuppressWarnings("deprecation")
    @Override public void onSensorChanged(SensorEvent e) {
        long t = SystemClock.elapsedRealtime();
        if (t - rumboCuando < 90) return;
        float[] m = new float[9], r = new float[9], o = new float[3];
        SensorManager.getRotationMatrixFromVector(m, e.values);
        int giro = app.getWindowManager().getDefaultDisplay().getRotation();
        int x = giro == Surface.ROTATION_90 ? SensorManager.AXIS_Y : giro == Surface.ROTATION_180 ? SensorManager.AXIS_MINUS_X : giro == Surface.ROTATION_270 ? SensorManager.AXIS_MINUS_Y : SensorManager.AXIS_X;
        int y = giro == Surface.ROTATION_90 ? SensorManager.AXIS_MINUS_X : giro == Surface.ROTATION_180 ? SensorManager.AXIS_MINUS_Y : giro == Surface.ROTATION_270 ? SensorManager.AXIS_X : SensorManager.AXIS_Y;
        SensorManager.remapCoordinateSystem(m, x, y, r);
        SensorManager.getOrientation(r, o);
        float rumbo = ((float) Math.toDegrees(o[0]) + declinacion + 360) % 360, cambio = Math.abs(rumbo - rumboAntes);
        if (Math.min(cambio, 360 - cambio) < 2) return;
        rumboAntes = rumbo;
        rumboCuando = t;
        responder("{\"rumbo\":" + Math.round(rumbo) + "}");
    }

    @Override public void onAccuracyChanged(Sensor s, int exactitud) { }

    private void decir(String estado) { responder("{\"ubicacionEstado\":\"" + estado + "\"}"); }

    private void responder(String m) {
        try { if (mapa != null) mapa.postMessage(m); }
        catch (IllegalStateException e) { parar(); } // la página que preguntó ya no existe
    }

    static void ajustes(Context c, String cual) {
        Intent i = "permiso".equals(cual) ? new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", c.getPackageName(), null)) : new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
        try { c.startActivity(i); } catch (android.content.ActivityNotFoundException ignorado) { }
    }
}
