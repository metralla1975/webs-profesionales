#!/usr/bin/env python3
"""Recorta los coches del stock (fondo transparente) para el escaparate de la web.

    python3 -m venv /tmp/rb && /tmp/rb/bin/pip install "rembg[cpu]" pillow numpy scipy   # una vez
    /tmp/rb/bin/python herramientas/recortar_coches.py                      # los coches de data/coches.json
    /tmp/rb/bin/python herramientas/recortar_coches.py --solo kia-xceed-2024-4712
    /tmp/rb/bin/python herramientas/recortar_coches.py --origen /ruta/imagenes-ia     # imágenes de IA (<id>.png) en vez de las fotos

Salida: img/escaparate/<id>.webp (coche recortado) y <id>-s.webp (miniatura) + data/escaparate.json.

De cada coche se prueban las fotos 01 y 02 (delantera y trasera) con el modelo BiRefNet (el modelo, ~220 MB, se baja solo la
primera vez desde GitHub). Se queda con la que sale entera, sin tocar los bordes de la foto; si ninguna lo hace, difumina el borde
cortado contra el suelo. También limpia la máscara (se queda con el coche, rellena huecos pequeños), quita el halo de color del
borde y calcula el tono dominante del coche (la web lo usa para teñir el fondo). Las máscaras en bruto se guardan en --cache para
poder ajustar el postproceso sin volver a ejecutar el modelo. Por defecto son los coches reales de las fotos del cliente.

Con --origen se recortan, con el mismo modelo y el mismo postproceso, las imágenes de IA del kit (herramientas/kit_ia.py): un archivo
<id>.png (o .jpg/.webp) por coche. Si el archivo ya trae transparencia se usa tal cual. Esos coches quedan marcados con "origen": "ia" y
la web los enseña con "Imagen ilustrativa"; los coches sin archivo en la carpeta se dejan como estaban.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

R = Path(__file__).resolve().parent.parent
MODELO = "birefnet-general-lite"
PAD = 6          # margen alrededor del coche, en píxeles
CONTACTO = 0.04  # fracción del lado en que la máscara toca el borde de la foto para considerarla cortada
LADO_MAX = 1600  # las imágenes de IA se reducen a este lado mayor antes de recortarlas


class Modelo:
    """Carga BiRefNet la primera vez que hace falta (si todas las máscaras están en caché, no se carga)."""

    def __init__(self):
        self.sesion = None

    def __call__(self):
        if self.sesion is None:
            from rembg import new_session
            self.sesion = new_session(MODELO)
        return self.sesion


def mascara(im, modelo, cache):
    """Máscara 0..1 del coche (el modelo se ejecuta una sola vez por imagen)."""
    if cache.exists():
        return np.asarray(Image.open(cache), np.float32) / 255
    from rembg import remove
    m = remove(im, session=modelo(), only_mask=True)
    m.save(cache)
    return np.asarray(m, np.float32) / 255


def limpiar(m):
    """Se queda con el coche: el trozo mayor y lo que lo rodea (retrovisores, antena), sin marcas de agua ni restos."""
    b = m > 0.5
    lab, n = ndi.label(b)
    if n == 0:
        return None
    tam = ndi.sum(b, lab, range(1, n + 1))
    mayor = 1 + int(np.argmax(tam))
    ys, xs = np.nonzero(lab == mayor)
    h, w = b.shape
    mx, my = int((xs.max() - xs.min()) * 0.06), int((ys.max() - ys.min()) * 0.06)
    caja = (xs.min() - mx, xs.max() + mx, ys.min() - my, ys.max() + my)
    keep = lab == mayor
    for k in range(1, n + 1):
        if k == mayor or tam[k - 1] < 0.012 * tam[mayor - 1]:
            continue
        yk, xk = np.nonzero(lab == k)
        if xk.min() >= caja[0] and xk.max() <= caja[1] and yk.min() >= caja[2] and yk.max() <= caja[3]:
            keep |= lab == k
    # huecos pequeños dentro del coche (cristales, rejillas) se rellenan; los grandes (entre ruedas) se dejan
    huecos = ndi.binary_fill_holes(keep) & ~keep
    hl, hn = ndi.label(huecos)
    for k in range(1, hn + 1):
        if (hl == k).sum() < 0.004 * h * w:
            keep |= hl == k
    return keep


def metricas(keep):
    h, w = keep.shape
    ys, xs = np.nonzero(keep)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    bw, bh = x1 - x0, y1 - y0
    banda = 3
    c = {
        "izq": keep[:, :banda].any(axis=1).sum() / bh if x0 < banda else 0.0,
        "der": keep[:, w - banda:].any(axis=1).sum() / bh if x1 > w - banda else 0.0,
        "arr": keep[:banda, :].any(axis=0).sum() / bw if y0 < banda else 0.0,
        "aba": keep[h - banda:, :].any(axis=0).sum() / bw if y1 > h - banda else 0.0,
    }
    return (x0, y0, x1, y1), c


def rampa(n):
    t = np.linspace(0, 1, n, dtype=np.float32)
    return t * t * (3 - 2 * t)


def componer(rgb, keep, corte):
    """RGBA recortado: borde suave, sin halo de color y con el lado cortado difuminado contra el suelo."""
    interior = ndi.binary_erosion(keep, iterations=3)
    a = ndi.gaussian_filter(ndi.binary_erosion(keep, iterations=1).astype(np.float32), 0.9)
    # el color del borde se toma del interior más cercano (quita el halo del fondo)
    _, (iy, ix) = ndi.distance_transform_edt(~interior, return_indices=True)
    cerca = (~interior) & (ndi.binary_dilation(keep, iterations=2))
    rgb = rgb.copy()
    rgb[cerca] = rgb[iy[cerca], ix[cerca]]
    (x0, y0, x1, y1), _ = metricas(keep)
    x0, y0 = max(0, x0 - PAD), max(0, y0 - PAD)
    x1, y1 = min(keep.shape[1], x1 + PAD), min(keep.shape[0], y1 + PAD)
    a, rgb = a[y0:y1, x0:x1], rgb[y0:y1, x0:x1]
    h, w = a.shape
    for lado in corte:
        n = int(max(24, 0.07 * (w if lado in ("izq", "der") else h)))
        r = rampa(n)
        if lado == "izq":
            a[:, :n] *= r[None, :]
        elif lado == "der":
            a[:, w - n:] *= r[::-1][None, :]
        elif lado == "arr":
            a[:n, :] *= r[:, None]
        else:
            a[h - n:, :] *= r[::-1][:, None]
    out = np.dstack([rgb, a[..., None] * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def tono(img):
    """Tono dominante del coche (None si es blanco, gris, plata o negro).

    Un coche blanco o plata refleja el cielo y sale con algo de azul: por eso no basta con mirar los píxeles saturados, hay que
    exigir además que la saturación mediana de la carrocería sea alta (rojos y azules reales: >= .37; blancos y grises: <= .32).
    """
    a = np.asarray(img)[..., 3] > 230
    hsv = np.asarray(img.convert("RGB").convert("HSV")).astype(np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    cuerpo = a & (v > 60)
    if cuerpo.sum() == 0 or np.median(s[cuerpo]) / 255 < 0.34:
        return None
    vivo = a & (s > 105) & (v > 70)
    if vivo.sum() < 0.12 * a.sum():
        return None
    ang = h[vivo] / 255 * 2 * math.pi
    c, sn = (s[vivo] * np.cos(ang)).sum(), (s[vivo] * np.sin(ang)).sum()
    return {"h": int((math.degrees(math.atan2(sn, c)) % 360)), "s": round(float(s[vivo].mean()) / 255, 2)}


def desde_fotos(cid, nfotos, modelo, cache, forzar):
    """Prueba las fotos 01 y 02 del stock y elige la que sale entera. Devuelve (n.º de foto, imagen, lados cortados, candidatas)."""
    cand = {}
    for n in (1, 2):
        if n > nfotos:
            continue
        im = Image.open(R / f"img/coches/{cid}/{n:02d}.webp").convert("RGB")
        keep = limpiar(mascara(im, modelo, cache / f"{cid}_{n}.png"))
        if keep is None:
            continue
        caja, c = metricas(keep)
        corte = [k for k, v in c.items() if v > CONTACTO]
        puntos = min((caja[2] - caja[0]) / im.width, 0.9) - 2.5 * sum(min(c[k], 1) for k in corte) + (0.18 if n == 1 else 0)
        cand[n] = (puntos, keep, im, corte)
    if not cand:
        return None
    n = int(forzar[cid]) if cid in forzar else max(cand, key=lambda k: cand[k][0])
    _, keep, im, corte = cand[n]
    return n, componer(np.asarray(im), keep, corte), corte, cand


def archivo_ia(carpeta, cid):
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        f = carpeta / (cid + ext)
        if f.exists():
            return f
    return None


def desde_ia(f, modelo, cache):
    """Imagen de IA recortada. Si trae transparencia real se usa; si no, el modelo recorta el fondo liso."""
    im = Image.open(f)
    im.load()
    if max(im.size) > LADO_MAX:
        k = LADO_MAX / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    rgb = im.convert("RGB")
    keep = None
    if im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:
        a = np.asarray(im.convert("RGBA"))[..., 3]
        if (a < 20).mean() > 0.05:
            keep = limpiar(a.astype(np.float32) / 255)
    if keep is None:
        clave = hashlib.md5(f.read_bytes()).hexdigest()[:10]  # si se cambia la imagen, se vuelve a recortar
        keep = limpiar(mascara(rgb, modelo, cache / f"{f.stem}_ia_{clave}.png"))
    return None if keep is None else componer(np.asarray(rgb), keep, [])


def hoja_candidatas(revision, ruta):
    from PIL import ImageDraw
    T, H = 300, 210
    m = Image.new("RGB", (T * 4, H * ((len(revision) + 1) // 2)), (224, 224, 221))
    d = ImageDraw.Draw(m)
    for k, (cid, elegida, cs) in enumerate(revision):
        for j, (n, img, pt) in enumerate(cs):
            t = img.copy()
            t.thumbnail((T - 12, H - 30))
            x, y = ((k % 2) * 2 + j) * T, (k // 2) * H
            m.paste(t, (x + (T - t.width) // 2, y + H - t.height - 6), t)
            d.text((x + 6, y + 4), f"{cid[:22]} f{n} {pt:.2f}", fill=(0, 0, 0))
            if n == elegida:
                d.rectangle((x + 1, y + 1, x + T - 2, y + H - 2), outline=(215, 25, 32), width=3)
    m.save(ruta, quality=85)


def hoja_contacto(hoja, ruta):
    T, cols = 380, 6
    filas = (len(hoja) + cols - 1) // cols
    m = Image.new("RGB", (T * cols, int(T * 0.7) * filas), (224, 224, 221))
    for k, (cid, img) in enumerate(hoja):
        t = img.copy()
        t.thumbnail((T - 16, int(T * 0.7) - 16))
        m.paste(t, ((k % cols) * T + (T - t.width) // 2, (k // cols) * int(T * 0.7) + int(T * 0.7) - t.height - 8), t)
    m.save(ruta, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--solo", help="ids separados por coma")
    ap.add_argument("--cache", default="/tmp/recortes_cache")
    ap.add_argument("--hoja", help="hoja de contacto para revisar (jpg)")
    ap.add_argument("--foto", help="forzar foto: id=2,id2=1")
    ap.add_argument("--origen", help="carpeta con las imágenes de IA (<id>.png): se recortan en vez de las fotos del stock")
    ap.add_argument("--candidatas", help="hoja jpg con las dos fotos candidatas de cada coche (la elegida lleva una marca roja)")
    A = ap.parse_args()
    cache = Path(A.cache)
    cache.mkdir(parents=True, exist_ok=True)
    forzar = dict(p.split("=") for p in A.foto.split(",")) if A.foto else {}
    datos = json.loads((R / "data/coches.json").read_text(encoding="utf-8"))["coches"]
    ids = A.solo.split(",") if A.solo else [c["id"] for c in datos]
    nfotos = {c["id"]: c["fotos"] for c in datos}
    origen = Path(A.origen) if A.origen else None
    modelo = Modelo()
    (R / "img/escaparate").mkdir(parents=True, exist_ok=True)
    jf = R / "data/escaparate.json"
    salida = json.loads(jf.read_text(encoding="utf-8")) if jf.exists() else {"coches": {}}
    hoja, revision = [], []
    for cid in ids:
        if origen:
            f = archivo_ia(origen, cid)
            if f is None:
                print(f"{cid:42s} sin imagen de IA en {origen}: se queda como estaba")
                continue
            img = desde_ia(f, modelo, cache)
            if img is None:
                print(f"{cid:42s} no se ha encontrado el coche en {f.name}")
                continue
            ficha, nota = {"foto": 0, "origen": "ia"}, f"IA: {f.name}"
        else:
            r = desde_fotos(cid, nfotos[cid], modelo, cache, forzar)
            if r is None:
                print(f"{cid:42s} no se ha encontrado el coche en sus fotos")
                continue
            n, img, corte, cand = r
            ficha = {"foto": n, "corte": ",".join(corte)}
            nota = f"foto {n}  corte={corte or '-'}  (candidatas: {', '.join(f'{k}:{v[0]:.2f}' for k, v in cand.items())})"
            if A.candidatas:
                revision.append((cid, n, [(k, componer(np.asarray(v[2]), v[1], v[3]), v[0]) for k, v in sorted(cand.items())]))
        img.save(R / f"img/escaparate/{cid}.webp", "WEBP", quality=84, method=6, alpha_quality=92)
        peque = img.copy()
        peque.thumbnail((360, 240), Image.LANCZOS)
        peque.save(R / f"img/escaparate/{cid}-s.webp", "WEBP", quality=80, method=6, alpha_quality=90)
        ficha.update({"w": img.width, "h": img.height, "tono": tono(img)})
        salida["coches"][cid] = ficha
        print(f"{cid:42s} {img.width}x{img.height}  tono={ficha['tono']}  {nota}", flush=True)
        hoja.append((cid, img))
    jf.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    if A.candidatas and revision:
        hoja_candidatas(revision, A.candidatas)
    if A.hoja and hoja:
        hoja_contacto(hoja, A.hoja)


if __name__ == "__main__":
    main()
