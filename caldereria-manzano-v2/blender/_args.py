import argparse
import os
import sys


def args(**defaults):
    p = argparse.ArgumentParser()
    p.add_argument("--out", default=defaults.get("out", "out/"))
    p.add_argument("--w", type=int, default=defaults.get("w", 1280))
    p.add_argument("--h", type=int, default=defaults.get("h", 720))
    p.add_argument("--samples", type=int, default=defaults.get("samples", 24))
    p.add_argument("--frames", type=int, default=defaults.get("frames", 60))
    p.add_argument("--only", type=int, default=0, help="renderiza solo este fotograma (prueba)")
    p.add_argument("--modelo", default=defaults.get("modelo", "plano"))
    a = p.parse_args(sys.argv[1:])
    os.makedirs(os.path.dirname(os.path.abspath(a.out + "x")), exist_ok=True)
    return a
