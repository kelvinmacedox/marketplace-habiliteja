#!/usr/bin/env python3
"""Confere se "quentes recentes" depende da janela ou do período (requer numpy)."""
from math import sqrt
import numpy as np
from torneio import FONTES, carregar

JANELAS = (10, 20, 30, 40, 50, 60, 75, 100, 150, 200, 300)
REPET = 20
r = np.random.default_rng(0)
print("z por loteria, começando no sorteio 301 (China: 101, janelas até 100)")
print("janela" + "".join(f"{n:>13}" for n in list(FONTES)[1:]) + f"{'TOTAL':>8}{'1ª met.':>8}{'2ª met.':>8}")
for w in JANELAS:
    col, S, V, M = [], 0, 0, np.zeros((2, 2))
    for nome in list(FONTES)[1:]:
        arq, m, _ = FONTES[nome]
        s = carregar(arq, m)[1]
        k, ini = len(s[0]), 100 if nome == "China" else 300
        if w > ini:
            col.append("      -"); continue
        x = np.zeros((len(s), m)); x[np.arange(len(s))[:, None], np.array(s)] = 1
        c = np.vstack([np.zeros(m), x.cumsum(0)])
        d = []
        for i in range(ini, len(s)):
            q = c[i] - c[i - w]
            o = np.argsort(-(q + r.random((REPET, m)) * .5), axis=1)[:, :k]
            d.append(x[i][o].sum(1).mean() - k * k / m)
        d, v = np.array(d), k * (k / m) * (1 - k / m) * (m - k) / (m - 1)
        col.append(f"{d.sum() / sqrt(len(d) * v):7.2f}")
        S += d.sum(); V += len(d) * v
        for j, p in enumerate((d[:len(d) // 2], d[len(d) // 2:])):
            M[j] += p.sum(), len(p) * v
    print(f"{w:6}" + "".join(f"{x:>13}" for x in col) + f"{S / sqrt(V):8.2f}" + "".join(f"{a / sqrt(b):8.2f}" for a, b in M))
