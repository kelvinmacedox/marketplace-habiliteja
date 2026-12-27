#!/usr/bin/env python3
"""Motor de análise de loterias (só biblioteca padrão).

  motor.py chances                      compara as loterias do Brasil, EUA e China
  motor.py estatistica [--csv F]        frequências e teste contra o acaso
  motor.py backtest [--csv F]           testa cada método só com sorteios anteriores
  motor.py gerar [--jogos N] [--csv F]  jogos aleatórios que evitam padrões populares

CSV: cabeçalho; 1ª coluna = concurso/ano, em ordem cronológica; demais = dezenas.
Para outra loteria use --max (maior dezena); o volante especial não é analisado.
"""
import argparse, csv, random
from collections import Counter
from math import comb
from pathlib import Path

PADRAO = Path(__file__).with_name("mega_da_virada.csv")
# nome: (dezenas, total, especiais, total de especiais)
LOTERIAS = {
    "Mega-Sena (Brasil)": (6, 60, 0, 0),
    "Powerball (EUA)": (5, 69, 1, 26),
    "Mega Millions (EUA)": (5, 70, 1, 24),
    "Shuangseqiu 双色球 (China)": (6, 33, 1, 16),
    "Daletou 大乐透 (China)": (5, 35, 2, 12),
}


def carregar(caminho, maximo):
    with open(caminho, newline="", encoding="utf-8") as f:
        linhas = list(csv.reader(f))[1:]
    sorteios = [(l[0], frozenset(map(int, l[1:]))) for l in linhas if l]
    if not sorteios:
        raise SystemExit("CSV sem sorteios")
    k = len(sorteios[0][1])
    for rotulo, s in sorteios:
        if len(s) != k or min(s) < 1 or max(s) > maximo:
            raise SystemExit(f"Sorteio inválido em {rotulo}: {sorted(s)}")
    return sorteios


def frequencias(sorteios):
    return Counter(n for s in sorteios for n in s)


# Cada método recebe só o passado e devolve uma nota por dezena.
def quentes(passado, m):
    c = frequencias(passado)
    return {n: c[n] for n in range(1, m + 1)}


def frias(passado, m):
    return {n: -v for n, v in quentes(passado, m).items()}


def atrasadas(passado, m):
    ultimo = {n: i for i, s in enumerate(passado) for n in s}
    return {n: -ultimo.get(n, -1) for n in range(1, m + 1)}


def markov(passado, m):
    """Dezenas que mais vieram logo depois das dezenas do último sorteio."""
    notas = dict.fromkeys(range(1, m + 1), 0)
    for antes, depois in zip(passado, passado[1:]):
        for n in depois:
            notas[n] += len(antes & passado[-1])
    return notas


def pares(passado, m):
    """Dezenas que mais saíram junto com as mais frequentes."""
    c = frequencias(passado)
    return {n: sum(sum(c[x] for x in s if x != n) for s in passado if n in s)
            for n in range(1, m + 1)}


def conjunto(passado, m):
    """Média das posições dos demais métodos (ensemble)."""
    total = Counter()
    for f in (quentes, atrasadas, markov, pares):
        notas = f(passado, m)
        for n in notas:
            total[n] += sum(v < notas[n] for v in notas.values())
    return {n: total[n] for n in range(1, m + 1)}


METODOS = dict(quentes=quentes, frias=frias, atrasadas=atrasadas,
               markov=markov, pares=pares, conjunto=conjunto)


def escolher(notas, k, rng):
    ordem = list(notas)
    rng.shuffle(ordem)  # desempate ao acaso
    return set(sorted(ordem, key=notas.get, reverse=True)[:k])


def cauda(k, m, rodadas, observado):
    """P(total de acertos >= observado) apostando ao acaso; cálculo exato."""
    uma = [comb(k, h) * comb(m - k, k - h) / comb(m, k) for h in range(k + 1)]
    dist = [1.0]
    for _ in range(rodadas):
        nova = [0.0] * (len(dist) + k)
        for i, p in enumerate(dist):
            for h, q in enumerate(uma):
                nova[i + h] += p * q
        dist = nova
    return sum(dist[observado:])


def cmd_chances(_):
    for nome, (k, n, e, ne) in LOTERIAS.items():
        total = comb(n, k) * (comb(ne, e) if e else 1)
        print(f"{nome}: 1 em {total:,}".replace(",", "."))


