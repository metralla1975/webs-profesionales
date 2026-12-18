#!/usr/bin/env bash
# Convierte los PNG de render (blender/render, fuera de git) a WebP para la web.
set -euo pipefail
R=blender/render
for esc in hero revision; do
  if [ -d "$R/$esc" ]; then
    mkdir -p "frames/$esc"
    ffmpeg -loglevel error -y -start_number 1 -i "$R/$esc/%03d.png" -c:v libwebp -quality 72 -start_number 1 "frames/$esc/%03d.webp"
    [ -f "$R/$esc/puntos.json" ] && cp "$R/$esc/puntos.json" "frames/$esc/puntos.json"
    echo "frames/$esc: $(ls frames/$esc/*.webp | wc -l) fotogramas"
  fi
done
if [ -d "$R/estudio" ]; then
  for d in "$R"/estudio/*/; do
    id=$(basename "$d"); dest="img/coches/$id"; mkdir -p "$dest/360"
    for f in "$d"/0*.png; do
      n=$(basename "$f" .png)
      ffmpeg -loglevel error -y -i "$f" -c:v libwebp -quality 80 "$dest/$n.webp"
      ffmpeg -loglevel error -y -i "$f" -vf scale=720:-2 -c:v libwebp -quality 76 "$dest/$n-s.webp"
    done
    [ -d "$d/360" ] && ffmpeg -loglevel error -y -start_number 1 -i "$d/360/%02d.png" -c:v libwebp -quality 74 -start_number 1 "$dest/360/%02d.webp"
    echo "$dest listo"
  done
fi
