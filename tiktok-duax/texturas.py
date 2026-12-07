"""Genera las texturas de las pantallas del vídeo.
- texturas/web-vieja.png: una web anticuada (la que se rompe), alta para poder hacer scroll
- texturas/obrador-movil.png: web móvil de una pastelería inventada (usa texturas/tarta-foto.png de blender/foto_tarta.py)
Uso: python3 texturas.py"""
import glob
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "texturas")
F = "/usr/share/fonts"
SERIF = f"{F}/truetype/liberation/LiberationSerif-Regular.ttf"
SERIF_B = f"{F}/truetype/liberation/LiberationSerif-Bold.ttf"
SANS_B = f"{F}/truetype/liberation/LiberationSans-Bold.ttf"
BLACK = f"{F}/opentype/inter/InterDisplay-Black.otf"
REG = f"{F}/opentype/inter/Inter-Regular.otf"
SEMI = f"{F}/opentype/inter/Inter-SemiBold.otf"

W, H = 900, 1954  # pantalla del móvil (0.70 x 1.52)


def font(p, s):
    if not os.path.exists(p):
        p = glob.glob(f"{F}/**/{os.path.basename(p)}", recursive=True)[0]
    return ImageFont.truetype(p, s)


def web_vieja():
    """Web de 2009: Times, enlaces azules subrayados, contador de visitas…"""
    im = Image.new("RGB", (W, 3200), "#ffffff")
    d = ImageDraw.Draw(im)
    # cabecera gris con degradado tosco
    for y in range(230):
        g = 200 - y // 6
        d.line([(0, y), (W, y)], fill=(g, g, g + 20))
    d.text((W // 2, 80), "MI EMPRESA S.L.", font=font(SERIF_B, 74), fill="#000080", anchor="mm")
    d.text((W // 2, 160), "~ Bienvenidos a nuestra página web ~", font=font(SERIF, 38), fill="#202020", anchor="mm")
    # menú de enlaces
    d.rectangle([0, 230, W, 310], fill="#c0c0c0")
    x = 30
    for t in ["Inicio", "Quiénes somos", "Productos", "Contacto"]:
        f = font(SERIF, 34)
        d.text((x, 252), t, font=f, fill="#0000ee")
        w = d.textlength(t, font=f)
        d.line([(x, 292), (x + w, 292)], fill="#0000ee", width=2)
        x += w + 40
    # "en construcción"
    y = 360
    d.rectangle([40, y, W - 40, y + 120], fill="#ffd400")
    for i in range(-10, 30):
        d.polygon([(40 + i * 60, y), (70 + i * 60, y), (40 + i * 60 - 90, y + 120), (10 + i * 60 - 90, y + 120)], fill="#111")
    d.rectangle([150, y + 25, W - 150, y + 95], fill="#ffd400")
    d.text((W // 2, y + 60), "PÁGINA EN CONSTRUCCIÓN", font=font(SANS_B, 40), fill="#000", anchor="mm")
    y += 180
    body = font(SERIF, 36)
    parr = [
        "Somos una empresa con más de 20 años",
        "de experiencia en el sector. Ofrecemos",
        "los mejores servicios al mejor precio.",
        "",
        "Para más información no dude en",
        "contactar con nosotros por teléfono",
        "o fax en horario de oficina.",
    ]
    for line in parr:
        d.text((40, y), line, font=body, fill="#000")
        y += 50
    y += 40
    # foto pixelada de stock
    ph = Image.new("RGB", (16, 10))
    pd = ImageDraw.Draw(ph)
    for i in range(16):
        for j in range(10):
            pd.point((i, j), fill=(110 + i * 6, 120 + j * 8, 160 - i * 3))
    ph = ph.resize((W - 80, 480), Image.NEAREST)
    im.paste(ph, (40, y))
    d.rectangle([40, y, W - 40, y + 480], outline="#000", width=3)
    d.text((W // 2, y + 240), "foto_empresa_final2.jpg", font=font(SERIF, 34), fill="#fff", anchor="mm")
    y += 540
    d.text((40, y), "Nuestros productos:", font=font(SERIF_B, 42), fill="#800000")
    y += 70
    for t in ["• Producto 1 (consultar precio)", "• Producto 2 (consultar precio)", "• Catálogo en PDF (12 MB)"]:
        d.text((60, y), t, font=body, fill="#0000ee")
        y += 56
    y += 40
    # contador de visitas
    d.text((40, y), "Visitante número:", font=body, fill="#000")
    x0 = 340
    for i, c in enumerate("000347"):
        d.rectangle([x0 + i * 46, y - 4, x0 + i * 46 + 42, y + 50], fill="#000")
        d.text((x0 + i * 46 + 21, y + 23), c, font=font(SANS_B, 38), fill="#33ff33", anchor="mm")
    y += 110
    d.text((40, y), "Última actualización: 12/03/2009", font=font(SERIF, 30), fill="#555")
    y += 50
    d.text((40, y), "Mejor visto con Internet Explorer 6 a 800x600", font=font(SERIF, 30), fill="#555")
    y += 100
    d.rectangle([0, y, W, y + 140], fill="#c0c0c0")
    d.text((W // 2, y + 70), "© Mi Empresa S.L. Todos los derechos reservados", font=font(SERIF, 28), fill="#333", anchor="mm")
    im = im.crop((0, 0, W, y + 140))
    im.save(f"{OUT}/web-vieja.png")
    print("web-vieja", im.size)


def cover(src, w, h):
    sw, sh = src.size
    s = max(w / sw, h / sh)
    r = src.resize((round(sw * s), round(sh * s)), Image.LANCZOS)
    x, y = (r.width - w) // 2, (r.height - h) // 2
    return r.crop((x, y, x + w, y + h))


def redondear(im, r):
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], r, fill=255)
    out = Image.new("RGBA", im.size)
    out.paste(im, (0, 0), m)
    return out


def obrador_movil():
    """Web móvil de una pastelería inventada (Obrador Miel) con la foto 3D de la tarta."""
    crema, choco, miel = "#f4ece1", "#3b2219", "#d98a1c"
    im = Image.new("RGB", (W, 2700), crema)
    d = ImageDraw.Draw(im)
    serif_i = font(f"{F}/truetype/freefont/FreeSerifBoldItalic.ttf", 120)
    d.text((50, 105), "obrador", font=font(f"{F}/truetype/freefont/FreeSerifItalic.ttf", 44), fill=choco, anchor="lm")
    d.text((50 + d.textlength("obrador ", font=font(f"{F}/truetype/freefont/FreeSerifItalic.ttf", 44)), 105), "MIEL",
           font=font(BLACK, 44), fill=miel, anchor="lm")
    d.rounded_rectangle([W - 290, 65, W - 50, 145], 40, fill=choco)
    d.text((W - 170, 105), "Encargar", font=font(SEMI, 32), fill=crema, anchor="mm")
    d.text((50, 250), "PASTELERÍA ARTESANA · DESDE 1987", font=font(SEMI, 26), fill=miel)
    d.text((50, 300), "Dulce", font=font(BLACK, 190), fill=choco)
    d.text((50, 490), "de verdad.", font=serif_i, fill=miel)
    d.text((50, 680), "Tartas hechas cada mañana con", font=font(REG, 38), fill="#6d5548")
    d.text((50, 732), "fruta de temporada y mantequilla.", font=font(REG, 38), fill="#6d5548")
    foto = cover(Image.open(f"{OUT}/tarta-foto.png").convert("RGB").crop((120, 260, 780, 960)), W - 100, 900)
    foto = redondear(foto, 48)
    im.paste(foto, (50, 840), foto)
    d.rounded_rectangle([90, 1640, 470, 1710], 35, fill=crema)
    d.text((280, 1675), "★ 4,9 · 1.200 reseñas", font=font(SEMI, 28), fill=choco, anchor="mm")
    d.rounded_rectangle([50, 1800, W - 50, 1920], 60, fill=choco)
    d.text((W // 2, 1860), "Encarga tu tarta  →", font=font(SEMI, 42), fill=crema, anchor="mm")
    y = 2010
    for t, p in [("Tarta de fresa y chocolate", "32 €"), ("Cruasán de mantequilla", "1,80 €"), ("Caja degustación", "18 €")]:
        d.rounded_rectangle([50, y, W - 50, y + 180], 36, fill="#fbf6ef", outline="#e6d8c6", width=2)
        d.text((90, y + 65), t, font=font(SEMI, 36), fill=choco)
        d.text((90, y + 118), "Recogida hoy o envío a casa", font=font(REG, 28), fill="#8a7466")
        d.text((W - 90, y + 90), p, font=font(BLACK, 44), fill=miel, anchor="rm")
        y += 210
    im = im.crop((0, 0, W, y + 40))
    im.save(f"{OUT}/obrador-movil.png")
    print("obrador-movil", im.size)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    web_vieja()
    obrador_movil()