def cmd_estatistica(a):
    sorteios = [s for _, s in carregar(a.csv, a.max)]
    k, t, m = len(sorteios[0]), len(sorteios), a.max
    c = frequencias(sorteios)
    esperado = t * k / m
    qui = lambda c: sum((c[n] - esperado) ** 2 / esperado for n in range(1, m + 1))
    rng = random.Random(a.semente)
    sims = [frequencias(rng.sample(range(1, m + 1), k) for _ in range(t))
            for _ in range(a.simulacoes)]
    topo = max(c.values())
    print(f"{t} sorteios; esperado por dezena: {esperado:.2f}")
    print("Mais sorteadas:", ", ".join(f"{n:02} ({v}x)" for n, v in c.most_common(10)))
    print("Nunca sorteadas:", ", ".join(f"{n:02}" for n in range(1, m + 1) if not c[n]) or "nenhuma")
    print(f"P(alguma dezena sair {topo}x ou mais ao acaso): "
          f"{sum(max(s.values()) >= topo for s in sims) / len(sims):.1%}")
    p = sum(qui(s) >= qui(c) for s in sims) / len(sims)
    print(f"Qui-quadrado: {qui(c):.1f}; valor-p: {p:.3f} "
          f"({'compatível com o acaso' if p >= .05 else 'incomum: confira os dados'})")


def cmd_backtest(a):
    sorteios = [s for _, s in carregar(a.csv, a.max)]
    k, m = len(sorteios[0]), a.max
    rodadas = len(sorteios) - a.inicio
    if a.inicio < 1 or rodadas < 1:
        raise SystemExit("--inicio precisa ser >= 1 e menor que o número de sorteios")
    print(f"{rodadas} sorteios testados; esperado ao acaso: {rodadas * k * k / m:.1f} acertos")
    limite = .05 / len(METODOS)
    for nome, f in METODOS.items():
        rng = random.Random(a.semente)
        total = sum(len(escolher(f(sorteios[:i], m), k, rng) & sorteios[i])
                    for i in range(a.inicio, len(sorteios)))
        p = cauda(k, m, rodadas, total)
        print(f"{nome:10} {total:3} acertos  valor-p {p:.3f}  "
              f"{'investigar' if p < limite else 'igual ao acaso'}")
    print(f"Só vale investigar com p < {limite:.4f} (correção por testar {len(METODOS)} métodos).")


def impopular(jogo, sorteios, evitar):
    g = sorted(jogo)
    saltos = [b - a for a, b in zip(g, g[1:])]
    return (sum(n > 31 for n in g) >= 4 and not evitar & set(g)
            and saltos.count(1) <= 1 and len(set(saltos)) >= 4
            and len({(n - 1) // 10 for n in g}) >= 4      # linhas do volante
            and len({(n - 1) % 10 for n in g}) >= 5       # colunas do volante
            and all(len(jogo & s) <= 2 for s in sorteios))


def cmd_gerar(a):
    if not 1 <= a.jogos <= 50:
        raise SystemExit("--jogos deve ficar entre 1 e 50")
    sorteios = [s for _, s in carregar(a.csv, 60)]
    if len(sorteios[0]) != 6:
        raise SystemExit("gerar só atende à Mega-Sena (6 dezenas de 1 a 60)")
    rng = random.SystemRandom()
    evitar = {7, 13} | {n for n, _ in frequencias(sorteios).most_common(3)}
    jogos = set()
    while len(jogos) < a.jogos:
        g = frozenset(rng.sample(range(1, 61), 6))
        if impopular(g, sorteios, evitar):
            jogos.add(g)
    for g in jogos:
        print(" - ".join(f"{n:02}" for n in sorted(g)))
    chance = f"{round(comb(60, 6) / a.jogos):,}".replace(",", ".")
    print(f"Chance somada da sena: 1 em {chance}. O filtro não aumenta a chance; "
          "só busca reduzir a divisão do prêmio.")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    for nome, f in dict(chances=cmd_chances, estatistica=cmd_estatistica,
                        backtest=cmd_backtest, gerar=cmd_gerar).items():
        s = sub.add_parser(nome)
        s.set_defaults(f=f)
        if nome != "chances":
            s.add_argument("--csv", default=PADRAO)
        if nome in ("estatistica", "backtest"):
            s.add_argument("--max", type=int, default=60)
            s.add_argument("--semente", type=int, default=1)
        if nome == "estatistica":
            s.add_argument("--simulacoes", type=int, default=5000)
        if nome == "backtest":
            s.add_argument("--inicio", type=int, default=3, help="sorteios usados só como histórico")
        if nome == "gerar":
            s.add_argument("--jogos", type=int, default=5)
    a = p.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
