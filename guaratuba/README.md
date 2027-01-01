# Viagem Guaratuba

App de celular para controlar o dinheiro da viagem: saldo do caixa, gastos com motivo e quem pagou, leitura de nota fiscal, acerto e relatório em PDF. Os dados ficam só no aparelho.

## Como o caixa funciona

- Começa com R$ 1.592,00 (muda em Caixa > Dinheiro colocado no caixa).
- Compra de mercado desconta do caixa primeiro. O que passar do saldo fica como pago do bolso de quem comprou.
- Só a parte paga do bolso (gasto pessoal) é dividida. A aba Divisão mostra quanto cada pessoa paga ou recebe; toque no nome para ver a conta.
- Item marcado com uma pessoa em "Para quem" sai do caixa e fica só na conta dela.
- Família: a parte de todos é somada e o pagador acerta por eles (Grupo > Famílias).
- "Quem participou" tira da divisão de um gasto a família que não estava.
- Verde-mar é sempre caixa e laranja é sempre gasto pessoal, no app e no PDF.

## Colocar no ar (uma vez)

1. No GitHub, abra **Settings > Pages** deste repositório.
2. Em **Branch**, escolha a branch que contém esta pasta, pasta `/ (root)`, e toque em **Save**.
3. Espere cerca de um minuto e abra `https://kelvinmacedox.github.io/marketplace-habiliteja/guaratuba/` no celular.

**Android (Chrome):** Grupo > Instalar no celular. **iPhone (Safari):** Compartilhar > Adicionar à Tela de Início, e preencha os dados pelo ícone.

Abra uma vez com internet e espere aparecer em Grupo "Pronto: o app e o leitor de notas funcionam sem internet".

## Leitura da nota

- Foto: lida no próprio celular com Tesseract, sem internet. Sempre confira os itens antes de salvar.
- Nota comprida ou de letra miúda: o leitor do celular erra bastante. Prefira o QR Code.
- QR Code (com internet): a câmera lê o código e o app tenta buscar a página oficial. Se o site não permitir, ele abre a página para copiar e colar.
- Na versão publicada dentro do Claude, quem lê a foto é o Claude.

## Mudar o app

- `nucleo.js`: contas do caixa, divisão, acerto e backup. `nota.js`: leitura da nota. `relatorio.js`: PDF em A5, com a fonte de `fonte/pdf.js`. `app.js` e `app.css`: telas.
- `sw.js` e `app.js`: aumente `VERSAO` nos dois a cada publicação, senão os celulares continuam com a versão antiga.
- `libs/`: jsPDF 4.2.1 (MIT), zxing-wasm 3.1.0 (MIT) e Tesseract.js 7.0.0 (Apache 2.0). Fonte Gabarito (SIL OFL).

Testes: `node --test testes/*.test.js` e `node testes/app.e2e.js` (precisa do Playwright). `python3 testes/unico.py saida.html` gera a versão de um arquivo só.
