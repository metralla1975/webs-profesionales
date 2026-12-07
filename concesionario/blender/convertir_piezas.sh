#!/usr/bin/env bash
# PNG con transparencia (blender/render/piezas, fuera de git) → WebP con transparencia en img/revision/.
# motor_01.png … motor_14.png  →  img/revision/motor-01.webp … motor-14.webp
set -euo pipefail
python3 - <<'PY'
from pathlib import Path
from PIL import Image

origen, destino = Path("blender/render/piezas"), Path("img/revision")
destino.mkdir(parents=True, exist_ok=True)
total = 0
for f in sorted(origen.glob("*_[0-9][0-9].png")):
    nombre, n = f.stem.rsplit("_", 1)
    Image.open(f).convert("RGBA").save(destino / f"{nombre}-{n}.webp", "WEBP", quality=80, method=6, alpha_quality=90)
    total += 1
print(f"{total} fotogramas en {destino}/")
PY
