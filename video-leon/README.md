# La caza en primera persona

Vídeo 3D de unos 31 s visto desde los ojos de un león que caza en manada.
Todo está generado por código con Blender (`bpy`) y Python: animales, pelaje, movimiento, sabana y sonido.

| Archivo | Qué hace |
|---|---|
| `src/sdf.py`, `lion.py`, `ung.py` | Esculpido de leones, cebras y ñus, colores y pelaje |
| `src/anim.py` | Esqueleto, galope, acecho y salto (cinemática inversa) |
| `src/film.py` | Guion: posiciones, cámara y tiempos de cada plano |
| `src/sav.py` | Sabana: hierba, acacias, suelo y cielo |
| `src/render.py` | Render de fotogramas con Cycles |
| `src/audio.py` | Banda sonora sintetizada y sincronizada |
| `src/post.py` | Polvo, parpadeos, resplandor, color y grano |

Requisitos: Python 3.13, `bpy==5.3.1`, `numpy`, `scipy`, `scikit-image`, `opencv-python-headless`, `OpenEXR` y `ffmpeg`.
Los scripts usan rutas absolutas de la sesión en la que se crearon (variable `S` en `sav.py`); hay que adaptarlas para ejecutarlos en otro equipo.

Cielo (`kloppenheim_06_puresky`) y texturas de suelo (`brown_mud_dry`): Poly Haven, licencia CC0.
