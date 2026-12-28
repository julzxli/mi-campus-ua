# Prueba en un Android virtual: instala, abre y toma capturas. No inicia sesión.
set -e; mkdir -p pantallas
adb install apk/*.apk
adb logcat -c; adb shell am start -W -n co.micampus.ua/.MainActivity
sleep 25; adb exec-out screencap -p > pantallas/login.png
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
adb logcat -d | grep -E 'FATAL|AndroidRuntime|chromium.*CONSOLE|Mi Campus' | cut -c1-300 > pantallas/registro.txt || true
adb shell pidof co.micampus.ua
! grep -q FATAL pantallas/registro.txt
