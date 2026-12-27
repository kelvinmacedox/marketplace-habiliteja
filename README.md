# marketplace-habiliteja
Projeto criado via Lasy - marketplace-habiliteja

## Análise de loterias

`/cerebro <pedido>` no Claude Code aciona o agente chefe, que delega aos agentes `loteria-*` de `.claude/agents/`.
O motor também roda sozinho: `python3 loterias/motor.py --help`.
Nenhum método aqui prevê sorteios.

Fontes dos dados em `loterias/` (27/12/2026): Mega-Sena, loteriascaixa-api.herokuapp.com (não oficial);
Powerball desde 07/10/2015 e Mega Millions desde 31/10/2017, data.ny.gov (oficial de Nova York);
双色球, projeto snowaterlc (MIT). Só as dezenas principais, sem a bola especial.
