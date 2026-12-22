#!/bin/sh
# 배포 전 버전 올리기: index.html의 APP_VERSION, fb.js 캐시 번호, version.json을 함께 바꿈
V=$(date +%s)
sed -i -E "s/const APP_VERSION='[0-9]+'/const APP_VERSION='$V'/; s/fb\.js\?v=[0-9]+/fb.js?v=$V/" index.html
echo "{\"v\": \"$V\"}" > version.json
