(function () {
  "use strict";
  var N = NUCLEO, D = DADOS, KEY = "viagemGuaratuba.v2", CAIXA = N.CAIXA;
  var CATS = [["merc", "Mercado"], ["beb", "Bebida alcoólica"], ["alim", "Restaurante"], ["hosp", "Hospedagem"], ["trans", "Transporte"], ["pass", "Passeio"], ["saude", "Farmácia"], ["comp", "Compras"], ["outro", "Outros"]];
  var SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"], MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function liso(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
  function acha(a, id) { return a.filter(function (x) { return x.id === id; })[0]; }
  function pl(n, um, mais) { return n + " " + (n === 1 ? um : mais); }

  /* ---------- Guardar no aparelho ---------- */
  var S, falhou = false, danificado = "";
  function carrega() {
    var s = null;
    try { s = localStorage.getItem(KEY); } catch (e) { falhou = true; }
    if (s) {
      try { return N.lerBackup(s); }
      catch (e) { danificado = s; try { localStorage.setItem(KEY + ".danificado." + Date.now(), s); } catch (_) {} }
    }
    var v = N.novaViagem({ name: "Guaratuba", start: "2026-12-28", end: "2027-01-03", adults: 13, kids: 2 });
    return { v: 2, active: v.id, trips: [v] };
  }
  function grava() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); falhou = false; }
    catch (e) { falhou = true; }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) {}
  }
  function V() { return acha(S.trips, S.active) || S.trips[0]; }
  /* Toda alteração passa aqui; o texto liga o aviso com "Desfazer". */
  function muda(fn, texto) {
    var antes = JSON.stringify(S);
    fn(V()); grava(); render();
    if (falhou) avisa("Não consegui guardar no aparelho. Faça um backup em Grupo.");
    else if (texto) avisa(texto, function () { S = JSON.parse(antes); grava(); render(); });
    else avisa("");
  }
  /* Campos editados direto na tela: guarda sem redesenhar, para não perder o próximo toque. */
  function quieto() { grava(); hero(V()); avisa(falhou ? "Não consegui guardar no aparelho. Faça um backup." : ""); }
  var relogio;
  function avisa(t, volta) {
    var a = $("aviso"); clearTimeout(relogio); a.innerHTML = t ? "<span>" + esc(t) + "</span>" : "";
    if (!t) return;
    if (volta) { var b = document.createElement("button"); b.textContent = "Desfazer"; b.onclick = function () { avisa(""); volta(); }; a.appendChild(b); }
    relogio = setTimeout(function () { a.innerHTML = ""; }, volta ? 7000 : 4000);
  }

  /* ---------- Textos ---------- */
  function R(c) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: V().currency }).format(c / 100); }
  function campoR(c) { return c == null ? "" : (c / 100).toFixed(2).replace(".", ","); }
  var PLURAL = { saco: "sacos", rolo: "rolos", "maço": "maços", lata: "latas", kit: "kits" };
  function qtd(v, i) { var q = N.quantidade(v, i); return num(q) + " " + (q > 1 && PLURAL[i.unit] || i.unit); }
  function num(x) { return x.toLocaleString("pt-BR", { maximumFractionDigits: 3 }); }
  function curta(s) { var d = N.dia(s); return d.getDate() + " " + MES[d.getMonth()]; }
  function quando(s) { var h = N.hoje(); return s === h ? "Hoje" : s === N.soma(h, -1) ? "Ontem" : SEM[N.dia(s).getDay()] + ", " + curta(s); }
  function nome(v, id) { if (id === CAIXA) return "Caixinha"; var p = acha(v.people, id); return p ? p.name : "Pessoa removida"; }
  function cat(id) { return (CATS.filter(function (c) { return c[0] === id; })[0] || CATS[8])[1]; }
  function grupo(v) { var k = v.people.filter(function (p) { return p.kid; }).length, a = v.people.length - k; return pl(a, "adulto", "adultos") + (k ? " e " + pl(k, "criança", "crianças") : ""); }
  function gasto(v) { return v.expenses.reduce(function (a, e) { return a + e.amount; }, 0); }

  /* ---------- Telas ---------- */
  var ui = { aba: "lista", q: "", fase: 0, falta: false, fechadas: {}, gq: "", gcat: "" };
  var ABAS = [
    ["lista", "Lista", '<path d="M4 5h2l2 11h10l2-8H7"/><circle cx="10" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>'],
    ["cardapio", "Cardápio", '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4"/>'],
    ["gastos", "Gastos", '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>'],
    ["acerto", "Acerto", '<path d="M4 8h15l-4-4M20 16H5l4 4"/>'],
    ["grupo", "Grupo", '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14c2 1 3 3 3 6"/>']
  ];
  var GUARA = '<symbol id="gu" viewBox="0 0 100 60" overflow="visible"><path d="M8 40c12-5 25-8 37-6 8 1 14-5 22-7 4-1 8 0 9 2 6 1 12 5 14 12-4-5-9-8-14-8-3 3-9 4-14 8-8 6-18 9-28 6-9-2-18-4-26-7z"/><path d="M34 37C31 22 21 10 6 3c21 1 41 11 47 29z"/><path d="M42 36c3-14 12-26 27-34-5 13-8 25-16 34z" opacity=".78"/><path d="M6 3c5 0 10 1 14 3l-3 5C14 8 10 5 6 3z" fill="#0a3037"/></symbol>';
  function cena() {
    return '<svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' + GUARA +
      '<circle cx="292" cy="118" r="43" fill="var(--sun)"/>' +
      '<path d="M-1500 150H-400C-120 110 60 128 130 112c50-12 90 14 150 20 50 5 80-14 130-10 150 8 250 20 390 14H1900v60H-1500z" fill="var(--hill2)"/>' +
      '<path d="M-1500 158H-400c200-10 330-6 380-28C8 116 26 84 56 84c34 0 42 40 82 56 26 10 60 12 96 20H-1500z" fill="var(--hill)"/>' +
      '<path d="M54 86V66h-9v-4h9v-3a3.5 3.5 0 1 1 5 0v3h9v4h-9v20z" fill="var(--hill)"/>' +
      '<path d="M-1500 156H1900v60H-1500z" fill="var(--bay)"/><path d="M250 166h92M268 176h58M232 186h78M30 172h70M64 184h84M-60 180h50M430 176h80" stroke="var(--bay2)" stroke-width="3.5" stroke-linecap="round"/>' +
      '<g class="voo" fill="var(--bird)"><use href="#gu" x="196" y="54" width="104" height="62"/><use href="#gu" x="148" y="92" width="56" height="34"/><use href="#gu" x="322" y="40" width="46" height="28"/></g></svg>';
  }
  function hero(v) {
    var h = $("hero"), t = N.hoje(), f = N.entre(t, v.start), l = ui.aba === "lista";
    var q = f > 0 ? (f === 1 ? "Falta 1 dia" : "Faltam " + f + " dias") : t <= v.end ? "Dia " + (1 - f) + " de " + N.dias(v) : "Viagem encerrada";
    h.className = l ? "" : "curto";
    var html = (l ? cena() : "") + '<div class="in"><h1>' + (l ? esc(v.name) : ABAS.filter(function (a) { return a[0] === ui.aba; })[0][1]) + "</h1><p>" +
      (l ? esc(curta(v.start) + " a " + curta(v.end)) + "<br>" + q : esc(v.name) + ", " + grupo(v)) + "</p></div>";
    if (h.dataset.h !== html) { h.dataset.h = html; h.innerHTML = html; }
  }

  function visiveis(v) {
    var q = liso(ui.q);
    return v.items.filter(function (i) { return N.quantidade(v, i) > 0 && (!ui.fase || i.phase === ui.fase) && (!ui.falta || !i.done) && (!q || liso(i.name).indexOf(q) > -1); });
  }
  function linhaItem(v, i) {
    var est = i.paid == null;
    return '<li class="it' + (i.done ? " ok" : "") + '">' + (i.billed ? "" : '<button class="ck" role="checkbox" aria-checked="' + i.done + '" aria-label="Peguei ' + esc(i.name) + '" data-act="pega" data-id="' + esc(i.id) + '"><i></i></button>') +
      '<button class="ed" data-act="item" data-id="' + esc(i.id) + '"><span><b>' + esc(i.name) + "</b><small>" + esc(qtd(v, i)) + (i.phase === 2 && !ui.fase ? ", repor lá" : "") + '</small></span><span class="n v' + (est ? " e" : "") + '">' + (est ? "≈ " : "") + R(N.custo(v, i)) + "</span></button></li>";
  }
  function listaHTML(v) {
    var vis = visiveis(v), abertos = vis.filter(function (i) { return !i.billed; }), pagos = vis.filter(function (i) { return i.billed; });
    var h = D.SECOES.map(function (s) {
      var a = abertos.filter(function (i) { return i.sec === s[0]; }); if (!a.length) return "";
      return bloco(v, s[0], s[1], a, a.filter(function (i) { return !i.done; }).length);
    }).join("");
    if (pagos.length && !ui.falta) h += bloco(v, "pagos", "Já comprados", pagos, null);
    if (!h) h = '<div class="nota"><b>' + (v.items.length ? "Nada para mostrar aqui." : "A lista está vazia.") + "</b><p>" + (v.items.length ? "Mude a busca ou o filtro para ver outros itens." : "Toque em Novo item, ou comece pela lista sugerida.") + "</p>" + (v.items.length ? "" : '<button class="b" data-act="sugerida">Usar lista sugerida</button>') + "</div>";
    return h;
  }
  function bloco(v, id, tit, a, falta) {
    var f = ui.fechadas[id] == null ? id === "pagos" : ui.fechadas[id]; if (ui.q) f = false;
    return '<section><button class="sec" data-act="dobra" data-id="' + id + '" aria-expanded="' + !f + '"><h2>' + tit + "</h2><small>" + (falta == null ? pl(a.length, "item", "itens") : falta ? (falta === 1 ? "falta 1" : "faltam " + falta) : "tudo pego") + "</small></button>" + (f ? "" : "<ul>" + a.map(function (i) { return linhaItem(v, i); }).join("") + "</ul>") + "</section>";
  }
  function chip(act, id, txt, on) { return '<button class="chip" data-act="' + act + '" data-id="' + esc(id) + '" aria-pressed="' + !!on + '">' + txt + "</button>"; }

  var TELAS = {
    lista: function (v) {
      var a = v.items.filter(function (i) { return N.quantidade(v, i) > 0; }), ok = a.filter(function (i) { return i.done; }).length;
      var tot = a.reduce(function (s, i) { return s + N.custo(v, i); }, 0);
      return "<section><h2>" + ok + " de " + pl(a.length, "item", "itens") + '</h2><p class="s">Quantidades para ' + grupo(v) + " por " + pl(N.dias(v), "dia", "dias") + ". Total aproximado de " + R(tot) + ', com preços estimados.</p><div class="prog"><i style="width:' + (a.length ? ok / a.length * 100 : 0) + '%"></i></div>' +
        '<div class="chips" role="group" aria-label="Filtrar lista">' + chip("fase", 0, "Tudo", !ui.fase) + chip("fase", 1, "Compra grande", ui.fase === 1) + chip("fase", 2, "Repor lá", ui.fase === 2) + chip("falta", 1, "Só o que falta", ui.falta) + "</div>" +
        '<input class="campo" id="q" type="search" placeholder="Buscar item" aria-label="Buscar item" value="' + esc(ui.q) + '"></section><div id="res" style="margin-top:22px">' + listaHTML(v) + '</div><div class="linha"><button class="b w" data-act="mandaLista">Enviar lista pelo WhatsApp</button></div>';
    },
    cardapio: function (v) {
      return '<section><p class="s">A lista de mercado foi montada para estas refeições. Toque num dia para trocar.</p>' + N.cardapio(v).map(function (d) {
        var dt = N.dia(d.date), f = D.FESTA[d.date.slice(5)];
        return '<button class="dia' + (f ? " fest" : "") + '" data-act="refeicao" data-id="' + d.date + '"><span class="q"><b>' + dt.getDate() + "</b>" + SEM[dt.getDay()] + "</span><span>" + ["Café", "Almoço", "Jantar"].map(function (t, i) { return d.meals[i] ? "<p><small>" + t + "</small><br>" + esc(d.meals[i]) + "</p>" : ""; }).join("") + "</span></button>";
      }).join("") + "</section>";
    },
    gastos: function (v) {
      var tot = gasto(v), cx = N.caixinha(v), pag = v.people.filter(function (p) { return !p.kid || v.kidShare; }).length || 1, m = {};
      v.expenses.forEach(function (e) { m[e.cat] = (m[e.cat] || 0) + e.amount; });
      var cs = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; });
      var h = '<section><p class="s">Total gasto</p><p class="total n">' + R(tot) + '</p><p class="s">Média de ' + R(Math.round(tot / pag)) + " por pagante e " + R(Math.round(tot / N.dias(v))) + " por dia de viagem</p></section>";
      h += '<section><h2>Caixinha</h2><p class="s">' + (cx.usada ? "Entraram " + R(cx.ent) + " e saíram " + R(cx.sai) + ". " + (cx.saldo < 0 ? 'Falta <b class="neg n">' + R(-cx.saldo) : 'Restam <b class="n">' + R(cx.saldo)) + "</b>." : "Se cada um der um valor antes, registre aqui e pague as compras com esse dinheiro.") + '</p><div class="linha"><button class="b" data-act="contribui">Registrar contribuição</button></div></section>';
      if (!v.expenses.length) return h + '<section><div class="nota"><b>Nenhum gasto ainda.</b><p>Marque os itens na Lista e toque em Fechar compra, ou use Novo gasto.</p></div></section>';
      h += "<section><h2>Por tipo</h2>" + cs.map(function (c) { return '<div class="barra"><span>' + cat(c) + '</span><b class="n">' + R(m[c]) + '</b><div class="prog"><i style="width:' + m[c] / m[cs[0]] * 100 + '%"></i></div></div>'; }).join("") + "</section>";
      return h + '<section><h2>Lançamentos</h2><div class="chips" role="group" aria-label="Filtrar gastos">' + chip("gcat", "", "Todos", !ui.gcat) + cs.map(function (c) { return chip("gcat", c, cat(c), ui.gcat === c); }).join("") + '</div><input class="campo" id="gq" type="search" placeholder="Buscar gasto ou pessoa" aria-label="Buscar gasto" value="' + esc(ui.gq) + '"><div id="res">' + gastosHTML(v) + "</div></section>";
    },
    acerto: function (v) {
      var ts = N.acerto(v), ss = N.saldos(v).filter(function (s) { return s.key !== CAIXA && (s.paid || s.share || s.sent || s.got); }), h;
      if (!v.expenses.length && !v.moves.length) return '<section><div class="nota"><b>Ainda não há o que dividir.</b><p>Registre os gastos e aqui aparece quem paga quem, com o menor vai e vem de Pix.</p></div></section>';
      h = "<section><h2>" + (ts.length ? "Para todos ficarem quites, " + (ts.length === 1 ? "falta 1 pagamento" : "faltam " + ts.length + " pagamentos") : "Todos estão quites") + "</h2>" + ts.map(function (t, k) {
        var p = t.to.key === CAIXA ? null : v.people.filter(function (p) { return N.unidade(v, p.id) === t.to.key && p.pix; })[0];
        return '<div class="pg"><div class="q"><span><b>' + esc(t.from.name) + "</b> paga para <b>" + esc(t.to.name) + '</b></span><b class="n">' + R(t.amount) + '</b></div><div class="linha"><button class="b" data-act="pago" data-id="' + k + '">Marcar como pago</button>' + (p ? '<button class="b" data-act="pix" data-id="' + esc(p.id) + '">Copiar Pix</button>' : "") + "</div></div>";
      }).join("") + '<div class="linha"><button class="b p w" data-act="mandaAcerto">Enviar acerto pelo WhatsApp</button></div></section>';
      h += "<section><h2>Conta de cada um</h2>" + ss.sort(function (a, b) { return b.net - a.net; }).map(function (s) {
        return '<div class="barra it"><span><b>' + esc(s.name) + "</b><br><small>Pagou " + R(s.paid + s.sent) + (s.got ? ", recebeu " + R(s.got) : "") + ". Parte na conta: " + R(s.share) + '</small></span><span class="v ' + (s.net < 0 ? "neg" : "pos") + '"><span class="n">' + R(Math.abs(s.net)) + "</span><br><small>" + (s.net < 0 ? "a pagar" : s.net > 0 ? "a receber" : "quite") + "</small></span></div>";
      }).join("") + "</section>";
      if (v.moves.length) h += "<section><h2>Pagamentos registrados</h2><ul>" + v.moves.slice().reverse().map(function (m) { return '<li class="it"><button class="ed" data-act="mov" data-id="' + esc(m.id) + '"><span><b>' + esc(nome(v, m.from)) + " para " + esc(nome(v, m.to)) + "</b><small>" + quando(m.date) + '</small></span><span class="n v">' + R(m.amount) + "</span></button></li>"; }).join("") + "</ul></section>";
      return h;
    },
    grupo: function (v) {
      var h = '<section><h2>Pessoas</h2><p class="s">Troque os nomes direto aqui. Em Opções ficam a família que acerta junto, o Pix e se a pessoa bebe.</p>' + v.people.map(function (p, i) {
        var t = [p.kid ? "criança" : "", p.group && "acerta com " + p.group, !p.kid && !p.drinks ? "não bebe" : "", p.pix ? "Pix salvo" : ""].filter(Boolean).join(", ");
        return '<div class="gente"><input class="campo" data-nome="' + esc(p.id) + '" id="nome' + i + '" maxlength="40" aria-label="Nome de ' + esc(p.name) + '" value="' + esc(p.name) + '" enterkeyhint="next" autocomplete="off"><button class="b" data-act="pessoa" data-id="' + esc(p.id) + '" aria-label="Opções de ' + esc(p.name) + '">Opções</button>' + (t ? "<small>" + esc(t) + "</small>" : "") + "</div>";
      }).join("") + '<div class="linha"><button class="b" data-act="maisPessoa" data-id="">Adicionar adulto</button><button class="b" data-act="maisPessoa" data-id="1">Adicionar criança</button></div></section>';
      h += '<section><h2>Parte das crianças nos gastos</h2><div class="chips" role="group" aria-label="Parte das crianças">' + [[0, "Não pagam"], [.5, "Metade"], [1, "Inteira"]].map(function (k) { return chip("kid", k[0], k[1], v.kidShare === k[0]); }).join("") + "</div>" + (v.kidShare && v.people.some(function (p) { return p.kid && !p.group; }) ? '<p class="s">Em Opções, coloque cada criança na família de um adulto. Assim a parte dela entra na conta dele.</p>' : "") + "</section>";
      h += '<section><h2>Viagem</h2><p class="s">Mudar as datas ou as pessoas recalcula a lista.</p><label class="f">Nome<input class="campo" id="vn" data-v="name" maxlength="40" value="' + esc(v.name) + '"></label><div class="dois"><label class="f">Chegada<input class="campo" id="vi" type="date" data-v="start" value="' + v.start + '"></label><label class="f">Saída<input class="campo" id="vf" type="date" data-v="end" value="' + v.end + '"></label></div>';
      if (S.trips.length > 1) h += '<label class="f">Viagem aberta<select class="campo" id="troca">' + S.trips.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t === v ? " selected" : "") + ">" + esc(t.name) + "</option>"; }).join("") + "</select></label>";
      h += '<div class="linha"><button class="b" data-act="novaViagem">Nova viagem</button>' + (S.trips.length > 1 ? '<button class="b d" data-act="apagaViagem">Excluir esta viagem</button>' : "") + "</div></section>";
      h += '<section><h2>Uso sem internet</h2><p class="s" id="off">' + offline + "</p>" + (instalar ? '<div class="linha"><button class="b p" data-act="instala">Instalar no celular</button></div>' : "") + "</section>";
      return h + '<section><h2>Backup</h2><p class="s">Os dados ficam só neste celular. Guarde uma cópia antes de limpar o navegador ou trocar de aparelho. O backup do Caixa de Viagem também entra aqui, sem apagar esta viagem.</p><div class="linha"><button class="b" data-act="baixa">Salvar arquivo</button><button class="b" data-act="copia">Copiar como texto</button><button class="b" data-act="restaura">Restaurar</button><button class="b" data-act="csv">Planilha de gastos</button></div></section>';
    }
  };
  function gastosHTML(v) {
    var q = liso(ui.gq), d = "";
    var a = v.expenses.filter(function (e) { return (!ui.gcat || e.cat === ui.gcat) && (!q || liso(e.desc + " " + nome(v, e.payer)).indexOf(q) > -1); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.created - a.created; });
    if (!a.length) return '<p class="s" style="margin-top:14px">Nenhum gasto com esse filtro.</p>';
    return "<ul>" + a.map(function (e) {
      var c = "";
      if (e.date !== d) { d = e.date; c = '<li style="display:flex;justify-content:space-between;margin-top:20px"><b>' + quando(d) + '</b><small class="n">' + R(a.reduce(function (s, x) { return s + (x.date === d ? x.amount : 0); }, 0)) + "</small></li>"; }
      var qs = e.parts ? N.quemDivide(v, e).length : 0;
      return c + '<li class="it"><button class="ed" data-act="gasto" data-id="' + esc(e.id) + '"><span><b>' + esc(e.desc) + "</b><small>" + esc(nome(v, e.payer)) + " pagou, " + (e.parts === "beb" ? "entre quem bebe" : qs ? "entre " + pl(qs, "pessoa", "pessoas") : "entre todos") + '</small></span><span class="n v">' + R(e.amount) + "</span></button></li>";
    }).join("") + "</ul>";
  }
  function carrinho(v) { return v.items.filter(function (i) { return i.done && !i.billed && N.quantidade(v, i) > 0; }); }
  function render() {
    var v = V(), f = document.activeElement, k = f && f.dataset && f.dataset.act ? [f.dataset.act, f.dataset.id] : null, fid = f && f.id;
    hero(v); $("tela").innerHTML = TELAS[ui.aba](v);
    $("nav").innerHTML = ABAS.map(function (a) { return '<button data-act="aba" data-id="' + a[0] + '"' + (a[0] === ui.aba ? ' aria-current="page"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + "</svg>" + a[1] + "</button>"; }).join("");
    var c = carrinho(v), h = "";
    if (ui.aba === "lista") {
      h = '<button class="mais" data-act="item" data-id="">Novo item</button>';
      if (c.length) h += '<button class="carro" data-act="fecha"><span><b>' + pl(c.length, "item", "itens") + ' no carrinho</b><span class="n">' + (c.some(function (i) { return i.paid == null; }) ? "≈ " : "") + R(c.reduce(function (s, i) { return s + N.custo(v, i); }, 0)) + "</span></span><span>Fechar compra</span></button>";
    } else if (ui.aba === "gastos") h = '<button class="mais" data-act="gasto" data-id="">Novo gasto</button>';
    $("acoes").innerHTML = "<div>" + h + "</div>";
    if (k) [].some.call(document.querySelectorAll("[data-act=" + k[0] + "]"), function (b) { if (b.dataset.id === k[1]) { b.focus({ preventScroll: true }); return true; } });
    else if (fid && $(fid) && $(fid) !== document.activeElement) $(fid).focus({ preventScroll: true });
  }

  /* ---------- Folha de edição ---------- */
  var folha = $("folha");
  function abre(tit, html, salvar) {
    avisa("");
    folha.innerHTML = '<form novalidate autocomplete="off"><div class="top"><h2 id="folhaT">' + esc(tit) + '</h2><button type="button" class="x" data-act="fechaFolha" aria-label="Fechar">×</button></div>' + html + "</form>";
    if (!folha.open) folha.showModal();
    folha.scrollTop = 0;
    var f = folha.querySelector("form"); f.onsubmit = function (e) { e.preventDefault(); if (salvar) salvar(f); }; return f;
  }
  folha.addEventListener("click", function (e) { if (e.target === folha) folha.close(); });
  function erro(f, t, campo) { f.querySelector(".erro").textContent = t; if (campo) campo.focus(); }
  var RODAPE = '<p class="erro" role="alert"></p>';
  function bot(t, extra) { return RODAPE + '<div class="linha"><button class="b p w">' + t + "</button>" + (extra || "") + "</div>"; }
  function opts(a, sel) { return a.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(sel) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function dinheiro(id, rot, val, ph, dica) { return '<label class="f">' + rot + '<input class="campo grande n" id="' + id + '" inputmode="decimal" placeholder="' + (ph || "0,00") + '" value="' + campoR(val) + '">' + (dica ? "<small>" + dica + "</small>" : "") + "</label>"; }

  function editaItem(id) {
    var v = V(), it = acha(v.items, id);
    var f = abre(it ? it.name : "Novo item",
      (it ? dinheiro("ip", "Quanto custou no total", it.paid, campoR(N.custo(v, it)), "Opcional. Em branco, vale a estimativa.") : "") +
      '<label class="f">Item<input class="campo" id="in" maxlength="60" value="' + esc(it ? it.name : "") + '"></label><div class="dois"><label class="f">Quantidade<input class="campo" id="iq" inputmode="decimal" value="' + (it ? String(N.quantidade(v, it)).replace(".", ",") : "1") + '"></label><label class="f">Unidade<input class="campo" id="iu" maxlength="12" value="' + esc(it ? it.unit : "un") + '"></label></div>' +
      '<label class="f">Preço estimado por unidade<input class="campo" id="ie" inputmode="decimal" placeholder="0,00" value="' + (it && it.est ? campoR(it.est) : "") + '"></label>' +
      '<div class="dois"><label class="f">Seção<select class="campo" id="is">' + opts(D.SECOES, it ? it.sec : "merc") + '</select></label><label class="f">Quando comprar<select class="campo" id="if">' + opts([[1, "Compra grande"], [2, "Repor lá"]], it ? it.phase : 1) + "</select></label></div>" +
      bot(it ? "Salvar item" : "Adicionar item", it ? (it.qty != null && it.scale !== "fixo" ? '<button type="button" class="b" id="iauto">Voltar à quantidade sugerida</button>' : "") + '' + (it.billed ? '<button type="button" class="b" id="ivolta">Voltar para a lista</button>' : "") + '<button type="button" class="b d" id="idel">Excluir item</button>' : ""),
      function () {
        var nm = $("in").value.trim(), q = N.numero($("iq").value), e = $("ie").value.trim() ? N.centavos($("ie").value) : 0, p = it && $("ip").value.trim() ? N.centavos($("ip").value) : null;
        if (!nm) return erro(f, "Escreva o nome do item.", $("in"));
        if (!(q > 0)) return erro(f, "A quantidade precisa ser maior que zero.", $("iq"));
        if (isNaN(e)) return erro(f, "Confira o preço estimado.", $("ie"));
        if (p != null && isNaN(p)) return erro(f, "Confira o valor pago.", $("ip"));
        var o = { name: nm, unit: $("iu").value.trim() || "un", sec: $("is").value, phase: +$("if").value, est: e };
        folha.close();
        muda(function (v) {
          if (it) { var x = acha(v.items, id); if (q !== N.quantidade(v, x)) x.qty = q; x.paid = p; Object.assign(x, o); }
          else v.items.push(Object.assign({ id: N.uid(), base: q, step: 1, scale: "fixo", qty: q, paid: null, done: false, billed: null }, o));
        }, it ? "" : "Item adicionado");
      });
    if ($("iauto")) $("iauto").onclick = function () { folha.close(); muda(function (v) { acha(v.items, id).qty = null; }, "Quantidade recalculada"); };
    if ($("ivolta")) $("ivolta").onclick = function () { folha.close(); muda(function (v) { Object.assign(acha(v.items, id), { billed: null, done: false, paid: null }); }, "De volta à lista. O gasto lançado não mudou."); };
    if ($("idel")) $("idel").onclick = function () { folha.close(); muda(function (v) { v.items = v.items.filter(function (i) { return i.id !== id; }); }, "Item excluído"); };
  }

  /* compra = itens do carrinho, quando vem de "Fechar compra" */
  function editaGasto(id, compra) {
    var v = V(), e = id ? acha(v.expenses, id) : null, c = e ? e.cat : "merc", modo = e ? (Array.isArray(e.parts) ? "esc" : e.parts || "todos") : "todos", mexeu = !!e;
    var sel = {}; (e ? N.quemDivide(v, e) : v.people).forEach(function (p) { sel[p.id] = 1; });
    function soma(a) { return a.reduce(function (s, i) { return s + N.custo(v, i); }, 0); }
    function certo(a) { return a.every(function (i) { return i.paid != null; }); }
    var alc = (compra || []).filter(function (i) { return i.sec === "alc"; });
    var ult = v.people.some(function (p) { return p.id === ui.pagou && !p.kid; }) || ui.pagou === CAIXA ? ui.pagou : "";
    var f = abre(compra ? "Fechar compra" : e ? "Editar gasto" : "Novo gasto",
      dinheiro("ga", compra ? "Total da nota" : "Valor", e ? e.amount : compra && certo(compra) ? soma(compra) : null, compra ? campoR(soma(compra)) : "", compra ? pl(compra.length, "item", "itens") + " no carrinho" : "") +
      (alc.length ? '<label class="f">Quanto da nota foi bebida alcoólica<input class="campo" id="gl" inputmode="decimal" placeholder="' + campoR(soma(alc)) + '" value="' + (certo(alc) ? campoR(soma(alc)) : "") + '"><small>Essa parte vira um gasto separado, dividido só entre quem bebe. Deixe 0 para dividir entre todos.</small></label>' : "") +
      '<label class="f">Descrição<input class="campo" id="gd" maxlength="60" placeholder="Mercado, gelo, balsa" value="' + esc(e ? e.desc : compra ? "Mercado" : "") + '"></label>' +
      '<label class="f">Quem pagou<select class="campo" id="gp">' + (e || ult ? "" : '<option value="">Escolha</option>') + opts(v.people.filter(function (p) { return !p.kid; }).concat({ id: CAIXA, name: "Caixinha" }).concat(e && v.people.some(function (p) { return p.kid && p.id === e.payer; }) ? [acha(v.people, e.payer)] : []).map(function (p) { return [p.id, p.name]; }), e ? e.payer : ult) + "</select></label>" +
      (compra ? "" : '<div class="f">Tipo<div class="chips" role="radiogroup" aria-label="Tipo" id="gc"></div></div>') +
      '<div class="f">Dividir entre<div class="chips" role="radiogroup" aria-label="Dividir entre" id="gm"></div><div id="gq2"></div></div>' +
      '<label class="f">Data<input class="campo" id="gt" type="date" value="' + (e ? e.date : N.hoje()) + '"></label>' + bot(e ? "Salvar gasto" : compra ? "Fechar compra" : "Adicionar gasto", e ? '<button type="button" class="b d" id="gdel">Excluir gasto</button>' : ""),
      function () {
        var a = N.centavos($("ga").value), d = $("gd").value.trim(), p = $("gp").value, t = $("gt").value, l = 0;
        if (!(a > 0)) return erro(f, compra ? "Digite o total que veio na nota." : "Digite o valor do gasto.", $("ga"));
        if (alc.length) { l = $("gl").value.trim() ? N.centavos($("gl").value) : NaN; if (isNaN(l)) return erro(f, "Digite quanto foi de bebida alcoólica, ou 0.", $("gl")); if (l > a) return erro(f, "A bebida não pode passar do total da nota.", $("gl")); }
        if (!d) return erro(f, "Escreva uma descrição.", $("gd"));
        if (!p) return erro(f, "Escolha quem pagou.", $("gp"));
        if (!t) return erro(f, "Escolha a data.", $("gt"));
        var bebe = v.people.some(function (p) { return p.drinks && !p.kid; });
        if ((modo === "beb" || l > 0) && !bebe) return erro(f, "Ninguém está marcado como quem bebe. Ajuste em Grupo.");
        var ids = v.people.filter(function (p) { return sel[p.id]; }).map(function (p) { return p.id; });
        if (modo === "esc" && !ids.length) return erro(f, "Escolha pelo menos uma pessoa.");
        var parts = modo === "todos" ? null : modo === "beb" ? "beb" : ids;
        ui.pagou = p; folha.close();
        muda(function (v) {
          function novo(x) { var o = Object.assign({ id: N.uid(), date: t, payer: p, created: Date.now() }, x); v.expenses.push(o); return o.id; }
          if (e) return Object.assign(acha(v.expenses, id), { amount: a, desc: d, payer: p, date: t, cat: c, parts: parts });
          if (!compra) return novo({ amount: a, desc: d, cat: c, parts: parts });
          var g1 = a - l > 0 ? novo({ amount: a - l, desc: d, cat: "merc", parts: parts }) : null, g2 = l > 0 ? novo({ amount: l, desc: d + ": bebida alcoólica", cat: "beb", parts: "beb" }) : null;
          compra.forEach(function (i) { var x = acha(v.items, i.id); if (x) x.billed = (i.sec === "alc" ? g2 || g1 : g1 || g2); });
        }, e ? "Gasto salvo" : compra ? "Compra fechada e lançada em Gastos" : "Gasto adicionado");
      });
    function radios(alvo, a, on, fn) {
      $(alvo).innerHTML = a.map(function (o) { return '<button type="button" class="chip" role="radio" aria-checked="' + (o[0] === on) + '" data-k="' + o[0] + '">' + o[1] + "</button>"; }).join("");
      [].forEach.call($(alvo).children, function (b) { b.onclick = function () { fn(b.dataset.k); [].some.call($(alvo).children, function (x) { if (x.dataset.k === b.dataset.k) { x.focus(); return true; } }); }; });
    }
    function pinta() {
      if (!compra) radios("gc", CATS, c, function (k) { c = k; if (!mexeu) modo = k === "beb" ? "beb" : "todos"; pinta(); });
      radios("gm", [["todos", "Todos"], ["beb", "Quem bebe"], ["esc", "Escolher pessoas"]], modo, function (k) { modo = k; mexeu = true; pinta(); });
      $("gq2").innerHTML = modo === "esc" ? '<div class="chips">' + v.people.map(function (p) { return '<button type="button" class="chip" aria-pressed="' + !!sel[p.id] + '" data-p="' + esc(p.id) + '">' + esc(p.name) + "</button>"; }).join("") + "</div>" : "";
      [].forEach.call($("gq2").querySelectorAll("[data-p]"), function (b) { b.onclick = function () { sel[b.dataset.p] = !sel[b.dataset.p]; b.setAttribute("aria-pressed", sel[b.dataset.p]); }; });
    }
    pinta();
    if (!e) $("ga").focus();
    if ($("gdel")) $("gdel").onclick = function () { folha.close(); muda(function (v) { v.expenses = v.expenses.filter(function (x) { return x.id !== id; }); v.items.forEach(function (i) { if (i.billed === id) i.billed = null; }); }, "Gasto excluído"); };
  }

  function editaPessoa(id) {
    var v = V(), p = acha(v.people, id), gs = {}; v.people.forEach(function (x) { if (x.group) gs[x.group] = 1; });
    var f = abre(p.name, '<label class="f">Família ou casal<input class="campo" id="pg" list="fams" maxlength="40" placeholder="Família da Ana" value="' + esc(p.group) + '"><small>Quem tiver o mesmo nome aqui acerta as contas junto.</small></label><datalist id="fams">' + Object.keys(gs).map(function (g) { return '<option value="' + esc(g) + '">'; }).join("") + "</datalist>" +
      '<label class="f">Chave Pix<input class="campo" id="px" maxlength="100" autocapitalize="off" value="' + esc(p.pix) + '"></label><div class="f">Marque o que vale<div class="chips"><button type="button" class="chip" id="pk" aria-pressed="' + p.kid + '">É criança</button><button type="button" class="chip" id="pb" aria-pressed="' + p.drinks + '">Bebe álcool</button></div></div>' + bot("Salvar pessoa", '<button type="button" class="b d" id="pdel">Remover do grupo</button>'),
      function () { var o = { group: $("pg").value.trim(), pix: $("px").value.trim(), kid: $("pk").getAttribute("aria-pressed") === "true" }; o.drinks = !o.kid && $("pb").getAttribute("aria-pressed") === "true"; folha.close(); muda(function (v) { Object.assign(acha(v.people, id), o); }); });
    [$("pk"), $("pb")].forEach(function (b) { b.onclick = function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); }; });
    $("pdel").onclick = function () {
      if (v.people.length < 2) return erro(f, "O grupo precisa de pelo menos uma pessoa.");
      if (v.expenses.some(function (e) { return e.payer === id; }) || v.moves.some(function (m) { return m.from === id || m.to === id; })) return erro(f, "Esta pessoa já pagou ou recebeu algo. Troque quem pagou nesses lançamentos antes de remover.");
      if (v.expenses.some(function (e) { return Array.isArray(e.parts) && e.parts.length === 1 && e.parts[0] === id; })) return erro(f, "Há um gasto só desta pessoa. Edite esse gasto antes de remover.");
      folha.close(); muda(function (v) { v.people = v.people.filter(function (x) { return x.id !== id; }); v.expenses.forEach(function (e) { if (Array.isArray(e.parts)) e.parts = e.parts.filter(function (x) { return x !== id; }); }); }, p.name + " saiu do grupo");
    };
  }
  function confirma(t, txt, bt, fn) { abre(t, '<p style="margin-top:12px">' + esc(txt) + "</p>" + bot(bt, '<button type="button" class="b w" data-act="fechaFolha">Cancelar</button>'), function () { folha.close(); fn(); }); }

  /* ---------- Enviar e guardar ---------- */
  function copia(t, ok) {
    function manual() { abre("Copie o texto", '<label class="f">Segure o dedo no texto para copiar<textarea id="mt" rows="10" readonly>' + esc(t) + "</textarea></label>"); $("mt").select(); }
    try { navigator.clipboard.writeText(t).then(function () { avisa(ok); }, manual); } catch (e) { manual(); }
  }
  function envia(t) {
    if (navigator.share) navigator.share({ text: t }).catch(function (e) { if (e.name !== "AbortError") copia(t, "Texto copiado. Cole no WhatsApp."); });
    else copia(t, "Texto copiado. Cole no WhatsApp.");
  }
  function arquivo(nm, tx, tipo) {
    var b = new Blob([tx], { type: tipo }), a = document.createElement("a"), F = null;
    try { F = new File([b], nm, { type: tipo }); } catch (e) {}
    function baixa() { a.href = URL.createObjectURL(b); a.download = nm; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }
    if (F && /iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [F] })) navigator.share({ files: [F] }).catch(function (e) { if (e.name !== "AbortError") baixa(); });
    else baixa();
  }
  function importa(t, f) {
    var b; try { b = N.lerBackup(t); } catch (e) { return erro(f, "Este backup não foi reconhecido. Use o arquivo ou texto completo salvo pelo app."); }
    var antes = JSON.stringify(S), rep = b.trips.filter(function (t) { return acha(S.trips, t.id); });
    function vai() { b.trips.forEach(function (t) { var i = S.trips.map(function (x) { return x.id; }).indexOf(t.id); if (i > -1) S.trips[i] = t; else S.trips.push(t); }); S.active = b.active; grava(); render(); avisa(pl(b.trips.length, "viagem restaurada", "viagens restauradas"), function () { S = JSON.parse(antes); grava(); render(); }); }
    if (rep.length) confirma("Substituir o que está no app?", "O backup troca o conteúdo atual de " + rep.map(function (t) { return t.name; }).join(", ") + ".", "Restaurar backup", vai);
    else { folha.close(); vai(); }
  }

  /* ---------- Ações ---------- */
  /* Quando a lista sobe, o segundo toque de um toque duplo cairia na linha seguinte. */
  var ultimo = 0;
  function repetido() { var t = Date.now(), r = t - ultimo < 500; if (!r) ultimo = t; return r; }
  var ACT = {
    aba: function (id) { ui.aba = id; avisa(""); render(); scrollTo(0, 0); },
    fechaFolha: function () { folha.close(); },
    pega: function (id) { if (ui.falta && repetido()) return; muda(function (v) { var i = acha(v.items, id); i.done = !i.done; }); },
    item: editaItem, gasto: function (id) { editaGasto(id); },
    fecha: function () { editaGasto("", carrinho(V())); },
    dobra: function (id) { ui.fechadas[id] = ui.fechadas[id] == null ? id !== "pagos" : !ui.fechadas[id]; render(); },
    fase: function (id) { ui.fase = +id; render(); }, falta: function () { ui.falta = !ui.falta; render(); }, gcat: function (id) { ui.gcat = id; render(); },
    sugerida: function () { muda(function (v) { v.items = N.itensBase(v); }, "Lista sugerida pronta"); },
    mandaLista: function () {
      var v = V(), a = visiveis(v).filter(function (i) { return !i.done; });
      if (!a.length) return avisa("Não falta nenhum item neste filtro.");
      envia("*Lista de mercado, " + v.name + "*" + D.SECOES.map(function (s) { var x = a.filter(function (i) { return i.sec === s[0]; }); return x.length ? "\n\n*" + s[1] + "*\n" + x.map(function (i) { return "- " + i.name + ": " + qtd(v, i); }).join("\n") : ""; }).join(""));
    },
    refeicao: function (d) {
      var c = acha(N.cardapio(V()).map(function (x) { return { id: x.date, m: x.meals }; }), d);
      abre(quando(d), ["Café", "Almoço", "Jantar"].map(function (t, i) { return '<label class="f">' + t + '<textarea id="m' + i + '" rows="2" maxlength="200">' + esc(c.m[i]) + "</textarea></label>"; }).join("") + '<p class="s" style="margin-top:12px">Trocou o prato? Confira os itens na Lista, eles não mudam sozinhos.</p>' + bot("Salvar cardápio"),
        function () { var m = [0, 1, 2].map(function (i) { return $("m" + i).value.trim(); }); folha.close(); muda(function (v) { v.menu[d] = m; }, "Cardápio salvo"); });
    },
    contribui: function () {
      var v = V(), f = abre("Contribuição para a caixinha", dinheiro("ca", "Valor de cada pessoa") + '<div class="f">Quem deu<div class="chips" id="cq">' + v.people.filter(function (p) { return !p.kid; }).map(function (p) { return '<button type="button" class="chip" aria-pressed="false" data-p="' + esc(p.id) + '">' + esc(p.name) + "</button>"; }).join("") + '</div><button type="button" class="b" id="ct">Marcar todos</button></div>' + bot("Registrar contribuição"), function () {
        var a = N.centavos($("ca").value), ids = [].map.call(f.querySelectorAll("[data-p][aria-pressed=true]"), function (b) { return b.dataset.p; });
        if (!(a > 0)) return erro(f, "Digite quanto cada pessoa deu.", $("ca")); if (!ids.length) return erro(f, "Escolha quem deu.");
        folha.close(); muda(function (v) { ids.forEach(function (p) { v.moves.push({ id: N.uid(), from: p, to: CAIXA, amount: a, date: N.hoje(), kind: "caixinha" }); }); }, R(a * ids.length) + " na caixinha");
      });
      var bs = f.querySelectorAll("[data-p]"); [].forEach.call(bs, function (b) { b.onclick = function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); }; });
      $("ct").onclick = function () { [].forEach.call(bs, function (b) { b.setAttribute("aria-pressed", "true"); }); }; $("ca").focus();
    },
    pago: function (k) { if (repetido()) return; muda(function (v) { var t = N.acerto(v)[+k]; v.moves.push({ id: N.uid(), from: t.from.rep, to: t.to.rep, amount: t.amount, date: N.hoje(), kind: "acerto" }); }, "Pagamento registrado"); },
    mov: function (id) { var v = V(), m = acha(v.moves, id); confirma("Excluir este pagamento?", nome(v, m.from) + " para " + nome(v, m.to) + ", " + R(m.amount) + ". O acerto será recalculado.", "Excluir pagamento", function () { muda(function (v) { v.moves = v.moves.filter(function (x) { return x.id !== id; }); }, "Pagamento excluído"); }); },
    pix: function (id) { copia(acha(V().people, id).pix, "Chave Pix copiada"); },
    mandaAcerto: function () {
      var v = V(), ts = N.acerto(v);
      envia("*Acerto da viagem, " + v.name + "*\nTotal gasto: " + R(gasto(v)) + "\n\n" + (ts.length ? ts.map(function (t) { var p = v.people.filter(function (p) { return t.to.key !== CAIXA && p.pix && N.unidade(v, p.id) === t.to.key; })[0]; return "- " + t.from.name + " paga " + R(t.amount) + " para " + t.to.name + (p ? " (Pix: " + p.pix + ")" : ""); }).join("\n") : "Todos estão quites."));
    },
    pessoa: editaPessoa,
    maisPessoa: function (k) { muda(function (v) { var b = k ? "Criança " : "Adulto ", n = 1; while (v.people.some(function (p) { return p.name === b + n; })) n++; v.people.push(N.pessoa(b + n, k)); }, k ? "Criança adicionada" : "Adulto adicionado"); },
    kid: function (k) { muda(function (v) { v.kidShare = +k; }); },
    novaViagem: function () {
      var f = abre("Nova viagem", '<label class="f">Nome<input class="campo" id="nn" maxlength="40"></label><div class="dois"><label class="f">Chegada<input class="campo" id="ni" type="date"></label><label class="f">Saída<input class="campo" id="nf" type="date"></label><label class="f">Adultos<input class="campo" id="na" inputmode="numeric" value="2"></label><label class="f">Crianças<input class="campo" id="nk" inputmode="numeric" value="0"></label></div>' + bot("Criar viagem"), function () {
        var a = Math.floor(+$("na").value), k = Math.floor(+$("nk").value), i = $("ni").value, s = $("nf").value;
        if (!$("nn").value.trim()) return erro(f, "Dê um nome para a viagem.", $("nn")); if (!i || !s) return erro(f, "Escolha as duas datas."); if (!datas(i, s)) return erro(f, "A saída precisa ser depois da chegada, em até 60 dias.");
        if (!(a >= 1 && a <= 60 && k >= 0 && k <= 60)) return erro(f, "Confira o número de pessoas.");
        var n = N.novaViagem({ name: $("nn").value.trim(), start: i, end: s, adults: a, kids: k }); folha.close(); ui.aba = "lista"; muda(function () { S.trips.push(n); S.active = n.id; }, "Viagem criada"); scrollTo(0, 0);
      });
    },
    apagaViagem: function () { var v = V(); confirma("Excluir " + v.name + "?", "A lista e os " + pl(v.expenses.length, "gasto", "gastos") + " desta viagem saem do aparelho.", "Excluir viagem", function () { muda(function () { S.trips = S.trips.filter(function (t) { return t !== v; }); S.active = S.trips[0].id; }, "Viagem excluída"); }); },
    baixa: function () { arquivo("viagem-backup-" + N.hoje() + ".json", JSON.stringify(S), "application/json"); },
    copia: function () { copia(JSON.stringify(S), "Backup copiado. Cole num lugar seguro."); },
    restaura: function () {
      var f = abre("Restaurar backup", '<div class="linha"><label class="b w">Escolher arquivo<input type="file" id="rf" accept=".json,application/json,text/plain"></label></div><label class="f">Ou cole o texto do backup<textarea id="rt" rows="5"></textarea></label>' + bot("Restaurar backup"), function () { importa($("rt").value, f); });
      $("rf").onchange = function () { var a = this.files[0]; if (!a) return; var r = new FileReader(); r.onload = function () { importa(r.result, f); }; r.onerror = function () { erro(f, "Não consegui abrir o arquivo."); }; r.readAsText(a); };
    },
    csv: function () {
      var v = V(), l = [["Data", "Descrição", "Tipo", "Quem pagou", "Dividido entre", "Valor"]];
      v.expenses.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (e) { l.push([e.date, e.desc, cat(e.cat), nome(v, e.payer), N.quemDivide(v, e).map(function (p) { return p.name; }).join(", "), campoR(e.amount)]); });
      arquivo("gastos-" + v.start + ".csv", "\ufeff" + l.map(function (r) { return r.map(function (c) { c = String(c); if (/^[=+\-@\t]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n"), "text/csv");
    },
    instala: function () { if (instalar) { instalar.prompt(); instalar = null; render(); } }
  };
  function datas(a, b) { var n = N.entre(a, b); return n >= 0 && n < 60; }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-act]"); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.id); });
  $("tela").addEventListener("input", function (e) {
    if (e.target.id === "q") { ui.q = e.target.value; $("res").innerHTML = listaHTML(V()); }
    if (e.target.id === "gq") { ui.gq = e.target.value; $("res").innerHTML = gastosHTML(V()); }
  });
  $("tela").addEventListener("change", function (e) {
    var t = e.target, x = t.value.trim();
    if (t.dataset.nome) { if (!x) { t.value = acha(V().people, t.dataset.nome).name; return avisa("O nome não pode ficar vazio."); } acha(V().people, t.dataset.nome).name = x; quieto(); }
    else if (t.dataset.v) {
      var v = V(), o = { name: v.name, start: v.start, end: v.end }; o[t.dataset.v] = x;
      if (t.dataset.v === "start" && x && o.end < x) o.end = N.soma(x, N.dias(v) - 1);
      if (!x || !datas(o.start, o.end)) { t.value = v[t.dataset.v]; return avisa(t.dataset.v === "name" ? "A viagem precisa de um nome." : "A saída precisa ser depois da chegada, em até 60 dias."); }
      var antes = JSON.stringify(S), mudou = t.dataset.v === "start" && o.end !== v.end; Object.assign(v, o); $("vi").value = v.start; $("vf").value = v.end; quieto(); if (mudou) avisa("A saída passou para " + curta(v.end) + ".", function () { S = JSON.parse(antes); grava(); render(); });
    } else if (t.id === "troca") { S.active = x; grava(); render(); }
  });
  $("tela").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.dataset.nome) { e.preventDefault(); var n = $("nome" + (+e.target.id.slice(4) + 1)); if (n) { n.focus(); n.select(); } else e.target.blur(); } });
  addEventListener("storage", function (e) { if (e.key === KEY && e.newValue) { S = carrega(); if (!folha.open) render(); } });
  folha.addEventListener("close", function () { folha.innerHTML = ""; });

  /* ---------- Sem internet ---------- */
  var offline = "Para usar sem internet, abra o app pelo endereço dele no navegador uma vez, com conexão.", instalar = null;
  function atualizaOff(t) { offline = t; if ($("off")) $("off").textContent = t; }
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !window.SEM_SW) {
    atualizaOff("Guardando o app neste celular. Espere um instante com a internet ligada.");
    navigator.serviceWorker.register("sw.js").then(function (r) { return new Promise(function (sim, nao) { if (r.active) return sim(); var w = r.installing || r.waiting; w.addEventListener("statechange", function () { if (w.state === "activated") sim(); if (w.state === "redundant") nao(); }); }); }).then(function () {
      atualizaOff("Pronto: o app já abre sem internet neste celular. No iPhone, toque em Compartilhar e em Adicionar à Tela de Início, e preencha os dados por esse ícone.");
    }).catch(function () { atualizaOff("Não consegui guardar o app neste celular. Recarregue a página com internet."); });
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); instalar = e; if (ui.aba === "grupo" && !folha.open) render(); });

  S = carrega(); grava(); render();
  if (danificado) abre("Não consegui ler os dados salvos", '<p style="margin-top:12px">O app abriu uma viagem nova. Copie o conteúdo antigo e guarde, para tentar recuperar os gastos.</p><div class="linha"><button type="button" class="b p w" id="dan">Copiar dados antigos</button></div>');
  if ($("dan")) $("dan").onclick = function () { folha.close(); copia(danificado, "Dados antigos copiados"); };
  if (falhou) avisa("Este navegador não guarda dados. Faça um backup em Grupo antes de sair.");
})();
