#!/usr/bin/env python3
"""Estima quais dezenas os brasileiros mais jogam, pelos ganhadores da quadra (requer numpy).

Se saem dezenas populares, há mais ganhadores que o normal para a arrecadação e cada um
recebe menos. O modelo aprende com os concursos antigos e é conferido nos mais novos.
"""
import csv
from pathlib import Path
import numpy as np

AQUI = Path(__file__).parent
VIRADAS = {1140, 1245, 1350, 1455, 1560, 1665, 1775, 1890, 2000, 2110, 2220, 2330, 2440, 2550, 2670, 2810, 2955}


def dados():
    dez = {int(l[0]): [int(x) - 1 for x in l[1:]] for l in list(csv.reader(open(AQUI / "megasena.csv")))[1:]}
    L = list(csv.DictReader(open(AQUI / "megasena_premios.csv", encoding="utf-8")))
    c = np.array([int(l["concurso"]) for l in L])
    y = np.log([float(l["quadra_ganhadores"]) / float(l["arrecadado"]) for l in L])
    X = np.zeros((len(L), 60))
    for i, n in enumerate(c):
        X[i, dez[n]] = 1
    return L, c, X, y


def sem_tendencia(y, n=40):
    """Tira o efeito do preço da aposta: compara com a mediana dos concursos vizinhos."""
    return np.array([y[i] - np.median(y[max(0, i - n):i + n + 1]) for i in range(len(y))])


def ajustar(X, y, lam=5.0):
    A = X - X.mean(0)
    return np.linalg.solve(A.T @ A + lam * np.eye(60), A.T @ (y - y.mean()))


def main():
    L, c, X, y = dados()
    ok = c >= 1000
    L = [l for l, o in zip(L, ok) if o]; c, X, y = c[ok], X[ok], sem_tendencia(y[ok])
    corte = len(c) - 500
    b = ajustar(X[:corte], y[:corte])
    prev, real = X[corte:] @ b, y[corte:]
    v5 = np.array([float(l["quina_valor"]) for l in L]); v4 = np.array([float(l["quadra_valor"]) for l in L])
    arr = np.array([float(l["arrecadado"]) for l in L])
    g5 = np.array([int(l["quina_ganhadores"]) for l in L])
    print(f"Treino: concursos {c[0]} a {c[corte - 1]}; prova: {c[corte]} a {c[-1]}")
    print(f"Correlação previsto x real na prova: {np.corrcoef(prev, real)[0, 1]:+.2f}")
    o = np.argsort(prev); q = len(o) // 5
    for nome, idx in (("20% mais impopulares", o[:q]), ("20% mais populares", o[-q:])):
        i = idx + corte
        print(f"{nome}: ganhadores da quadra {np.exp(np.median(real[idx])):.2f}x o normal; quadra mediana R$ {np.median(v4[i]):.0f}; "
              f"quina mediana R$ {np.median(v5[i][g5[i] > 0]):.0f}; ganhadores da quina por R$ 10 mi {g5[i].sum() / arr[i].sum() * 1e7:.2f}")
    b = ajustar(X, y)
    ordem = np.argsort(b)
    print("Mais impopulares:", " ".join(f"{n + 1:02}" for n in ordem[:24]))
    print("Mais populares:  ", " ".join(f"{n + 1:02}" for n in ordem[::-1][:24]))
    v = [i for i, n in enumerate(c) if n in VIRADAS]
    m = np.ones(len(c), bool); m[v] = False
    bv = ajustar(X[m], y[m])
    print("Viradas (modelo sem elas): correlação", f"{np.corrcoef(X[v] @ bv, y[v])[0, 1]:+.2f}", "em", len(v))
    for i in v[-4:]:
        print(f"  {c[i]}: previsto {np.exp(X[i] @ bv - (X[m] @ bv).mean()):.2f}x, real {np.exp(y[i]):.2f}x, quadra R$ {v4[i]:.0f}, quina R$ {v5[i]:.0f}")


if __name__ == "__main__":
    main()
