/* Relatório em PDF, gerado no aparelho com jsPDF.
   Página A5: no celular a letra fica legível sem ampliar, e imprime bem em A4.
   Verde-mar é sempre dinheiro do caixa; laranja é sempre gasto pessoal, a dividir. */
(function (g) {
  "use strict";
  var N = g.NUCLEO, TINTA = [14, 42, 48], CINZA = [84, 106, 111], LINHA = [221, 229, 229], FUNDO = [241, 246, 245], TOPO = [11, 79, 92], CX = [11, 122, 131], PS = [217, 72, 15], BRANCO = [255, 255, 255];
  function lim(s) { return String(s).replace(/[\u00a0\u202f]/g, " ").replace(/[^\x20-\x7e\u00a1-\u00ff]/g, "").trim(); }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  /* so: "divisao" gera só a parte de quem paga quem. */
  g.RELATORIO = function (v, R, cat, so) {
    var d = new g.jspdf.jsPDF({ unit: "mm", format: "a5" }), W = 148, H = 210, M = 11, L = W - 2 * M, y, c = N.caixa(v), agora = new Date();
    if (g.FONTES_PDF) ["normal", "bold"].forEach(function (k) { d.addFileToVFS(k + ".ttf", g.FONTES_PDF[k]); d.addFont(k + ".ttf", "Gabarito", k); });
    var FONTE = g.FONTES_PDF ? "Gabarito" : "helvetica", tot = v.expenses.reduce(function (a, e) { return a + e.amount; }, 0), pess = tot - c.sai, links = [], destino = {}, volta = [];
    function data(s) { return s.split("-").reverse().join("/"); }
    function nome(id) { var p = v.people.filter(function (p) { return p.id === id; })[0]; return p ? p.name : "Pessoa removida"; }
    function f(t, cor, neg) { d.setFont(FONTE, neg ? "bold" : "normal").setFontSize(t).setTextColor(cor[0], cor[1], cor[2]); }
    function pinta(cor) { d.setFillColor(cor[0], cor[1], cor[2]); }
    function dir(t, x, yy) { d.text(lim(t), x, yy, { align: "right" }); }
    function corta(t, larg) { t = lim(t) || " "; if (d.getTextWidth(t) <= larg) return t; while (t.length > 1 && d.getTextWidth(t + "...") > larg) t = t.slice(0, -1); return t.trim() + "..."; }
    function nova() { d.addPage(); y = 16; }
    function cabe(h) { if (y + h > H - 14) { nova(); return true; } }
    function barra(x, yy, larg, alt, partes, fundo) {
      pinta(fundo || LINHA); d.roundedRect(x, yy, larg, alt, alt / 2, alt / 2, "F");
      var soma = partes.reduce(function (a, p) { return a + p[0]; }, 0), a = x; if (!(soma > 0)) return;
      partes.forEach(function (p, i) { if (p[0] <= 0) return; var w = Math.max(p[0] * larg, alt), fim = partes.slice(i + 1).every(function (q) { return q[0] <= 0; }), ini = a === x; pinta(p[1]); w = Math.min(w, x + larg - a); d.roundedRect(a, yy, w, alt, alt / 2, alt / 2, "F"); if (!fim) d.rect(a + w / 2, yy, w / 2, alt, "F"); if (!ini) d.rect(a, yy, w / 2, alt, "F"); a += w; });
    }
    function titulo(t, sub, cor, h) {
      cabe(h || 34); y += 10; var x = M; if (cor) { pinta(cor); d.circle(M + 1.8, y - 1.6, 1.8, "F"); x += 6; }
      f(14, TINTA, true); d.text(t, x, y);
      if (sub) { f(9.5, CINZA); d.splitTextToSize(lim(sub), L).forEach(function (l) { y += 4.6; d.text(l, M, y); }); }
      y += 3;
    }
    /* cartão de valor */
    function cartao(x, yy, larg, rot, val, obs, cor) {
      pinta(cor); d.roundedRect(x, yy, larg, 25, 3, 3, "F"); f(10, BRANCO); d.text(rot, x + 4.5, yy + 7);
      f(17, BRANCO, true); d.text(lim(R(val)), x + 4.5, yy + 15); f(8.5, BRANCO); d.text(lim(obs), x + 4.5, yy + 21);
    }
    /* linha de gasto: nome e detalhe à esquerda, valor à direita, botão de itens embaixo */
    /* Etiquetas de quem divide: laranja com a parte de cada família; cinza para quem ficou fora. */
    function etiquetas(e) {
      var q = N.presenca(v, e), a = !q.fora.length && q.dentro.length > 8 ? [["Todos do grupo", 1]] : q.dentro.map(function (n) { return [n + "  " + R(q.val[n]), 1]; }).concat(q.fora.map(function (n) { return [n + " não entrou", 0]; }));
      f(9, TINTA, true); var x = M + d.getTextWidth("Dividem:") + 2.5, l = 0;
      a.forEach(function (t) { t[0] = corta(t[0], L - 30); var w = d.getTextWidth(t[0]) + 5; if (x + w > W - M) { x = M; l++; } t.push(x, l, w); x += w + 2; });
      a.h = (l + 1) * 6.8; return a;
    }
    function linha(tit, det, val, cor, id, qtd, et) {
      var eh = et ? et.h + 1 : 0, h = (qtd ? 19 : 12.5) + eh; if (cabe(h)) y += 2;
      f(11, TINTA, true); d.text(corta(tit, L - 34), M, y + 5.4); f(11, cor || TINTA, true); dir(val, W - M, y + 5.4);
      f(9, CINZA); d.text(corta(det, L), M, y + 9.8);
      if (et) {
        f(9, TINTA, true); d.text("Dividem:", M, y + 15.7);
        et.forEach(function (t) { var yy = y + 11.8 + t[3] * 6.8; d.setFillColor.apply(d, t[1] ? [253, 232, 221] : [238, 240, 241]).roundedRect(t[2], yy, t[4], 5.6, 2.2, 2.2, "F"); f(9, t[1] ? PS : CINZA, true); d.text(t[0], t[2] + 2.5, yy + 3.9); });
      }
      if (qtd) {
        var t = "Visualizar " + (qtd === 1 ? "1 item comprado" : qtd + " itens comprados"); f(9, CX, true); var w = d.getTextWidth(t) + 7;
        d.setDrawColor(CX[0], CX[1], CX[2]).setLineWidth(.3).roundedRect(M, y + eh + 11.6, w, 5.6, 2.8, 2.8, "S"); d.text(t, M + 3.5, y + eh + 15.6);
        links.push({ p: d.getCurrentPageInfo().pageNumber, y: y, h: h, x: M + w + 3, yt: y + eh + 15.6, id: id });
      }
      y += h; d.setDrawColor(LINHA[0], LINHA[1], LINHA[2]).setLineWidth(.25).line(M, y, W - M, y);
    }
    function total(rot, val, cor) { cabe(9); f(11, TINTA, true); d.text(rot, M, y + 6); f(12, cor, true); dir(val, W - M, y + 6); y += 9; }

    /* ---------- Topo ---------- */
    pinta(TOPO); d.rect(0, 0, W, 31, "F");
    f(20, BRANCO, true); d.text(corta(v.name || "Viagem", L), M, 13); f(10, BRANCO);
    d.text((so ? "Divisão dos gastos pessoais" : "Relatório de gastos") + ", " + data(v.start) + " a " + data(v.end), M, 19.5);
    d.text("Emitido em " + p2(agora.getDate()) + "/" + p2(agora.getMonth() + 1) + "/" + agora.getFullYear() + " às " + p2(agora.getHours()) + ":" + p2(agora.getMinutes()), M, 25);
    y = 31;
    var ex = v.expenses.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.created - b.created; });
    if (!so) { resumo(); gastos(); }
    if (pess || v.moves.length) divisao(); else if (so) { titulo("Nada para dividir"); f(10.5, TINTA); d.text("Até agora o caixa cobriu todas as compras.", M, y + 4); }
    if (!so) itens();
    return fim();

    function resumo() {
      y += 9; f(10.5, CINZA); d.text("Saldo do caixa", M, y); y += 10; f(27, c.saldo > 0 ? CX : PS, true); d.text(lim(R(c.saldo)), M, y);
      y += 4.5; barra(M, y, L, 4.5, [[c.ent ? c.saldo / c.ent : 0, CX]]); y += 9;
      f(9.5, CINZA); d.text(lim("O caixa tinha " + R(c.ent) + ". Já foram gastos " + R(c.sai) + "."), M, y); y += 5;
      var m = (L - 4) / 2; cartao(M, y, m, "Pago com o caixa", c.sai, "Não precisa dividir", CX); cartao(M + m + 4, y, m, "Gastos pessoais", pess, pess ? "Para dividir entre o grupo" : "Nada para dividir", PS); y += 25;
      y += 7; f(11, TINTA, true); d.text("Total gasto na viagem", M, y); dir(R(tot), W - M, y); y += 1;
      if (!tot) return;
      titulo("Quem pagou as compras", "Verde: usou o dinheiro do caixa. Laranja: pagou do próprio bolso.");
      var ps = N.pagadores(v), mx = ps[0].total;
      ps.forEach(function (p) {
        if (cabe(15)) y += 2; f(11, TINTA, true); d.text(corta(nome(p.id), L - 34), M, y + 5); dir(R(p.total), W - M, y + 5);
        barra(M, y + 7, L, 3, [[p.fund / mx, CX], [p.own / mx, PS]], FUNDO); f(9, CINZA); d.text(lim([p.fund ? R(p.fund) + " do caixa" : "", p.own ? R(p.own) + " do bolso" : ""].filter(Boolean).join(" e ")), M, y + 13.6); y += 16;
      });
    }
    function gastos() {
      if (!tot) { titulo("Nenhum gasto registrado"); return; }
      nova(); y -= 8;
      var cx = ex.filter(function (e) { return e.fund; }), ps = [];
      ex.forEach(function (e) { var p = N.partes(e); if (p.resto) ps.push([e, p.resto, entre(e), ""]); Object.keys(p.donos).forEach(function (id) { ps.push([e, p.donos[id], "só para " + nome(id), "Itens de " + nome(id) + ": "]); }); });
      titulo("Gastos do caixa", "Pagos com o dinheiro que o grupo juntou. Não entram na divisão.", CX, 44);
      if (cx.length) { cx.forEach(function (e) { linha(e.desc, data(e.date) + ", " + nome(e.payer) + " pagou" + (e.fund < e.amount ? ". Parte de uma compra de " + R(e.amount) : ""), R(e.fund), CX, e.id, e.items.length); }); total("Total do caixa", R(c.sai), CX); }
      else { f(10.5, TINTA); d.text("Nenhum gasto saiu do caixa.", M, y + 5); y += 8; }
      titulo("Gastos pessoais", "Pagos do bolso de alguém. São divididos entre o grupo, ou ficam na conta de quem pegou o item.", PS, 44);
      if (ps.length) { ps.forEach(function (g) { var e = g[0]; linha(g[3] + e.desc, data(e.date) + ", " + nome(e.payer) + " pagou, " + g[2] + (g[1] < e.amount ? ". Parte de " + R(e.amount) : ""), R(g[1]), PS, e.id, e.items.length, g[3] ? null : etiquetas(e)); }); total("Total de gastos pessoais", R(pess), PS); }
      else { f(10.5, TINTA); d.text("Nenhum até agora.", M, y + 5); y += 8; }
    }
    function entre(e) { var r = N.dividir(v, Object.assign({}, e, { amount: e.amount - N.partes(e).proprio, items: [] })), n = Object.keys(r).filter(function (k) { return r[k]; }).length; return n === 1 ? "só de 1 pessoa" : n + " pessoas, " + R(N.presenca(v, e).cada) + " cada"; }
    function divisao() {
      if (!so) nova(), y -= 8;
      var ps = N.perfis(v).sort(function (a, b) { return b.net - a.net; }), ts = N.pagamentos(v);
      /* Uma linha por pagamento, lida como frase: Fulano paga R$ X para Beltrano. */
      titulo("Quem paga para quem", ts.length ? "Com estes pagamentos, todos ficam quites. As contas foram somadas para fazer menos Pix." : null);
      if (!ts.length) { y += 3; f(12, CX, true); d.text("Todos estão quites.", M, y); y += 3; }
      ts.forEach(function (t) {
        var pix = v.people.filter(function (p) { return p.pix && N.unidade(v, p.id) === t.to.key; })[0], h = pix ? 18.5 : 14, c = (L - 48) / 2; cabe(h + 2);
        pinta(FUNDO); d.roundedRect(M, y, L, h, 2.5, 2.5, "F");
        f(11.5, TINTA, true); d.text(corta(t.from.name, c), M + 4, y + 6.2); d.text(corta(t.to.name, c), M + c + 16, y + 6.2);
        f(8.5, PS, true); d.text("paga", M + 4, y + 10.6); f(8.5, CX, true); d.text("recebe", M + c + 16, y + 10.6);
        d.setDrawColor(CINZA[0], CINZA[1], CINZA[2]).setLineWidth(.5); var x = M + c + 5, yy = y + 7; d.line(x, yy, x + 7, yy); d.line(x + 4.8, yy - 2, x + 7, yy); d.line(x + 4.8, yy + 2, x + 7, yy);
        f(12.5, TINTA, true); dir(R(t.amount), W - M - 4, y + 8.4);
        if (pix) { f(9, CINZA); d.text(corta("Pix de " + t.to.name + ": " + pix.pix, L - 8), M + 4, y + 15.4); }
        y += h + 2;
      });
      titulo("Quanto cada um paga ou recebe", "Parte é o que cabe à pessoa nos gastos pessoais. Já pagou é o que ela gastou do bolso, mais o que já acertou.");
      var X = [M, M + 66, M + 95, W - M];
      function cab() { f(9, CINZA); d.text("Pessoa", X[0], y + 4); dir("Parte", X[1], y + 4); dir("Já pagou", X[2], y + 4); dir("Resultado", X[3], y + 4); y += 6; d.setDrawColor(TINTA[0], TINTA[1], TINTA[2]).setLineWidth(.4).line(M, y, W - M, y); }
      cab();
      ps.forEach(function (s) {
        if (cabe(10)) cab(); f(10.5, TINTA, true); d.text(corta(s.name, 42), X[0], y + (s.com.length ? 4.4 : 6)); if (s.com.length) { f(8, CINZA); d.text(corta("com " + s.com.join(", "), 44), X[0], y + 7.8); } f(9.5, TINTA); dir(R(s.share), X[1], y + 6); dir(R(s.paid + s.sent - s.got), X[2], y + 6);
        f(10.5, s.net > 0 ? CX : s.net < 0 ? PS : CINZA, true); dir(s.net ? R(Math.abs(s.net)) : "Em dia", X[3], y + (s.net ? 4.4 : 6)); if (s.net) { f(8, s.net > 0 ? CX : PS); dir(s.net > 0 ? "recebe" : "paga", X[3], y + 7.8); }
        y += 9.6; d.setDrawColor(LINHA[0], LINHA[1], LINHA[2]).setLineWidth(.25).line(M, y, W - M, y);
      });
      if (!pess) return;
      titulo("Quanto deu por pessoa", "Só para saber: a parte de cada um nos gastos pessoais, sem descontar o que já pagou.");
      N.porPessoa(v).forEach(function (t) {
        var so = t.ps.length < 2; cabe(so ? 7 : 7 + t.ps.length * 5.6);
        if (!so) { f(10.5, TINTA, true); d.text(corta("Família " + t.name.replace(/^família /i, ""), L - 40), M, y + 5); dir(R(t.total), W - M, y + 5); y += 6; }
        t.ps.forEach(function (p) { cabe(6); f(10, TINTA, so); d.text(corta(p.name, L - 44), so ? M : M + 4, y + 4.6); dir(R(p.val), W - M, y + 4.6); y += 5.6; });
        y += 1.4; d.setDrawColor(LINHA[0], LINHA[1], LINHA[2]).setLineWidth(.25).line(M, y, W - M, y);
      });
    }
    function itens() {
      ex.filter(function (e) { return e.items.length; }).forEach(function (e) {
        nova(); destino[e.id] = d.getCurrentPageInfo().pageNumber;
        f(9.5, CX, true); d.text("Voltar aos gastos", M, y); volta.push({ p: destino[e.id], y: y - 4, id: e.id, w: d.getTextWidth("Voltar aos gastos") }); y += 9;
        f(15, TINTA, true); d.text(corta("Itens comprados: " + e.desc, L), M, y); y += 5.5; f(9.5, CINZA); d.text(corta(data(e.date) + ", " + nome(e.payer) + " pagou " + R(e.amount), L), M, y); y += 5;
        if (e.fund) { f(9.5, CX, true); d.text(lim("Caixa " + R(e.fund)), M, y); } if (e.amount > e.fund) { f(9.5, PS, true); d.text(lim("Gastos pessoais " + R(e.amount - e.fund)), e.fund ? M + 44 : M, y); } y += 2;
        function cab() { f(9, CINZA); d.text("Item", M, y + 4); dir("Quantidade", W - M - 28, y + 4); dir("Valor", W - M, y + 4); y += 6; d.setDrawColor(TINTA[0], TINTA[1], TINTA[2]).setLineWidth(.4).line(M, y, W - M, y); }
        cab();
        e.items.forEach(function (i, k) {
          if (cabe(6.4)) cab(); if (k % 2) { pinta(FUNDO); d.rect(M, y, L, 6.4, "F"); }
          f(10, TINTA); if (i.who) { f(10, PS, true); } d.text(corta(i.name + (i.who ? " (só de " + nome(i.who) + ")" : ""), L - 52), M + 1, y + 4.5); f(9.5, CINZA); dir(i.qty.toLocaleString("pt-BR", { maximumFractionDigits: 3 }) + " " + i.unit, W - M - 28, y + 4.5); f(10, TINTA, true); dir(R(i.total), W - M - 1, y + 4.5); y += 6.4;
        });
        var s = e.items.reduce(function (a, i) { return a + i.total; }, 0); total("Soma dos itens", R(s), TINTA);
        if (s !== e.amount) { cabe(6); f(9, CINZA); d.text(lim("O valor pago foi " + R(e.amount) + ". Diferença de " + R(Math.abs(e.amount - s)) + "."), M, y + 4); y += 6; }
      });
    }
    function fim() {
      links.forEach(function (l) { d.setPage(l.p); f(9, CINZA); d.text("página " + destino[l.id], l.x, l.yt); d.link(M, l.y, L, l.h, { pageNumber: destino[l.id] }); });
      volta.forEach(function (b) { var l = links.filter(function (l) { return l.id === b.id; })[0]; if (!l) return; d.setPage(b.p); d.link(M, b.y - 2, b.w + 4, 9, { pageNumber: l.p }); });
      var n = d.getNumberOfPages(); for (var i = 1; i <= n; i++) { d.setPage(i); f(8.5, CINZA); d.text(corta(v.name, 80), M, H - 6); dir("Página " + i + " de " + n, W - M, H - 6); }
      d.setProperties({ title: g.RELATORIO.nome(v, agora, so) }); return d.output("blob");
    }
  };
  g.RELATORIO.nome = function (v, a, so) {
    return ((so ? "Divisão de gastos viagem " : "Relatório de gastos viagem ") + v.name + " " + p2(a.getDate()) + "-" + p2(a.getMonth() + 1) + "-" + a.getFullYear() + " " + p2(a.getHours()) + "h" + p2(a.getMinutes())).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ");
  };
})(self);
