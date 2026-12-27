#!/usr/bin/env python3
"""Campeonato de métodos "voltando no tempo" (requer numpy).

Em cada sorteio, os métodos só veem os sorteios anteriores. Depois compara o total
de acertos com o acaso, escolhe o campeão na 1ª metade de cada loteria e confere
se ele se mantém na 2ª metade.

  torneio.py                usa os CSVs existentes em loterias/
  torneio.py --sementes N   repetições (desempates e métodos com sorteio)
"""
import argparse, csv
from collections import deque
from math import comb, erf, sqrt
from pathlib import Path
import numpy as np

AQUI = Path(__file__).parent
# nome: (arquivo, maior dezena, sorteios iniciais só como histórico)
FONTES = {
    "Virada": ("mega_da_virada.csv", 60, 3),
    "Mega-Sena": ("megasena.csv", 60, 50),
    "China": ("shuangseqiu.csv", 33, 50),
    "Powerball": ("powerball.csv", 69, 50),
    "MegaMillions": ("megamillions.csv", 70, 50),
}


def carregar(arquivo, m):
    with open(AQUI / arquivo, newline="", encoding="utf-8") as f:
        linhas = [l for l in list(csv.reader(f))[1:] if l]
    out = [np.array(sorted(map(int, l[1:]))) - 1 for l in linhas]
    k = len(out[0])
    for l, s in zip(linhas, out):
        if len(set(s)) != k or s[0] < 0 or s[-1] >= m:
            raise SystemExit(f"{arquivo}: sorteio inválido em {l[0]}")
    return [l[0] for l in linhas], out


class Historico:
    """Resumo do passado, atualizado depois de cada previsão."""

    def __init__(self, m, k, seed):
        self.m, self.k, self.t = m, k, 0
        self.freq = np.zeros(m)
        self.ultimo = np.full(m, -1.0)
        self.transicao = np.zeros((m, m))
        self.juntas = np.zeros((m, m))
        self.posicao = np.zeros((k, m))
        self.recentes = deque(maxlen=50)
        self.somas = []
        r = np.random.default_rng(seed)
        self.reg = np.zeros(7)                       # regressão logística
        self.w1, self.w2 = r.normal(0, .3, (7, 12)), np.zeros(13)  # rede neural

    def atributos(self):
        def taxa(n):
            v = np.zeros(self.m)
            for s in list(self.recentes)[-n:]:
                v[s] += 1
            return v / max(1, min(n, len(self.recentes)))
        p = self.k / self.m
        ult = self.recentes[-1]
        ind = np.zeros(self.m); ind[ult] = 1
        viz = np.zeros(self.m); viz[[x for n in ult for x in (n - 1, n + 1) if 0 <= x < self.m]] = 1
        tr = self.transicao[ult].sum(0)
        return np.column_stack([np.ones(self.m), self.freq / self.t / p - 1, taxa(10) / p - 1,
                                taxa(50) / p - 1, np.minimum((self.t - self.ultimo) * p, 5) - 1,
                                ind + viz, tr / max(tr.mean(), 1e-9) - 1])

    def rede(self, x):
        h = np.tanh(x @ self.w1)
        h = np.column_stack([h, np.ones(len(h))])
        return h, 1 / (1 + np.exp(-np.clip(h @ self.w2, -30, 30)))

    def aprender(self, s):
        if self.t:
            y = np.zeros(self.m); y[s] = 1
            x = self.atributos()
            passo = .05
            self.reg -= passo * x.T @ (1 / (1 + np.exp(-np.clip(x @ self.reg, -30, 30))) - y) / self.m
            h, p = self.rede(x)
            e = p - y
            g = (e[:, None] * self.w2[:-1]) * (1 - h[:, :-1] ** 2)
            self.w2 -= passo * h.T @ e / self.m
            self.w1 -= passo * x.T @ g / self.m
            self.transicao[np.ix_(self.recentes[-1], s)] += 1
        self.freq[s] += 1
        self.ultimo[s] = self.t
        self.juntas[np.ix_(s, s)] += 1
        self.juntas[s, s] = 0
        self.posicao[np.arange(self.k), s] += 1
        self.recentes.append(s)
        self.somas.append(s.sum())
        self.t += 1


def topo(notas, k, r):
    return np.lexsort((r.random(len(notas)), -notas))[:k]


def posto(v):
    return np.searchsorted(np.sort(v), v)


def recente(h, n=50):
    v = np.zeros(h.m)
    for s in list(h.recentes)[-n:]:
        v[s] += 1
    return v


def m_conjunto(h, r):
    return topo(sum(map(posto, (h.freq, -h.ultimo, h.transicao[h.recentes[-1]].sum(0), h.juntas @ h.freq))), h.k, r)


def m_eliminacao(h, r):
    fora = {x for n in h.recentes[-1] for x in (n - 1, n, n + 1)}
    fora |= set(np.flatnonzero(recente(h, 10) == 0)) if h.t >= 10 else set()
    vivos = [n for n in range(h.m) if n not in fora]
    return r.choice(vivos if len(vivos) >= h.k else h.m, h.k, replace=False)


