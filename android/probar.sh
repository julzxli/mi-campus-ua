# Prueba en un Android virtual: instala, abre y toma capturas. No inicia sesión.
set -e; mkdir -p pantallas
adb install apk/*.apk
adb logcat -c; adb shell am start -W -n co.micampus.ua/.MainActivity
sleep 25; adb exec-out screencap -p > pantallas/login.png
# Botón "Web de la universidad": debe abrirse dentro de la app
adb shell input swipe 160 560 160 200; sleep 2
adb shell uiautomator dump /sdcard/v.xml >/dev/null; adb pull /sdcard/v.xml pantallas/ >/dev/null
P=$(python3 -c "import re;m=re.search(r'Web de la universidad[^>]*bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]',open('pantallas/v.xml',encoding='utf-8').read());a=list(map(int,m.groups()));print((a[0]+a[2])//2,(a[1]+a[3])//2)")
adb shell input tap $P; sleep 20; adb exec-out screencap -p > pantallas/web.png
adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|ResumedActivity' | tee pantallas/actividad.txt; grep -q micampus pantallas/actividad.txt
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
adb logcat -d | grep -E 'FATAL|AndroidRuntime|chromium.*CONSOLE|Mi Campus' | cut -c1-300 > pantallas/registro.txt || true
adb shell pidof co.micampus.ua
! grep -q FATAL pantallas/registro.txt
