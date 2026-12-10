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
    # alpha_quality 70 deja 16 niveles de transparencia: el borde se ve igual (PSNR medio 42,6 dB frente a 43,5 dB con 90) y el fotograma pesa un tercio.
    # Con 90 la transparencia usa unos 176 niveles y ocupa casi todo el archivo.
    Image.open(f).convert("RGBA").save(destino / f"{nombre}-{n}.webp", "WEBP", quality=76, method=6, alpha_quality=70)
    total += 1
print(f"{total} fotogramas en {destino}/")
PY
