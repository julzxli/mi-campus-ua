package co.micampus.ua;

import java.time.LocalDate;
import java.time.ZoneId;

/** Cuándo toca el próximo aviso de una clase. Sin nada de Android, para poder probarlo aparte. */
final class Agenda {
    static final long NUNCA = Long.MAX_VALUE;

    private Agenda() { }

    /**
     * Primer aviso estrictamente después de {@code ahora}.
     * dia: 1 = lunes … 7 = domingo; minuto: inicio de la clase contado desde la medianoche; desde y hasta: AAAA-MM-DD o vacío.
     */
    static long proximo(long ahora, int dia, int minuto, int antes, String desde, String hasta, ZoneId zona) {
        if (dia < 1 || dia > 7 || minuto < 0 || minuto >= 1440) return NUNCA;
        LocalDate d = java.time.Instant.ofEpochMilli(ahora).atZone(zona).toLocalDate();
        if (!desde.isEmpty() && LocalDate.parse(desde).isAfter(d)) d = LocalDate.parse(desde);
        LocalDate fin = hasta.isEmpty() ? LocalDate.MAX : LocalDate.parse(hasta);
        d = d.plusDays((dia - d.getDayOfWeek().getValue() + 7) % 7);
        for (int i = 0; i < 2 && !d.isAfter(fin); i++, d = d.plusDays(7)) {
            long t = d.atTime(minuto / 60, minuto % 60).minusMinutes(antes).atZone(zona).toInstant().toEpochMilli();
            if (t > ahora) return t;
        }
        return NUNCA;
    }
}
