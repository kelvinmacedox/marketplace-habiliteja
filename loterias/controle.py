#!/usr/bin/env python3
"""Repete a caça de busca.py em loterias simuladas e compara com a real (requer numpy).

  controle.py --formulas 150 --rodadas 8 --semente 0     semente 0 inclui a rodada real
"""
import argparse
from math import sqrt
import numpy as np
from busca import JAN, avaliar
from torneio import FONTES, carregar

p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
p.add_argument("--formulas", type=int, default=150)
p.add_argument("--rodadas", type=int, default=8)
p.add_argument("--semente", type=int, default=0)
a = p.parse_args()
F = len(JAN) + 5
rw = np.random.default_rng(7)
W = rw.normal(size=(F, a.formulas)) * (rw.random((F, a.formulas)) < .25)
W[0, ~W.any(0)] = 1
W[:, :F], W[:, F:2 * F] = np.eye(F), -np.eye(F)
nomes = [f"janela{j}" for j in JAN] + ["total", "atraso", "transicao", "ultimo", "vizinhas"]
r = np.random.default_rng(1000 + a.semente)
for rodada in range(a.rodadas + (a.semente == 0)):
    real = a.semente == 0 and rodada == 0
    S, V, por = np.zeros((2, a.formulas)), np.zeros(2), {}
    for nome in list(FONTES)[1:]:
        arq, m, ini = FONTES[nome]
        s = carregar(arq, m)[1]
        k = len(s[0])
        if not real:
            s = [np.sort(r.choice(m, k, replace=False)) for _ in s]
        d = avaliar(s, m, W, ini, r) - k * k / m
        v = k * (k / m) * (1 - k / m) * (m - k) / (m - 1)
        c = int(len(d) * .6)
        por[nome] = d[c:].sum(0) / sqrt((len(d) - c) * v)
        for j, b in enumerate((d[:c], d[c:])):
            S[j] += b.sum(0); V[j] += len(b) * v
    z = S / np.sqrt(V)[:, None]
    i = int(z[0].argmax())
    print(f"{'REAL' if real else 'SIM '} treino {z[0][i]:+.2f} prova {z[1][i]:+.2f} corr {np.corrcoef(z)[0, 1]:+.2f}", flush=True)
    if real:
        print("  prova por loteria:", {n: round(float(x[i]), 2) for n, x in por.items()})
        print("  fórmula:", {nomes[j]: round(float(W[j, i]), 2) for j in np.flatnonzero(W[:, i])})
