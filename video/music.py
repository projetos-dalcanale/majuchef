"""Trilha do vídeo do MajuChef: pop acústico leve, 100 BPM, fá maior (F–C–Dm–B♭).

Violão (pluck aditivo), baixo, shaker, palmas, pad suave, tiques da roleta,
whoosh nas trocas de cena, respiro na roleta, riser e acorde maior no final.
Uso: python3 music.py saida.wav   (depois: loudnorm I=-14, ver README)
"""
import json
import sys
from pathlib import Path

import numpy as np

SR = 44100
DUR = 41.0
N = int(SR * DUR)
BEAT = 0.6            # 100 BPM
BAR = 4 * BEAT        # 2,4 s: as trocas de cena caem nos compassos
rng = np.random.default_rng(14)
HERE = Path(__file__).parent

L = np.zeros(N)
R = np.zeros(N)
REV = np.zeros(N)      # envio para o reverb (mono)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, t, gain=1.0, pan=0.0, rev=0.0):
    i = int(round(t * SR))
    if i >= N or i + len(sig) <= 0:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    sig = sig[: N - i]
    gl = gain * np.cos((pan + 1) * np.pi / 4)
    gr = gain * np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(sig)] += sig * gl
    R[i:i + len(sig)] += sig * gr
    if rev:
        REV[i:i + len(sig)] += sig * gain * rev


def onepole_lp(x, a):
    y = np.empty_like(x)
    acc = 0.0
    for n in range(len(x)):
        acc += a * (x[n] - acc)
        y[n] = acc
    return y


# ---------- instrumentos ----------
def pluck(freq, length, vel=1.0, bright=1.0):
    """Corda dedilhada: harmônicos que somem mais rápido quanto mais agudos."""
    n = int(length * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for h in range(1, 13):
        f = freq * h * (1 + 0.0004 * h * h)
        if f > 15000:
            break
        amp = (1 / h ** 1.15) * (bright ** (h - 1)) * (1.0 if h % 2 else 0.8)
        tau = 1.4 / (1 + 0.55 * (h - 1)) * (220 / max(freq, 110)) ** 0.25
        out += amp * np.sin(2 * np.pi * f * t + h) * np.exp(-t / tau)
    att = np.minimum(1, t / 0.003)
    rel = np.clip((length - t) / 0.06, 0, 1)
    pick = rng.standard_normal(n) * np.exp(-t / 0.004) * 0.25
    return (out * att * rel + pick) * vel * 0.18


def bass(freq, length, vel=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t) + 0.12 * np.sin(6 * np.pi * freq * t)
    env = np.minimum(1, t / 0.008) * np.exp(-t / 0.45) * np.clip((length - t) / 0.05, 0, 1)
    return np.tanh(1.6 * s * env) * vel * 0.32


def shaker_sample():
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    x = x - onepole_lp(x, 0.35)                     # passa-alta
    env = np.minimum(1, t / 0.012) * np.exp(-t / 0.022)
    return x * env * 0.12


def clap_sample():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    hp = x - onepole_lp(x, 0.08)
    bp = onepole_lp(hp, 0.45)
    env = np.zeros(n)
    for k, d in enumerate([0.0, 0.011, 0.022]):
        env += np.where(t >= d, np.exp(-(t - d) / (0.006 if k < 2 else 0.09)), 0)
    return bp * env * 0.33


def whoosh(length=0.8, peak=0.6, up=True):
    n = int(length * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    y = np.empty(n)
    acc = 0.0
    for i in range(n):
        p = t[i] / length
        a = 0.02 + 0.4 * (p if up else 1 - p) ** 1.5
        acc += a * (x[i] - acc)
        y[i] = acc
    env = np.where(t < peak, (t / peak) ** 2, np.exp(-(t - peak) / 0.08))
    return y * env * 0.5


def tick():
    n = int(0.03 * SR)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    x = x - onepole_lp(x, 0.5)
    return (x * 0.5 + np.sin(2 * np.pi * 2300 * t)) * np.exp(-t / 0.006) * 0.18


def bell(freq, length=2.5, vel=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * freq * t) + 0.4 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t / 0.4)
         + 0.2 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t / 0.15))
    return s * np.minimum(1, t / 0.002) * np.exp(-t / 0.9) * vel * 0.07


