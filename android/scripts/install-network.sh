#!/bin/sh
# Install Remont Service Home on a TV box over the local network.
# Usage: ./install-network.sh 192.168.0.10 path/to/remont-service-home.apk
set -eu
IP="${1:?IP of the box}"
APK="${2:?path to apk}"
adb connect "$IP:5555"
adb -s "$IP:5555" install -r "$APK"
echo "If Android asks for a home screen, choose Remont Service Home and Always."
