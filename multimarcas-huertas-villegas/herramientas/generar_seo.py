#!/usr/bin/env python3
"""Genera los datos estructurados schema.org/Car desde data/coches.json y los escribe en index.html
(dentro de <script type="application/ld+json" id="ld-coches">). Ejecutar tras editar coches.json:

    python3 herramientas/generar_seo.py https://multimarcas-huertas-villegas.example/   # con el dominio final cuando lo haya
"""
import json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base = sys.argv[1] if len(sys.argv) > 1 else "https://multimarcas-huertas-villegas.example/"
datos = json.load(open(os.path.join(RAIZ, "data", "coches.json"), encoding="utf-8"))
items = []
for c in datos["coches"]:
    oferta = {"@type": "Offer", "priceCurrency": "EUR", "availability": "https://schema.org/InStock",
              "seller": {"@type": "AutoDealer", "name": "Multimarcas Huertas Villegas"}}
    if c.get("precio"):
        oferta["price"] = c["precio"]
    item = {
        "@context": "https://schema.org", "@type": "Car",
        "name": f'{c["marca"]} {c["modelo"]} {c["version"]}',
        "brand": {"@type": "Brand", "name": c["marca"]}, "model": c["modelo"],
        "vehicleConfiguration": c["version"], "bodyType": c.get("categoria"),
        "vehicleModelDate": str(c["anio"]),
        "mileageFromOdometer": {"@type": "QuantitativeValue", "value": c["km"], "unitCode": "KMT"},
        "fuelType": c["combustible"], "vehicleTransmission": c["cambio"],
        "seatingCapacity": c.get("plazas"),
        "itemCondition": "https://schema.org/UsedCondition",
        "image": f'{base}img/coches/{c["id"]}/01.webp',
        "offers": oferta,
    }
    items.append({k: v for k, v in item.items() if v is not None})
ruta = os.path.join(RAIZ, "index.html")
html = open(ruta, encoding="utf-8").read()
nuevo = json.dumps(items, ensure_ascii=False, indent=1)
html2, n = re.subn(r'(<script type="application/ld\+json" id="ld-coches">\n).*?(\n</script>)',
                   lambda m: m.group(1) + nuevo + m.group(2), html, flags=re.S)
if n != 1:
    sys.exit("No encuentro el bloque ld-coches en index.html")
open(ruta, "w", encoding="utf-8").write(html2)
print(f"{len(items)} coches escritos en index.html")
