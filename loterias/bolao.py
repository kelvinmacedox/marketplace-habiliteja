#!/usr/bin/env python3
"""Monta e testa bolões da Mega-Sena com dezenas impopulares, sem as mais frias (requer numpy).

  bolao.py montar --apostas 8 --dezenas 7
  bolao.py testar                quadras, quinas e reais que cada escolha teria dado
"""
import argparse
from itertools import combinations
from math import comb
import numpy as np
from popularidade import ajustar, dados, sem_tendencia


def molde(apostas, dezenas, conjunto, r, tentativas=4000):
    """Distribui as posições 0..conjunto-1 por igual, com o mínimo de repetição entre apostas."""
    melhor = None
    for _ in range(tentativas):
        uso, T = np.zeros(conjunto), []
        for _ in range(apostas):
            t = np.lexsort((r.random(conjunto), uso))[:dezenas]
            uso[t] += 1
            T.append(frozenset(t.tolist()))
        pares = [len(a & b) for a, b in combinations(T, 2)] or [0]
        nota = (max(pares), sum(x * x for x in pares))
        if len(set(T)) == apostas and (melhor is None or nota < melhor[0]):
            melhor = nota, T
    return melhor[1]


def combinada(b, recentes, conjunto, r):
    """Das dezenas mais impopulares (conjunto + 6), descarta as 6 mais frias dos últimos 50 sorteios."""
    cand = np.argsort(b)[:min(60, conjunto + 6)]
    return cand[np.argsort(-(recentes[cand] + r.random(len(cand)) * .5))][:conjunto]


def premios(h, dezenas):
    """(quadras, quinas, senas) de uma aposta com h acertos."""
    f = dezenas - h
    return [comb(h, j) * comb(f, 6 - j) if 6 - j <= f else 0 for j in (4, 5, 6)]


def chances(T, dezenas, r, n=400000):
    M = np.zeros((len(T), 60), np.int8)
    for i, t in enumerate(T):
        M[i, list(t)] = 1
    g = np.argpartition(r.random((n, 60)), 6, axis=1)[:, :6]
    h = np.zeros(n, int)
    for t in M:
        h = np.maximum(h, t[g].sum(1))
    return (h >= 4).mean(), (h >= 5).mean()


def testar(r, apostas=8, dezenas=7, conjunto=28, inicio=1500, rep=30):
    L, c, X, y = dados()
    v5 = np.array([float(l["quina_valor"]) for l in L]); v4 = np.array([float(l["quadra_valor"]) for l in L])
    arr = np.array([float(l["arrecadado"]) for l in L])
    moldes = [np.array([sorted(t) for t in molde(apostas, dezenas, conjunto, r, 60)]) for _ in range(rep)]
    tab = np.array([premios(h, dezenas) for h in range(7)])
    nomes = ("combinada", "impopulares", "quentes 50", "ao acaso", "populares")
    tot = {n: np.zeros(4) for n in nomes}
    alvos = np.flatnonzero(c >= inicio)
    for i in alvos:
        if i == alvos[0] or i % 50 == 0:
            a = np.flatnonzero(c[:i] >= 1000)
            b = ajustar(X[a], sem_tendencia(y[a]))       # só o passado
        ordem = {"combinada": combinada(b, X[max(0, i - 50):i].sum(0), conjunto, r), "impopulares": np.argsort(b), "populares": np.argsort(-b),
                 "quentes 50": np.argsort(-(X[max(0, i - 50):i].sum(0) + r.random(60) * .5))}
        for n in nomes:
            for M in moldes:
                o = ordem[n] if n in ordem else r.permutation(60)
                pool = r.permutation(o[:conjunto])
                h = X[i][pool[M]].sum(1).astype(int)
                q4, q5, q6 = tab[h].sum(0)
                tot[n] += q4, q5, q6, (q4 * v4[i] + q5 * v5[i])
    print(f"Bolão de {apostas}x{dezenas} dezenas em {len(alvos)} concursos ({c[alvos[0]]} a {c[-1]}), média de {rep} montagens")
    p = [comb(6, j) * comb(54, 6 - j) / comb(60, 6) * apostas * comb(dezenas, 6) * len(alvos) for j in (4, 5)]
    print(f"Esperado ao acaso: {p[0]:.1f} quadras e {p[1]:.2f} quinas")
    for n in nomes:
        q4, q5, q6, rs = tot[n] / rep
        print(f"{n:12} quadras {q4:6.1f}  quinas {q5:5.2f}  senas {q6:.3f}  recebido em quadra+quina R$ {rs:,.0f}")


def montar(r, apostas, dezenas, conjunto):
    L, c, X, y = dados()
    a = c >= 1000
    b = ajustar(X[a], sem_tendencia(y[a]))
    pool = combinada(b, X[-50:].sum(0), conjunto, r)
    print('Dezenas usadas:', ' '.join(f'{n + 1:02}' for n in sorted(pool)))
    melhor = None
    for _ in range(300):                       # equilibra e evita sequências
        T = [frozenset(int(pool[j]) for j in t) for t in molde(apostas, dezenas, conjunto, r, 40)]
        seq = max(sum(n + 1 in t for n in t) for t in T)
        maxp = max(len(p & q) for p, q in combinations(T, 2)) if apostas > 1 else 0
        nota = (maxp, seq, np.ptp([sum(b[n] for n in t) for t in T]))
        if melhor is None or nota < melhor[0]:
            melhor = nota, T
    T = melhor[1]
    for t in T:
        print(" - ".join(f"{n + 1:02}" for n in sorted(t)))
    jogos = {j for t in T for j in combinations(sorted(t), 6)}
    q4, q5 = chances(T, dezenas, r)
    media = X[a].dot(b).mean()
    pag = np.mean([np.exp(sum(b[n] for n in j) - media) for j in jogos])
    print(f"{len(jogos)} jogos distintos; R$ {6 * apostas * comb(dezenas, 6)}; sena 1 em {comb(60, 6) / len(jogos):,.0f}; "
          f"quadra ou mais 1 em {1 / q4:.0f}; quina ou mais 1 em {1 / q5:,.0f}")
    print(f"Ganhadores esperados se um destes jogos sair: {pag:.2f}x o normal")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("cmd", choices=("montar", "testar"))
    p.add_argument("--apostas", type=int, default=8)
    p.add_argument("--dezenas", type=int, default=7)
    p.add_argument("--conjunto", type=int, default=28, help="quantas dezenas impopulares usar")
    p.add_argument("--semente", type=int, default=2027)
    a = p.parse_args()
    if not (6 <= a.dezenas <= 20 and a.dezenas <= a.conjunto <= 60 and a.apostas >= 1):
        p.error("valores fora do permitido")
    r = np.random.default_rng(a.semente)
    testar(r, a.apostas, a.dezenas, a.conjunto) if a.cmd == "testar" else montar(r, a.apostas, a.dezenas, a.conjunto)


if __name__ == "__main__":
    main()
