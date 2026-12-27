/* Regras do app, sem tela: datas, quantidades, divisão, acerto e importação. Valores sempre em centavos. */
(function (g) {
  "use strict";
  var D = g.DADOS || (typeof require !== "undefined" ? require("./dados.js") : null);
  var CAIXA = "caixa";
  var n = 0;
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
  /* quantidade: vírgula ou ponto são sempre decimais */
  function numero(str) { var v = parseFloat(String(str).replace(",", ".")); return isFinite(v) && v >= 0 ? v : NaN; }

  function pessoa(nome, kid) { return { id: uid(), name: nome, kid: !!kid, drinks: !kid, group: "", pix: "" }; }
  /* Sem 31/12 ou 1/1 no período, saem a ceia e o churrasco (itens por refeição única). */
  function itensBase(v) {
    var r = [], festa = false;
    for (var k = 0; k < dias(v); k++) if (D.FESTA[soma(v.start, k).slice(5)]) festa = true;
    D.SECOES.forEach(function (s) {
      D.LISTA[s[0]].forEach(function (i) {
        if (!festa && (s[0] === "ceia" || i[4] === "p" || i[4] === "bp")) return;
        r.push({ id: uid(), name: i[0], sec: s[0], base: i[1], unit: i[2], step: i[3], scale: i[4], phase: i[5], est: Math.round(i[6] * 100), qty: null, paid: null, done: false, billed: null });
      });
    });
    return r;
  }
  function novaViagem(o) {
    var ps = [], i;
    for (i = 1; i <= o.adults; i++) ps.push(pessoa("Adulto " + i, false));
    for (i = 1; i <= o.kids; i++) ps.push(pessoa("Criança " + i, true));
    return { id: uid(), name: o.name, start: o.start, end: o.end, currency: "BRL", kidShare: 0, people: ps, items: itensBase(o), expenses: [], moves: [], menu: {} };
  }

  function quantidade(v, it) {
    if (it.qty != null) return it.qty;
    var ad = 0, kid = 0, beb = 0;
    v.people.forEach(function (p) { if (p.kid) kid++; else { ad++; if (p.drinks) beb++; } });
    var porc = (ad + kid / 2) / 14, d = dias(v) / 7;
    var f = { d: porc * d, p: porc, b: beb / 13 * d, bp: beb / 13, f: 1 }[it.scale];
    if (f == null) f = 1;
    var st = it.step || 1;
    return Math.max(0, Math.round(Math.ceil(it.base * f / st - 1e-9) * st * 1000) / 1000);
  }
  function custo(v, it) { return it.paid != null ? it.paid : Math.round(quantidade(v, it) * (it.est || 0)); }

  function cardapio(v) {
    var r = [], k = 0;
    for (var i = 0, t = dias(v); i < t; i++) {
      var dt = soma(v.start, i), f = D.FESTA[dt.slice(5)];
      r.push({ date: dt, meals: v.menu[dt] || f || D.DIAS[k % D.DIAS.length] });
      if (!f) k++;
    }
    return r;
  }

  function quemDivide(v, e) {
    if (Array.isArray(e.parts)) return v.people.filter(function (p) { return e.parts.indexOf(p.id) > -1; });
    if (e.parts === "beb") return v.people.filter(function (p) { return p.drinks && !p.kid; });
    return v.people;
  }
  /* Divide em centavos inteiros: a soma das partes é sempre igual ao total. */
  function dividir(v, e) {
    var ps = quemDivide(v, e); if (!ps.length) ps = v.people;
    var w = ps.map(function (p) { return p.kid ? v.kidShare : 1; });
    var tot = w.reduce(function (a, b) { return a + b; }, 0);
    if (!tot) { w = ps.map(function () { return 1; }); tot = ps.length; }
    var r = {}, falta = e.amount, resto = [];
    ps.forEach(function (p, i) {
      var x = e.amount * w[i] / tot, c = Math.floor(x + 1e-9);
      r[p.id] = c; falta -= c;
      if (w[i] > 0) resto.push({ id: p.id, f: x - c });
    });
    resto.sort(function (a, b) { return b.f - a.f; });
    for (var i = 0; falta > 0; i++, falta--) r[resto[i % resto.length].id]++;
    return r;
  }

  /* Quem acerta junto (casal, família) vira uma unidade só. */
  function unidade(v, id) {
    if (id === CAIXA) return CAIXA;
    var p = v.people.filter(function (x) { return x.id === id; })[0];
    var gr = p && p.group.trim().toLowerCase();
    return gr ? "g:" + gr : id;
  }
  function saldos(v) {
    var m = {}, ordem = [];
    function u(id) {
      var k = unidade(v, id);
      if (!m[k]) {
        var p = v.people.filter(function (x) { return x.id === id; })[0];
        m[k] = { key: k, rep: id, name: k === CAIXA ? "Caixinha" : p ? (p.group.trim() || p.name) : "Pessoa removida", paid: 0, share: 0, sent: 0, got: 0, net: 0 };
        ordem.push(m[k]);
      }
      return m[k];
    }
    v.people.forEach(function (p) { u(p.id); });
    v.expenses.forEach(function (e) {
      u(e.payer).paid += e.amount;
      var d = dividir(v, e);
      Object.keys(d).forEach(function (id) { u(id).share += d[id]; });
    });
    v.moves.forEach(function (x) { u(x.from).sent += x.amount; u(x.to).got += x.amount; });
    ordem.forEach(function (x) { x.net = x.paid - x.share + x.sent - x.got; });
    return ordem;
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
  function caixinha(v) {
    var ent = 0, sai = 0;
    v.moves.forEach(function (m) { if (m.to === CAIXA) ent += m.amount; if (m.from === CAIXA) sai += m.amount; });
    v.expenses.forEach(function (e) { if (e.payer === CAIXA) sai += e.amount; });
    return { ent: ent, sai: sai, saldo: ent - sai, usada: ent > 0 || sai > 0 };
  }

  /* Aceita backup deste app (v2) e do Caixa de Viagem antigo (v1). Lança erro se o arquivo não servir. */
  function txt(x, d) { return typeof x === "string" ? x.slice(0, 200) : d || ""; }
  function data(x, d) { return /^\d{4}-\d\d-\d\d$/.test(x) ? x : d; }
  function valor(x) { if (typeof x !== "number" || !isFinite(x) || x < 0 || x > 1e11) throw Error("valor inválido"); return Math.round(x); }
  function lerBackup(texto) {
    var o = JSON.parse(texto);
    if (!o || !Array.isArray(o.trips) || !o.trips.length) throw Error("sem viagens");
    var trips = o.trips.map(function (t) {
      if (!t || !Array.isArray(t.expenses)) throw Error("viagem inválida");
      return Array.isArray(t.deposits) ? deV1(t) : limpa(t);
    });
    return { v: 2, active: trips.some(function (t) { return t.id === o.active; }) ? o.active : trips[0].id, trips: trips };
  }
  function limites(t, ex) {
    var ds = ex.map(function (e) { return e.date; }).sort();
    var a = data(t.start, ds[0] || hoje()), b = data(t.end, ds[ds.length - 1] || a);
    return b < a ? [a, a] : [a, b];
  }
  function deV1(t) {
    var eu = pessoa("Eu", false); eu.id = "eu-" + txt(t.id, uid());
    var ex = t.expenses.map(function (e) { return { id: txt(e.id, uid()), amount: valor(e.amount), desc: txt(e.desc), cat: txt(e.cat, "outro"), date: data(e.date, hoje()), payer: CAIXA, parts: null, created: +e.created || 0 }; });
    var l = limites(t, ex);
    return { id: txt(t.id, uid()), name: txt(t.name, "Viagem"), start: l[0], end: l[1], currency: /^[A-Z]{3}$/.test(t.currency) ? t.currency : "BRL", kidShare: 0, people: [eu], items: [], expenses: ex,
      moves: t.deposits.map(function (d) { return { id: txt(d.id, uid()), from: eu.id, to: CAIXA, amount: valor(d.amount), date: data(d.date, l[0]), kind: "caixinha" }; }), menu: {} };
  }
  function limpa(t) {
    if (!Array.isArray(t.people) || !t.people.length || !Array.isArray(t.items) || !Array.isArray(t.moves)) throw Error("viagem inválida");
    var ps = t.people.map(function (p) { return { id: txt(p.id, uid()), name: txt(p.name, "Sem nome"), kid: !!p.kid, drinks: !!p.drinks, group: txt(p.group), pix: txt(p.pix) }; });
    var ids = ps.map(function (p) { return p.id; }).concat(CAIXA);
    function quem(x) { if (ids.indexOf(x) < 0) throw Error("pessoa inexistente"); return x; }
    var ex = t.expenses.map(function (e) {
      return { id: txt(e.id, uid()), amount: valor(e.amount), desc: txt(e.desc), cat: txt(e.cat, "outro"), date: data(e.date, hoje()), payer: quem(e.payer),
        parts: Array.isArray(e.parts) ? e.parts.filter(function (x) { return ids.indexOf(x) > -1; }) : e.parts === "beb" ? "beb" : null, created: +e.created || 0 };
    });
    var l = limites(t, ex), menu = {};
    Object.keys(t.menu || {}).forEach(function (k) { if (data(k) && Array.isArray(t.menu[k])) menu[k] = [0, 1, 2].map(function (i) { return txt(t.menu[k][i]); }); });
    function num(x, d) { return typeof x === "number" && isFinite(x) && x >= 0 ? x : d; }
    var secs = D.SECOES.map(function (s) { return s[0]; });
    return { id: txt(t.id, uid()), name: txt(t.name, "Viagem"), start: l[0], end: l[1], currency: /^[A-Z]{3}$/.test(t.currency) ? t.currency : "BRL",
      kidShare: [0, .5, 1].indexOf(t.kidShare) > -1 ? t.kidShare : 0, people: ps, expenses: ex, menu: menu,
      items: t.items.map(function (i) { return { id: txt(i.id, uid()), name: txt(i.name, "Item"), sec: secs.indexOf(i.sec) > -1 ? i.sec : "merc", base: num(i.base, 1), unit: txt(i.unit, "un"), step: num(i.step, 1) || 1, scale: txt(i.scale, "f"), phase: i.phase === 2 ? 2 : 1, est: num(i.est, 0), qty: num(i.qty, null), paid: num(i.paid, null), done: !!i.done, billed: i.billed ? txt(i.billed) : null }; }),
      moves: t.moves.map(function (m) { return { id: txt(m.id, uid()), from: quem(m.from), to: quem(m.to), amount: valor(m.amount), date: data(m.date, l[0]), kind: m.kind === "caixinha" ? "caixinha" : "acerto" }; }) };
  }

  g.NUCLEO = { CAIXA: CAIXA, uid: uid, hoje: hoje, dia: dia, soma: soma, entre: entre, dias: dias, centavos: centavos, numero: numero, pessoa: pessoa, itensBase: itensBase, novaViagem: novaViagem, quantidade: quantidade, custo: custo, cardapio: cardapio, quemDivide: quemDivide, dividir: dividir, unidade: unidade, saldos: saldos, acerto: acerto, caixinha: caixinha, lerBackup: lerBackup };
})(typeof self !== "undefined" ? self : globalThis);
if (typeof module !== "undefined") module.exports = globalThis.NUCLEO;
