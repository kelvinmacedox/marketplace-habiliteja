const test = require("node:test"), ok = require("node:assert/strict");
const N = require("../nucleo.js");
const nova = () => N.novaViagem({ name: "T", start: "2026-12-28", end: "2027-01-03", adults: 13, kids: 2, fund: N.CAIXA_INICIAL });
const gasto = (v, o) => v.expenses.push({ id: N.uid(), desc: "x", cat: "merc", date: v.start, parts: null, fund: 0, items: [], key: "", created: 0, ...o });
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
/* aplica os pagamentos sugeridos e confere que todos zeram */
const quita = v => { N.acerto(v).forEach(t => v.moves.push({ id: N.uid(), from: t.from.rep, to: t.to.rep, amount: t.amount, date: v.start, kind: "acerto" })); N.saldos(v).forEach(s => ok.equal(s.net, 0)); };

test("viagem começa com R$ 1.592 e desconta do caixa até zerar", () => {
  const v = nova(), [a, b] = v.people; ok.equal(N.caixa(v).saldo, 159200);
  const compra = (amount, p) => gasto(v, { amount, payer: p.id, fund: N.cobre(v, amount) });
  compra(100000, a); compra(80000, b); compra(5000, a);
  ok.deepEqual(v.expenses.map(e => e.fund), [100000, 59200, 0]); ok.equal(N.caixa(v).saldo, 0);
  ok.deepEqual(N.pagadores(v).map(p => [p.fund, p.own]), [[100000, 5000], [59200, 20800]]);
  ok.equal(N.saldos(v).reduce((s, x) => s + x.share, 0), 25800); ok.equal(N.cobre(v, 90000, v.expenses[1].id), 59200); quita(v); });
test("gasto todo do caixa não gera acerto", () => { const v = nova(); gasto(v, { amount: 5000, fund: 5000, payer: v.people[0].id }); ok.deepEqual(N.acerto(v), []); });
test("valores digitados", () => { for (const [a, b] of [["1.234,56", 123456], ["1,234.56", 123456], ["12,5", 1250], ["12.5", 1250], ["1.234", 123400], ["R$ 7", 700]]) ok.equal(N.centavos(a), b); ok.ok(Number.isNaN(N.centavos(""))); ok.ok(Number.isNaN(N.centavos(","))); });
test("divisão nunca perde centavo; criança não paga por padrão", () => {
  const v = nova(); for (const ks of [0, .5, 1]) { v.kidShare = ks; for (const a of [1, 100, 9999, 123457]) ok.equal(soma(N.dividir(v, { amount: a, parts: null })), a); }
  v.kidShare = 0; const d = N.dividir(v, { amount: 1300, parts: null }); ok.equal(d[v.people[0].id], 100); ok.equal(d[v.people[13].id], 0); });
test("bebida é dividida só entre quem bebe", () => { const v = nova(); v.people.slice(3).forEach(p => p.drinks = false); const d = N.dividir(v, { amount: 900, parts: "beb" }); ok.deepEqual(Object.values(d), [300, 300, 300]); });
test("acerto zera todo mundo, com casal, caixinha e criança", () => {
  const v = nova(), p = v.people; v.kidShare = .5; p[0].group = "Casa A"; p[1].group = "casa a "; p[13].group = "Casa A"; p[14].group = "Casa A";
  gasto(v, { amount: 123457, payer: p[0].id }); gasto(v, { amount: 30011, payer: p[5].id, parts: "beb" }); gasto(v, { amount: 8001, fund: 3000, payer: p[7].id });
  ok.equal(N.saldos(v).reduce((a, s) => a + s.net, 0), 0); ok.equal(N.saldos(v).filter(s => s.key.startsWith("g:")).length, 1); quita(v); });
test("acerto aleatório: zera e usa no máximo n-1 pagamentos", () => {
  for (let k = 0; k < 300; k++) { const v = nova(); for (let i = 0; i < 12; i++) gasto(v, { amount: 1 + Math.floor(Math.random() * 90000), payer: v.people[Math.floor(Math.random() * 13)].id, parts: Math.random() < .5 ? null : v.people.filter(() => Math.random() < .5).map(p => p.id) }); ok.ok(N.acerto(v).length <= 14); quita(v); } });
test("backup v3 volta igual", () => { const v = nova(); gasto(v, { amount: 500, fund: 200, payer: v.people[1].id, created: 5, items: [{ name: "Pão", qty: 2, unit: "un", total: 500, who: "" }] }); ok.deepEqual(N.lerBackup(JSON.stringify({ v: 3, active: v.id, trips: [v] })).trips[0], v); });
test("versão com lista vira caixa de R$ 1.592 e mantém nomes e gastos", () => {
  const v = nova(); delete v.deposits; v.items = [{}]; v.name = "Guaratuba"; v.people[0].name = "Ana"; v.expenses = [{ id: "e", amount: 700, desc: "Gelo", cat: "merc", date: v.start, payer: v.people[0].id, parts: null }];
  const r = N.lerBackup(JSON.stringify({ v: 2, active: v.id, trips: [v] })).trips[0]; ok.equal(N.caixa(r).saldo, 159200); ok.equal(r.people[0].name, "Ana"); ok.equal(r.expenses[0].fund, 0); });
