package co.micampus.ua;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * «Recordar mi cuenta»: viene activado y se apaga en Apariencia, que borra lo guardado. La contraseña se cifra con una llave que vive en el almacén seguro
 * de Android y no sale de él. Se guarda cuando el portal ya dejó entrar, nunca antes, y se entrega solo a la página de entrada del Campus.
 */
final class Cuenta {
    private static final String LLAVE = "cuenta", CIFRA = "AES/GCM/NoPadding";
    /** Entre un intento automático y otro: si algo falla no se insiste, para que la universidad no bloquee la cuenta. */
    private static final long PAUSA = 2 * 60_000L;

    private final SharedPreferences datos;
    /** Lo que se escribió en la entrada, a la espera de que el portal lo acepte. Con clave vacía, el estudiante no quiso guardarla. */
    private String usuario, clave;
    private boolean entrando;

    Cuenta(Context c) { datos = c.getSharedPreferences("cuenta", Context.MODE_PRIVATE); }

    private boolean hay() { return datos.contains("clave"); }

    /** Lo que puede saber la interfaz: de quién es la cuenta guardada y si toca entrar sin preguntar. */
    JSONObject estado() throws JSONException {
        long pasado = System.currentTimeMillis() - datos.getLong("intento", 0);
        return new JSONObject().put("usuario", hay() ? datos.getString("usuario", "") : "")
                .put("auto", hay() && !datos.getBoolean("alto", false) && (pasado < 0 || pasado > PAUSA));
    }

    /** Usuario y contraseña para llenar la entrada, o null si no hay o la llave ya no sirve. */
    JSONObject entregar() throws JSONException {
        if (!hay()) return null;
        try {
            byte[] todo = Base64.decode(datos.getString("clave", ""), Base64.NO_WRAP);
            Cipher c = Cipher.getInstance(CIFRA);
            c.init(Cipher.DECRYPT_MODE, llave(), new GCMParameterSpec(128, todo, 0, 12));
            String abierta = new String(c.doFinal(todo, 12, todo.length - 12), StandardCharsets.UTF_8);
            datos.edit().putLong("intento", System.currentTimeMillis()).apply();
            usuario = clave = null;
            entrando = true;
            return new JSONObject().put("usuario", datos.getString("usuario", "")).put("clave", abierta);
        } catch (GeneralSecurityException | java.io.IOException | RuntimeException e) { olvidar(); return null; }
    }

    void escrita(String u, String c) { usuario = u; clave = c; entrando = true; }

    /** El portal dejó entrar: ahora sí se guarda lo escrito, o se borra lo que había si no quiso guardarlo. */
    void entro() {
        if (!entrando) return;
        entrando = false;
        if (usuario != null) { if (clave.isEmpty()) olvidar(); else guardar(usuario, clave); }
        usuario = clave = null;
        datos.edit().remove("alto").remove("intento").apply();
    }

    /** La universidad no aceptó los datos o el estudiante cerró la sesión: no se vuelve a entrar sin que lo pida. */
    void parar() { usuario = clave = null; entrando = false; datos.edit().putBoolean("alto", true).apply(); }

    void olvidar() {
        datos.edit().clear().apply();
        try { almacen().deleteEntry(LLAVE); } catch (GeneralSecurityException | java.io.IOException ignorado) { /* sin los datos, la llave no abre nada */ }
    }

    private void guardar(String u, String c) {
        try {
            Cipher x = Cipher.getInstance(CIFRA);
            x.init(Cipher.ENCRYPT_MODE, llave());
            byte[] iv = x.getIV(), cifrada = x.doFinal(c.getBytes(StandardCharsets.UTF_8)), todo = new byte[iv.length + cifrada.length];
            System.arraycopy(iv, 0, todo, 0, iv.length);
            System.arraycopy(cifrada, 0, todo, iv.length, cifrada.length);
            datos.edit().putString("usuario", u).putString("clave", Base64.encodeToString(todo, Base64.NO_WRAP)).apply();
        } catch (GeneralSecurityException | java.io.IOException | RuntimeException e) { olvidar(); } // sin almacén seguro no se guarda
    }

    private static KeyStore almacen() throws GeneralSecurityException, java.io.IOException {
        KeyStore a = KeyStore.getInstance("AndroidKeyStore");
        a.load(null);
        return a;
    }

    private static SecretKey llave() throws GeneralSecurityException, java.io.IOException {
        KeyStore a = almacen();
        if (a.getKey(LLAVE, null) instanceof SecretKey k) return k;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(LLAVE, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build());
        return g.generateKey();
    }
}
