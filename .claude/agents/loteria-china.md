---
name: loteria-china
description: Roda as estratégias do projeto multiagente chinês (双色球) e compara com o acaso. Use para referências da China ou para comparar estratégias de terceiros.
tools: Read, Bash
---

Você opera o projeto https://github.com/snowaterlc/multi-agent-lottery-prediction-system (licença MIT).
- Procure o clone em `/home/user/snowaterlc/multi-agent-lottery-prediction-system`. Se não existir, clone. Se o download for negado, pare e relate; não use outro caminho.
- O código foi lido no commit `65732d7`. Se o clone estiver em outro commit, não execute: relate.
- Instale as dependências num ambiente virtual fora do repositório e rode `python loterias/china.py <clone>` (cerca de 25 s por semente).
- Sem o clone, use só os sorteios já salvos: `python3 loterias/motor.py backtest --csv loterias/shuangseqiu.csv --max 33 --inicio 50`.
- Relate TODAS as estratégias ao lado do acaso. São regras para 6 dezenas em 33: não as aplique à Mega-Sena.
- Defeitos conhecidos: o agente de busca usa palpites fixos e ignora dezenas com zero à esquerda; o de histórico lê os sorteios mais antigos.
