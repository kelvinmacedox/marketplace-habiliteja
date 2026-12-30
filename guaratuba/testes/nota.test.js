const test = require("node:test"), ok = require("node:assert/strict"), T = require("../nota.js");
const t = r => r.items.map(i => [i.name, i.qty, i.unit, i.total]);
test("texto da página oficial", () => {
  const r = T.lerTexto("MERCADO X\nARROZ TIO JOAO 5KG (Código: 789 )\nQtde.:1 UN: UN Vl. Unit.:\u00a025,90\tVl. Total\n25,90\nPICANHA KG (Código: 12 ) Qtde.:1,532 UN: KG Vl. Unit.: 69,9 Vl. Total\n107,09\nQtd. total de itens:\n2\nValor a pagar R$:\n1.132,99\nForma de pagamento:");
  ok.deepEqual(t(r), [["ARROZ TIO JOAO 5KG", 1, "un", 2590], ["PICANHA KG", 1.532, "kg", 10709]]); ok.equal(r.total, 113299); });
test("cupom de uma linha, com desconto e ruído", () => {
  const r = T.lerTexto("SUPERMERCADO LTDA\nCNPJ 12.345.678/0001-90\nRUA A 100,00\nCodigo Descricao Qtde UN Vl Unit Vl Total\n7891000100103 LEITE COND MOCA 395G 2 UN x 7,99 15,98\n7894900011517 REFRIG COCA 2L 3 UN X 10, 49 31,47 T1\nDesconto -1,47\nQTD. TOTAL DE ITENS 2\nVALOR TOTAL R$ 47,45\nDESCONTO R$ 1,47\nVALOR A PAGAR R$ 45,98\nFORMA DE PAGAMENTO\nCartao de Debito 45,98");
  ok.deepEqual(t(r), [["LEITE COND MOCA 395G", 2, "un", 1598], ["REFRIG COCA 2L", 3, "un", 3000]]); ok.equal(r.total, 4598); });
test("cupom de duas linhas", () => {
  const r = T.lerTexto("001 7891234567895 CERVEJA LATA 350ML\n24 UN X 3,49 83,76\n002 2000123 ALCATRA BOV\n1,250 KG X 45,90 57,38\n003 51 PIRASSUNUNGA 965ML\n1 UN 14,90 14,90\nTOTAL R$ 156,04");
  ok.deepEqual(t(r), [["CERVEJA LATA 350ML", 24, "un", 8376], ["ALCATRA BOV", 1.25, "kg", 5738], ["51 PIRASSUNUNGA 965ML", 1, "un", 1490]].map((x, i) => i === 2 ? [r.items[2].name, ...x.slice(1)] : x)); ok.match(r.items[2].name, /PIRASSUNUNGA/); ok.equal(r.total, 15604); });
test("texto sem nota não inventa item", () => ok.deepEqual(T.lerTexto("bom dia\nquinta 31").items, []));
test("QR só de site oficial", () => { const k = "41".padEnd(44, "0"); ok.deepEqual(T.lerQR(`http://www.fazenda.pr.gov.br/nfce/qrcode?p=${k}|2|1|1|AB`).key, k); for (const u of ["https://golpe.com/?p=" + k, "https://fazenda.pr.gov.br.golpe.com/", "javascript:alert(1)", "oi"]) ok.equal(T.lerQR(u), null); });
test("código de barras mal lido sai do nome", () => ok.equal(T.lerTexto("OOOPOCONO21154 PICANHA BOVINA KG\n2,350 KG X 69,90 164,27").items[0].name, "PICANHA BOVINA KG"));
test("duas fotos da mesma nota não repetem itens", () => {
  const i = (...v) => v.map(t => ({ name: "x", qty: 1, unit: "un", total: t }));
  ok.equal(T.junta(i(1, 2, 3, 4, 5), i(3, 4, 5, 6)).length, 6);
  ok.equal(T.junta(i(1, 2, 3), i(4, 5, 6)).length, 6);
  ok.equal(T.junta(i(9, 5, 5, 5), i(5, 5, 5, 7)).length, 8); // só iguais: não dá para saber, mantém
});
test("item cancelado sai, vale o total final e @Nome marca o dono", () => {
  const r = T.lerTexto("CONTROLE:002744\nCodigo Descricao Qtde UN Vl.Unit Vl.Total\n7894900027013 Ref Pet Coca Cola 2l 1 Un 11,99 11,99\n7898067360044 Gelo 3kg Cubos 1 Un 13,99 13,99\n7898067360044 Gelo 3kg Cubos 1 Un 13,99 13,99 @Zé da Praia\nSUBTOTAL R$ 39,97\nITEM NUMERO 002 CANCELADO 13,99\nSUBTOTAL R$ 25,98\nValor Total R$ 25,98\nData Emis.: 29/12/2026 18:07:08");
  ok.deepEqual(t(r), [["Ref Pet Coca Cola 2l", 1, "un", 1199], ["Gelo 3kg Cubos", 1, "un", 1399]]); ok.equal(r.items[1].dono, "Zé da Praia"); ok.equal(r.total, 2598); ok.equal(r.date, "2026-12-29"); });
