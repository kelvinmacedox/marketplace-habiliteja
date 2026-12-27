#!/usr/bin/env python3
"""Testa contra o acaso as estratégias do projeto chinês (双色球, licença MIT):
https://github.com/snowaterlc/multi-agent-lottery-prediction-system (commit 65732d7)

  china.py <pasta do clone> [--sementes N]

Requer pandas, scikit-learn, pydantic, pydantic-settings e openai. Não usa rede
nem chave de API: as estratégias que chamam IA externa ficam de fora.
"""
import argparse, csv, random, sys, warnings
from math import sqrt
from pathlib import Path

HISTORICO = 50  # sorteios usados só como passado, como no projeto original


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("clone", type=Path)
    p.add_argument("--sementes", type=int, default=3)
    a = p.parse_args()
    if a.sementes < 1:
        p.error("--sementes deve ser >= 1")
    sys.path.insert(0, str(a.clone.resolve()))
    warnings.filterwarnings("ignore")
    from lettey.domain.models import Draw
    from lettey.strategies.loader import load_strategies

    with open(a.clone / "双色球.csv", encoding="utf-8-sig", newline="") as f:
        sorteios = sorted((Draw(issue=l["期号"], date=l["开奖日期"], blue=int(l["蓝球"]),
                                reds=tuple(int(l[f"r{i}"]) for i in range(1, 7)))
                           for l in csv.DictReader(f)), key=lambda d: d.issue)
    n = len(sorteios) - HISTORICO
    media = 36 / 33
    # desvio dos acertos num sorteio (hipergeométrica: 6 dezenas em 33)
    erro = sqrt(6 * (6 / 33) * (27 / 33) * (27 / 32) / n)
    print(f"{n} sorteios, {a.sementes} semente(s). Acaso: {media:.3f} vermelhas e 6,25% de azul")
    for nome, cls in load_strategies().items():
        if cls.prediction_only:
            continue
        reds = azul = 0
        for s in range(a.sementes):
            rng = random.Random(s)
            for i in range(HISTORICO, len(sorteios)):
                pr = cls().predict(sorteios[:i], rng)
                reds += len(set(pr.reds) & set(sorteios[i].reds))
                azul += pr.blue == sorteios[i].blue
        m = reds / n / a.sementes
        # erro de uma semente só: as sementes repetem os mesmos sorteios
        z = (m - media) / erro
        print(f"{nome:10} {m:.3f} vermelhas  azul {azul / n / a.sementes:.1%}  z={z:+.2f}  "
              f"{'investigar' if z > 2.4 else 'igual ao acaso'}")


if __name__ == "__main__":
    main()
