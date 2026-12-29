# La sesión sigue al cerrar la app, en un Android virtual con el portal de mentira (pruebas/portal.mjs). Uso: probar-sesion.sh <apk debug>
set -eE; P=co.micampus.ua; W=localhost:8899; mkdir -p pantallas; exec > >(tee pantallas/sesion.txt) 2>&1
trap 'echo "::error title=sesion, línea $LINENO::$BASH_COMMAND | red: $(curl -s $W/conexiones | tail -c 600) | $(adb logcat -d | grep -iE 'chromium|cr_|cert' | tail -5 | cut -c1-200 | tr "\n" " ") | $(tail -4 pantallas/sesion.txt | tr "\n" " ")"' ERR
node pruebas/portal.mjs 8899 pantallas/autoridad.pem & SRV=$!
fin() { adb uninstall $P || true; adb shell settings put global http_proxy :0 || true; kill $SRV || true; }; trap fin EXIT
for i in $(seq 20); do curl -s $W/registro >/dev/null && break; sleep 1; done
adb root; sleep 3; adb wait-for-device
H=$(openssl x509 -subject_hash_old -noout -in pantallas/autoridad.pem); D=/data/misc/user/0/cacerts-added
adb shell mkdir -p $D; adb push pantallas/autoridad.pem $D/$H.0; adb shell "chown -R system:system $D; chmod 755 $D; chmod 644 $D/$H.0; restorecon -R $D"
adb shell settings put global http_proxy 10.0.2.2:8899
adb uninstall $P || true; adb install "$1"
abrir() { curl -s "$W/solo?$1" >/dev/null; adb shell am start -W -n $P/.MainActivity >/dev/null; sleep "$2"; R=$(curl -s $W/registro); adb exec-out screencap -p > "pantallas/sesion-$3.png"; echo "::notice title=sesion $3::$(echo $R)"; }
dentro() { echo "$R" | grep -q 'index.jsp dentro' && ! echo "$R" | grep -q logueo; }
abrir 1 25 entrar; echo "$R" | grep -q 'index.jsp dentro'
adb shell am force-stop $P; abrir 0 15 forzada; dentro            # cerrada a la fuerza
adb shell input keyevent HOME; sleep 2; adb shell am kill $P; sleep 1; [ -z "$(adb shell pidof $P)" ]  # la mata el sistema
curl -s "$W/solo?0" >/dev/null; adb shell cmd jobscheduler run -f $P 1; sleep 8; R=$(curl -s $W/registro); echo "::notice title=sesion latido::$R"; [ "$R" = "GET hms_alert.jsp dentro" ]
adb shell am force-stop $P; abrir 0 15 sistema; dentro
adb shell am force-stop $P; curl -s $W/caducar >/dev/null; abrir 0 20 vencida; echo "$R" | tail -1 | grep -q 'logueo.jsp fuera'  # el portal la cerró: vuelve a pedir entrar
echo "::notice title=sesion::todo bien"
