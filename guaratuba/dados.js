/* Lista-base e cardápio. Quantidades para 13 adultos + 2 crianças (14 porções) por 7 dias.
   Preços em reais são estimativas para planejar, não cotação.
   escala: d = pessoas x dias | p = só pessoas (refeição única) | b = quem bebe x dias | bp = quem bebe | f = fixo
   fase:   1 = compra grande, antes de ir | 2 = repor lá, porque estraga ou ocupa geladeira */
(function (g) {
  "use strict";
  var SECOES = [
    ["acougue", "Carnes e peixes"], ["frios", "Frios e laticínios"], ["horti", "Frutas e verduras"],
    ["padaria", "Padaria"], ["merc", "Mercearia"], ["ceia", "Ceia de Ano Novo"],
    ["beb", "Bebidas"], ["alc", "Bebidas alcoólicas"], ["casa", "Casa e limpeza"], ["praia", "Praia e farmacinha"]
  ];
  // nome, quantidade, unidade, passo de arredondamento, escala, fase, preço por unidade
  var L = {
    acougue: [
      ["Carne para churrasco", 6, "kg", .5, "p", 2, 60], ["Linguiça toscana", 3, "kg", .5, "p", 1, 22],
      ["Coxa e sobrecoxa de frango", 5, "kg", .5, "d", 1, 14], ["Peito de frango", 5, "kg", .5, "d", 1, 22],
      ["Carne moída", 2.5, "kg", .5, "d", 1, 38], ["Coxão mole para panela", 3, "kg", .5, "d", 1, 42],
      ["Filé de peixe", 3, "kg", .5, "d", 2, 45], ["Camarão limpo", 2, "kg", .5, "d", 2, 65],
      ["Hambúrguer", 20, "un", 2, "d", 1, 3.5], ["Salsicha", 1.5, "kg", .5, "d", 1, 14]],
    frios: [
      ["Leite", 14, "L", 1, "d", 1, 5.5], ["Queijo mussarela", 2, "kg", .5, "d", 1, 45],
      ["Presunto", 1.5, "kg", .5, "d", 1, 30], ["Ovos", 5, "dz", 1, "d", 1, 13],
      ["Manteiga 500 g", 2, "un", 1, "d", 1, 25], ["Requeijão", 3, "un", 1, "d", 1, 9],
      ["Iogurte", 14, "un", 1, "d", 1, 3.5], ["Creme de leite", 8, "un", 1, "d", 1, 3.5]],
    horti: [
      ["Tomate", 4, "kg", .5, "d", 2, 8], ["Cebola", 3, "kg", .5, "d", 1, 5], ["Alho", .5, "kg", .25, "d", 1, 30],
      ["Batata", 6, "kg", .5, "d", 1, 5.5], ["Cenoura", 2, "kg", .5, "d", 1, 5], ["Alface", 7, "un", 1, "d", 2, 4],
      ["Pepino", 1.5, "kg", .5, "d", 2, 6], ["Repolho", 2, "un", 1, "d", 1, 6], ["Cheiro-verde", 4, "maço", 1, "d", 2, 3.5],
      ["Limão", 3, "kg", .5, "d", 1, 6], ["Banana", 5, "kg", .5, "d", 2, 6], ["Maçã", 2, "kg", .5, "d", 1, 11],
      ["Laranja", 5, "kg", .5, "d", 1, 5], ["Manga", 3, "kg", .5, "d", 2, 8], ["Melancia", 2, "un", 1, "d", 2, 25],
      ["Abacaxi", 3, "un", 1, "d", 2, 9]],
    padaria: [
      ["Pão francês", 150, "un", 10, "d", 2, .9], ["Pão de forma", 4, "pct", 1, "d", 1, 9],
      ["Pão de hambúrguer", 20, "un", 2, "d", 1, 1.6], ["Pão de hot dog", 24, "un", 2, "d", 1, 1.3],
      ["Pão de alho", 3, "pct", 1, "p", 1, 16], ["Bolo pronto", 2, "un", 1, "d", 2, 18]],
    merc: [
      ["Arroz", 8, "kg", 1, "d", 1, 6], ["Feijão", 2, "kg", 1, "d", 1, 8], ["Macarrão 500 g", 6, "pct", 1, "d", 1, 4.5],
      ["Molho de tomate", 8, "un", 1, "d", 1, 3], ["Café 500 g", 3, "pct", 1, "d", 1, 30], ["Filtro de café", 1, "cx", 1, "f", 1, 6],
      ["Açúcar", 3, "kg", 1, "d", 1, 5], ["Sal", 1, "kg", 1, "f", 1, 3], ["Sal grosso", 1, "kg", 1, "f", 1, 4],
      ["Óleo", 3, "un", 1, "d", 1, 8], ["Azeite", 1, "un", 1, "f", 1, 40], ["Vinagre", 1, "un", 1, "f", 1, 4],
      ["Temperos e caldo", 1, "kit", 1, "f", 1, 20], ["Farofa pronta", 3, "pct", 1, "p", 1, 7],
      ["Farinha de mandioca", 1, "kg", 1, "d", 1, 8], ["Farinha de trigo", 1, "kg", 1, "f", 1, 5],
      ["Goma de tapioca", 2, "pct", 1, "d", 1, 8], ["Batata palha", 3, "pct", 1, "d", 1, 12],
      ["Maionese", 2, "un", 1, "d", 1, 10], ["Ketchup", 1, "un", 1, "d", 1, 9], ["Mostarda", 1, "un", 1, "d", 1, 6],
      ["Milho em lata", 4, "un", 1, "d", 1, 4], ["Ervilha em lata", 3, "un", 1, "d", 1, 4],
      ["Leite condensado", 3, "un", 1, "d", 1, 7], ["Achocolatado", 1, "un", 1, "f", 1, 12],
      ["Biscoitos", 8, "pct", 1, "d", 1, 4.5], ["Salgadinho e amendoim", 8, "pct", 1, "d", 1, 9]],
    ceia: [
      ["Pernil temperado", 5, "kg", .5, "p", 1, 24], ["Tender", 2, "kg", .5, "p", 1, 55], ["Lentilha 500 g", 2, "pct", 1, "p", 1, 8],
      ["Uva", 2, "kg", .5, "p", 2, 14], ["Romã", 2, "un", 1, "f", 2, 10], ["Pêssego em calda", 2, "lata", 1, "p", 1, 14],
      ["Uva-passa 200 g", 1, "pct", 1, "f", 1, 9], ["Castanhas e nozes", .5, "kg", .25, "p", 1, 90], ["Panetone", 2, "un", 1, "p", 1, 25],
      ["Espumante sem álcool", 2, "un", 1, "f", 1, 20], ["Sobremesa ou sorvete 2 L", 2, "un", 1, "p", 2, 30]],
    beb: [
      ["Água, galão 20 L", 10, "un", 1, "d", 2, 15], ["Refrigerante 2 L", 14, "un", 1, "d", 1, 10],
      ["Suco 1 L", 14, "un", 1, "d", 1, 8], ["Água de coco 1 L", 6, "un", 1, "d", 1, 12], ["Gelo 5 kg", 10, "saco", 1, "d", 2, 14]],
    alc: [
      ["Cerveja lata 350 ml", 240, "un", 12, "b", 1, 3.5], ["Espumante", 6, "un", 1, "bp", 1, 40],
      ["Vinho", 3, "un", 1, "b", 1, 35], ["Cachaça para caipirinha", 1, "un", 1, "b", 1, 30]],
    casa: [
      ["Carvão 5 kg", 3, "saco", 1, "p", 1, 28], ["Acendedor e fósforo", 1, "kit", 1, "f", 1, 10],
      ["Papel higiênico", 24, "rolo", 4, "d", 1, 1.8], ["Papel-toalha", 6, "rolo", 2, "d", 1, 4], ["Guardanapo", 5, "pct", 1, "d", 1, 4],
      ["Detergente", 3, "un", 1, "d", 1, 3], ["Esponja", 1, "pct", 1, "f", 1, 8], ["Sabão para roupa", 1, "un", 1, "f", 1, 18],
      ["Água sanitária", 1, "un", 1, "f", 1, 6], ["Desinfetante", 1, "un", 1, "f", 1, 9],
      ["Saco de lixo 100 L", 2, "rolo", 1, "d", 1, 18], ["Saco de lixo 30 L", 1, "rolo", 1, "f", 1, 10],
      ["Papel-alumínio", 1, "rolo", 1, "f", 1, 9], ["Copo descartável", 3, "pct", 1, "d", 1, 7],
      ["Pano de prato e de chão", 1, "kit", 1, "f", 1, 20], ["Sabonete", 8, "un", 1, "d", 1, 3]],
    praia: [
      ["Protetor solar", 4, "un", 1, "d", 1, 45], ["Repelente", 3, "un", 1, "d", 1, 20], ["Pós-sol", 1, "un", 1, "f", 1, 30],
      ["Curativos", 1, "cx", 1, "f", 1, 10], ["Soro de reidratação oral", 5, "un", 1, "f", 1, 4], ["Remédios de uso da família", 1, "kit", 1, "f", 1, 40]]
  };
  var CAFE = "Pão, frios, ovos, fruta, café e leite";
  var FESTA = {
    "12-31": [CAFE, "Almoço leve: macarrão ao molho, salada e fruta", "Ceia: pernil, tender, lentilha, arroz, salpicão, farofa e espumante"],
    "01-01": ["Café tarde: panetone, pão e frutas", "Churrasco: carnes, linguiça, pão de alho, arroz, farofa e vinagrete", "Sobras da ceia e do churrasco"]
  };
  var DIAS = [
    [CAFE, "Chegada: cachorro-quente com batata palha", "Macarrão à bolonhesa e salada"],
    [CAFE, "Estrogonofe de frango, arroz e batata palha", "Tapioca e sanduíche natural de frango"],
    [CAFE, "Peixe frito, arroz, pirão e salada", "Hambúrguer na chapa"],
    [CAFE, "Carne de panela, arroz, feijão e salada", "Camarão ao molho com arroz"],
    [CAFE, "Frango assado com batata e arroz", "Limpa-geladeira: omelete, pães e frios"]
  ];
  g.DADOS = { SECOES: SECOES, LISTA: L, CAFE: CAFE, FESTA: FESTA, DIAS: DIAS };
})(typeof self !== "undefined" ? self : globalThis);
if (typeof module !== "undefined") module.exports = globalThis.DADOS;
