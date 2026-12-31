package co.micampus.ua;

import android.app.Activity;

import androidx.webkit.JavaScriptReplyProxy;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Habla con el servidor de «Salones libres». La página solo escoge entre tres rutas fijas: ni la dirección ni la clave le llegan. */
final class Salones {
    private static final int TOPE = 2_000_000;
    private Salones() { }

    static void pedir(Activity a, JSONObject o, JavaScriptReplyProxy resp) {
        String ruta = o.optString("ruta"), camino;
        switch (ruta) {
            case "lista": camino = "/api/lista"; break;
            case "horario": case "enviar": camino = "/api/horario"; break;
            default: return;
        }
        new Thread(() -> {
            JSONObject r = new JSONObject();
            try {
                r.put("ruta", ruta);
                HttpURLConnection c = (HttpURLConnection) new URL(BuildConfig.SALONES + camino).openConnection();
                try {
                    c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(false); c.setUseCaches(false);
                    c.setRequestProperty("User-Agent", "MiCampusUA"); c.setRequestProperty("x-prueba", BuildConfig.SALONES_CLAVE);
                    if (ruta.equals("horario")) c.setRequestProperty("x-celular", o.optString("id"));
                    if (ruta.equals("lista") && !o.optString("etag").isEmpty()) c.setRequestProperty("If-None-Match", o.optString("etag"));
                    if (ruta.equals("enviar")) {
                        byte[] b = o.getString("cuerpo").getBytes(StandardCharsets.UTF_8);
                        c.setDoOutput(true); c.setFixedLengthStreamingMode(b.length); c.setRequestProperty("Content-Type", "application/json");
                        try (OutputStream s = c.getOutputStream()) { s.write(b); }
                    }
                    int estado = c.getResponseCode();
                    String datos = "";
                    if (estado != 304) try (InputStream in = estado < 400 ? c.getInputStream() : c.getErrorStream()) { datos = in == null ? "" : leer(in); }
                    r.put("estado", estado).put("datos", datos).put("etag", c.getHeaderField("ETag"));
                } finally { c.disconnect(); }
            } catch (IOException | JSONException e) {
                try { r.put("estado", 0); } catch (JSONException ignorado) { }
            }
            String t = "{\"salones\":" + r + "}";
            a.runOnUiThread(() -> { if (!a.isDestroyed()) resp.postMessage(t); });
        }).start();
    }

    private static String leer(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] t = new byte[16384];
        for (int n; (n = in.read(t)) > 0; ) { o.write(t, 0, n); if (o.size() > TOPE) throw new IOException("muy grande"); }
        return o.toString("UTF-8");
    }
}
