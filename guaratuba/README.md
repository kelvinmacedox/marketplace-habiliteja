# Viagem Guaratuba

App de celular, sem internet e sem cadastro, para a semana de Ano Novo: lista de mercado, cardápio, gastos e acerto entre as pessoas. Os dados ficam só no aparelho.

## Colocar no ar (uma vez)

1. No GitHub, abra **Settings > Pages** deste repositório.
2. Em **Branch**, escolha a branch que contém esta pasta, pasta `/ (root)`, e toque em **Save**.
3. Espere cerca de um minuto e abra `https://kelvinmacedox.github.io/marketplace-habiliteja/guaratuba/` no celular.

## Instalar no celular

- **Android (Chrome):** aba Grupo > Instalar no celular, ou menu > Adicionar à tela inicial.
- **iPhone (Safari):** Compartilhar > Adicionar à Tela de Início. Preencha os dados pelo ícone, não pelo Safari.

Abra uma vez com internet e confira em Grupo se aparece "Pronto: o app já abre sem internet".

## Mudar o app

- `dados.js`: itens, quantidades, preços estimados e cardápio.
- `nucleo.js`: contas (quantidade, divisão, acerto, backup).
- `app.js` e `app.css`: telas.
- `sw.js`: aumente `VERSAO` a cada publicação, senão os celulares continuam com a versão antiga.

Testes: `node --test testes/nucleo.test.js` e `node testes/app.e2e.js` (precisa do Playwright).

`python3 testes/unico.py saida.html` junta tudo em um arquivo só, para demonstração.

Fonte Gabarito sob licença SIL OFL (`fonte/LICENSE.txt`).
