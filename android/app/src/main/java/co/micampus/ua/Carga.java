package co.micampus.ua;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;

/** Pantalla de carga: un filo naranja descubre el logo de la universidad y después entra el nombre de la app. */
final class Carga extends View {
    static final int AZUL = 0xFF143163, NARANJA = 0xFFD85819;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Path forma = new Path();
    private final RectF r = new RectF();
    private final Typeface negrita = Typeface.create("sans-serif", Typeface.BOLD), normal = Typeface.create("sans-serif", Typeface.NORMAL);
    private final boolean quieta = !ValueAnimator.areAnimatorsEnabled();
    private final Bitmap logo;
    private long inicio;

    Carga(Context c) {
        super(c);
        logo = BitmapFactory.decodeResource(c.getResources(), R.drawable.logo_ua);
        setContentDescription("Cargando Mi Campus UA, app estudiantil no oficial");
    }

    /** Avance 0..1 de un tramo que empieza en `desde` y dura `dura` segundos, con frenado suave. */
    private float tramo(float t, float desde, float dura) {
        if (quieta) return 1;
        return 1 - (float) Math.pow(1 - entre(t, desde, dura), 4);
    }

    private static float entre(float t, float desde, float dura) { return Math.max(0, Math.min(1, (t - desde) / dura)); }

    @Override protected void onDraw(Canvas c) {
        if (inicio == 0) inicio = SystemClock.uptimeMillis();
        float t = (SystemClock.uptimeMillis() - inicio) / 1000f, w = getWidth(), h = getHeight();
        float u = Math.min(w / 360f, h / 560f), cx = w / 2, cy = h * .44f;
        c.drawColor(AZUL);

        // El logo nunca se deforma ni se separa: solo se va descubriendo en diagonal
        float lw = 206 * u, lh = lw * logo.getHeight() / logo.getWidth(), k = quieta ? 1 : entre(t, .1f, 1);
        float a = k < .5f ? 4 * k * k * k : 1 - (float) Math.pow(2 - 2 * k, 3) / 2, x0 = cx - lw / 2 - lh, x1 = x0 + (lw + lh * 2.4f) * a;
        p.setStyle(Paint.Style.FILL);
        p.setColor(0xFFFFFFFF);
        r.set(cx - lw / 2, cy - lh / 2, cx + lw / 2, cy + lh / 2);
        c.save();
        if (k < 1) { cinta(x0 - lh * 1.5f, x1, cy, lh); c.clipPath(forma); }
        c.drawBitmap(logo, null, r, p);
        c.restore();
        float filo = quieta ? 0 : (1 - entre(t, .8f, .25f)) * entre(t, 0, .15f);
        if (filo > 0) { p.setColor(alfa(NARANJA, filo)); cinta(x1, x1 + 5 * u, cy, lh); c.drawPath(forma, p); }

        p.setTextAlign(Paint.Align.CENTER);
        float y = h * .8f;
        texto(c, "Mi Campus UA", cx, y, 24 * u, negrita, 1, tramo(t, .95f, .6f), u);
        texto(c, "App estudiantil, no oficial", cx, y + 24 * u, 13 * u, normal, .82f, tramo(t, 1.05f, .6f), u);

        // Barra de espera
        float b = tramo(t, 1.15f, .5f), an = 52 * u;
        y += 50 * u;
        p.setColor(alfa(0xFFFFFFFF, .24f * b));
        r.set(cx - an, y, cx + an, y + 4 * u); c.drawRoundRect(r, 2 * u, 2 * u, p);
        float vuelta = quieta ? .5f : (t % 1.3f) / 1.3f, x = cx - an * 1.6f + vuelta * an * 3.2f;
        p.setColor(alfa(NARANJA, b));
        c.save(); c.clipRect(r);
        r.set(x - an * .4f, y, x + an * .4f, y + 4 * u); c.drawRoundRect(r, 2 * u, 2 * u, p);
        c.restore();
        if (!quieta) postInvalidateOnAnimation();
    }

    /** Banda inclinada entre dos posiciones, más alta que el logo. */
    private void cinta(float de, float a, float cy, float lh) {
        forma.rewind();
        forma.moveTo(de + lh * .5f, cy - lh); forma.lineTo(a + lh * .5f, cy - lh);
        forma.lineTo(a - lh * .5f, cy + lh); forma.lineTo(de - lh * .5f, cy + lh); forma.close();
    }

    private static int alfa(int color, float a) { return color & 0xFFFFFF | (int) (255 * a) << 24; }

    private void texto(Canvas c, String s, float x, float y, float tam, Typeface f, float fuerza, float a, float u) {
        p.setTypeface(f); p.setTextSize(tam); p.setColor(alfa(0xFFFFFFFF, fuerza * a));
        c.drawText(s, x, y + (1 - a) * 12 * u, p);
    }

    /** Cuánto falta para haberse visto `minimo` milisegundos. */
    long falta(long minimo) { return inicio == 0 ? minimo : Math.max(0, minimo - (SystemClock.uptimeMillis() - inicio)); }

    /** Se va con un fundido, después de haberse visto al menos ese tiempo. */
    void salir(long minimo, Runnable fin) {
        animate().setStartDelay(falta(minimo)).setDuration(320).alpha(0).scaleX(1.05f).scaleY(1.05f).withEndAction(fin).start();
    }

    @Override public boolean onTouchEvent(MotionEvent e) { return true; }
}
