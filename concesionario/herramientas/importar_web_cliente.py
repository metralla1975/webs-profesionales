#!/usr/bin/env python3
"""Importa el stock de la web actual del cliente (WooCommerce) a data/coches.json + img/coches/<id>/.

Uso:
  python3 herramientas/importar_web_cliente.py productos.json carpeta_fotos

productos.json  = https://huertaspremiumcars.com/wp-json/wc/store/v1/products?per_page=100
carpeta_fotos   = <slug>/01.jpg, 02.jpg... (las imágenes de cada producto, en orden)

Lo que la web del cliente no publica se deja vacío (precio = null → "Consultar") o se marca como
estimado (etiqueta DGT, deducida de combustible y año). Hay que confirmarlo con el concesionario.
"""
import html
import json
import re
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
MARCAS = ["LAND ROVER", "VOLKSWAGEN", "CITROËN", "HYUNDAI", "RENAULT", "NISSAN", "TOYOTA", "SKODA", "VOLVO",
          "SEAT", "FORD", "KIA", "BMW"]
BONITO = {"LAND ROVER": "Land Rover", "VOLKSWAGEN": "Volkswagen", "CITROËN": "Citroën", "BMW": "BMW", "KIA": "Kia",
          "SEAT": "Seat", "SKODA": "Skoda"}
CATEGORIA = {"Turismos": "Turismo", "Suv y 4x4": "SUV y 4x4", "Furgonetas": "Furgoneta", "Todoterreno": "Todoterreno"}


def texto(h):
    h = re.sub(r'<img[^>]*alt="([^"]*)"[^>]*>', r"\1", h)
    h = re.sub(r"<br ?/?>|</p>|</div>", "\n", h)
    h = html.unescape(re.sub(r"<[^>]+>", "", h))
    return [l.strip() for l in h.split("\n") if l.strip()]


def campo(lineas, nombre):
    for l in lineas:
        m = re.match(rf"{nombre}\s*:\s*(.*)", l, re.I)
        if m:
            return m.group(1).strip()
    return ""


def capitalizar(s):
    def pal(w):
        if re.search(r"\d", w) or w.upper() in {"TDI", "DCI", "CRDI", "HDI", "D-4D", "TD4", "SDRIVE", "4X4", "4X2", "CV"}:
            return {"DCI": "dCi", "CRDI": "CRDi", "SDRIVE": "sDrive", "4X4": "4x4", "4X2": "4x2", "HYBRID": "Hybrid"}.get(w.upper(), w)
        return w.capitalize() if len(w) > 2 else w.upper() if w.isupper() and len(w) <= 2 else w
    return " ".join(pal(w) for w in s.split())


def etiqueta(combustible, anio, version):
    """Estimación: diésel matriculado desde 2016 → C; 2006–2015 → B. Híbrido ligero → ECO."""
    if re.search(r"hybrid|híbrido|mhev", version, re.I):
        return "ECO"
    if combustible == "Diésel":
        return "C" if anio >= 2016 else "B" if anio >= 2006 else "Sin etiqueta"
    return "C" if anio >= 2006 else "B"


def convertir(origen: Path, destino: Path):
    destino.mkdir(parents=True, exist_ok=True)
    fotos = sorted(origen.glob("*.jpg"))
    for i, f in enumerate(fotos, 1):
        im = Image.open(f).convert("RGB")
        im.thumbnail((1080, 1080), Image.LANCZOS)
        im.save(destino / f"{i:02d}.webp", quality=80, method=6)
        s = im.copy()
        s.thumbnail((540, 540), Image.LANCZOS)
        s.save(destino / f"{i:02d}-s.webp", quality=68, method=6)  # van dentro del archivo único: ver optimizar_imagenes.py
    return len(fotos)


