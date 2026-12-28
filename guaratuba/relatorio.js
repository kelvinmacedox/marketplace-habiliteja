/* Relatório em PDF (A4), gerado no aparelho com jsPDF. */
(function (g) {
  "use strict";
  var N = g.NUCLEO, TINTA = [10, 48, 55], CINZA = [76, 104, 109], MAR = [11, 100, 112], VERM = [213, 48, 28];
  /* A fonte padrão do PDF só tem letras latinas. */
  function lim(s) { return String(s).replace(/[\u00a0\u202f]/g, " ").replace(/[^\x20-\x7e\u00a1-\u00ff]/g, "").trim(); }
  g.RELATORIO = function (v, R, cat) {
    var d = new g.jspdf.jsPDF({ unit: "mm", format: "a4" }), M = 16, L = 210 - 2 * M, y, c = N.caixa(v), agora = new Date();
    var tot = v.expenses.reduce(function (a, e) { return a + e.amount; }, 0), fora = tot - c.sai;
    function data(s) { return s.split("-").reverse().join("/"); }
    function nome(id) { var p = v.people.filter(function (p) { return p.id === id; })[0]; return p ? p.name : "Pessoa removida"; }
    function f(t, cor, neg) { d.setFont("helvetica", neg ? "bold" : "normal").setFontSize(t).setTextColor(cor[0], cor[1], cor[2]); }
    function cabe(h) { if (y + h > 280) { d.addPage(); y = 20; return true; } }
    function titulo(t, h) { cabe(h || 28); y += 11; f(14, TINTA, true); d.text(t, M, y); y += 3; }
    /* cols: [título, largura em fração, à direita?] */
    function tabela(cols, linhas, soma) {
      function topo() { f(9, CINZA); var x = M; cols.forEach(function (k) { d.text(k[0], k[2] ? x + k[1] * L : x, y + 4, { align: k[2] ? "right" : "left" }); x += k[1] * L; }); y += 6; d.setDrawColor(10, 48, 55).setLineWidth(.5).line(M, y, M + L, y); }
      topo();
      linhas.concat(soma ? [soma] : []).forEach(function (l, i) {
        var neg = soma && i === linhas.length; f(10, TINTA, neg);
        var cs = l.map(function (t, k) { return d.splitTextToSize(lim(t) || " ", cols[k][1] * L - (cols[k][2] ? 0 : 3)); }), h = Math.max.apply(null, cs.map(function (a) { return a.length; })) * 4.4 + 2.6;
        if (cabe(h)) { topo(); f(10, TINTA, neg); }
        var x = M; cs.forEach(function (a, k) { d.text(a, cols[k][2] ? x + cols[k][1] * L : x, y + 5, { align: cols[k][2] ? "right" : "left" }); x += cols[k][1] * L; });
        y += h; d.setDrawColor(211, 223, 224).setLineWidth(.2).line(M, y, M + L, y);
      });
    }
    d.setFillColor(255, 201, 60).rect(0, 0, 210, 40, "F");
    f(24, TINTA, true); d.text(d.splitTextToSize(lim(v.name) || "Viagem", L)[0], M, 19); f(11, TINTA);
    d.text("Relatório de gastos, " + data(v.start) + " a " + data(v.end), M, 27);
    d.text("Emitido em " + agora.toLocaleDateString("pt-BR") + " às " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), M, 33);
    y = 52;
    [["Caixa", c.ent, TINTA], ["Gasto do caixa", c.sai, TINTA], ["Saldo do caixa", c.saldo, c.saldo > 0 ? MAR : VERM]].forEach(function (k, i) { var x = M + i * L / 3; f(10, CINZA); d.text(k[0], x, y); f(19, k[2], true); d.text(lim(R(k[1])), x, y + 8.5); });
    y += 18; f(11, TINTA); d.text(d.splitTextToSize(lim("Total gasto: " + R(tot) + ". " + (fora ? R(fora) + " passaram do caixa e foram pagos do bolso." : "Tudo saiu do caixa até agora.")), L), M, y);

    if (!v.expenses.length) { y += 12; d.text("Nenhum gasto registrado.", M, y); return rodape(); }
    titulo("Quem pagou");
    tabela([["Pessoa", .4], ["Com o caixa", .2, 1], ["Do bolso", .2, 1], ["Total", .2, 1]], N.pagadores(v).map(function (p) { return [nome(p.id), R(p.fund), R(p.own), R(p.total)]; }), ["Total", R(c.sai), R(fora), R(tot)]);
    var ex = v.expenses.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.created - b.created; });
    titulo("Gastos");
    tabela([["Data", .13], ["Motivo", .33], ["Quem pagou", .22], ["Do bolso", .16, 1], ["Valor", .16, 1]], ex.map(function (e) { return [data(e.date), e.desc + (e.desc.toLowerCase().indexOf(cat(e.cat).toLowerCase()) < 0 ? " (" + cat(e.cat).toLowerCase() + ")" : ""), nome(e.payer), e.amount > e.fund ? R(e.amount - e.fund) : "-", R(e.amount)]; }), ["Total", "", "", R(fora), R(tot)]);
    var ac = N.acerto(v);
    if (fora || v.moves.length) {
      titulo("Acerto do que passou do caixa");
      if (ac.length) tabela([["Quem paga", .38], ["Quem recebe", .38], ["Valor", .24, 1]], ac.map(function (t) { return [t.from.name, t.to.name, R(t.amount)]; }));
      else { y += 6; f(11, TINTA); d.text("Todos estão quites.", M, y); }
    }
    var com = ex.filter(function (e) { return e.items.length; });
    if (com.length) {
      titulo("Itens comprados", 40);
      com.forEach(function (e) {
        cabe(24); y += 8; f(11, MAR, true); var t = d.splitTextToSize(lim(e.desc + ", " + data(e.date) + ", pago por " + nome(e.payer)), L); d.text(t, M, y); y += (t.length - 1) * 5 + 1;
        var s = e.items.reduce(function (a, i) { return a + i.total; }, 0);
        tabela([["Item", .62], ["Quantidade", .18, 1], ["Valor", .2, 1]], e.items.map(function (i) { return [i.name, i.qty.toLocaleString("pt-BR") + " " + i.unit, R(i.total)]; }), ["Soma dos itens", "", R(s)]);
        if (s !== e.amount) { cabe(8); y += 5; f(9, CINZA); d.text(lim("Total lançado: " + R(e.amount) + ". Diferença de " + R(Math.abs(e.amount - s)) + " em relação aos itens."), M, y); }
      });
    }
    return rodape();
    function rodape() { var n = d.getNumberOfPages(); for (var i = 1; i <= n; i++) { d.setPage(i); f(9, CINZA); d.text("Página " + i + " de " + n, 210 - M, 290, { align: "right" }); } return d.output("blob"); }
  };
})(self);
