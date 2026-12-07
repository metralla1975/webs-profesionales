#!/usr/bin/env bash
# Convierte un vídeo (p. ej. generado con IA) en la secuencia de fotogramas que usa la web.
#
#   bash herramientas/video_a_fotogramas.sh video.mp4 frames/hero            # escenas del scroll (160 fotogramas)
#   bash herramientas/video_a_fotogramas.sh giro.mp4 img/coches/<id>/360 24  # giro 360° de un coche (24 fotos)
#
# Reparte N fotogramas uniformemente a lo largo de todo el vídeo, los recorta a 16:9 (o 3:2 para el 360)
# y los guarda como 001.webp… (o 01.webp… para el 360).
set -euo pipefail
VIDEO=$1; DEST=$2; N=${3:-160}
mkdir -p "$DEST"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$VIDEO")
FPS=$(python3 -c "print($N/$DUR)")
if [ "$N" -le 48 ]; then  # giro 360: 1000×667, nombres 01.webp
  VF="fps=$FPS,scale=1000:667:force_original_aspect_ratio=increase,crop=1000:667"; PAT="$DEST/%02d.webp"; Q=74
else                      # escena: 1280×720, nombres 001.webp
  VF="fps=$FPS,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720"; PAT="$DEST/%03d.webp"; Q=72
fi
ffmpeg -loglevel error -y -i "$VIDEO" -vf "$VF" -frames:v "$N" -c:v libwebp -quality $Q -start_number 1 "$PAT"
echo "$(ls "$DEST" | grep -c webp) fotogramas en $DEST"
