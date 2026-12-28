package co.micampus.ua;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.widget.ProgressBar;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Busca versiones nuevas en GitHub Releases, comprueba su huella y le pide a Android que las instale. */
final class Actualizador {
    private Actualizador() { }

    static void buscar(Activity a, boolean manual) {
        new Thread(() -> {
            try {
                HttpURLConnection c = abrir(BuildConfig.VERSIONES);
                JSONObject r;
                try (InputStream in = c.getInputStream()) {
                    ByteArrayOutputStream o = new ByteArrayOutputStream();
                    copiar(in, o);
                    r = new JSONObject(o.toString("UTF-8"));
                }
                String v = r.getString("tag_name").replaceFirst("^v", "");
                if (codigo(v) <= BuildConfig.VERSION_CODE) { if (manual) decir(a, "Ya tienes la última versión."); return; }
                JSONArray as = r.getJSONArray("assets");
                for (int i = 0; i < as.length(); i++) {
                    JSONObject x = as.getJSONObject(i);
                    String huella = x.optString("digest", "");
                    if (!x.getString("name").endsWith(".apk") || !huella.startsWith("sha256:")) continue;
                    String url = x.getString("browser_download_url"), notas = r.optString("body", "");
                    a.runOnUiThread(() -> ofrecer(a, v, notas, url, huella.substring(7)));
                    return;
                }
                if (manual) decir(a, "La versión nueva aún se está publicando. Inténtalo en unos minutos.");
            } catch (Exception e) { if (manual) decir(a, "No se pudo consultar si hay versiones nuevas."); }
        }).start();
    }

    private static void decir(Activity a, String t) { a.runOnUiThread(() -> Toast.makeText(a, t, Toast.LENGTH_LONG).show()); }

    private static void ofrecer(Activity a, String v, String notas, String url, String huella) {
        if (a.isFinishing() || a.isDestroyed()) return;
        new AlertDialog.Builder(a).setTitle("Hay una versión nueva: " + v)
                .setMessage(notas.length() > 600 ? notas.substring(0, 600) + "…" : notas)
                .setNegativeButton("Después", null)
                .setPositiveButton("Actualizar", (d, w) -> {
                    ProgressBar barra = new ProgressBar(a, null, android.R.attr.progressBarStyleHorizontal);
                    int m = Math.round(24 * a.getResources().getDisplayMetrics().density);
                    barra.setPadding(m, m, m, m);
                    barra.setIndeterminate(true);
                    AlertDialog av = new AlertDialog.Builder(a).setTitle("Descargando la versión " + v).setView(barra).setCancelable(false).show();
                    new Thread(() -> {
                        instalar(a, url, huella, barra);
                        a.runOnUiThread(() -> { if (!a.isDestroyed()) av.dismiss(); });
                    }).start();
                }).show();
    }

    private static void instalar(Activity a, String url, String huella, ProgressBar barra) {
        File f = new File(a.getCacheDir(), "nueva.apk");
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            HttpURLConnection c = abrir(url);
            int total = c.getContentLength();
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
                byte[] t = new byte[32768];
                int van = 0;
                for (int n; (n = in.read(t)) > 0; ) {
                    out.write(t, 0, n); md.update(t, 0, n); van += n;
                    int por = total > 0 ? (int) (van * 100L / total) : -1;
                    if (por >= 0) barra.post(() -> { barra.setIndeterminate(false); barra.setProgress(por, true); });
                }
            }
            StringBuilder s = new StringBuilder();
            for (byte b : md.digest()) s.append(String.format("%02x", b));
            if (!s.toString().equalsIgnoreCase(huella)) throw new IOException("la descarga no coincide");
            PackageInstaller pi = a.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            p.setAppPackageName(a.getPackageName());
            int id = pi.createSession(p);
            try (PackageInstaller.Session ses = pi.openSession(id)) {
                try (InputStream in = new FileInputStream(f); OutputStream out = ses.openWrite("app", 0, f.length())) { copiar(in, out); ses.fsync(out); }
                int fl = PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                ses.commit(PendingIntent.getBroadcast(a, id, new Intent(a, Resultado.class), fl).getIntentSender());
            }
        } catch (Exception e) {
            android.util.Log.w("MiCampus", "actualizar", e);
            decir(a, "No se pudo actualizar. Inténtalo más tarde.");
        } finally { f.delete(); }
    }

    public static class Resultado extends BroadcastReceiver {
        @SuppressWarnings("deprecation")
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent pedir = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (pedir != null) c.startActivity(pedir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } else if (st != PackageInstaller.STATUS_SUCCESS && st != PackageInstaller.STATUS_FAILURE_ABORTED)
                Toast.makeText(c, "Android no pudo instalar la actualización.", Toast.LENGTH_LONG).show();
        }
    }

    private static int codigo(String v) {
        String[] p = v.split("\\.");
        return Integer.parseInt(p[0]) * 10000 + Integer.parseInt(p[1]) * 100 + Integer.parseInt(p[2]);
    }
    private static HttpURLConnection abrir(String u) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "MiCampusUA");
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c;
    }
    private static void copiar(InputStream in, OutputStream out) throws IOException {
        byte[] t = new byte[16384];
        for (int n; (n = in.read(t)) > 0; ) out.write(t, 0, n);
    }
}
