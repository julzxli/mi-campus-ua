package co.micampus.ua;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.MotionEvent;
import android.view.View;

/** Pantalla de carga: el libro se abre, entran las franjas y queda la firma mientras responde el portal. */
final class Carga extends View {
    static final int AZUL = 0xFF0B3A78, NARANJA = 0xFFE8730C;
    private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path forma = new Path();
    private final RectF r = new RectF();
    private final Typeface negrita = Typeface.create("sans-serif", Typeface.BOLD), media = Typeface.create("sans-serif-medium", Typeface.NORMAL);
    private final boolean quieta = !ValueAnimator.areAnimatorsEnabled();
    private long inicio;

    Carga(Context c) { super(c); setContentDescription("Cargando Mi Campus UA. Diseño e ingeniería: equipo de Cestia"); }

    /** Avance 0..1 de un tramo que empieza en `desde` y dura `dura` segundos, con frenado suave. */
    private float tramo(float t, float desde, float dura) {
        if (quieta) return 1;
        float x = Math.max(0, Math.min(1, (t - desde) / dura));
        return 1 - (float) Math.pow(1 - x, 4);
    }

    @Override protected void onDraw(Canvas c) {
        if (inicio == 0) inicio = SystemClock.uptimeMillis();
        float t = (SystemClock.uptimeMillis() - inicio) / 1000f, w = getWidth(), h = getHeight();
        float u = Math.min(w / 360f, h / 560f), cx = w / 2, cy = h * .42f;
        c.drawColor(AZUL);

        // Franjas de la esquina superior
        franja(c, w + (1 - tramo(t, .05f, .8f)) * 260 * u, 0, 150 * u, 0x24FFFFFF, 26 * u, u);
        franja(c, w + (1 - tramo(t, .15f, .8f)) * 260 * u, 0, 108 * u, NARANJA, 400 * u, u);

        // Libro: cada página gira desde el lomo
        float abre = tramo(t, .2f, .9f), sube = (1 - tramo(t, .1f, .7f)) * 26 * u;
        p.setStyle(Paint.Style.FILL);
        for (int lado = -1; lado <= 1; lado += 2) {
            c.save();
            c.translate(cx, cy - 44 * u + sube);
            c.scale(lado * (.06f + .94f * abre), 1);
            p.setColor(0xFFFFFFFF);
            forma.rewind();
            forma.moveTo(3 * u, -30 * u); forma.cubicTo(18 * u, -42 * u, 38 * u, -44 * u, 60 * u, -40 * u);
            forma.lineTo(60 * u, 38 * u); forma.cubicTo(38 * u, 34 * u, 18 * u, 36 * u, 3 * u, 48 * u); forma.close();
            c.drawPath(forma, p);
            // Renglones que se escriben solos
            p.setColor(lado < 0 ? 0xFFBFD0E8 : 0xFFF6C79C);
            for (int i = 0; i < 3; i++) {
                float a = tramo(t, .75f + i * .12f + (lado > 0 ? .18f : 0), .5f);
                r.set(14 * u, (-20 + i * 17) * u, (14 + (i == 2 ? 20 : 34) * a) * u, (-15 + i * 17) * u);
                if (a > .02f) c.drawRoundRect(r, 2.5f * u, 2.5f * u, p);
            }
            c.restore();
        }

        p.setTextAlign(Paint.Align.CENTER);
        texto(c, "Mi Campus UA", cx, cy + 62 * u, 31 * u, negrita, 0xFFFFFF, 0, tramo(t, .5f, .7f), u);

        // Barra de espera
        float b = tramo(t, .8f, .5f), y = cy + 96 * u, an = 60 * u;
        p.setColor(0xFFFFFF | ((int) (60 * b) << 24));
        r.set(cx - an, y, cx + an, y + 4 * u); c.drawRoundRect(r, 2 * u, 2 * u, p);
        float vuelta = quieta ? .5f : (t % 1.3f) / 1.3f, x = cx - an * 1.6f + vuelta * an * 3.2f;
        p.setColor(NARANJA & 0xFFFFFF | ((int) (255 * b) << 24));
        c.save(); c.clipRect(r);
        r.set(x - an * .4f, y, x + an * .4f, y + 4 * u); c.drawRoundRect(r, 2 * u, 2 * u, p);
        c.restore();

        // Firma
        float s = h - 34 * u;
        texto(c, "DISEÑO E INGENIERÍA", cx, s - 25 * u, 11.5f * u, media, 0xBFD0E8, .16f, tramo(t, .95f, .6f), u);
        texto(c, "Equipo de Cestia", cx, s, 19 * u, negrita, 0xFFFFFF, 0, tramo(t, 1.08f, .6f), u);
        if (!quieta) postInvalidateOnAnimation();
    }

    private void franja(Canvas c, float x, float y, float ancho, int color, float grosor, float u) {
        p.setColor(color);
        forma.rewind();
        forma.moveTo(x - ancho, y); forma.lineTo(x - ancho + grosor, y);
        forma.lineTo(x - ancho + grosor + 110 * u, y + 220 * u); forma.lineTo(x - ancho + 110 * u, y + 220 * u); forma.close();
        c.drawPath(forma, p);
    }

    private void texto(Canvas c, String s, float x, float y, float tam, Typeface f, int rgb, float aire, float a, float u) {
        p.setTypeface(f); p.setTextSize(tam); p.setLetterSpacing(aire); p.setColor(rgb | ((int) (255 * a) << 24));
        c.drawText(s, x, y + (1 - a) * 14 * u, p);
    }

    /** Se va con un fundido, después de haberse visto al menos dos segundos. */
    void salir(Runnable fin) {
        long falta = inicio == 0 ? 2000 : Math.max(0, 2000 - (SystemClock.uptimeMillis() - inicio));
        animate().setStartDelay(falta).setDuration(320).alpha(0).scaleX(1.05f).scaleY(1.05f).withEndAction(fin).start();
    }

    @Override public boolean onTouchEvent(MotionEvent e) { return true; }
}
