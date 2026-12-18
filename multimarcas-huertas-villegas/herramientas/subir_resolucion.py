#!/usr/bin/env python3
"""Sube la resolución de una imagen ×4 con Real-ESRGAN (modelo "general x4 v3", el pequeño: 5 MB).

Sirve cuando una imagen de IA sale a 1024 px y hace falta usarla a pantalla completa (el hero) o grande (el escaparate).
No necesita PyTorch ni tarjeta gráfica: lee los pesos del .pth a mano, monta la red en ONNX y la ejecuta con onnxruntime
en la CPU (una imagen de 1024×572 tarda unos 7 s).

    python3 -m venv /tmp/sr && /tmp/sr/bin/pip install numpy pillow onnx onnxruntime       # una vez
    /tmp/sr/bin/python herramientas/subir_resolucion.py entrada.jpg salida.png

Los pesos se bajan solos de GitHub la primera vez (a /tmp/huertas-sr/) y no se suben al repositorio.
También se puede importar: `from subir_resolucion import subir_x4` → `subir_x4(imagen_PIL)` devuelve otra imagen PIL cuatro veces mayor.
"""
import collections
import io
import math
import os
import pickle
import sys
import urllib.request
import zipfile

import numpy as np

PESOS_URL = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/realesr-general-x4v3.pth"
PESOS_DIR = os.environ.get("HUERTAS_SR_DIR", "/tmp/huertas-sr")
ESCALA = 4


def _bajar_pesos():
    os.makedirs(PESOS_DIR, exist_ok=True)
    ruta = os.path.join(PESOS_DIR, os.path.basename(PESOS_URL))
    if not os.path.exists(ruta) or os.path.getsize(ruta) < 1_000_000:
        print("Bajando los pesos del modelo (5 MB)…", file=sys.stderr)
        urllib.request.urlretrieve(PESOS_URL, ruta)
    return ruta


def _leer_pth(ruta):
    """Lee un .pth de PyTorch (un zip con un pickle y un fichero por tensor) sin tener PyTorch."""
    z = zipfile.ZipFile(ruta)
    raiz = z.namelist()[0].split("/")[0]
    tipos = {"FloatStorage": np.float32, "HalfStorage": np.float16, "LongStorage": np.int64}

    def reconstruir(almacen, offset, size, *_):
        datos, tipo = almacen
        n = int(np.prod(size)) if len(size) else 1
        return np.frombuffer(datos, dtype=tipo)[offset:offset + n].reshape(size).copy()

    class Lector(pickle.Unpickler):
        def find_class(self, modulo, nombre):
            if nombre == "_rebuild_tensor_v2":
                return reconstruir
            if nombre in tipos:
                return nombre
            if nombre == "OrderedDict":
                return collections.OrderedDict
            return super().find_class(modulo, nombre)

        def persistent_load(self, pid):
            _, tipo, clave, _, _ = pid
            return z.read(f"{raiz}/data/{clave}"), tipos[tipo]

    d = Lector(io.BytesIO(z.read(f"{raiz}/data.pkl"))).load()
    return d.get("params_ema") or d.get("params") or d


def _montar_red(pesos):
    """SRVGGNetCompact: (conv 3×3 + PReLU) × N, una conv final, DepthToSpace ×4 y suma con la imagen original ampliada."""
    import onnx
    from onnx import TensorProto, helper, numpy_helper

    nodos, ini, ult = [], [], "x"
    for i in sorted({int(k.split(".")[1]) for k in pesos if k.startswith("body.")}):
        w = pesos[f"body.{i}.weight"]
        if w.ndim == 4:
            ini += [numpy_helper.from_array(w.astype(np.float32), f"w{i}"),
                    numpy_helper.from_array(pesos[f"body.{i}.bias"].astype(np.float32), f"b{i}")]
            nodos.append(helper.make_node("Conv", [ult, f"w{i}", f"b{i}"], [f"c{i}"], pads=[1, 1, 1, 1], kernel_shape=[3, 3]))
            ult = f"c{i}"
        else:
            ini.append(numpy_helper.from_array(w.astype(np.float32).reshape(-1, 1, 1), f"p{i}"))
            nodos.append(helper.make_node("PRelu", [ult, f"p{i}"], [f"a{i}"]))
            ult = f"a{i}"
    nodos.append(helper.make_node("DepthToSpace", [ult], ["ps"], blocksize=ESCALA, mode="CRD"))
    ini.append(numpy_helper.from_array(np.array([1, 1, ESCALA, ESCALA], dtype=np.float32), "esc"))
    nodos.append(helper.make_node("Resize", ["x", "", "esc"], ["base"], mode="nearest", nearest_mode="floor",
                                  coordinate_transformation_mode="asymmetric"))
    nodos.append(helper.make_node("Add", ["ps", "base"], ["y"]))
    g = helper.make_graph(nodos, "srvgg",
                          [helper.make_tensor_value_info("x", TensorProto.FLOAT, [1, 3, "h", "w"])],
                          [helper.make_tensor_value_info("y", TensorProto.FLOAT, [1, 3, "H", "W"])], ini)
    m = helper.make_model(g, opset_imports=[helper.make_opsetid("", 17)])
    m.ir_version = 9
    onnx.checker.check_model(m)
    return m


_sesion = None


def _sesion_ort():
    global _sesion
    if _sesion is None:
        import onnxruntime as ort
        op = ort.SessionOptions()
        op.intra_op_num_threads = os.cpu_count() or 4
        modelo = _montar_red(_leer_pth(_bajar_pesos()))
        _sesion = ort.InferenceSession(modelo.SerializeToString(), op, providers=["CPUExecutionProvider"])
    return _sesion


def subir_x4(img, tesela=256, margen=16, verbo=True):
    """Devuelve la imagen PIL ampliada ×4. Trabaja por teselas (con margen para que no se vean las uniones)."""
    from PIL import Image
    s = _sesion_ort()
    a = np.asarray(img.convert("RGB"), dtype=np.float32) / 255.0
    h, w, _ = a.shape
    out = np.zeros((h * ESCALA, w * ESCALA, 3), np.float32)
    ny, nx = math.ceil(h / tesela), math.ceil(w / tesela)
    for j in range(ny):
        for i in range(nx):
            y0, x0 = j * tesela, i * tesela
            y1, x1 = min(h, y0 + tesela), min(w, x0 + tesela)
            ya, xa, yb, xb = max(0, y0 - margen), max(0, x0 - margen), min(h, y1 + margen), min(w, x1 + margen)
            r = s.run(None, {"x": a[ya:yb, xa:xb].transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
            oy, ox = (y0 - ya) * ESCALA, (x0 - xa) * ESCALA
            out[y0 * ESCALA:y1 * ESCALA, x0 * ESCALA:x1 * ESCALA] = r[oy:oy + (y1 - y0) * ESCALA, ox:ox + (x1 - x0) * ESCALA]
            if verbo:
                print(f"  tesela {j * nx + i + 1}/{nx * ny}", end="\r", file=sys.stderr, flush=True)
    if verbo:
        print(file=sys.stderr)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    from PIL import Image
    entrada = Image.open(sys.argv[1])
    salida = subir_x4(entrada)
    salida.save(sys.argv[2])
    print(f"{entrada.size[0]}×{entrada.size[1]} → {salida.size[0]}×{salida.size[1]}  ({sys.argv[2]})")
