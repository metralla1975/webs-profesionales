"""Postproducción: escala a 1080x1920, brillo (bloom), destellos, aberración en el golpe,
viñeta, grano y los textos del vídeo. Lee out/frames/fNNNN.png y escribe out/post/NNNN.png.
Uso: python3 post.py [--solo 30,120]"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
IN = os.path.join(HERE, "out", "frames")
OUT = os.path.join(HERE, "out", "post")
W, H = 1080, 1920
NARANJA = (255, 67, 33)
BLACK = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"

# (desde, hasta, [líneas]); *palabra* va en naranja; una línea que empieza por "@N" aparece en el fotograma N
TEXTOS = [
    (3, 50, ["¿Tu web sigue", "siendo *así?*"]),
    (116, 188, ["Hay webs que se miran…", "@148y webs que se *recuerdan.*"]),
    (238, 298, ["Productos en *3D*", "que salen de tu web"]),
    (320, 390, ["Diseño a medida", "en *móvil* y *ordenador*"]),
    (450, 520, ["Tu web,", "a otro *nivel.*"]),
]
# destellos: fotograma -> (opacidad, color)
FLASH = {54: (0.9, (255, 255, 255)), 55: (0.55, (255, 255, 255)), 56: (0.25, (255, 255, 255)), 57: (0.1, (255, 255, 255)),
         408: (0.15, (255, 240, 230)), 409: (0.4, (255, 240, 230)), 410: (0.75, (255, 245, 240)), 411: (1.0, (255, 255, 255)),
         412: (0.85, (255, 120, 90)), 413: (0.55, (255, 67, 33)), 414: (0.3, (255, 67, 33)), 415: (0.12, (255, 67, 33)),
         436: (0.35, (255, 200, 180)), 437: (0.2, (255, 160, 130)), 438: (0.08, (255, 120, 90))}

_font_cache = {}


def font(sz):
    if sz not in _font_cache:
        _font_cache[sz] = ImageFont.truetype(BLACK, sz)
    return _font_cache[sz]


def linea(draw, y, txt, sz, alpha, cx=W // 2):
    """Dibuja una línea centrada con palabras naranjas entre asteriscos."""
    f = font(sz)
    partes = []
    for i, trozo in enumerate(txt.split("*")):
        if trozo:
            partes.append((trozo, i % 2 == 1))
    total = sum(draw.textlength(t, font=f) for t, _ in partes)
    x = cx - total / 2
    draw.rounded_rectangle([x - 30, y - sz * 0.86, x + total + 30, y + sz * 0.3], 28,
                           fill=(15, 15, 19, int(alpha * 0.86)))
    for t, nar in partes:
        col = (*NARANJA, alpha) if nar else (255, 255, 255, alpha)
        draw.text((x, y), t, font=f, fill=col, anchor="ls")
        x += draw.textlength(t, font=f)


def capa_textos(i):
    for s, e, lineas in TEXTOS:
        if s <= i <= e:
            break
    else:
        return None
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(capa)
    sz = 96
    y0 = 380
    for k, ln in enumerate(lineas):
        ini = s
        if ln.startswith("@"):
            n = 1
            while ln[n].isdigit():
                n += 1
            ini, ln = int(ln[1:n]), ln[n:]
        if i < ini:
            continue
        t_in = (i - ini) / 6.0
        t_out = (e - i) / 5.0
        a = max(0.0, min(1.0, t_in, t_out))
        dy = int((1 - min(1.0, t_in)) ** 2 * 40)
        linea(dr, y0 + k * 124 + dy, ln, sz, int(255 * a))
    # sombra suave para que se lea sobre cualquier fondo
    sombra = capa.split()[3].filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * 0.75))
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base.putalpha(sombra)
    return Image.alpha_composite(base, capa)


rng = np.random.default_rng(1)
VIG = None


def vineta():
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2)
    return np.clip(1.0 - 0.38 * np.clip(r - 0.55, 0, None) ** 1.6, 0.0, 1.0)[..., None].astype(np.float32)


def procesa(i):
    global VIG
    if VIG is None:
        VIG = vineta()
    src = os.path.join(IN, f"f{i:04d}.png")
    im = Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255.0
    # bloom
    peq = Image.fromarray((np.clip(a - 0.72, 0, 1) / 0.28 * 255).astype(np.uint8)).resize((W // 4, H // 4), Image.BILINEAR)
    b1 = np.asarray(peq.filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.BILINEAR)).astype(np.float32) / 255
    b2 = np.asarray(peq.filter(ImageFilter.GaussianBlur(22)).resize((W, H), Image.BILINEAR)).astype(np.float32) / 255
    a = a + 0.18 * b1 + 0.22 * b2
    # aberración cromática en el golpe
    if 54 <= i <= 63:
        k = int(14 * (1 - (i - 54) / 10))
        a[..., 0] = np.roll(a[..., 0], k, axis=1)
        a[..., 2] = np.roll(a[..., 2], -k, axis=1)
    a = a * VIG
    if i in FLASH:
        op, col = FLASH[i]
        a = a * (1 - op) + np.array(col, np.float32) / 255 * op
    a = a + rng.normal(0, 0.012, (H, W, 1)).astype(np.float32)
    out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    tx = capa_textos(i)
    if tx is not None:
        out = Image.alpha_composite(out.convert("RGBA"), tx).convert("RGB")
    out.save(os.path.join(OUT, f"{i:04d}.png"))
    return i


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "--solo" in sys.argv:
        frames = [int(x) for x in sys.argv[sys.argv.index("--solo") + 1].split(",")]
    else:
        frames = [i for i in range(1, 521) if os.path.exists(os.path.join(IN, f"f{i:04d}.png"))]
    with ProcessPoolExecutor(2) as ex:
        for i in ex.map(procesa, frames):
            pass
    print("OK post", len(frames))
