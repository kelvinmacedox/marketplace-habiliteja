#!/usr/bin/env python3
"""Caça ao método "perfeito": milhares de fórmulas sorteadas, com prova final (requer numpy).

Cada fórmula mistura, com pesos ao acaso, frequências em várias janelas, atraso,
vizinhança e transições. As fórmulas são classificadas nos 60% de sorteios mais
antigos e conferidas nos 40% mais novos. Com --controle, repete tudo em loterias
simuladas, onde sabemos que não há nada para achar.
"""
import argparse
from math import sqrt
import numpy as np
from torneio import FONTES, carregar

JAN = (5, 10, 15, 20, 30, 40, 50, 60, 75, 100, 150, 200, 300, 500)


def atributos(x, i, c, ult, trans):
    m = x.shape[1]
    f = [(c[i] - c[max(0, i - w)]) for w in JAN] + [c[i], i - ult, trans[x[i - 1] > 0].sum(0)]
    a = x[i - 1]
    f += [a, np.r_[a[1:], 0] + np.r_[0, a[:-1]]]
    f = np.array(f, float).T
    return (f - f.mean(0)) / (f.std(0) + 1e-9)


def avaliar(s, m, W, ini, rng):
    k = len(s[0])
    x = np.zeros((len(s), m)); x[np.arange(len(s))[:, None], np.array(s)] = 1
    c = np.vstack([np.zeros(m), x.cumsum(0)])
    ult, trans = np.full(m, -1.0), np.zeros((m, m))
    out = np.zeros((len(s) - ini, W.shape[1]), np.int8)
    for i in range(len(s)):
        if i >= ini:
            n = atributos(x, i, c, ult, trans) @ W + rng.random((m, 1)) * 1e-6
            g = np.argpartition(-n, k, axis=0)[:k]
            out[i - ini] = x[i][g].sum(0)
        if i:
            trans[np.ix_(x[i - 1] > 0, x[i] > 0)] += 1
        ult[x[i] > 0] = i
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--formulas", type=int, default=2000)
    p.add_argument("--controle", action="store_true")
    a = p.parse_args()
    r = np.random.default_rng(7)
    F = len(JAN) + 5
    W = r.normal(size=(F, a.formulas)) * (r.random((F, a.formulas)) < .25)
    vazias = ~W.any(0); W[0, vazias] = 1
    W[:, :F] = np.eye(F)              # cada ingrediente sozinho
    W[:, F:2 * F] = -np.eye(F)
    S = np.zeros((2, a.formulas)); V = np.zeros(2); E = np.zeros(2); raros = np.zeros((2, 7, a.formulas))
    for nome in list(FONTES)[1:]:
        arq, m, ini = FONTES[nome]
        s = carregar(arq, m)[1]
        k = len(s[0])
        if a.controle:
            s = [np.sort(r.choice(m, k, replace=False)) for _ in s]
        h = avaliar(s, m, W, ini, r)
        corte = int(len(h) * .6)
        for j, b in enumerate((h[:corte], h[corte:])):
            S[j] += b.sum(0); E[j] += len(b) * k * k / m
            V[j] += len(b) * k * (k / m) * (1 - k / m) * (m - k) / (m - 1)
            if nome == "Mega-Sena":
                for q in range(7):
                    raros[j, q] += (b >= q).sum(0)
    z = (S - E[:, None]) / np.sqrt(V)[:, None]
    ordem = np.argsort(-z[0])
    print(f"{a.formulas} fórmulas; {'loterias SIMULADAS' if a.controle else 'sorteios reais'}")
    print(f"Melhor no treino: {100 * S[0][ordem[0]] / E[0]:.1f}% do acaso (z={z[0][ordem[0]]:+.2f}) "
          f"-> na prova final: {100 * S[1][ordem[0]] / E[1]:.1f}% (z={z[1][ordem[0]]:+.2f})")
    print(f"100 melhores no treino: {100 * S[0][ordem[:100]].mean() / E[0]:.1f}% -> prova: {100 * S[1][ordem[:100]].mean() / E[1]:.1f}%")
    print(f"100 piores no treino:   {100 * S[0][ordem[-100:]].mean() / E[0]:.1f}% -> prova: {100 * S[1][ordem[-100:]].mean() / E[1]:.1f}%")
    print(f"Correlação treino x prova: {np.corrcoef(z)[0, 1]:+.3f}")
    print("Mega-Sena, quadras+ na prova por fórmula: média "
          f"{raros[1, 4].mean():.2f}, 100 melhores {raros[1, 4][ordem[:100]].mean():.2f}; quinas+ no total de todas: "
          f"{int(raros[:, 5].sum())}; senas: {int(raros[:, 6].sum())}")


if __name__ == "__main__":
    main()
