"""Efectos de sonido sintetizados (sin samples de terceros), sincronizados con el vídeo (30 fps).
Golpe y cristales rotos (f54-64), whoosh al alejarse (f70), subida de la tarta (f228),
entrada de dispositivos (f300, f316), whoosh dentro de la pantalla (f392) e impacto del logo (f436).
Uso: python3 sonido.py -> out/sonido.wav"""
import os
import wave

import numpy as np

SR = 48000
DUR = 520 / 30
rng = np.random.default_rng(11)
L = int(SR * DUR)
mix = np.zeros((L, 2), np.float32)


def t_of(frame):
    return (frame - 1) / 30.0


def add(sig, frame, gain=1.0, pan=0.0):
    i = int(t_of(frame) * SR)
    n = min(len(sig), L - i)
    if n <= 0:
        return
    s = sig[:n] * gain
    mix[i:i + n, 0] += s * (1 - max(pan, 0))
    mix[i:i + n, 1] += s * (1 + min(pan, 0))


def env(n, att, dec):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(att, 1e-4)) * np.exp(-t / dec)


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def boom(dur=1.6, f0=90, f1=32):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 6)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * env(n, 0.002, 0.45)
    click = rng.normal(0, 1, n) * env(n, 0.0005, 0.012)
    return np.tanh((s + 0.5 * click) * 1.8).astype(np.float32)


def cristales(dur=2.6, piezas=160):
    n = int(SR * dur)
    out = np.zeros(n, np.float32)
    # crujido inicial
    out += (rng.normal(0, 1, n) * env(n, 0.001, 0.08)).astype(np.float32) * 0.6
    out -= lowpass(out, 2500) * 0.9
    for _ in range(piezas):
        st = int(abs(rng.normal(0, 0.35)) * SR) + int(rng.uniform(0, 0.05) * SR)
        ln = int(SR * rng.uniform(0.05, 0.4))
        if st + ln >= n:
            continue
        tt = np.arange(ln) / SR
        tono = sum(np.sin(2 * np.pi * rng.uniform(2500, 9000) * h * tt) / h for h in (1, 2.7, 5.1))
        out[st:st + ln] += (tono * np.exp(-tt / rng.uniform(0.02, 0.12)) * rng.uniform(0.05, 0.25)).astype(np.float32)
    return out


def whoosh(dur=1.2, f0=300, f1=3000, sube=True):
    n = int(SR * dur)
    t = np.linspace(0, 1, n)
    noise = rng.normal(0, 1, n).astype(np.float32)
    out = np.zeros(n, np.float32)
    # filtro paso banda que se desplaza (por bloques)
    blk = 1024
    for i in range(0, n, blk):
        k = t[i] if sube else 1 - t[i]
        fc = f0 + (f1 - f0) * k
        seg = noise[i:i + blk]
        out[i:i + blk] = lowpass(seg, fc) - lowpass(seg, fc * 0.35)
    shape = np.sin(np.pi * t) ** 2
    return (out * shape * 3.0).astype(np.float32)


def subida(dur=1.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 180 + 900 * (t / dur) ** 2
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 2
    shimmer = sum(np.sin(2 * np.pi * fr * t) for fr in (1320, 1760, 2640)) * env(n, 0.6, 0.5) * 0.15
    return (0.35 * s + shimmer).astype(np.float32)


def pop(dur=0.25):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (520 - 300 * t / dur) * t) * env(n, 0.002, 0.06)).astype(np.float32)


def golpe_logo():
    b = boom(2.4, 120, 40)
    n = len(b)
    t = np.arange(n) / SR
    acorde = sum(np.sin(2 * np.pi * fr * t) for fr in (220, 277.2, 329.6, 440)) * env(n, 0.01, 1.1) * 0.12
    return (b + acorde).astype(np.float32)


add(whoosh(0.9, 200, 1600), 34, 0.25)       # tensión antes del golpe
add(boom(), 54, 0.9)
add(cristales(), 54, 0.55, pan=-0.1)
add(cristales(2.0, 90), 64, 0.45, pan=0.15)
add(whoosh(1.6, 2500, 250, sube=False), 70, 0.45)
add(subida(), 222, 0.55)
add(pop(), 246, 0.5)
add(whoosh(0.7, 400, 2200), 300, 0.35, pan=0.5)
add(whoosh(0.7, 400, 2200), 316, 0.35, pan=-0.5)
add(whoosh(0.8, 300, 4000), 392, 0.5)
add(whoosh(0.6, 3000, 300, sube=False), 412, 0.3)
add(golpe_logo(), 436, 0.8)

pico = np.max(np.abs(mix))
mix = np.tanh(mix / pico * 1.3) * 0.89
os.makedirs(os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"), exist_ok=True)
with wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "sonido.wav"), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("OK sonido", round(DUR, 2), "s")
