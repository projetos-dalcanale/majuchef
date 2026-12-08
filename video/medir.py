"""Mede a fluidez: diferença média entre quadros vizinhos (270×480, cinza).
Um quadro com diferença maior que 3× a dos dois vizinhos é um salto. Uso: python3 medir.py video.mp4"""
import subprocess
import sys

import numpy as np

W, H = 270, 480
raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H},format=gray",
                      "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
d = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))
saltos = []
for i in range(len(d)):
    viz = [d[j] for j in (i - 1, i + 1) if 0 <= j < len(d)]
    if d[i] > 3 * max(viz) and d[i] > 0.05:
        saltos.append(f"{(i + 1) / 30:.2f}s ({d[i]:.2f} vs {max(viz):.2f})")
print(f"quadros {len(f)} · diferença média {d.mean():.3f} · máxima {d.max():.2f}")
print(f"saltos: {len(saltos)}", *saltos[:40], sep="\n  ")
