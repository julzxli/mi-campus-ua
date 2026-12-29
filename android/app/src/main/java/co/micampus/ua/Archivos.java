package co.micampus.ua;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;

import java.io.IOException;
import java.io.OutputStream;

/** Guarda en Descargas el Excel que arma la interfaz. Desde Android 10 no necesita permiso de almacenamiento. */
final class Archivos {
    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private static Uri ultimo;

    private Archivos() { }

    /** Solo acepta un .xlsx de hasta 2 MB y con un nombre simple: el mensaje llega desde una página web. */
    static boolean guardar(Activity a, String nombre, String datos) {
        if (!nombre.matches("[\\w -]{1,60}\\.xlsx") || datos.length() > 2_800_000) return false;
        ContentResolver r = a.getContentResolver();
        Uri u = null;
        try {
            byte[] b = Base64.decode(datos, Base64.DEFAULT);
            if (b.length < 4 || b[0] != 'P' || b[1] != 'K') return false;
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, nombre);
            v.put(MediaStore.MediaColumns.MIME_TYPE, XLSX);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) return false;
            try (OutputStream o = r.openOutputStream(u)) { if (o == null) throw new IOException(); o.write(b); }
            v.clear();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            r.update(u, v, null, null);
            ultimo = u;
            return true;
        } catch (IOException | RuntimeException e) {
            if (u != null) r.delete(u, null, null); // sin espacio, por ejemplo: no se deja un archivo a medias
            return false;
        }
    }

    static void abrir(Activity a, boolean compartir) {
        if (ultimo == null) return;
        Intent i = compartir ? new Intent(Intent.ACTION_SEND).setType(XLSX).putExtra(Intent.EXTRA_STREAM, ultimo) : new Intent(Intent.ACTION_VIEW).setDataAndType(ultimo, XLSX);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).setClipData(android.content.ClipData.newRawUri("", ultimo));
        try { a.startActivity(compartir ? Intent.createChooser(i, "Compartir tus notas") : i); }
        catch (ActivityNotFoundException e) { Toast.makeText(a, "No hay una app para abrir Excel. El archivo está en Descargas.", Toast.LENGTH_LONG).show(); }
    }
}