def main(productos, carpeta_fotos):
    datos = json.loads(Path(productos).read_text())
    coches = []
    for p in datos:
        corto = texto(p["short_description"])
        largo = texto(p["description"])
        modelo_txt = re.split(r"\s+[|–-]\s+", campo(corto, "Modelo").lstrip(": "))[0].strip()
        modelo_txt = re.sub(r"\s+", " ", modelo_txt)
        marca = next(m for m in MARCAS if modelo_txt.upper().startswith(m))
        resto = modelo_txt[len(marca):].strip()
        m = re.match(r"(\S+(?:\s+(?:SPORT|CUSTOM|CRUISER))?)\s+(.*)", resto, re.I)
        modelo, version = (m.group(1), m.group(2)) if m else (resto, "")
        version = re.sub(r"(\d)CV", r"\1 CV", version, flags=re.I)
        anio_txt = campo(corto, "Año") or next((re.search(r"(20\d\d)", l).group(1) for l in largo if l.startswith("📅")), "")
        anio = int(re.search(r"\d{4}", anio_txt).group(0))
        km = int(re.sub(r"\D", "", campo(corto, "Kilómetros")))
        comb = campo(corto, "Combustible").replace("Diesel", "Diésel")
        cambio = campo(corto, "Cambio")
        cv = re.search(r"(\d{2,3})\s*CV", version, re.I)
        equipo = [e.replace("\ufe0f", "").strip() for l in largo if "✔" in l for e in l.split("✔")[1:] if e.strip("\ufe0f ")]
        pm = re.search(r"Precio:\s*([\d.]+)\s*€", " ".join(largo))
        todo = " ".join(largo).lower()
        plazas = 7 if "7 plazas" in todo else 2 if p["categories"][0]["name"] == "Furgonetas" and "5 plazas" not in todo else 5
        hist = {
            "propietarios": "Único propietario" if "único propietario" in todo else "Consultar",
            "origen": "Nacional" if "nacional" in todo else "Consultar",
            "kilometraje": "Certificado" if "certificad" in todo else "Consultar",
            "libro_revisiones": "Al día" if "libro" in todo else "Consultar",
        }
        destacado = next((l[l.find("Vehículo nacional"):] for l in largo if "Vehículo nacional" in l), "")
        cat = CATEGORIA.get(p["categories"][0]["name"], p["categories"][0]["name"])
        if re.search(r"hilux|navara|land cruiser|discovery", modelo_txt, re.I):
            cat = "Todoterreno" if "LAND CRUISER" in modelo_txt.upper() else cat
        cid = f"{marca}-{modelo}-{anio}-{p['id']}".lower().replace("ë", "e").replace("é", "e").replace("ó", "o").replace(" ", "-")
        n = convertir(Path(carpeta_fotos) / p["slug"], RAIZ / "img" / "coches" / cid)
        coches.append({
            "id": cid,
            "ref": p["id"],
            "marca": BONITO.get(marca, marca.capitalize()),
            "modelo": {"XCEED": "XCeed", "T-ROC": "T-Roc"}.get(modelo.upper(), capitalizar(modelo)),
            "version": capitalizar(version).replace("Blue-hdi", "BlueHDi").replace("Ecoblue", "EcoBlue"),
            "anio": anio,
            "km": km,
            "combustible": comb,
            "cambio": cambio,
            "etiqueta": etiqueta(comb, anio, version),
            "etiqueta_estimada": True,
            "cv": int(cv.group(1)) if cv else None,
            "precio": int(pm.group(1).replace(".", "")) if pm else None,
            "categoria": cat,
            "plazas": plazas,
            "resumen": destacado,
            "equipamiento": equipo,
            "historial": hist,
            "garantia_meses": 12,
            "fotos": n,
            "giro360": 0,
            "origen_url": p.get("permalink", ""),
        })
    coches.sort(key=lambda c: -c["ref"])
    salida = {
        "_nota": "Stock importado de huertaspremiumcars.com. precio null = 'Consultar'. etiqueta_estimada: deducida "
                 "de combustible y año, a confirmar. giro360 = nº de fotos en img/coches/<id>/360/ (0 = sin giro).",
        "financiacion": {"tin": 7.99, "comision_apertura": 3.0, "meses_tarjeta": 84, "entrada_tarjeta": 0},
        "coches": coches,
    }
    (RAIZ / "data" / "coches.json").write_text(json.dumps(salida, ensure_ascii=False, indent=2) + "\n")
    print(len(coches), "coches")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
