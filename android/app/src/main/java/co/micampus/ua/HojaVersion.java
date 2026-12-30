package co.micampus.ua;

import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.StyleSpan;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

/** El panel de «Hay una versión nueva»: usa los colores del tema elegido, muestra las novedades y ahí mismo el avance de la descarga. */
final class HojaVersion {
    private final Activity a;
    private final Dialog d;
    private final int carta, texto, suave, marca, sobre, tinte, radio;
    private final float dp;
    private final TextView titulo, sub, seguir, luego;
    private final ScrollView notas;
    private final LinearLayout avance;
    private final ProgressBar barra;
    private final TextView por;

    /** `actualizar` corre cada vez que se toca el botón principal: al empezar y al reintentar. */
    HojaVersion(Activity a, String version, String novedades, Runnable actualizar) {
        this.a = a;
        dp = a.getResources().getDisplayMetrics().density;
        SharedPreferences s = a.getSharedPreferences("app", Context.MODE_PRIVATE);
        int[] c = colores(s.getString("panel", ""));
        carta = c[0]; texto = c[1]; suave = c[2]; marca = c[3]; sobre = c[4]; tinte = c[5];
        radio = Math.max(6, s.getInt("radio", 16));

        LinearLayout caja = columna();
        caja.setBackground(forma(carta, radio + 4));
        caja.setPadding(px(20), px(20), px(20), px(16));

        LinearLayout arriba = new LinearLayout(a);
        arriba.setGravity(Gravity.CENTER_VERTICAL);
        ImageView icono = new ImageView(a);
        icono.setImageResource(R.mipmap.ic_launcher);
        arriba.addView(icono, new LinearLayout.LayoutParams(px(52), px(52)));
        LinearLayout letras = columna();
        titulo = letra("Llegó la versión " + version, 20, texto, true);
        sub = letra("Tienes la " + BuildConfig.VERSION_NAME, 14, suave, false);
        letras.addView(titulo);
        letras.addView(sub);
        LinearLayout.LayoutParams al = new LinearLayout.LayoutParams(0, -2, 1);
        al.setMarginStart(px(14));
        arriba.addView(letras, al);
        caja.addView(arriba);

        // Las novedades nunca empujan los botones fuera de la pantalla: si no caben, se deslizan.
        notas = new ScrollView(a) {
            @Override protected void onMeasure(int w, int h) {
                super.onMeasure(w, MeasureSpec.makeMeasureSpec(Math.round(getResources().getDisplayMetrics().heightPixels * .42f), MeasureSpec.AT_MOST));
            }
        };
        notas.setBackground(forma(tinte, radio));
        notas.setClipToOutline(true);
        LinearLayout lista = columna();
        lista.setPadding(px(16), px(12), px(16), px(12));
        for (String l : novedades.split("\n")) renglon(lista, l.trim());
        notas.addView(lista);
        notas.setVisibility(lista.getChildCount() > 0 ? View.VISIBLE : View.GONE);
        caja.addView(notas, aire(16));

        avance = columna();
        barra = new ProgressBar(a, null, android.R.attr.progressBarStyleHorizontal);
        barra.setIndeterminateTintList(ColorStateList.valueOf(marca));
        barra.setProgressTintList(ColorStateList.valueOf(marca));
        barra.setProgressBackgroundTintList(ColorStateList.valueOf(tinte));
        barra.setScaleY(1.8f);
        por = letra("", 14, suave, false);
        por.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        avance.addView(barra);
        avance.addView(por, aire(6));
        avance.setVisibility(View.GONE);
        caja.addView(avance, aire(18));

        LinearLayout botones = new LinearLayout(a);
        luego = boton("Después", Color.TRANSPARENT, marca);
        seguir = boton("Actualizar", marca, sobre);
        botones.addView(luego, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -2, 1.5f);
        p.setMarginStart(px(8));
        botones.addView(seguir, p);
        caja.addView(botones, aire(16));

        FrameLayout marco = new FrameLayout(a);
        marco.setPadding(px(12), px(12), px(12), px(12));
        marco.addView(caja, new FrameLayout.LayoutParams(-1, -2));

        d = new Dialog(a);
        d.requestWindowFeature(Window.FEATURE_NO_TITLE);
        d.setContentView(marco);
        Window w = d.getWindow();
        w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.TRANSPARENT));
        w.setGravity(Gravity.BOTTOM);
        w.setWindowAnimations(R.style.Hoja);
        w.setLayout(Math.min(a.getResources().getDisplayMetrics().widthPixels, px(520)), -2);
        w.setDimAmount(.45f);
        w.addFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND);
        luego.setOnClickListener(v -> cerrar());
        seguir.setOnClickListener(v -> { descargando(); actualizar.run(); });
    }

    void mostrar() { d.show(); }
    void cerrar() { if (!a.isDestroyed() && d.isShowing()) d.dismiss(); }

    private void descargando() {
        d.setCancelable(false);
        sub.setText("No cierres la app");
        titulo.setText("Descargando");
        notas.setVisibility(View.GONE);
        luego.setVisibility(View.GONE);
        seguir.setVisibility(View.GONE);
        avance.setVisibility(View.VISIBLE);
        avance.setAlpha(0);
        avance.animate().alpha(1).setDuration(220).start();
        barra.setIndeterminate(true);
        por.setText("Empezando…");
    }

    /** De 0 a 100. Se puede llamar desde cualquier hilo, como las dos de abajo. */
    void va(int p) {
        a.runOnUiThread(() -> {
            barra.setIndeterminate(p >= 100);
            barra.setProgress(p, true);
            por.setText(p >= 100 ? "Preparando la instalación…" : p + " %");
        });
    }

    void fallo() {
        a.runOnUiThread(() -> {
            if (a.isDestroyed()) return;
            d.setCancelable(true);
            titulo.setText("No se pudo actualizar");
            sub.setText("Revisa tu internet y prueba otra vez.");
            avance.setVisibility(View.GONE);
            luego.setVisibility(View.VISIBLE);
            seguir.setVisibility(View.VISIBLE);
            seguir.setText("Reintentar");
        });
    }

    void listo() { a.runOnUiThread(this::cerrar); }

    // ---- Piezas ----
    /** Las novedades vienen en Markdown sencillo: viñetas, títulos, negritas y enlaces. */
    private void renglon(LinearLayout lista, String l) {
        if (l.isEmpty()) return;
        boolean punto = l.matches("[-*] .*"), grande = l.startsWith("#");
        String limpio = l.replaceFirst("^([-*]|#+) +", "").replaceAll("\\[([^\\]]+)]\\([^)]*\\)", "$1").replace("`", "");
        SpannableStringBuilder t = new SpannableStringBuilder();
        String[] trozos = limpio.split("\\*\\*", -1);
        for (int i = 0; i < trozos.length; i++) {
            int de = t.length();
            t.append(trozos[i]);
            if (i % 2 == 1) t.setSpan(new StyleSpan(Typeface.BOLD), de, t.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        TextView v = letra(t, 15, texto, grande);
        v.setLineSpacing(0, 1.15f);
        LinearLayout f = new LinearLayout(a);
        if (punto) {
            View p = new View(a);
            p.setBackground(forma(marca, 4));
            LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(px(7), px(7));
            q.topMargin = Math.round(7 * a.getResources().getDisplayMetrics().scaledDensity);
            q.setMarginEnd(px(11));
            f.addView(p, q);
        }
        f.addView(v, new LinearLayout.LayoutParams(0, -2, 1));
        lista.addView(f, aire(lista.getChildCount() == 0 ? 0 : 8));
    }

    private TextView boton(String t, int fondo, int color) {
        TextView v = letra(t, 16, color, true);
        v.setGravity(Gravity.CENTER);
        v.setMinHeight(px(50));
        v.setPadding(px(10), px(8), px(10), px(8));
        v.setBackground(new RippleDrawable(ColorStateList.valueOf(Color.argb(46, Color.red(color), Color.green(color), Color.blue(color))), forma(fondo, radio), forma(Color.WHITE, radio)));
        v.setClickable(true);
        v.setFocusable(true);
        v.setAccessibilityDelegate(new View.AccessibilityDelegate() {
            @Override public void onInitializeAccessibilityNodeInfo(View h, android.view.accessibility.AccessibilityNodeInfo i) { super.onInitializeAccessibilityNodeInfo(h, i); i.setClassName("android.widget.Button"); }
        });
        return v;
    }

    private TextView letra(CharSequence t, int sp, int color, boolean fuerte) {
        TextView v = new TextView(a);
        v.setText(t);
        v.setTextSize(sp);
        v.setTextColor(color);
        if (fuerte) v.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return v;
    }

    private LinearLayout columna() { LinearLayout l = new LinearLayout(a); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout.LayoutParams aire(int arriba) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = px(arriba); return p; }
    private GradientDrawable forma(int color, int r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(px(r)); return g; }
    private int px(float n) { return Math.round(n * dp); }

    /** Los del tema los manda la interfaz: tarjeta, texto, texto suave, marca, texto sobre la marca y tinte. */
    private static int[] colores(String s) {
        int[] r = new int[6];
        try {
            String[] p = s.split(" ");
            for (int i = 0; i < 6; i++) r[i] = Color.parseColor(p[i]);
            return r;
        } catch (RuntimeException e) { return new int[]{0xFFFFFFFF, 0xFF14233B, 0xFF56657D, 0xFF0B3A78, 0xFFFFFFFF, 0xFFDBE6F5}; }
    }
}
