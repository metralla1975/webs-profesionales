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

SERIF = "/usr/share/fonts/truetype/freefont/FreeSerifBoldItalic.ttf"

# (desde, hasta, [líneas]); *palabra* = palabra destacada (cursiva serif con degradado naranja y resplandor)
TEXTOS = [
    (3, 51, ["¿Tu web sigue", "siendo *así?*"]),
    (114, 150, ["Hay webs que", "*se miran…*"]),
    (152, 190, ["…y webs que se", "*recuerdan.*"]),
    (236, 298, ["Tu producto,", "fuera de la", "*pantalla.*"]),
    (318, 390, ["Diseño a medida", "en *móvil* y *PC*"]),
    (448, 520, ["Tu web,", "a otro *nivel.*"]),
]
# destellos: fotograma -> (opacidad, color)
FLASH = {54: (0.9, (255, 255, 255)), 55: (0.55, (255, 255, 255)), 56: (0.25, (255, 255, 255)), 57: (0.1, (255, 255, 255)),
         408: (0.15, (255, 240, 230)), 409: (0.4, (255, 240, 230)), 410: (0.75, (255, 245, 240)), 411: (1.0, (255, 255, 255)),
         412: (0.85, (255, 120, 90)), 413: (0.55, (255, 67, 33)), 414: (0.3, (255, 67, 33)), 415: (0.12, (255, 67, 33)),
         436: (0.35, (255, 200, 180)), 437: (0.2, (255, 160, 130)), 438: (0.08, (255, 120, 90))}

_font_cache = {}
_palabras = {}


def font(path, sz):
    if (path, sz) not in _font_cache:
        _font_cache[(path, sz)] = ImageFont.truetype(path, sz)
    return _font_cache[(path, sz)]


def palabra(txt, acento):
    """Imagen RGBA de una palabra con relieve 3D, contorno, sombra y (si es acento) degradado y resplandor."""
    if (txt, acento) in _palabras:
        return _palabras[(txt, acento)]
    f = font(SERIF, 150) if acento else font(BLACK, 112)
    l, t, r, b = f.getbbox(txt)
    pad, ext = 60, 14
    w, h = r - l + pad * 2 + ext, b - t + pad * 2 + ext
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((pad - l, pad - t), txt, font=f, fill=255, stroke_width=3, stroke_fill=255)
    cara = Image.new("L", (w, h), 0)
    ImageDraw.Draw(cara).text((pad - l, pad - t), txt, font=f, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    # sombra difusa (para leerse sobre fondos claros)
    sh = mask.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * 0.8))
    capa = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    capa.putalpha(sh)
    out = Image.alpha_composite(out, ImageChops_offset(capa, ext // 2, ext))
    if acento:  # resplandor naranja
        gl = mask.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * 0.9))
        capa = Image.new("RGBA", (w, h), (255, 67, 33, 255))
        capa.putalpha(gl)
        out = Image.alpha_composite(out, capa)
    # relieve: capas desplazadas en diagonal, de oscuro a bermellón
    for k in range(ext, 0, -1):
        c = 0.35 + 0.65 * (1 - k / ext)
        col = (int(150 * c), int(30 * c), int(14 * c), 255) if acento else (int(255 * c * 0.9), int(67 * c * 0.9), int(33 * c * 0.9), 255)
        capa = Image.new("RGBA", (w, h), col)
        capa.putalpha(mask)
        out = Image.alpha_composite(out, ImageChops_offset(capa, int(k * 0.55), k))
    # contorno oscuro + cara
    capa = Image.new("RGBA", (w, h), (15, 15, 19, 255))
    capa.putalpha(mask)
    out = Image.alpha_composite(out, capa)
    if acento:
        grad = Image.linear_gradient("L").resize((w, h))
        top, bot = np.array([255, 196, 150], np.float32), np.array([255, 67, 33], np.float32)
        g = np.asarray(grad).astype(np.float32)[..., None] / 255
        rgb = (top * (1 - g) + bot * g).astype(np.uint8)
        capa = Image.fromarray(np.dstack([rgb, np.asarray(cara)]), "RGBA")
    else:
        grad = Image.linear_gradient("L").resize((w, h))
        g = np.asarray(grad).astype(np.float32)[..., None] / 255
        rgb = (np.array([255, 255, 255], np.float32) * (1 - g) + np.array([226, 222, 214], np.float32) * g).astype(np.uint8)
        capa = Image.fromarray(np.dstack([rgb, np.asarray(cara)]), "RGBA")
    out = Image.alpha_composite(out, capa)
    _palabras[(txt, acento)] = (out, pad - t + f.getmetrics()[0], f.getlength(txt), f.getlength(" "), b - t)
    return _palabras[(txt, acento)]


def ImageChops_offset(im, dx, dy):
    o = Image.new("RGBA", im.size, (0, 0, 0, 0))
    o.paste(im, (dx, dy))
    return o


def back_out(t):
    t = max(0.0, min(1.0, t))
    c = 2.2
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2


def capa_textos(i):
    for s, e, lineas in TEXTOS:
        if s <= i <= e:
            break
    else:
        return None
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # maquetación: palabras por línea, centradas
    filas, n = [], 0
    for ln in lineas:
        fila = []
        for k, trozo in enumerate(ln.split("*")):
            for wd in trozo.split():
                fila.append((wd, k % 2 == 1, n))
                n += 1
        filas.append(fila)
    y = 300
    salida = max(0.0, 1 - (e - i) / 6.0)  # 0 -> 1 en los últimos 6 fotogramas
    for fila in filas:
        info = [palabra(wd, ac) for wd, ac, _ in fila]
        anchos = [inf[2] for inf in info]
        esp = 26
        total = sum(anchos) + esp * (len(fila) - 1)
        alto = max(inf[4] for inf in info)
        x = W / 2 - total / 2
        base_y = y + alto
        for (wd, ac, idx), inf, an in zip(fila, info, anchos):
            img, base_img, _, _, hh = inf
            t = (i - s - idx * 3) / 8.0
            if t <= 0:
                x += an + esp
                continue
            sc = max(0.05, back_out(t))
            a = min(1.0, t * 2.5) * (1 - salida)
            rot = (1 - min(1.0, t)) * (-14 if idx % 2 else 12) - 3
            im = img
            if sc != 1 or rot:
                im = img.resize((max(1, int(img.width * sc)), max(1, int(img.height * sc))), Image.BICUBIC)
                im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
            if a < 1:
                al = im.split()[3].point(lambda v: int(v * a))
                im.putalpha(al)
            cx = x + an / 2
            cy = base_y + (img.height / 2 - base_img) * sc - salida * 70 + (1 - min(1.0, t)) * 50
            if ac:
                cy += 6 * np.sin((i - s) * 0.25 + idx)  # el acento flota un poco
            capa.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))
            x += an + esp
        y += alto + 34
    return capa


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
