# Prueba en un Android virtual. No inicia sesión.
set -e; mkdir -p pantallas; P=co.micampus.ua
fin() { adb logcat -d | grep -E 'FATAL|AndroidRuntime|CONSOLE|MiCampus|am_kill|Force stopping|Process co.micampus|lowmemorykiller.*micampus' | cut -c1-300 > pantallas/registro.txt || true; [ -z "$SRV" ] || kill "$SRV" || true; }
trap fin EXIT
foto() { adb exec-out screencap -p > "pantallas/$1.png"; }
abrir() { adb shell am force-stop $P; adb shell am start -W -n $P/.MainActivity >/dev/null; }
# toca "texto": espera a que aparezca un botón con ese texto y lo pulsa
toca() { for i in $(seq 15); do
    adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 || true; adb pull /sdcard/v.xml pantallas/v.xml >/dev/null 2>&1 || true
    XY=$(python3 - "$1" <<'PY'
import re,sys
s=open('pantallas/v.xml',encoding='utf-8').read()
for n in re.findall(r'<node [^>]*>',s):
    if re.search(r'(text|content-desc)="(%s)"'%sys.argv[1],n,re.I):
        a=list(map(int,re.search(r'bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"',n).groups()));print((a[0]+a[2])//2,(a[1]+a[3])//2);break
PY
); [ -n "$XY" ] && adb shell input tap $XY && return 0; sleep 2; done; echo "no apareció: $1"; foto "falta"; return 1; }

echo "== Actualización de principio a fin: de 0.0.1 a la nueva"
APK=$(ls apk/*.apk); V=$(basename "$APK" .apk | sed 's/mi-campus-ua-//'); cp "$APK" prueba/nueva.apk
H=$(sha256sum "$APK" | cut -d' ' -f1)
echo "{\"tag_name\":\"v$V\",\"body\":\"Prueba\",\"assets\":[{\"name\":\"nueva.apk\",\"digest\":\"sha256:$H\",\"browser_download_url\":\"http://10.0.2.2:8000/nueva.apk\"}]}" > prueba/latest.json
python3 -m http.server 8000 -d prueba >/dev/null 2>&1 & SRV=$!
adb install prueba/vieja.apk; adb shell appops set $P REQUEST_INSTALL_PACKAGES allow; adb logcat -c
abrir; sleep 16; toca "actualizar"; sleep 3; foto actualizar; toca "update|install|actualizar"
for i in $(seq 20); do N=$(adb shell dumpsys package $P | grep -m1 versionName | tr -d '\r '); [ "$N" = "versionName=$V" ] && break; sleep 2; done
echo "instalada: $N"; [ "$N" = "versionName=$V" ]

echo "== Pantalla de carga y login"
adb shell am force-stop $P; sleep 1; adb shell screenrecord --time-limit 9 /sdcard/carga.mp4 & REC=$!; sleep 1; adb shell am start -n $P/.MainActivity >/dev/null; wait $REC || true; adb pull /sdcard/carga.mp4 pantallas/ >/dev/null; sleep 6; foto login
for c in "120 1.0" "200 1.3" "160 2.0"; do set -- $c
  adb shell wm density $1; adb shell settings put system font_scale $2; sleep 3; abrir; sleep 14; foto "dpi$1-letra$2"
done
adb shell wm density reset; adb shell settings put system font_scale 1.0; sleep 3; abrir; sleep 14; foto antes; echo "proceso: $(adb shell pidof $P)"

echo "== Web de la universidad dentro de la app"
adb shell input swipe 160 420 160 180 400; sleep 2; foto despues; echo "proceso: $(adb shell pidof $P)"; toca "web de la universidad"; sleep 18; foto web
adb shell dumpsys activity activities | grep -m1 ResumedActivity | tee pantallas/actividad.txt; grep -q micampus pantallas/actividad.txt
fin; SRV=
! grep -q FATAL pantallas/registro.txt
