/* Regras do app, sem tela: datas, caixa, divisão, acerto e backup. Valores sempre em centavos.
   Gasto: { amount, payer, fund } onde fund é a parte paga com o dinheiro do caixa.
   Só o que passa do caixa (amount - fund) entra na divisão entre as pessoas. */
(function (g) {
  "use strict";
  var CAIXA_INICIAL = 159200, n = 0;
  function uid() { return Date.now().toString(36) + (n++).toString(36) + Math.random().toString(36).slice(2, 7); }
  function p2(x) { return (x < 10 ? "0" : "") + x; }
  function iso(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function dia(s) { var a = s.split("-"); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function hoje() { return iso(new Date()); }
  function soma(s, k) { var d = dia(s); d.setDate(d.getDate() + k); return iso(d); }
  function entre(a, b) { return Math.round((dia(b) - dia(a)) / 864e5); }
  function dias(v) { return Math.max(1, entre(v.start, v.end) + 1); }

  /* "1.234,56", "12.5", "12" -> centavos; NaN se não for valor */
  function centavos(str) {
    var s = String(str == null ? "" : str).replace(/[^\d.,]/g, "");
    if (!/\d/.test(s)) return NaN;
    var c = s.lastIndexOf(","), p = s.lastIndexOf("."), dec = -1;
    if (c > -1 && p > -1) dec = Math.max(c, p);
    else if (c > -1) dec = c;
    else if (p > -1 && s.length - p - 1 !== 3) dec = p;
    s = dec > -1 ? (s.slice(0, dec).replace(/[.,]/g, "") || "0") + "." + s.slice(dec + 1).replace(/[.,]/g, "") : s.replace(/[.,]/g, "");
    var v = Math.round(parseFloat(s) * 100);
    return v <= 1e8 ? v : NaN; // acima de 1 milhão é engano, como colar a chave da nota
  }

  function pessoa(nome, kid) { return { id: uid(), name: nome, kid: !!kid, drinks: !kid, group: "", pays: false, pix: "" }; }
  function deposito(valor, data, nota) { return { id: uid(), amount: valor, date: data, note: nota }; }
  function novaViagem(o) {
    var ps = [], i;
    for (i = 1; i <= o.adults; i++) ps.push(pessoa("Adulto " + i, false));
    for (i = 1; i <= o.kids; i++) ps.push(pessoa("Criança " + i, true));
    return { id: uid(), name: o.name, start: o.start, end: o.end, currency: "BRL", kidShare: 0, people: ps, deposits: o.fund ? [deposito(o.fund, o.start, "Caixa inicial")] : [], expenses: [], moves: [] };
  }

  function caixa(v) {
    var ent = 0, sai = 0;
    v.deposits.forEach(function (d) { ent += d.amount; });
    v.expenses.forEach(function (e) { sai += e.fund; });
    return { ent: ent, sai: sai, saldo: ent - sai };
  }
  /* Quanto do gasto o caixa cobre. Ao editar, o que o próprio gasto já usava volta a ficar livre. */
  function cobre(v, valor, id) {
    var livre = caixa(v).saldo;
    v.expenses.forEach(function (e) { if (e.id === id) livre += e.fund; });
    return Math.max(0, Math.min(valor, livre));
  }

  /* Itens que são só de uma pessoa: { id: centavos }. Eles não saem do caixa nem são divididos. */
  function donos(e) { var r = {}; (e.items || []).forEach(function (i) { if (i.who) r[i.who] = (r[i.who] || 0) + i.total; }); return r; }
  /* fundo: pago com o caixa; proprio: itens de uma pessoa só; resto: do bolso, para dividir. */
  function partes(e) { var d = donos(e), p = Object.keys(d).reduce(function (a, k) { return a + d[k]; }, 0); return { fundo: e.fund || 0, proprio: p, resto: e.amount - (e.fund || 0) - p, donos: d }; }
  function quemDivide(v, e) {
    if (Array.isArray(e.parts)) return v.people.filter(function (p) { return e.parts.indexOf(p.id) > -1; });
    if (e.parts === "beb") return v.people.filter(function (p) { return p.drinks && !p.kid; });
    return v.people;
  }
  /* Famílias e pessoas sozinhas, na ordem do grupo. "livre": só crianças que não pagam. */
  function turmas(v) {
    var m = {}, r = [];
    v.people.forEach(function (p) { var k = unidade(v, p.id); if (!m[k]) r.push(m[k] = { ps: [] }); m[k].ps.push(p); });
    r.forEach(function (t) { var c = t.ps.filter(function (p) { return p.pays; })[0]; t.name = (c || t.ps[0]).name; if (!c && t.ps.length > 1) t.name = t.ps[0].group.trim(); t.livre = t.ps.every(function (p) { return p.kid && !v.kidShare; }); });
    return r;
  }
  /* Quem participou do gasto: famílias dentro e fora; "val" é a parte de cada uma no que foi dividido. */
  function presenca(v, e) {
    var d = quemDivide(v, e), r = { dentro: [], fora: [], val: {}, n: {}, cada: 0 }, q = e.parts === undefined ? {} : dividir(v, { amount: partes(e).resto, fund: 0, items: [], parts: e.parts });
    Object.keys(q).forEach(function (i) { r.cada = Math.max(r.cada, q[i]); });
    turmas(v).forEach(function (t) { var n = t.ps.filter(function (p) { return d.indexOf(p) > -1; }).length; r.n[t.name] = n; r.val[t.name] = t.ps.reduce(function (a, p) { return a + (q[p.id] || 0); }, 0); if (t.livre && !r.val[t.name]) return; if (n || !t.livre) r[n ? "dentro" : "fora"].push(t.name); });
    return r;
  }
  /* Quanto cada pessoa gastou na viagem fora do caixa, sem descontar o que já pagou. */
  function porPessoa(v) {
    var t = {}; v.expenses.forEach(function (e) { var d = dividir(v, e); Object.keys(d).forEach(function (i) { t[i] = (t[i] || 0) + d[i]; }); });
    return turmas(v).map(function (m) { var ps = m.ps.filter(function (p) { return t[p.id] || !(p.kid && !v.kidShare); }).map(function (p) { return { name: p.name, val: t[p.id] || 0 }; }); return { name: m.name, ps: ps, total: ps.reduce(function (a, p) { return a + p.val; }, 0) }; }).filter(function (m) { return m.ps.length; });
  }
  /* Pagamentos na ordem de quem paga; "i" é a posição em acerto(). */
  function pagamentos(v) {
    var ord = [], ts = acerto(v).map(function (t, i) { if (ord.indexOf(t.from.key) < 0) ord.push(t.from.key); return { from: t.from, to: t.to, amount: t.amount, i: i }; });
    return ts.sort(function (a, b) { return ord.indexOf(a.from.key) - ord.indexOf(b.from.key) || a.i - b.i; });
  }
  /* Gastos que podem ser o mesmo lançado duas vezes: mesma nota ou mesmo valor. */
  function iguais(v, e) { return v.expenses.filter(function (x) { return x.id !== e.id && (x.amount === e.amount || !!e.key && x.key === e.key); }); }
  function repetidos(v) {
    var ja = {}, r = []; v.expenses.forEach(function (e) { if (ja[e.id]) return; var g = [e].concat(iguais(v, e)); if (g.length > 1) { g.forEach(function (x) { ja[x.id] = 1; }); r.push(g); } });
    return r;
  }
  /* Divide a parte fora do caixa em centavos inteiros: a soma é sempre igual ao total. */
  function dividir(v, e) {
    var pt = partes(e), val = pt.resto, ps = quemDivide(v, e); if (!ps.length) ps = v.people;
    var w = ps.map(function (p) { return p.kid ? v.kidShare : 1; });
    var tot = w.reduce(function (a, b) { return a + b; }, 0);
    if (!tot) { w = ps.map(function () { return 1; }); tot = ps.length; }
    var r = {}, falta = val, resto = [];
    ps.forEach(function (p, i) {
      var x = val * w[i] / tot, c = Math.floor(x + 1e-9);
      r[p.id] = c; falta -= c;
      if (w[i] > 0) resto.push({ id: p.id, f: x - c });
    });
    resto.sort(function (a, b) { return b.f - a.f; });
    for (var i = 0; falta > 0; i++, falta--) r[resto[i % resto.length].id]++;
    Object.keys(pt.donos).forEach(function (id) { r[id] = (r[id] || 0) + pt.donos[id]; });
    return r;
  }

  /* Quem acerta junto (casal, família) vira uma unidade só. */
  function unidade(v, id) {
    var p = v.people.filter(function (x) { return x.id === id; })[0], gr = p && p.group.trim().toLowerCase();
    return gr ? "g:" + gr : id;
  }
  function saldos(v) {
    var m = {}, ordem = [];
    function u(id) {
      var k = unidade(v, id);
      if (!m[k]) {
        var g = v.people.filter(function (x) { return unidade(v, x.id) === k; }), pg = g.filter(function (x) { return x.pays; })[0], p = pg || g.filter(function (x) { return !x.kid; })[0] || g[0];
        m[k] = { key: k, rep: p ? p.id : id, name: !p ? "Pessoa removida" : pg || g.length < 2 ? p.name : p.group.trim(), com: pg ? g.filter(function (x) { return x !== pg; }).map(function (x) { return x.name; }) : [], paid: 0, share: 0, sent: 0, got: 0, net: 0 };
        ordem.push(m[k]);
      }
      return m[k];
    }
    v.people.forEach(function (p) { u(p.id); });
    v.expenses.forEach(function (e) {
      if (e.amount === e.fund) return;
      u(e.payer).paid += e.amount - e.fund;
      var d = dividir(v, e);
      Object.keys(d).forEach(function (id) { u(id).share += d[id]; });
    });
    v.moves.forEach(function (x) { u(x.from).sent += x.amount; u(x.to).got += x.amount; });
    ordem.forEach(function (x) { x.net = x.paid - x.share + x.sent - x.got; });
    return ordem;
  }
  /* Quem fez as compras: do caixa, do bolso e total, por pessoa. */
  function pagadores(v) {
    var m = {}, r = [];
    v.expenses.forEach(function (e) {
      var x = m[e.payer]; if (!x) { x = m[e.payer] = { id: e.payer, fund: 0, own: 0, total: 0 }; r.push(x); }
      x.fund += e.fund; x.own += e.amount - e.fund; x.total += e.amount;
    });
    return r.sort(function (a, b) { return b.total - a.total; });
  }
  /* Poucos pagamentos: casa valores iguais primeiro, depois maior devedor com maior credor. */
  function acerto(v) {
    var s = saldos(v), dev = [], cred = [], r = [];
    s.forEach(function (x) { if (x.net < 0) dev.push({ u: x, v: -x.net }); else if (x.net > 0) cred.push({ u: x, v: x.net }); });
    function paga(d, c) { var q = Math.min(d.v, c.v); r.push({ from: d.u, to: c.u, amount: q }); d.v -= q; c.v -= q; }
    dev.forEach(function (d) { var c = cred.filter(function (c) { return c.v === d.v; })[0]; if (c && d.v) paga(d, c); });
    function vivos(a) { return a.filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }); }
    while ((dev = vivos(dev)).length && (cred = vivos(cred)).length) paga(dev[0], cred[0]);
    return r;
  }

  /* A conta de uma pessoa (ou família): o que paga, o que recebe e de onde veio cada valor. */
  function extrato(v, id) {
    var k = unidade(v, id), fundo = 0, gs = [];
    v.expenses.forEach(function (e) {
      var meu = unidade(v, e.payer) === k; if (meu) fundo += e.fund;
      if (e.amount === e.fund) return;
      var d = dividir(v, e), ids = Object.keys(d), parte = 0; ids.forEach(function (i) { if (unidade(v, i) === k) parte += d[i]; });
      if (parte || meu) gs.push({ e: e, parte: parte, pagou: meu ? e.amount - e.fund : 0, n: ids.filter(function (i) { return d[i]; }).length });
    });
    var ts = acerto(v).map(function (t, i) { return { from: t.from, to: t.to, amount: t.amount, i: i }; });
    var mem = {}; gs.forEach(function (g) { var d = dividir(v, g.e); Object.keys(d).forEach(function (i) { if (unidade(v, i) === k) mem[i] = (mem[i] || 0) + d[i]; }); });
    return { membros: v.people.filter(function (p) { return unidade(v, p.id) === k; }).map(function (p) { return { id: p.id, name: p.name, parte: mem[p.id] || 0 }; }), s: saldos(v).filter(function (s) { return s.key === k; })[0], fundo: fundo, gastos: gs, paga: ts.filter(function (t) { return t.from.key === k; }), recebe: ts.filter(function (t) { return t.to.key === k; }) };
  }
  /* Quem aparece na divisão: criança sozinha que não paga fica de fora. */
  function perfis(v) {
    return saldos(v).filter(function (s) { return s.paid || s.share || s.sent || s.got || v.people.some(function (p) { return !p.kid && unidade(v, p.id) === s.key; }); });
  }

  /* "Ana: Beto, Carla e Duda" -> [["Ana", "Beto", "Carla", "Duda"]]. O primeiro de cada linha é quem paga. */
  function lerFamilias(t) {
    return String(t).split(/\n/).map(function (l) { return l.split(/[:,;+]|\s+e\s+/i).map(function (n) { return n.replace(/^[\s\-*•]+|\s+$/g, "").slice(0, 40); }).filter(Boolean); }).filter(function (a) { return a.length; });
  }
  function igual(a, b) { function l(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); } return l(a) === l(b); }
  function usado(v, id) {
    return v.expenses.some(function (e) { return e.payer === id || Array.isArray(e.parts) && e.parts.indexOf(id) > -1 || e.items.some(function (i) { return i.who === id; }); }) || v.moves.some(function (m) { return m.from === id || m.to === id; });
  }
  function generico(p) { return /^(adulto|criança) \d+$/i.test(p.name); }
  /* Casa com quem já existe pelo nome, depois ocupa "Adulto N" sem lançamentos, e só então cria gente nova. */
  function montaFamilias(v, fams) {
    var ja = {}; function pega(p) { ja[p.id] = 1; return p; }
    var ps = fams.map(function (f) { return f.map(function (n) { var p = v.people.filter(function (p) { return !ja[p.id] && igual(p.name, n); })[0]; return p ? pega(p) : n; }); });
    ps = ps.map(function (f) { return f.map(function (x) { if (typeof x !== "string") return x; var p = v.people.filter(function (p) { return !ja[p.id] && !p.kid && generico(p) && !usado(v, p.id); })[0]; if (!p) { p = pessoa(x, false); v.people.push(p); } p.name = x; return pega(p); }); });
    ps.forEach(function (f) { f.forEach(function (p, i) { p.group = f.length > 1 ? "Família " + f[0].name : ""; p.pays = f.length > 1 && !i; }); });
    return v.people.filter(function (p) { return !ja[p.id] && generico(p) && !p.kid && !usado(v, p.id); });
  }

  /* Aceita backup deste app (v3), da versão com lista de mercado (v2) e do Caixa de Viagem antigo (v1). */
  function txt(x, d) { return typeof x === "string" ? x.slice(0, 200) : d || ""; }
  function data(x, d) { return /^\d{4}-\d\d-\d\d$/.test(x) ? x : d; }
  function valor(x) { if (typeof x !== "number" || !isFinite(x) || x < 0 || x > 1e11) throw Error("valor inválido"); return Math.round(x); }
  function lerBackup(texto) {
    var o = JSON.parse(texto);
    if (!o || !Array.isArray(o.trips) || !o.trips.length) throw Error("sem viagens");
    var trips = o.trips.map(function (t) {
      if (!t || !Array.isArray(t.expenses)) throw Error("viagem inválida");
      return limpa(Array.isArray(t.people) ? Array.isArray(t.deposits) ? t : deV2(t) : deV1(t));
    });
    return { v: 3, active: trips.some(function (t) { return t.id === o.active; }) ? o.active : trips[0].id, trips: trips };
  }
  function copia(a, b) { return Object.assign({}, a, b); }
  function deV1(t) {
    if (!Array.isArray(t.deposits)) throw Error("viagem inválida");
    var eu = pessoa("Eu", false); eu.id = "eu-" + txt(t.id, uid());
    return copia(t, { people: [eu], moves: [], expenses: pelaOrdem(t.expenses, t.deposits, eu.id) });
  }
  /* No app antigo todo gasto saía do caixa; o que passou dele fica como pago do bolso. */
  function pelaOrdem(ex, dep, quem) {
    var livre = dep.reduce(function (a, d) { return a + valor(d.amount); }, 0);
    return ex.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; }).map(function (e) { var f = Math.min(livre, valor(e.amount)); livre -= f; return copia(e, { payer: quem, parts: null, fund: f }); });
  }
  function deV2(t) {
    if (!Array.isArray(t.moves) || !t.people.length) throw Error("viagem inválida");
    function nome(id) { var p = t.people.filter(function (p) { return p.id === id; })[0]; return p ? p.name : ""; }
    var dep = t.moves.filter(function (m) { return m.to === "caixa"; }).map(function (m) { return copia(m, { note: "Dado por " + nome(m.from) }); });
    if (!dep.length && t.name === "Guaratuba") dep = [deposito(CAIXA_INICIAL, t.start, "Caixa inicial")];
    var livre = dep.reduce(function (a, d) { return a + valor(d.amount); }, 0), alguem = (t.people.filter(function (p) { return !p.kid; })[0] || t.people[0]).id;
    return copia(t, { deposits: dep, moves: t.moves.filter(function (m) { return m.to !== "caixa" && m.from !== "caixa"; }),
      expenses: t.expenses.map(function (e) { if (e.payer !== "caixa") return copia(e, { fund: 0 }); var f = Math.min(livre, valor(e.amount)); livre -= f; return copia(e, { payer: alguem, fund: f }); }) });
  }
  function limpaItens(a) {
    return (Array.isArray(a) ? a : []).slice(0, 500).filter(function (i) { return i && typeof i.total === "number" && isFinite(i.total) && Math.abs(i.total) < 1e9; }).map(function (i) {
      return { name: txt(i.name, "Item"), qty: typeof i.qty === "number" && isFinite(i.qty) && i.qty > 0 ? i.qty : 1, unit: txt(i.unit, "un").slice(0, 6), total: Math.round(i.total), who: txt(i.who) };
    });
  }
  function limpa(t) {
    if (!t.people.length || !Array.isArray(t.moves) || !Array.isArray(t.deposits)) throw Error("viagem inválida");
    var ps = t.people.map(function (p) { return { id: txt(p.id, uid()), name: txt(p.name, "Sem nome"), kid: !!p.kid, drinks: !!p.drinks, group: txt(p.group), pays: !!p.pays, pix: txt(p.pix) }; });
    var ids = ps.map(function (p) { return p.id; });
    function quem(x) { if (ids.indexOf(x) < 0) throw Error("pessoa inexistente"); return x; }
    var ex = t.expenses.map(function (e) {
      var a = valor(e.amount), its = limpaItens(e.items); its.forEach(function (i) { if (ids.indexOf(i.who) < 0) i.who = ""; });
      var pr = partes({ amount: a, items: its }).proprio; if (pr < 0 || pr > a) { its.forEach(function (i) { i.who = ""; }); pr = 0; }
      return { id: txt(e.id, uid()), amount: a, fund: Math.min(a - pr, valor(e.fund || 0)), desc: txt(e.desc), cat: txt(e.cat, "outro"), date: data(e.date, hoje()), payer: quem(e.payer),
        parts: Array.isArray(e.parts) ? e.parts.filter(function (x) { return ids.indexOf(x) > -1; }) : e.parts === "beb" ? "beb" : null, items: its, key: /^\d{44}$/.test(e.key) ? e.key : "", created: +e.created || 0 };
    });
    var ds = ex.map(function (e) { return e.date; }).sort(), a = data(t.start, ds[0] || hoje()), b = data(t.end, ds[ds.length - 1] || a);
    return { id: txt(t.id, uid()), name: txt(t.name, "Viagem"), start: a, end: b < a ? a : b, currency: /^[A-Z]{3}$/.test(t.currency) ? t.currency : "BRL",
      kidShare: [0, .5, 1].indexOf(t.kidShare) > -1 ? t.kidShare : 0, people: ps, expenses: ex,
      deposits: t.deposits.map(function (d) { return { id: txt(d.id, uid()), amount: valor(d.amount), date: data(d.date, a), note: txt(d.note, "Dinheiro no caixa") }; }),
      moves: t.moves.map(function (m) { return { id: txt(m.id, uid()), from: quem(m.from), to: quem(m.to), amount: valor(m.amount), date: data(m.date, a) }; }) };
  }

  g.NUCLEO = { CAIXA_INICIAL: CAIXA_INICIAL, uid: uid, hoje: hoje, dia: dia, soma: soma, entre: entre, dias: dias, centavos: centavos, pessoa: pessoa, deposito: deposito, novaViagem: novaViagem, caixa: caixa, cobre: cobre, quemDivide: quemDivide, turmas: turmas, presenca: presenca, iguais: iguais, repetidos: repetidos, porPessoa: porPessoa, pagamentos: pagamentos, partes: partes, usado: usado, igual: igual, lerFamilias: lerFamilias, montaFamilias: montaFamilias, dividir: dividir, unidade: unidade, saldos: saldos, pagadores: pagadores, acerto: acerto, extrato: extrato, perfis: perfis, limpaItens: limpaItens, lerBackup: lerBackup };
})(typeof self !== "undefined" ? self : globalThis);
if (typeof module !== "undefined") module.exports = globalThis.NUCLEO;
