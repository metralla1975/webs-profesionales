#!/usr/bin/env bash
# Renderiza todas las escenas en orden y convierte los fotogramas a WebP para la web.
# Uso (desde concesionario/):  BL=../bl/bin/python bash blender/render_todo.sh
set -euo pipefail
BL=${BL:-../bl/bin/python}
$BL blender/hero.py     --out blender/render/hero     --w 1280 --h 720 --samples 24 --frames 160
$BL blender/revision.py --out blender/render/revision --w 1280 --h 720 --samples 24 --frames 160
$BL blender/estudio.py  --out blender/render/estudio  --w 1440 --h 960 --samples 20 --frames 24 --w360 1000
bash blender/convertir.sh
