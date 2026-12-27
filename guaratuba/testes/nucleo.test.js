const test = require("node:test"), ok = require("node:assert/strict");
const N = require("../nucleo.js");
const nova = () => N.novaViagem({ name: "T", start: "2026-12-28", end: "2027-01-03", adults: 13, kids: 2 });
const gasto = (v, o) => v.expenses.push({ id: N.uid(), desc: "x", cat: "merc", date: v.start, parts: null, ...o });
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
/* aplica os pagamentos sugeridos e confere que todos zeram */
const quita = v => { N.acerto(v).forEach(t => v.moves.push({ id: N.uid(), from: t.from.rep, to: t.to.rep, amount: t.amount, date: v.start, kind: "acerto" })); N.saldos(v).forEach(s => ok.equal(s.net, 0)); };

test("7 dias para o grupo usa exatamente a lista-base", () => { const v = nova(); ok.equal(N.dias(v), 7); v.items.forEach(i => ok.equal(N.quantidade(v, i), i.base, i.name)); });
test("dobrar os dias dobra o que é diário e mantém a ceia", () => {
  const v = nova(); v.end = "2027-01-10"; const q = n => N.quantidade(v, v.items.find(i => i.name === n));
  ok.equal(q("Arroz"), 16); ok.equal(q("Pernil temperado"), 5); });
test("cerveja acompanha só quem bebe", () => { const v = nova(); v.people.forEach(p => p.drinks = false); ok.equal(N.quantidade(v, v.items.find(i => /Cerveja/.test(i.name))), 0); });
test("cardápio põe ceia dia 31 e churrasco dia 1", () => { const c = N.cardapio(nova()); ok.equal(c.length, 7); ok.match(c[3].meals[2], /^Ceia/); ok.match(c[4].meals[1], /^Churrasco/); });
test("valores digitados", () => { for (const [a, b] of [["1.234,56", 123456], ["1,234.56", 123456], ["12,5", 1250], ["12.5", 1250], ["1.234", 123400], ["R$ 7", 700]]) ok.equal(N.centavos(a), b); ok.ok(Number.isNaN(N.centavos(""))); ok.ok(Number.isNaN(N.centavos(","))); });
test("divisão nunca perde centavo; criança não paga por padrão", () => {
  const v = nova(); for (const ks of [0, .5, 1]) { v.kidShare = ks; for (const a of [1, 100, 9999, 123457]) ok.equal(soma(N.dividir(v, { amount: a, parts: null })), a); }
  v.kidShare = 0; const d = N.dividir(v, { amount: 1300, parts: null }); ok.equal(d[v.people[0].id], 100); ok.equal(d[v.people[13].id], 0); });
test("bebida é dividida só entre quem bebe", () => { const v = nova(); v.people.slice(3).forEach(p => p.drinks = false); const d = N.dividir(v, { amount: 900, parts: "beb" }); ok.deepEqual(Object.values(d), [300, 300, 300]); });
test("acerto zera todo mundo, com casal, caixinha e criança", () => {
  const v = nova(), p = v.people; v.kidShare = .5; p[0].group = "Casa A"; p[1].group = "casa a "; p[13].group = "Casa A"; p[14].group = "Casa A";
  gasto(v, { amount: 123457, payer: p[0].id }); gasto(v, { amount: 30011, payer: p[5].id, parts: "beb" }); gasto(v, { amount: 8001, payer: N.CAIXA });
  p.slice(0, 4).forEach(x => v.moves.push({ id: N.uid(), from: x.id, to: N.CAIXA, amount: 5000, date: v.start, kind: "caixinha" }));
  ok.equal(N.saldos(v).reduce((a, s) => a + s.net, 0), 0); ok.equal(N.saldos(v).filter(s => s.key.startsWith("g:")).length, 1); ok.equal(N.caixinha(v).saldo, 11999); quita(v); ok.equal(N.caixinha(v).saldo, 0); });
test("acerto aleatório: zera e usa no máximo n-1 pagamentos", () => {
  for (let k = 0; k < 300; k++) { const v = nova(); for (let i = 0; i < 12; i++) gasto(v, { amount: 1 + Math.floor(Math.random() * 90000), payer: v.people[Math.floor(Math.random() * 13)].id, parts: Math.random() < .5 ? null : v.people.filter(() => Math.random() < .5).map(p => p.id) }); ok.ok(N.acerto(v).length <= 14); quita(v); } });
test("backup v2 volta igual", () => { const v = nova(); gasto(v, { amount: 500, payer: v.people[1].id, created: 5 }); v.items[0].paid = 900; const r = N.lerBackup(JSON.stringify({ v: 2, active: v.id, trips: [v] })); ok.deepEqual(r.trips[0].people, v.people); ok.deepEqual(r.trips[0].items, v.items); ok.deepEqual(N.saldos(r.trips[0]), N.saldos(v)); });
test("backup do app antigo mantém saldo do caixa", () => {
  const r = N.lerBackup(JSON.stringify({ v: 1, active: "a", trips: [{ id: "a", name: "João Pessoa", currency: "BRL", start: null, end: null, deposits: [{ id: "d", amount: 100000, date: "2026-10-01" }], expenses: [{ id: "e", amount: 2500, desc: "Almoço", cat: "alim", date: "2026-10-02" }] }] })).trips[0];
  ok.equal(N.caixinha(r).saldo, 97500); ok.equal(r.start, "2026-10-02"); });
test("viagem fora do Ano Novo não leva ceia", () => { const v = N.novaViagem({ name: "J", start: "2027-07-10", end: "2027-07-16", adults: 13, kids: 2 }); ok.ok(v.items.length > 80); ok.ok(!v.items.some(i => i.sec === "ceia" || /churrasco/.test(i.name))); });
test("chave da nota colada no valor é recusada", () => ok.ok(Number.isNaN(N.centavos("4126".repeat(11)))));
test("arquivo ruim é recusado", () => { for (const s of ["", "{}", '{"trips":[]}', '{"trips":[{"expenses":[{"amount":"x"}],"deposits":[]}]}']) ok.throws(() => N.lerBackup(s)); });