def m_formato(h, r):
    media, dp = np.mean(h.somas), np.std(h.somas) + 1
    for _ in range(300):
        g = r.choice(h.m, h.k, replace=False)
        pares = (g % 2).sum()
        if abs(g.sum() - media) <= .7 * dp and 2 <= pares <= h.k - 2 + (h.k == 5) \
                and len(set(g * 3 // h.m)) == 3 and np.bincount(g % 10).max() <= 2:
            break
    return g


def m_mistura(h, r):
    o = np.lexsort((r.random(h.m), -recente(h)))
    t = h.m // 3
    q = (h.k - h.k // 3 * 2, h.k // 3, h.k // 3)
    return np.concatenate([r.choice(f, n, replace=False) for f, n in zip((o[:t], o[t:2 * t], o[2 * t:]), q)])


def m_posicao(h, r):
    g = []
    for i in range(h.k):
        v = h.posicao[i] + r.random(h.m) * .5
        v[g] = -1
        g.append(int(v.argmax()))
    return np.array(g)


def m_impopular(h, r):
    altas = np.arange(31, h.m)
    a = min(h.k - 2, len(altas)) if h.m > 40 else 0
    g = list(r.choice(altas, a, replace=False)) if a else []
    resto = [n for n in range(h.m) if n not in g]
    return np.array(g + list(r.choice(resto, h.k - a, replace=False)))


METODOS = {
    "aleatorio": lambda h, r: r.choice(h.m, h.k, replace=False),
    "quentes": lambda h, r: topo(h.freq, h.k, r),
    "quentes_recentes": lambda h, r: topo(recente(h), h.k, r),
    "frias": lambda h, r: topo(-h.freq, h.k, r),
    "atrasadas": lambda h, r: topo(-h.ultimo, h.k, r),
    "markov": lambda h, r: topo(h.transicao[h.recentes[-1]].sum(0), h.k, r),
    "pares": lambda h, r: topo(h.juntas @ h.freq, h.k, r),
    "posicao": m_posicao,
    "eliminacao": m_eliminacao,
    "formato": m_formato,
    "mistura_quente_fria": m_mistura,
    "conjunto": m_conjunto,
    "repetir_ultimo": lambda h, r: h.recentes[-1],
    "impopular": m_impopular,
    "regressao": lambda h, r: topo(h.atributos() @ h.reg, h.k, r),
    "rede_neural": lambda h, r: topo(h.rede(h.atributos())[1], h.k, r),
}


def rodar(sorteios, m, alvo, sementes):
    """Matriz [método, sorteio-alvo] com a média de acertos."""
    k = len(sorteios[0])
    alvo = {i: j for j, i in enumerate(alvo)}
    res = np.zeros((len(METODOS), len(alvo)))
    for seed in range(sementes):
        r = np.random.default_rng(seed)
        h = Historico(m, k, seed)
        for i, s in enumerate(sorteios):
            if i in alvo:
                real = set(s.tolist())
                for a, f in enumerate(METODOS.values()):
                    g = set(np.asarray(f(h, r)).tolist())
                    assert len(g) == k
                    res[a, alvo[i]] += len(g & real)
            h.aprender(s)
    return res / sementes


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--sementes", type=int, default=3)
    a = p.parse_args()
    nomes, blocos = list(METODOS), []
    for loteria, (arq, m, ini) in FONTES.items():
        if not (AQUI / arq).exists():
            print(f"[{loteria}: sem {arq}]")
            continue
        rot, sorteios = carregar(arq, m)
        alvo, mult = range(ini, len(sorteios)), 1
        if loteria == "Virada" and (AQUI / "megasena.csv").exists():
            # usa todo concurso anterior a cada Virada
            viradas = {tuple(s) for s in sorteios}
            rot, sorteios = carregar("megasena.csv", m)
            alvo, mult = [i for i, s in enumerate(sorteios) if tuple(s) in viradas], 5
        k = len(sorteios[0])
        res = rodar(sorteios, m, alvo, a.sementes * mult)
        blocos.append((loteria, res, k * k / m, k * (k / m) * (1 - k / m) * (m - k) / (m - 1)))
        print(f"{loteria}: {len(alvo)} sorteios testados ({rot[alvo[0]]} a {rot[alvo[-1]]})", flush=True)
    # as Viradas já estão dentro da Mega-Sena completa: não contar duas vezes
    soma = [b for b in blocos if not (b[0] == "Virada" and any(x[0] == "Mega-Sena" for x in blocos))]

    def z(partes):
        return (sum((r - e).sum(1) for _, r, e, _ in partes)
                / sqrt(sum(r.shape[1] * v for _, r, _, v in partes)))
    geral = z(soma)
    print("\nAcertos como % do acaso (100 = sorte pura)")
    print(f"{'método':20}" + "".join(f"{b[0]:>13}" for b in blocos) + f"{'TOTAL':>9}{'z':>7}{'p':>7}")
    esperado = sum(r.shape[1] * e for _, r, e, _ in soma)
    for i in np.argsort(-geral):
        col = "".join(f"{100 * r[i].mean() / e:13.1f}" for _, r, e, _ in blocos)
        tot = 100 * sum(r[i].sum() for _, r, _, _ in soma) / esperado
        print(f"{nomes[i]:20}{col}{tot:9.1f}{geral[i]:7.2f}{.5 * (1 - erf(geral[i] / sqrt(2))):7.3f}")
    p1 = .5 * (1 - erf(geral.max() / sqrt(2)))
    print(f"\nChance de o melhor entre {len(nomes)} métodos parecer tão bom só por sorte: "
          f"até {1 - (1 - p1) ** len(nomes):.0%}")
    ini = z([(n, r[:, :r.shape[1] // 2], e, v) for n, r, e, v in soma])
    fim = z([(n, r[:, r.shape[1] // 2:], e, v) for n, r, e, v in soma])
    c = int(ini.argmax())
    print(f"Prova real: campeão da 1ª metade = {nomes[c]} (z={ini[c]:+.2f}); na 2ª metade z={fim[c]:+.2f}, "
          f"{int((fim > fim[c]).sum()) + 1}º de {len(nomes)}")


if __name__ == "__main__":
    main()