def pad(notes, length, vel=1.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for m in notes:
        f = mtof(m)
        for d in (-0.08, 0.0, 0.07):
            ff = f * 2 ** (d / 12)
            ph = rng.uniform(0, 2 * np.pi)
            s += np.sin(2 * np.pi * ff * t + ph) + 0.2 * np.sin(4 * np.pi * ff * t + ph)
    env = np.minimum(1, t / 0.5) * np.clip((length - t) / 0.6, 0, 1)
    return s * env * vel * 0.012


def boom(length=2.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = 55 + 40 * np.exp(-t / 0.06)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.7) * np.minimum(1, t / 0.004) * 0.55


def riser(length):
    n = int(length * SR)
    t = np.arange(n) / SR
    p = t / length
    x = rng.standard_normal(n)
    y = np.empty(n)
    acc = 0.0
    for i in range(n):
        acc += (0.01 + 0.5 * p[i] ** 2) * (x[i] - acc)
        y[i] = acc
    f = 220 * 2 ** (2 * p)
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return (y * 0.6 + tone * 0.08) * p ** 2.2 * 0.6


# ---------- harmonia ----------
GUIT = {  # vozes de violão (sem a nota mais grave, que fica com o baixo)
    "F": [48, 53, 57, 60, 65], "C": [48, 52, 55, 60, 64], "Dm": [50, 57, 62, 65], "Bb": [46, 53, 58, 62, 65],
}
ROOT = {"F": 41, "C": 36, "Dm": 38, "Bb": 34}
FIFTH = {"F": 48, "C": 43, "Dm": 45, "Bb": 41}
PADV = {"F": [65, 69, 72], "C": [64, 67, 72], "Dm": [62, 65, 69], "Bb": [62, 65, 70]}

# acorde por compasso (2,4 s). 0–7,2 s intro; do compasso 3 (7,2 s) em diante, F–C–Dm–B♭.
bars = ["F", "C", "Bb"] + ["F", "C", "Dm", "Bb"] * 3 + ["F", "Bb", "F"]

ticks = json.loads((HERE / "roleta-ticks.json").read_text())
SPIN0 = ticks["sceneStart"]
LAND = SPIN0 + 3.45                      # a roleta para
RESP = (SPIN0, LAND)                     # respiro
RISER = (34.8, 36.0)


def section(t):
    if t < 7.2:
        return "intro"
    if RESP[0] <= t < RESP[1]:
        return "respiro"
    if RESP[1] <= t < 31.2:
        return "leve"
    if t >= 36.0:
        return "final"
    return "groove"


# estrutura da batida: D . D U . U D U (colcheias)
STRUM = [("D", 1.0), None, ("D", 0.7), ("U", 0.55), None, ("U", 0.5), ("D", 0.75), ("U", 0.55)]

for b, ch in enumerate(bars):
    t0 = b * BAR
    if t0 >= DUR:
        break
    sec = section(t0 + 0.01)
    # violão
    if sec in ("intro", "respiro"):
        # dedilhado suave: uma nota por colcheia
        notes = GUIT[ch]
        order = [0, 2, 1, 3, 2, 4 % len(notes), 3, 2]
        for k in range(8):
            t = t0 + k * BEAT / 2
            if sec == "respiro" and not (RESP[0] <= t < RESP[1]):
                continue
            m = notes[order[k] % len(notes)]
            vel = 0.55 if sec == "intro" else 0.4
            if t < 2.4:
                vel *= 0.6 + 0.4 * t / 2.4
            add(pluck(mtof(m), 1.4, vel, 0.75), t, 0.9, pan=-0.3 + 0.15 * (k % 4), rev=0.35)
    elif sec != "final":
        for k, st in enumerate(STRUM):
            if st is None:
                continue
            t = t0 + k * BEAT / 2
            if RESP[0] <= t < RESP[1]:
                continue
            kind, vel = st
            notes = GUIT[ch] if kind == "D" else GUIT[ch][-3:][::-1]
            nxt = 0.3 if k < 7 else 0.6
            vel *= 0.8 if sec == "leve" else 1.0
            for j, m in enumerate(notes):
                add(pluck(mtof(m), nxt + 0.35, vel * (0.9 if kind == "D" else 0.6), 0.82), t + j * 0.011,
                    0.8, pan=-0.35 + 0.7 * j / max(1, len(notes) - 1), rev=0.22)
    # baixo
    if sec in ("groove", "leve") or (sec == "intro" and b == 2):
        r, f5 = ROOT[ch], FIFTH[ch]
        pat = [(0, r, 0.9, 0.85), (1.5, f5, 0.3, 0.6), (2, r, 0.5, 0.75), (3, r + 12, 0.25, 0.5), (3.5, f5, 0.3, 0.55)]
        if sec == "intro":
            pat = [(0, r, 2.2, 0.55)]
        for beat, m, ln, v in pat:
            t = t0 + beat * BEAT
            if RESP[0] <= t < RESP[1]:
                continue
            add(bass(mtof(m), ln * BEAT * 1.6, v), t, 1.0)
    # pad (cola) — mais presente no respiro e no final
    pv = {"intro": 0.5, "groove": 0.35, "leve": 0.6, "respiro": 1.0, "final": 0.9}[sec]
    add(pad(PADV[ch], BAR + 0.6, pv), t0 - 0.1, 1.0, rev=0.5)

# final: acorde maior cheio em 36,0 com grave e sinos; B♭ suave e F aberto (cadência plagal)
add(boom(), 36.0, 0.9)
for j, m in enumerate([41, 48, 53, 57, 60, 65, 69]):
    add(pluck(mtof(m), 3.0, 1.0, 0.85), 36.0 + j * 0.016, 0.85, pan=-0.4 + 0.8 * j / 6, rev=0.4)
for t in (37.2, 37.8):
    for j, m in enumerate(GUIT["F"]):
        add(pluck(mtof(m), 1.0, 0.5, 0.8), t + j * 0.012, 0.7, pan=-0.3 + 0.6 * j / 4, rev=0.35)
for j, m in enumerate([46, 53, 58, 62, 65]):
    add(pluck(mtof(m), 1.4, 0.7, 0.8), 38.4 + j * 0.014, 0.75, pan=-0.3 + 0.6 * j / 4, rev=0.4)
for j, m in enumerate([41, 48, 53, 57, 60, 65, 72]):
    add(pluck(mtof(m), 2.0, 0.85, 0.85), 39.6 + j * 0.02, 0.8, pan=-0.4 + 0.8 * j / 6, rev=0.5)
for k, m in enumerate([77, 81, 84, 89]):
    add(bell(mtof(m)), 36.05 + k * 0.15, 1.0, pan=0.4 - 0.25 * k, rev=0.6)
for k, m in enumerate([84, 81, 77]):
    add(bell(mtof(m), vel=0.7), 39.65 + k * 0.12, 1.0, pan=-0.2 + 0.2 * k, rev=0.6)

# shaker em semicolcheias (a partir do logo), palmas no 2 e 4 (a partir de 7,2 s)
SH = shaker_sample()
CL = clap_sample()
acc = [0.55, 0.25, 0.85, 0.3]
t = 3.6
while t < 36.0:
    k = int(round(t / (BEAT / 4)))
    sec = section(t)
    g = {"intro": 0.45, "groove": 1.0, "leve": 0.7, "respiro": 0.0}.get(sec, 0.0)
    if g:
        add(SH * (1 + 0.1 * rng.standard_normal()), t + rng.normal(0, 0.003), acc[k % 4] * g, pan=0.35)
    t += BEAT / 4
for b in range(3, 15):
    for beat in (1, 3):
        t = b * BAR + beat * BEAT
        if section(t) in ("groove", "leve") and t < 36.0:
            add(CL, t, 0.9 if section(t) == "groove" else 0.6, pan=-0.05, rev=0.3)
# rufar de palmas antes do final
for i, t in enumerate(np.arange(34.8, 36.0, BEAT / 4)):
    add(CL, t, 0.25 + 0.5 * i / 8, pan=0.1 * (-1) ** i, rev=0.25)

# whoosh nas trocas de cena (pico na troca)
for tc in [3.6, 7.2, 12.0, 16.8, 21.6, 26.4, 31.2]:
    add(whoosh(0.75, 0.55), tc - 0.55, 0.5, pan=0.0, rev=0.2)
add(riser(RISER[1] - RISER[0]), RISER[0], 0.7, rev=0.3)

# tiques da roleta + "ding" quando para
for tk in ticks["ticks"]:
    add(tick(), SPIN0 + tk, 0.8, pan=0.1)
for k, m in enumerate([72, 76, 79, 84]):
    add(bell(mtof(m), vel=1.3), LAND + k * 0.07, 1.0, pan=-0.2 + 0.13 * k, rev=0.5)
for j, m in enumerate(GUIT["C"]):
    add(pluck(mtof(m), 1.2, 0.8, 0.85), LAND + j * 0.012, 0.8, pan=-0.3 + 0.6 * j / 4, rev=0.35)

# ---------- reverb (IR sintético) e mix ----------
irn = int(1.9 * SR)
ti = np.arange(irn) / SR
irL = rng.standard_normal(irn) * np.exp(-ti / 0.45)
irR = rng.standard_normal(irn) * np.exp(-ti / 0.45)
irL[: int(0.012 * SR)] = 0
irR[: int(0.017 * SR)] = 0
for ir in (irL, irR):
    ir /= np.sqrt(np.sum(ir ** 2))
size = 1 << int(np.ceil(np.log2(N + irn)))
F = np.fft.rfft(REV, size)
wetL = np.fft.irfft(F * np.fft.rfft(irL, size), size)[:N] * 0.35
wetR = np.fft.irfft(F * np.fft.rfft(irR, size), size)[:N] * 0.35
L += wetL
R += wetR

tt = np.arange(N) / SR
fade = np.clip((DUR - tt) / 0.7, 0, 1) * np.minimum(1, tt / 0.05)
mix = np.stack([L, R], 1) * fade[:, None]
mix /= np.max(np.abs(mix))
mix = np.tanh(mix * 2.0) / np.tanh(2.0) * 0.89   # saturação suave: menos picos, loudnorm linear cabe

out = sys.argv[1] if len(sys.argv) > 1 else "music.wav"
pcm = (mix * 32767).astype("<i2")
import wave
with wave.open(out, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("ok", out, f"{DUR}s")
