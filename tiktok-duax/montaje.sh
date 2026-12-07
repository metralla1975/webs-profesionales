#!/usr/bin/env bash
# Hace todo: texturas, foto de la tarta, render de Blender, postproducción, sonido y MP4 final.
# Uso: PY=/ruta/a/python-con-bpy ./montaje.sh        (PY: python con "pip install bpy", Blender 5.3)
#      SOLO_MONTAJE=1 ./montaje.sh                     (solo post + sonido + MP4, si ya están los fotogramas)
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
if [ -z "$SOLO_MONTAJE" ]; then
  python3 blender/descargar_polyhaven.py
  (cd blender && $PY foto_tarta.py --samples 64)
  python3 texturas.py
  (cd blender && $PY escena.py --out ../out/frames/f --w 720 --h 1280 --samples 12)
fi
python3 post.py
python3 sonido.py
ffmpeg -loglevel error -y -framerate 30 -i out/post/%04d.png -i out/sonido.wav \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  -c:a aac -b:a 192k -shortest duax-tiktok.mp4
ffmpeg -loglevel error -y -framerate 30 -i out/post/%04d.png \
  -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  duax-tiktok-sin-sonido.mp4
ffmpeg -loglevel error -y -i out/post/0436.png -vf "select=eq(n\,0)" -q:v 2 portada.jpg 2>/dev/null || true
echo "OK duax-tiktok.mp4"
