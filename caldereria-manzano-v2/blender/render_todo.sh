#!/usr/bin/env bash
# Renderiza todas las secuencias y las convierte a WebP para la web.
# Uso: PY=/ruta/a/python-con-bpy ./render_todo.sh
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
OUT=out
WEB=../frames
mkdir -p $OUT $WEB/montaje $WEB/giro $WEB/bodega ../assets
$PY modelo.py --modelo plano  --out $OUT/modelos/plano.png  --w 900 --h 1125 --samples 64
$PY modelo.py --modelo conico --out $OUT/modelos/conico.png --w 900 --h 1125 --samples 64
$PY montaje.py --out $OUT/montaje/m --frames 96 --samples 20
$PY giro.py    --out $OUT/giro/g    --frames 60 --samples 20
$PY bodega.py  --out $OUT/bodega/b  --frames 80 --samples 20
for s in montaje giro bodega; do
  for f in $OUT/$s/*.png; do
    n=$(basename "$f" .png)
    ffmpeg -loglevel error -y -i "$f" -c:v libwebp -quality 78 "$WEB/$s/${n: -3}.webp"
  done
done
cp $OUT/giro/puntos.json $WEB/giro/puntos.json
for mdl in plano conico; do
  ffmpeg -loglevel error -y -i $OUT/modelos/$mdl.png -c:v libwebp -quality 82 ../assets/modelo-$mdl.webp
done
echo "TODO OK"