test("backup do app antigo mantém saldo do caixa", () => {
  const r = N.lerBackup(JSON.stringify({ v: 1, active: "a", trips: [{ id: "a", name: "João Pessoa", currency: "BRL", start: null, end: null, deposits: [{ id: "d", amount: 100000, date: "2026-10-01" }], expenses: [{ id: "e", amount: 2500, desc: "Almoço", cat: "alim", date: "2026-10-02" }] }] })).trips[0];
  ok.equal(N.caixa(r).saldo, 97500); ok.equal(r.start, "2026-10-02"); });
test("chave da nota colada no valor é recusada", () => ok.ok(Number.isNaN(N.centavos("4126".repeat(11)))));
test("arquivo ruim é recusado", () => { for (const s of ["", "{}", '{"trips":[]}', '{"trips":[{"expenses":[{"amount":"x"}],"deposits":[]}]}']) ok.throws(() => N.lerBackup(s)); });
test("conta de cada pessoa bate com o acerto", () => {
  const v = nova(), [a, b, c] = v.people; gasto(v, { amount: 130000, payer: a.id, fund: 0 }); gasto(v, { amount: 5000, fund: 5000, payer: b.id }); gasto(v, { amount: 900, payer: b.id, parts: [c.id] });
  const x = N.extrato(v, a.id), y = N.extrato(v, c.id);
  ok.equal(x.s.net, 120000); ok.equal(soma(x.recebe.map(t => t.amount)), 120000); ok.equal(x.paga.length, 0); ok.equal(y.s.net, -10900); ok.equal(soma(y.paga.map(t => t.amount)), 10900); ok.equal(soma(y.gastos.map(g => g.parte)), 10900);
  ok.equal(N.extrato(v, b.id).fundo, 5000); ok.equal(N.perfis(v).length, 13); });
test("item de uma pessoa fica só na conta dela", () => {
  const v = nova(), [a, b] = v.people, it = (total, who) => ({ name: "x", qty: 1, unit: "un", total, who });
  gasto(v, { amount: 7068, fund: 5669, payer: a.id, items: [it(5669, ""), it(1399, b.id)] });
  ok.deepEqual(N.acerto(v).map(t => [t.from.rep, t.to.rep, t.amount]), [[b.id, a.id, 1399]]); ok.deepEqual(N.partes(v.expenses[0]), { fundo: 5669, proprio: 1399, resto: 0, donos: { [b.id]: 1399 } });
  gasto(v, { amount: 1000, payer: b.id, items: [it(1000, b.id)] }); ok.equal(N.acerto(v)[0].amount, 1399); quita(v); });
test("famílias por lista: o primeiro paga pela soma de todos", () => {
  const v = nova(); v.people[2].name = "Zé"; gasto(v, { amount: 1300, payer: v.people[2].id });
  const l = N.lerFamilias("Ana: Beto, Carla e Duda\n\nZe\nEdu e Fernanda"); ok.deepEqual(l, [["Ana", "Beto", "Carla", "Duda"], ["Ze"], ["Edu", "Fernanda"]]);
  const sobra = N.montaFamilias(v, l); ok.equal(sobra.length, 6); ok.equal(v.people.length, 15); ok.equal(v.people[2].name, "Zé");
  const s = N.saldos(v).find(s => s.name === "Ana"); ok.equal(s.share, 400); ok.deepEqual(s.com, ["Beto", "Carla", "Duda"]); ok.equal(N.extrato(v, s.rep).membros.reduce((a, m) => a + m.parte, 0), 400); quita(v); });
test("família ausente não paga o gasto", () => {
  const v = nova(); N.montaFamilias(v, N.lerFamilias("Ana: Beto, Carla\nEdu: Fê\nGil")); const g = id => v.people.find(p => p.name === id);
  const e = gasto(v, { amount: 9000, payer: g("Edu").id, parts: v.people.filter(p => !p.kid && p.group !== "Família Ana").map(p => p.id) }) || v.expenses[0];
  ok.deepEqual(N.presenca(v, v.expenses[0]).fora, ["Ana"]); const s = N.saldos(v).find(s => s.name === "Ana"); ok.equal(s ? s.share : 0, 0); quita(v); });
test("aponta gastos de mesmo valor ou mesma nota", () => {
  const v = nova(), a = v.people[0].id, k = "4".repeat(44); [[500], [700], [500], [900, k], [950, k]].forEach(([amount, key], i) => gasto(v, { id: "g" + i, amount, payer: a, key: key || "" }));
  ok.deepEqual(N.repetidos(v).map(g => g.map(e => e.amount)), [[500, 500], [900, 950]]); });
test("por pessoa soma o mesmo que os gastos pessoais", () => {
  const v = nova(); N.montaFamilias(v, N.lerFamilias("Ana: Beto, Carla\nEdu: Fê\nGil")); const g = n => v.people.find(p => p.name === n).id;
  gasto(v, { amount: 10001, fund: 1000, payer: g("Gil") }); gasto(v, { amount: 3000, payer: g("Ana"), parts: [g("Edu"), g("Fê")] });
  ok.equal(N.porPessoa(v).reduce((a, t) => a + t.total, 0), 12001); ok.equal(N.presenca(v, v.expenses[1]).cada, 1500);
  const ts = N.pagamentos(v), ac = N.acerto(v); ok.ok(ts.every(t => ac[t.i].amount === t.amount && ac[t.i].from.key === t.from.key)); });
