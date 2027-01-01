(function () {
  "use strict";
  var N = NUCLEO, KEY = "viagemGuaratuba.v2", VERSAO = 10; // igual ao número em sw.js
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
    var v = N.novaViagem({ name: "Guaratuba", start: "2026-12-28", end: "2027-01-03", adults: 13, kids: 2, fund: N.CAIXA_INICIAL });
    return { v: 3, active: v.id, trips: [v] };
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
  function num(x) { return x.toLocaleString("pt-BR", { maximumFractionDigits: 3 }); }
  function curta(s) { var d = N.dia(s); return d.getDate() + " " + MES[d.getMonth()]; }
  function quando(s) { var h = N.hoje(); return s === h ? "Hoje" : s === N.soma(h, -1) ? "Ontem" : SEM[N.dia(s).getDay()] + ", " + curta(s); }
  function nome(v, id) { var p = acha(v.people, id); return p ? p.name : "Pessoa removida"; }
  function cat(id) { return (CATS.filter(function (c) { return c[0] === id; })[0] || CATS[8])[1]; }
  function grupo(v) { var k = v.people.filter(function (p) { return p.kid; }).length, a = v.people.length - k; return pl(a, "adulto", "adultos") + (k ? " e " + pl(k, "criança", "crianças") : ""); }
  function gasto(v) { return v.expenses.reduce(function (a, e) { return a + e.amount; }, 0); }

  /* ---------- Telas ---------- */
  var ui = { aba: "caixa", gq: "", gcat: "", iq: "", orig: "" };
  var ABAS = [
    ["caixa", "Início", '<path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11v3M16 13.5h.01"/>'],
    ["gastos", "Gastos", '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>'],
    ["itens", "Itens", '<path d="M4 5h2l2 11h10l2-8H7"/><circle cx="10" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>'],
    ["acerto", "Divisão", '<path d="M4 8h15l-4-4M20 16H5l4 4"/>'],
    ["grupo", "Grupo", '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14c2 1 3 3 3 6"/>']
  ];
  var IC = { qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18v2M18 18h2v2h-2z"/>', mais: '<path d="M12 5v14M5 12h14"/>', pdf: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>' };
  function ic(k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + "</svg>"; }
  function hero(v) {
    var h = $("hero"), t = N.hoje(), f = N.entre(t, v.start), l = ui.aba === "caixa", c = N.caixa(v), html;
    var q = f > 0 ? (f === 1 ? "falta 1 dia" : "faltam " + f + " dias") : t <= v.end ? "dia " + (1 - f) + " de " + N.dias(v) : "viagem encerrada";
    h.className = l ? "" : "curto";
    if (!l) html = '<div class="in"><h1>' + ABAS.filter(function (a) { return a[0] === ui.aba; })[0][1] + "</h1><p>" + esc(v.name) + ", " + grupo(v) + "</p></div>";
    else html = '<div class="in"><h1>' + esc(v.name) + "</h1><p>" + esc(curta(v.start) + " a " + curta(v.end)) + ", " + q + '</p><p class="rot">Saldo do caixa</p><p class="total n">' + R(c.saldo) + '</p><div class="prog"><i style="width:' + (c.ent ? Math.max(0, c.saldo / c.ent * 100) : 0) + '%"></i></div><p>' + (c.saldo > 0 ? "" : "O caixa acabou. ") + "Usados " + R(c.sai) + " de " + R(c.ent) + "</p></div>";
    if (h.dataset.h !== html) { h.dataset.h = html; h.innerHTML = html; }
  }
  function ini(n) { var a = n.trim().split(/\s+/); return esc((a[0][0] + (a.length > 1 ? (/^\d+$/.test(a[a.length - 1]) ? a[a.length - 1].slice(0, 2) : a[a.length - 1][0]) : "")).toUpperCase()); }
  /* Os dois tipos de dinheiro, sempre com as mesmas cores. */
  function origens(v, filtro) {
    var c = N.caixa(v).sai, tot = gasto(v);
    function b(k, cls, r, val, o) { return '<button class="cx ' + cls + '" data-act="orig" data-id="' + k + '"' + (filtro ? ' aria-pressed="' + (ui.orig === k) + '"' : "") + "><span>" + r + '</span><b class="n">' + R(val) + "</b><small>" + o + "</small></button>"; }
    return '<div class="dois origens">' + b("cx", "fundo", "Pago com o caixa", c, "Não precisa dividir") + b("ps", "pessoal", "Gastos pessoais", tot - c, tot - c ? "Para dividir" : "Nada para dividir") + "</div>";
  }
  function selo(e) {
    var p = N.partes(e), v = V(), so = [p.fundo, p.resto].concat(Object.keys(p.donos)).filter(Boolean).length < 2;
    function b(cls, r, val) { return '<span class="selo ' + cls + '">' + esc(r) + (so ? "" : " " + R(val)) + "</span>"; }
    return (p.fundo ? b("fundo", "Caixa", p.fundo) : "") + (p.resto ? b("pessoal", "Pessoal", p.resto) : "") + Object.keys(p.donos).map(function (id) { return b("pessoal", "Só de " + nome(v, id), p.donos[id]); }).join("");
  }
  function situacao(s) { return '<span class="v ' + (s.net < 0 ? "neg" : s.net > 0 ? "pos" : "") + '">' + (s.net ? '<span class="n">' + R(Math.abs(s.net)) + "</span><small>" + (s.net < 0 ? "precisa pagar" : "tem a receber") + "</small>" : "Em dia") + "</span>"; }

  function chip(act, id, txt, on) { return '<button class="chip" data-act="' + act + '" data-id="' + esc(id) + '" aria-pressed="' + !!on + '">' + txt + "</button>"; }

  var TELAS = {
    caixa: function (v) {
      var tot = gasto(v), ps = N.pagadores(v), mx = ps.length ? ps[0].total : 1;
      var h = '<section><div class="atalhos"><button data-act="nota" data-id="qr">' + ic("qr") + 'Ler nota</button><button data-act="gasto" data-id="">' + ic("mais") + 'Novo gasto</button><button data-act="pdf">' + ic("pdf") + "Relatório PDF</button></div></section>";
      h += "<section>" + origens(v) + '<p class="soma"><span>Total gasto na viagem</span><b class="n">' + R(tot) + "</b></p></section>";
      h += "<section><h2>Quem pagou as compras</h2>" + (ps.length ? ps.map(function (p) { return '<button class="barra" data-act="perfil" data-id="' + esc(p.id) + '"><span>' + esc(nome(v, p.id)) + '</span><b class="n">' + R(p.total) + '</b><span class="prog"><i style="width:' + p.fund / mx * 100 + '%"></i><i class="bolso" style="width:' + p.own / mx * 100 + '%"></i></span><small class="tudo">' + [p.fund ? R(p.fund) + " do caixa" : "", p.own ? R(p.own) + " do bolso" : ""].filter(Boolean).join(" e ") + "</small></button>"; }).join("") : '<div class="nota"><b>Nenhum gasto ainda.</b><p>Toque em Ler nota ou em Novo gasto para começar.</p></div>') + "</section>";
      return h + '<section><h2>Dinheiro colocado no caixa</h2><ul>' + v.deposits.map(function (d) { return '<li class="it"><button class="ed" data-act="dep" data-id="' + esc(d.id) + '"><span><b>' + esc(d.note) + "</b><small>" + quando(d.date) + '</small></span><span class="n v">' + R(d.amount) + "</span></button></li>"; }).join("") + '</ul><div class="linha"><button class="b" data-act="dep" data-id="">Adicionar dinheiro</button></div></section>';
    },
    gastos: function (v) {
      var cs = CATS.map(function (c) { return c[0]; }).filter(function (c) { return v.expenses.some(function (e) { return e.cat === c; }); });
      if (!v.expenses.length) return '<section><div class="nota"><b>Nenhum gasto ainda.</b><p>Toque em Ler nota ou em Novo gasto para começar.</p></div></section>';
      return '<section>' + origens(v, true) + '<p class="s" style="margin-top:10px">' + (ui.orig ? "Mostrando só os gastos " + (ui.orig === "cx" ? "do caixa" : "pessoais") + ". Toque de novo para ver todos." : "Toque em um dos quadros para ver só aquele tipo.") + '</p></section>' + repetidosHTML(v) + '<section><input class="campo" id="gq" type="search" placeholder="Buscar motivo ou pessoa" aria-label="Buscar gasto" value="' + esc(ui.gq) + '">' + (cs.length > 1 ? '<div class="chips" role="group" aria-label="Filtrar por tipo">' + chip("gcat", "", "Todos", !ui.gcat) + cs.map(function (c) { return chip("gcat", c, cat(c), ui.gcat === c); }).join("") + "</div>" : "") + '<div id="res">' + gastosHTML(v) + "</div></section>";
    },
    itens: function (v) {
      if (!v.expenses.some(function (e) { return e.items.length; })) return '<section><div class="nota"><b>Nenhum item ainda.</b><p>Toque em Ler nota e fotografe o cupom. Os produtos aparecem aqui com valor e quem pagou.</p></div></section>';
      return '<section><input class="campo" id="iq" type="search" placeholder="Buscar produto, compra ou pessoa" aria-label="Buscar item" value="' + esc(ui.iq) + '"><div id="res">' + itensHTML(v) + "</div></section>";
    },
    acerto: function (v) {
      var ts = N.pagamentos(v), ss = N.perfis(v).sort(function (a, b) { return b.net - a.net; }), pess = gasto(v) - N.caixa(v).sai, h = "", fam = v.people.some(function (p) { return p.group; });
      function lado(s, cls, r) { return '<span class="lado"><i class="av ' + cls + '" aria-hidden="true">' + ini(s.name) + "</i><span><b>" + esc(s.name) + '</b><small class="' + cls + '">' + r + "</small></span></span>"; }
      if (ts.length) h = '<section><h2>Quem paga para quem</h2><p class="s">' + (ts.length === 1 ? "Com este pagamento" : "Com estes " + ts.length + " pagamentos") + " todos ficam quites.</p>" + ts.map(function (t) {
        var p = pixDe(v, t.to.key);
        return '<div class="paga">' + lado(t.from, "neg", "paga") + '<svg viewBox="0 0 24 24" aria-label="para"><path d="M4 12h15M13 6l6 6-6 6"/></svg>' + lado(t.to, "pos", "recebe") + '<b class="n">' + R(t.amount) + '</b><button type="button" class="b" data-act="pago" data-id="' + t.i + '" aria-label="Marcar como pago: ' + esc(t.from.name) + " para " + esc(t.to.name) + '">Já pagou</button>' + (p ? '<button type="button" class="b pix" data-act="pix" data-id="' + esc(p.id) + '">Copiar Pix de ' + esc(t.to.name) + "</button>" : "") + "</div>";
      }).join("") + '<p class="s" style="margin-top:12px">O app soma tudo e junta as contas para fazer menos Pix. Por isso alguém pode pagar para quem não fez aquela compra.</p><div class="linha"><button class="b p" data-act="pdfDivisao">PDF da divisão</button><button class="b" data-act="mandaAcerto">Enviar pelo WhatsApp</button></div></section>';
      h += "<section><h2>" + (!pess ? "Nada para dividir ainda" : !ts.length ? "Todos estão quites" : fam ? "Conta de cada família" : "Conta de cada um") + '</h2><p class="s">' + (pess ? R(pess) + " em gastos pessoais. O caixa não entra." : "Enquanto o caixa cobrir as compras, ninguém deve nada.") + " Toque em um nome para ver a conta.</p><ul class=\"perfis\">" + ss.map(function (s) { return '<li><button class="ed" data-act="perfil" data-id="' + esc(s.rep) + '"><i class="av" aria-hidden="true">' + ini(s.name) + "</i><span><b>" + esc(s.name) + "</b>" + (s.com.length ? "<small>com " + esc(lista(s.com)) + "</small>" : "") + "</span>" + situacao(s) + "</button></li>"; }).join("") + "</ul></section>";
      if (pess) h += '<section><h2>Quanto deu por pessoa</h2><p class="s">Só para saber: a parte de cada um nos gastos pessoais, sem descontar o que já pagou.</p>' + N.porPessoa(v).map(function (t) {
        var so = t.ps.length < 2; return '<div class="cada">' + (so ? "" : '<p class="lin"><b>Família ' + esc(t.name.replace(/^família /i, "")) + '</b><b class="n">' + R(t.total) + "</b></p>") + t.ps.map(function (p) { return '<p class="lin"><span>' + esc(p.name) + '</span><span class="n">' + R(p.val) + "</span></p>"; }).join("") + "</div>";
      }).join("") + "</section>";
      if (v.moves.length) h += "<section><h2>Pagamentos já feitos</h2><ul>" + v.moves.slice().reverse().map(function (m) { return '<li class="it"><button class="ed" data-act="mov" data-id="' + esc(m.id) + '"><span><b>' + esc(nome(v, m.from)) + " para " + esc(nome(v, m.to)) + "</b><small>" + quando(m.date) + '</small></span><span class="n v">' + R(m.amount) + "</span></button></li>"; }).join("") + "</ul></section>";
      return h;
    },
    grupo: function (v) {
      var h = '<section><h2>Pessoas</h2><p class="s">Troque os nomes direto aqui. Em Opções ficam o Pix, se é criança e se bebe.</p>' + v.people.map(function (p, i) {
        var t = [p.kid ? "criança" : "", p.pays ? "paga pela família" : p.group && "na conta de " + (chefe(v, p) || p.group), !p.kid && !p.drinks ? "não bebe" : "", p.pix ? "Pix salvo" : ""].filter(Boolean).join(", ");
        return '<div class="gente"><input class="campo" data-nome="' + esc(p.id) + '" id="nome' + i + '" maxlength="40" aria-label="Nome de ' + esc(p.name) + '" value="' + esc(p.name) + '" enterkeyhint="next" autocomplete="off"><button class="b" data-act="pessoa" data-id="' + esc(p.id) + '" aria-label="Opções de ' + esc(p.name) + '">Opções</button>' + (t ? "<small>" + esc(t) + "</small>" : "") + "</div>";
      }).join("") + '<div class="linha"><button class="b" data-act="maisPessoa" data-id="">Adicionar adulto</button><button class="b" data-act="maisPessoa" data-id="1">Adicionar criança</button></div></section>';
      var fs = familias(v);
      h = '<section><h2>Famílias</h2><p class="s">A parte de todos da família é somada e uma pessoa paga por todos.</p>' + fs.map(function (f) { return '<button class="fam" data-act="familia" data-id="' + esc(f[0].group) + '"><i class="av" aria-hidden="true">' + ini(f[0].name) + "</i><span><b>" + esc(f[0].name) + (f[0].pays ? " paga" : "") + "</b><small>" + esc(lista(f.map(function (p) { return p.name; }))) + "</small></span></button>"; }).join("") + '<div class="linha"><button class="b p" data-act="familia" data-id="">Nova família</button><button class="b" data-act="listaFamilias">Montar todas por lista</button></div></section>' + h;
      h += '<section><h2>Parte das crianças nos gastos</h2><div class="chips" role="group" aria-label="Parte das crianças">' + [[0, "Não pagam"], [.5, "Metade"], [1, "Inteira"]].map(function (k) { return chip("kid", k[0], k[1], v.kidShare === k[0]); }).join("") + "</div>" + (v.kidShare && v.people.some(function (p) { return p.kid && !p.group; }) ? '<p class="s">Em Famílias, coloque cada criança em uma família. Assim a parte dela entra na conta dele.</p>' : "") + "</section>";
      h += '<section><h2>Viagem</h2><p class="s">Nome e datas aparecem no relatório.</p><label class="f">Nome<input class="campo" id="vn" data-v="name" maxlength="40" value="' + esc(v.name) + '"></label><div class="dois"><label class="f">Chegada<input class="campo" id="vi" type="date" data-v="start" value="' + v.start + '"></label><label class="f">Saída<input class="campo" id="vf" type="date" data-v="end" value="' + v.end + '"></label></div>';
      if (S.trips.length > 1) h += '<label class="f">Viagem aberta<select class="campo" id="troca">' + S.trips.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t === v ? " selected" : "") + ">" + esc(t.name) + "</option>"; }).join("") + "</select></label>";
      h += '<div class="linha"><button class="b" data-act="novaViagem">Nova viagem</button>' + (S.trips.length > 1 ? '<button class="b d" data-act="apagaViagem">Excluir esta viagem</button>' : "") + "</div></section>";
      h += '<section><h2>Uso sem internet</h2><p class="s" id="off">' + offline + "</p>" + (instalar ? '<div class="linha"><button class="b p" data-act="instala">Instalar no celular</button></div>' : "") + '<p class="s" style="margin-top:10px">Versão ' + VERSAO + "</p></section>";
      return h + '<section><h2>Backup</h2><p class="s">Os dados ficam só neste celular. Guarde uma cópia antes de limpar o navegador ou trocar de aparelho. O backup do Caixa de Viagem também entra aqui, sem apagar esta viagem.</p><div class="linha"><button class="b" data-act="baixa">Salvar arquivo</button><button class="b" data-act="copia">Copiar como texto</button><button class="b" data-act="restaura">Restaurar</button><button class="b" data-act="csv">Planilha de gastos</button></div></section>';
    }
  };
  /* Linhas de pagamento; lado diz qual nome aparece: quem paga ("from") ou quem recebe ("to"). */
  function pagtos(v, a, lado) {
    return "<ul>" + a.map(function (x) {
      var t = x[0], p = lado === "to" && pixDe(v, t.to.key);
      return '<li><span>' + (lado === "from" ? "de " : "para ") + "<b>" + esc(t[lado].name) + '</b></span><b class="n">' + R(t.amount) + '</b><button type="button" class="b" data-act="pago" data-id="' + x[1] + '" aria-label="Marcar como pago: ' + esc(t.from.name) + " para " + esc(t.to.name) + '">Já pagou</button>' + (p ? '<button type="button" class="b pix" data-act="pix" data-id="' + esc(p.id) + '">Copiar Pix de ' + esc(t.to.name) + "</button>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function lista(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1]; }
  function pixDe(v, k) { return v.people.filter(function (p) { return p.pix && N.unidade(v, p.id) === k; })[0]; }
  function listaItens(a) { return '<ul class="itens">' + a.map(function (i) { return "<li><span><b>" + esc(i.name) + "</b><small>" + num(i.qty) + " " + esc(i.unit) + "</small>" + (i.who ? '<span class="selo pessoal">Só de ' + esc(nome(V(), i.who)) + "</span>" : "") + '</span><span class="n v">' + R(i.total) + "</span></li>"; }).join("") + "</ul>"; }
  function mesma(a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); }
  function chefe(v, p) { var c = v.people.filter(function (x) { return x.pays && mesma(x.group, p.group); })[0]; return c ? c.name : ""; }
  /* Famílias com o pagador em primeiro lugar. */
  function familias(v) {
    var m = {}; v.people.forEach(function (p) { var k = p.group.trim().toLowerCase(); if (k) (m[k] = m[k] || []).push(p); });
    return Object.keys(m).map(function (k) { return m[k].sort(function (a, b) { return b.pays - a.pays; }); });
  }
  function repetidosHTML(v) {
    var r = N.repetidos(v); if (!r.length) return "";
    return '<section class="nota rep"><h2>Confira se não repetiu</h2><p class="s">Estes gastos têm o mesmo valor ou a mesma nota. Se for o mesmo, abra um deles e exclua em Editar gasto.</p>' + r.map(function (g) { return "<div>" + g.map(function (e) { return '<button type="button" data-act="ver" data-id="' + esc(e.id) + '"><span><b>' + esc(e.desc) + "</b><small>" + esc(quando(e.date) + ", " + nome(v, e.payer)) + ' pagou</small></span><b class="n">' + R(e.amount) + "</b></button>"; }).join("") + "</div>"; }).join("") + "</section>";
  }
  function gastosHTML(v) {
    var q = liso(ui.gq), d = "";
    var a = v.expenses.filter(function (e) { return (!ui.gcat || e.cat === ui.gcat) && (!ui.orig || (ui.orig === "cx" ? e.fund : e.amount > e.fund)) && (!q || liso(e.desc + " " + nome(v, e.payer)).indexOf(q) > -1); }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.created - a.created; });
    if (!a.length) return '<p class="s" style="margin-top:14px">Nenhum gasto com esse filtro.</p>';
    return "<ul>" + a.map(function (e) {
      var c = "";
      if (e.date !== d) { d = e.date; c = '<li style="display:flex;justify-content:space-between;margin-top:20px"><b>' + quando(d) + '</b><small class="n">' + R(a.reduce(function (s, x) { return s + (x.date === d ? x.amount : 0); }, 0)) + "</small></li>"; }
      return c + '<li class="it"><button class="ed" data-act="ver" data-id="' + esc(e.id) + '"><span><b>' + esc(e.desc) + "</b><small>" + esc(nome(v, e.payer)) + " pagou</small>" + selo(e) + dividem(v, e) + (e.items.length ? '<small class="vi">Ver ' + pl(e.items.length, "item", "itens") + "</small>" : "") + '</span><span class="n v">' + R(e.amount) + "</span></button></li>";
    }).join("") + "</ul>";
  }
  function itensHTML(v) {
    var q = liso(ui.iq), soma = 0, n = 0;
    var h = v.expenses.filter(function (e) { return e.items.length; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.created - a.created; }).map(function (e) {
      var tudo = liso(e.desc + " " + nome(v, e.payer)).indexOf(q) > -1, a = e.items.filter(function (i) { return tudo || liso(i.name).indexOf(q) > -1; }); if (!a.length) return "";
      a.forEach(function (i) { soma += i.total; n++; });
      return '<details class="compra"' + (q ? " open" : "") + '><summary><span><b class="nm">' + esc(e.desc) + "</b><small>" + quando(e.date) + ", " + esc(nome(v, e.payer)) + " pagou</small>" + selo(e) + dividem(v, e) + '<small class="vi">Visualizar ' + pl(a.length, "item comprado", "itens comprados") + '</small></span><b class="n">' + R(e.amount) + "</b></summary>" + listaItens(a) + "</details>";
    }).join("");
    return h ? '<p class="s" style="margin:14px 0 20px">' + pl(n, "item", "itens") + ", " + R(soma) + "</p>" + h : '<p class="s" style="margin-top:14px">Nenhum item com essa busca.</p>';
  }
  function render() {
    var v = V(), f = document.activeElement, k = f && f.dataset && f.dataset.act ? [f.dataset.act, f.dataset.id] : null, fid = f && f.id;
    hero(v); $("tela").innerHTML = TELAS[ui.aba](v);
    $("nav").innerHTML = ABAS.map(function (a) { return '<button data-act="aba" data-id="' + a[0] + '"' + (a[0] === ui.aba ? ' aria-current="page"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + "</svg>" + a[1] + "</button>"; }).join("");
    var h = ui.aba === "gastos" || ui.aba === "itens" ? '<button class="mais claro" data-act="nota" data-id="qr">Ler nota</button><button class="mais" data-act="gasto" data-id="">Novo gasto</button>' : "";
    $("acoes").innerHTML = "<div>" + h + "</div>";
    if (k) [].some.call(document.querySelectorAll("[data-act=" + k[0] + "]"), function (b) { if (b.dataset.id === k[1]) { b.focus({ preventScroll: true }); return true; } });
    else if (fid && $(fid) && $(fid) !== document.activeElement) $(fid).focus({ preventScroll: true });
  }

  /* ---------- Folha de edição ---------- */
  var folha = $("folha");
  function abre(tit, html, salvar) {
    avisa(""); delete folha.dataset.firme; delete folha.dataset.perfil;
    folha.innerHTML = '<form novalidate autocomplete="off"><div class="top"><h2 id="folhaT">' + esc(tit) + '</h2><button type="button" class="x" data-act="fechaFolha" aria-label="Fechar">×</button></div>' + html + "</form>";
    if (!folha.open) folha.showModal();
    folha.scrollTop = 0;
    var f = folha.querySelector("form"); f.onsubmit = function (e) { e.preventDefault(); if (salvar) salvar(f); }; return f;
  }
  folha.addEventListener("click", function (e) { if (e.target === folha && !folha.dataset.firme) folha.close(); });
  function erro(f, t, campo) { f.querySelector(".erro").textContent = t; if (campo) campo.focus(); }
  var RODAPE = '<p class="erro" role="alert"></p>';
  function bot(t, extra) { return RODAPE + '<div class="linha"><button class="b p w">' + t + "</button>" + (extra || "") + "</div>"; }
  function opts(a, sel) { return a.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(sel) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
  function dinheiro(id, rot, val, ph, dica) { return '<label class="f">' + rot + '<input class="campo grande n" id="' + id + '" inputmode="decimal" placeholder="' + (ph || "0,00") + '" value="' + campoR(val) + '">' + (dica ? "<small>" + dica + "</small>" : "") + "</label>"; }

  function pega(f, sel, fn) { [].forEach.call(f.querySelectorAll(sel), fn); }
  function editaGasto(id, ler) {
    var v = V(), e = id ? acha(v.expenses, id) : null, c = e ? e.cat : "merc", beb = !!e && e.parts === "beb", mexeu = !!e;
    var its = e ? e.items.map(function (i) { return Object.assign({}, i); }) : [], chave = e ? e.key : "", lendo = false;
    /* usa: "caixa" desconta do caixa primeiro; "bolso" não mexe nele */
    var usa = e ? (e.fund || !N.cobre(v, 1, id) ? "caixa" : "bolso") : "caixa", mexeuUsa = !!e;
    var sel = {}; (e && !beb ? N.quemDivide(v, e) : v.people).forEach(function (p) { sel[p.id] = 1; });
    var turmas = N.turmas(v), solo = {}; turmas.forEach(function (t) { if (t.livre) t.ps.forEach(function (p) { solo[p.id] = 1; }); });
    function dentro(t) { return t.ps.filter(function (p) { return sel[p.id]; }).length; }
    /* det: lista pessoa por pessoa aberta */
    var det = turmas.some(function (t) { var n = dentro(t); return n && n < t.ps.length; });
    function ids() { return v.people.filter(function (p) { return sel[p.id] && (det || !solo[p.id]) && (!beb || p.drinks && !p.kid); }).map(function (p) { return p.id; }); }
    function todos() { return v.people.every(function (p) { return sel[p.id] || solo[p.id]; }); }
    var ult = v.people.some(function (p) { return p.id === ui.pagou && !p.kid; }) ? ui.pagou : "", quem = v.people.filter(function (p) { return !p.kid || e && p.id === e.payer; });
    var f = abre(e ? "Editar gasto" : "Novo gasto",
      '<div class="ler"><b>Nota fiscal</b><p class="s">O QR Code fica no fim da nota e traz a lista exata.</p><div id="cam" hidden><video id="vid" playsinline muted></video><p>Encha o quadro com o QR Code e segure firme</p><button type="button" class="b" id="camx">Fechar câmera</button></div><button type="button" class="b p w" id="nqr">' + ic("qr") + 'Ler QR Code</button><div class="linha"><label class="b">Tirar foto<input type="file" id="nf1" accept="image/*" capture="environment"></label><label class="b">Galeria<input type="file" id="nf2" accept="image/*" multiple></label><button type="button" class="b" id="ncola">Colar texto</button></div><div id="ncx" hidden><label class="f">Texto da nota<textarea id="ntx" rows="4"></textarea></label><div class="linha"><button type="button" class="b p" id="nok">Ler texto</button></div></div><div id="nst" class="s" role="status"></div></div>' +
      dinheiro("ga", "Valor", e ? e.amount : null) + '<p class="neg rp" id="grp" role="status"></p>' +
      '<label class="f">Motivo<input class="campo" id="gd" maxlength="60" placeholder="Mercado, gelo, balsa" value="' + esc(e ? e.desc : "") + '"></label>' +
      '<label class="f">Quem pagou<select class="campo" id="gp">' + (e || ult ? "" : '<option value="">Escolha</option>') + opts(quem.map(function (p) { return [p.id, p.name]; }), e ? e.payer : ult) + "</select></label>" +
      '<div class="f">Tipo<div class="chips" role="radiogroup" aria-label="Tipo" id="gc"></div></div>' +
      '<div class="f">De onde saiu o dinheiro<div class="chips" role="radiogroup" aria-label="De onde saiu o dinheiro" id="gorigem"></div><small id="gx" role="status"></small></div>' +
      '<div class="f" id="gdv">Quem participou<p class="s">Toque em quem não estava para tirar da divisão.</p><div class="chips pres" role="group" aria-label="Quem participou" id="gm"></div><small id="gpr" role="status"></small><div class="chips" id="gq3"></div><div id="gq2"></div></div>' +
      '<label class="f">Data<input class="campo" id="gt" type="date" value="' + (e ? e.date : N.hoje()) + '"></label>' +
      '<div class="f">Itens comprados<p class="s" id="gaj" hidden>Alguém pegou algo para si? Em "Para quem", escolha a pessoa: o item sai do caixa e fica só na conta dela. O × tira o item da nota e desconta do valor.</p><div id="gi"></div><small id="gs"></small><div class="linha"><button type="button" class="b" id="gmais">Adicionar item</button></div></div>' +
      bot(e ? "Salvar gasto" : "Adicionar gasto", e ? '<button type="button" class="b d" id="gdel">Excluir gasto</button>' : ""),
      function () {
        if (lendo) return erro(f, "Espere a leitura da nota terminar.");
        var a = N.centavos($("ga").value), d = $("gd").value.trim(), p = $("gp").value, t = $("gt").value;
        if (!(a > 0)) return erro(f, "Digite o valor do gasto.", $("ga"));
        if (!d) return erro(f, "Escreva o motivo do gasto.", $("gd"));
        if (!p) return erro(f, "Escolha quem pagou.", $("gp"));
        if (!t) return erro(f, "Escolha a data.", $("gt"));
        var prop = proprios(); if (prop < 0 || prop > a) return erro(f, "Os itens marcados para uma pessoa somam mais que o valor do gasto. Confira o valor.", $("ga"));
        var fund = usa === "caixa" ? N.cobre(v, a - prop, id) : 0, quais = ids();
        if (fund < a - prop) {
          if (!quais.length) return erro(f, beb ? "Ninguém que participou está marcado como quem bebe. Ajuste em Grupo." : "Escolha quem participou.");
        }
        var itens = its.filter(function (i) { return i.name.trim() || i.total; });
        for (var k = 0; k < itens.length; k++) if (!itens[k].name.trim() || isNaN(itens[k].total)) return erro(f, "Confira o nome e o valor do item " + (itens[k].name.trim() || k + 1) + ".");
        var o = { amount: a, desc: d, payer: p, date: t, cat: c, fund: fund, parts: todos() || !quais.length ? (beb ? "beb" : null) : quais, items: N.limpaItens(itens), key: chave };
        ui.pagou = p; folha.close();
        muda(function (v) { if (e) Object.assign(acha(v.expenses, id), o); else v.expenses.push(Object.assign({ id: N.uid(), created: Date.now() }, o)); },
          (e ? "Gasto salvo. " : "") + (fund === a - prop && fund ? "Saldo do caixa: " + R(N.caixa(v).saldo + (e ? e.fund : 0) - fund) : fund ? R(a - prop - fund) + " viraram gasto pessoal de " + nome(v, p) : R(a) + ", gasto pessoal de " + nome(v, p)));
      });

    function radios(alvo, a, on, fn) {
      $(alvo).innerHTML = a.map(function (o) { return '<button type="button" class="chip" role="radio" aria-checked="' + (o[0] === on) + '" data-k="' + o[0] + '">' + o[1] + "</button>"; }).join("");
      [].forEach.call($(alvo).children, function (b) { b.onclick = function () { fn(b.dataset.k); [].some.call($(alvo).children, function (x) { if (x.dataset.k === b.dataset.k) { x.focus(); return true; } }); }; });
    }
    function origem() {
      var tudo = N.centavos($("ga").value) || 0, prop = proprios(), a = Math.max(0, tudo - prop), livre = N.cobre(v, 1e12, id), fund = usa === "caixa" ? Math.min(a, livre) : 0, p = $("gp").value ? nome(v, $("gp").value) : "quem pagou";
      $("gx").textContent = (!a && prop ? "O caixa não muda." : usa === "bolso" ? "O caixa não muda. " + (a ? R(a) : "O valor") + " entra na divisão." : !livre ? "O caixa está zerado. Vira gasto pessoal de " + p + " e entra na divisão." : !a ? "O caixa tem " + R(livre) + "." : fund === a ? R(a) + " saem do caixa, que fica com " + R(livre - a) + "." : R(fund) + " saem do caixa, que zera. " + R(a - fund) + " viram gasto pessoal de " + p + " e entram na divisão.") + (prop ? " " + R(prop) + " ficam só na conta de quem pegou os itens." : "");
      var rp = tudo ? N.iguais(v, { id: id, amount: tudo, key: chave })[0] : null;
      $("grp").textContent = rp ? "Já existe um gasto " + (rp.amount === tudo ? "de " + R(tudo) : "com esta nota") + ": " + rp.desc + ", " + quando(rp.date).toLowerCase() + ", " + nome(v, rp.payer) + " pagou. Confira se não é o mesmo." : "";
      $("gdv").hidden = tudo > 0 && fund === a;
      var q = ids(), d = N.dividir(v, { amount: a - fund, fund: 0, items: [], parts: q }), n = Object.keys(d).filter(function (k) { return d[k]; }), fora = turmas.filter(function (t) { return !t.livre && !dentro(t); }).map(function (t) { return t.name; });
      $("gpr").textContent = !q.length ? "Ninguém escolhido." : (a > fund ? (n.length === 1 ? "Fica tudo com " + nome(v, n[0]) + "." : "Dividido por " + n.length + " pessoas, " + R(Math.max.apply(null, n.map(function (k) { return d[k]; }))) + " por pessoa.") : "") + (fora.length ? " Fora: " + lista(fora) + "." : "");
    }
    function proprios() { return its.reduce(function (s, i) { return s + (i.who && i.total || 0); }, 0); }
    function pinta() {
      radios("gc", CATS, c, function (k) { c = k; if (!mexeu) beb = k === "beb"; if (!mexeuUsa) usa = k === "merc" || k === "beb" ? "caixa" : "bolso"; pinta(); });
      radios("gorigem", [["caixa", "Dinheiro do caixa"], ["bolso", "Gasto pessoal"]], usa, function (k) { usa = k; mexeuUsa = true; pinta(); });
      quemEstava();
      origem();
    }
    function botao(k, val, on, r) { return '<button type="button" class="chip" aria-pressed="' + !!on + '" data-' + k + '="' + esc(val) + '">' + r + "</button>"; }
    function quemEstava() {
      $("gm").innerHTML = turmas.map(function (t, i) { var n = dentro(t), fam = t.ps.length > 1; return t.livre ? "" : botao("f", i, n, esc((fam && !/^família /i.test(t.name) ? "Família " : "") + t.name) + (n && n < t.ps.length ? " (" + n + " de " + t.ps.length + ")" : "")); }).join("");
      $("gq3").innerHTML = botao("o", "beb", beb, "Só quem bebe") + (turmas.some(function (t) { return t.ps.length > 1; }) ? botao("o", "det", det, "Pessoa por pessoa") : "");
      $("gq2").innerHTML = det ? '<div class="chips pres">' + v.people.map(function (p) { return botao("p", p.id, sel[p.id], esc(p.name)); }).join("") + "</div>" : "";
      function liga(alvo, k, fn) { pega($(alvo), "[data-" + k + "]", function (b) { b.onclick = function () { fn(b.dataset[k]); mexeu = true; quemEstava(); origem(); pega($(alvo), "[data-" + k + "]", function (x) { if (x.dataset[k] === b.dataset[k]) x.focus(); }); }; }); }
      liga("gm", "f", function (i) { var n = dentro(turmas[i]) < turmas[i].ps.length; turmas[i].ps.forEach(function (p) { sel[p.id] = n; }); });
      liga("gq3", "o", function (o) { if (o === "beb") beb = !beb; else det = !det; });
      liga("gq2", "p", function (p) { sel[p] = !sel[p]; });
    }
    function somaItens() {
      var s = its.reduce(function (a, i) { return a + (i.total || 0); }, 0), a = N.centavos($("ga").value) || 0, d = a - s;
      $("gs").textContent = !its.length ? "Opcional. Eles entram na aba Itens e no relatório." : "Soma dos itens: " + R(s) + (d && a ? ". " + (d > 0 ? "Faltam " + R(d) : "Passaram " + R(-d)) + " em relação ao valor. Confira os itens." : a ? ". Bate com o valor." : ".");
      $("gs").className = its.length && a && d ? "neg" : "";
    }
    var gente = v.people.map(function (p) { return [p.id, "Só de " + p.name]; });
    function pintaItens() {
      $("gaj").hidden = !its.length;
      $("gi").innerHTML = its.map(function (i, k) { return '<div class="ni' + (i.who ? " de" : "") + '"><input class="campo" id="in' + k + '" data-n="' + k + '" maxlength="80" aria-label="Item ' + (k + 1) + '" value="' + esc(i.name) + '"><input class="campo n" id="iv' + k + '" data-t="' + k + '" inputmode="decimal" aria-label="Valor do item ' + (k + 1) + '" value="' + (isNaN(i.total) ? "" : campoR(i.total)) + '"><button type="button" class="x" data-x="' + k + '" aria-label="Tirar item ' + (k + 1) + '">×</button><label class="quem">Para quem<select id="iw' + k + '" data-w="' + k + '">' + opts([["", "Do grupo"]].concat(gente), i.who || "") + "</select></label>" + (i.qty !== 1 || i.unit !== "un" ? "<small>" + num(i.qty) + " " + esc(i.unit) + "</small>" : "") + "</div>"; }).join("");
      pega($("gi"), "[data-n]", function (x) { x.oninput = function () { its[+x.dataset.n].name = x.value; }; });
      pega($("gi"), "[data-t]", function (x) { x.oninput = function () { its[+x.dataset.t].total = N.centavos(x.value) * (/^\s*-/.test(x.value) ? -1 : 1); somaItens(); origem(); }; });
      pega($("gi"), "[data-w]", function (x) { x.onchange = function () { its[+x.dataset.w].who = x.value; x.closest(".ni").classList.toggle("de", !!x.value); origem(); }; });
      pega($("gi"), "[data-x]", function (x) { x.onclick = function () { tira(+x.dataset.x); }; });
      somaItens(); origem();
    }
    /* Tira o item da nota; se a soma batia com o valor, o valor acompanha. */
    function tira(k) {
      var a = N.centavos($("ga").value) || 0, bate = a === its.reduce(function (s, i) { return s + (i.total || 0); }, 0), i = its.splice(k, 1)[0], antes = $("ga").value;
      if (bate && i.total && a > i.total) $("ga").value = campoR(a - i.total);
      pintaItens(); if (!i.name && !i.total) return;
      $("gs").insertAdjacentHTML("afterend", '<p class="tirado" role="status"><span>' + esc(i.name) + ' saiu da nota.</span><button type="button">Desfazer</button></p>');
      var av = [].slice.call(f.querySelectorAll(".tirado")); av.slice(0, -1).forEach(function (x) { x.remove(); });
      av[av.length - 1].querySelector("button").onclick = function () { its.splice(k, 0, i); $("ga").value = antes; this.parentNode.remove(); pintaItens(); };
    }
    /* Junta o resultado de uma leitura ao que já está no formulário. */
    function recebe(r) {
      folha.dataset.firme = "1";
      r.items.forEach(function (i) { var p = i.dono && v.people.filter(function (p) { return N.igual(p.name, i.dono); })[0]; if (p) i.who = p.id; else if (i.dono) semDono[i.dono] = 1; delete i.dono; });
      its = NOTA.junta(its, r.items);
      var s = its.reduce(function (a, i) { return a + (i.total || 0); }, 0);
      if (r.total > 0) $("ga").value = campoR(r.total); else if (!$("ga").value.trim() && s > 0) $("ga").value = campoR(s);
      if (!$("gd").value.trim() && r.items.length) $("gd").value = "Mercado";
      if (r.qr && r.qr.key) chave = r.qr.key;
      if (r.date) $("gt").value = r.date;
      pintaItens(); origem();
    }
    var semDono = {};
    function estado(t, qr) {
      var sd = Object.keys(semDono); semDono = {};
      $("nst").textContent = t + (sd.length ? " Não achei " + lista(sd) + " no grupo. Escolha a pessoa no item, em Para quem." : "");
      if (chave && v.expenses.some(function (x) { return x.key === chave && x.id !== id; })) { var b = document.createElement("b"); b.className = "neg"; b.textContent = " Atenção: esta nota já foi lançada."; $("nst").appendChild(b); }
      if (qr) {
        $("nst").insertAdjacentHTML("beforeend", '<ol class="passos"><li><a class="b p w" target="_blank" rel="noopener" href="' + esc(qr.url) + '">Abrir nota oficial</a><small>Na página, segure o dedo no texto, toque em Selecionar tudo e em Copiar.</small></li><li><button type="button" class="b w" id="nvolta">Já copiei, colocar os itens</button></li></ol>');
        $("nvolta").onclick = function () {
          function manual() { $("ncx").hidden = false; $("ntx").focus(); }
          try { navigator.clipboard.readText().then(function (t) { if (!vivo()) return; if (NOTA.lerTexto(t).items.length) texto(t); else manual(); }, manual); } catch (e) { manual(); }
        };
      }
    }
    function vivo() { return f.isConnected; }
    function texto(t) {
      var r = NOTA.lerTexto(t); if (!r.items.length) { $("ntx").focus(); return avisaTexto("Não achei itens neste texto. Copie a página inteira da nota, do nome do mercado até o total."); }
      its = []; recebe(r); $("ntx").value = ""; $("ncx").hidden = true; avisaTexto(""); estado(pl(r.items.length, "item lido", "itens lidos") + " do texto. Eles trocaram os itens que estavam aqui.");
    }
    function avisaTexto(t) { var x = f.querySelector(".ntx"); if (x) x.remove(); if (t) $("ncx").insertAdjacentHTML("beforeend", '<p class="ntx neg" role="alert">' + t + "</p>"); }
    /* QR Code pela câmera */
    var fluxo = null, pausa;
    function paraCam() { clearTimeout(pausa); if (fluxo) fluxo.getTracks().forEach(function (t) { t.stop(); }); fluxo = null; if (vivo()) { $("cam").hidden = true; $("nqr").hidden = false; } }
    function abreCam() {
      var md = navigator.mediaDevices, c = document.createElement("canvas"); if (lendo || fluxo) return;
      if (!md || !md.getUserMedia) return estado("A câmera não abre direto aqui. Toque em Tirar foto e fotografe só o QR Code.");
      $("nst").textContent = "Abrindo a câmera"; $("nqr").disabled = true;
      md.getUserMedia({ audio: false, video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(function (s) {
        if (!vivo()) return s.getTracks().forEach(function (t) { t.stop(); });
        fluxo = s; $("nqr").disabled = false; $("nst").textContent = ""; $("nqr").hidden = true; $("cam").hidden = false; var vd = $("vid"); vd.srcObject = s; vd.play().catch(function () {});
        var vez = 0, nat = null; try { if (window.BarcodeDetector) nat = new BarcodeDetector({ formats: ["qr_code"] }); } catch (e) {}
        (function olha() {
          if (!vivo()) return paraCam(); if (fluxo !== s) return;
          /* O leitor do próprio celular, quando existe, e o nosso, que aguenta código riscado. */
          var a = nat ? nat.detect(vd).then(function (r) { return r[0] ? NOTA.lerQR(r[0].rawValue) : null; }).catch(function () { nat = null; return null; }) : Promise.resolve(null);
          a.then(function (q) { return q || NOTA.qrNoVideo(vd, c, vez++); }).then(function (q) {
            if (!vivo()) return paraCam(); if (fluxo !== s) return;
            if (q && q.url) { paraCam(); return achou(q); }
            if (q) $("nst").textContent = "Este QR Code não é de nota fiscal. Procure o que fica no fim do cupom.";
            else if (vez === 30) $("nst").textContent = "Ainda não li. Chegue mais perto até o código quase encher o quadro, ou feche e use Tirar foto.";
            pausa = setTimeout(olha, 40);
          }, function () { if (vivo()) { paraCam(); estado("O leitor de QR Code não carregou. Abra o app com internet uma vez, ou use Tirar foto."); } });
        })();
      }, function () { if (!vivo()) return; $("nqr").disabled = false; estado("Não consegui abrir a câmera. Libere a câmera para este app, ou toque em Tirar foto e fotografe só o QR Code."); });
    }
    function achou(q) {
      folha.dataset.firme = "1"; if (q.key) chave = q.key; if (!$("gd").value.trim()) $("gd").value = "Mercado"; $("nst").textContent = "Nota encontrada. Buscando os itens";
      NOTA.buscaQR(q.url).then(function (r) { if (!vivo()) return; its = []; recebe(r); estado(pl(r.items.length, "item lido", "itens lidos") + " da nota oficial."); }, function () { if (vivo()) estado("Nota encontrada. Faltam dois passos:", q); });
    }
    folha.addEventListener("close", paraCam, { once: true });
    $("nqr").onclick = abreCam; $("camx").onclick = $("nf1").onclick = $("nf2").onclick = paraCam;
    function fotos(lista) {
      lista = [].slice.call(lista); if (!lista.length || lendo) return; paraCam();
      lendo = true; folha.dataset.firme = "1"; f.classList.add("lendo"); pega(f, ".ler input,.ler button", function (x) { x.disabled = true; });
      var n = 0, qr = null, erros = [], total = lista.length;
      function diz(t) { if (vivo()) $("nst").textContent = (total > 1 ? "Foto " + (total - lista.length) + " de " + total + ". " : "") + t; }
      function prox() {
        if (!vivo()) return;
        var a = lista.shift();
        if (!a) {
          lendo = false; f.classList.remove("lendo"); pega(f, ".ler input,.ler button", function (x) { x.disabled = false; }); $("nf1").value = $("nf2").value = "";
          return estado(n ? pl(n, "item lido", "itens lidos") + (total > 1 ? " no formulário" : "") + ". Confira os nomes e valores abaixo antes de salvar." : qr ? "Nota encontrada. Faltam dois passos:" : erros[0] || "Não achei itens nesta foto. Tente mais perto e com mais luz, ou digite o valor.", qr);
        }
        NOTA.lerFoto(a, diz).then(function (r) { if (!vivo()) return; qr = r.qr || qr; if (r.erro) erros.push(r.erro); recebe(r); if (r.items.length) n = its.length; prox(); }, function (x) { erros.push(x && x.msg || "Não consegui ler esta foto."); prox(); });
      }
      prox();
    }
    $("nf1").onchange = $("nf2").onchange = function () { fotos(this.files); };
    $("ncola").onclick = function () { $("ncx").hidden = false; $("ntx").focus(); };
    $("nok").onclick = function () { texto($("ntx").value); };
    $("gmais").onclick = function () { its.push({ name: "", qty: 1, unit: "un", total: NaN }); pintaItens(); $("in" + (its.length - 1)).focus(); };
    $("ga").oninput = function () { origem(); somaItens(); }; $("gp").onchange = origem;
    pinta(); pintaItens();
    if (ler) abreCam(); else if (!e) $("ga").focus();
    if ($("gdel")) $("gdel").onclick = function () { folha.close(); muda(function (v) { v.expenses = v.expenses.filter(function (x) { return x.id !== id; }); }, "Gasto excluído"); };
  }
  function editaDeposito(id) {
    var d = id ? acha(V().deposits, id) : null;
    var f = abre(d ? "Dinheiro no caixa" : "Adicionar dinheiro ao caixa", dinheiro("da", "Valor", d ? d.amount : null) + '<label class="f">Descrição<input class="campo" id="dn" maxlength="60" placeholder="Reforço do caixa" value="' + esc(d ? d.note : "") + '"></label><label class="f">Data<input class="campo" id="dt" type="date" value="' + (d ? d.date : N.hoje()) + '"></label>' + (d ? '<p class="s" style="margin-top:12px">Gastos já lançados continuam com a mesma parte do caixa e do bolso.</p>' : "") + bot(d ? "Salvar valor" : "Adicionar ao caixa", d ? '<button type="button" class="b d" id="ddel">Excluir</button>' : ""), function () {
      var a = N.centavos($("da").value); if (!(a > 0)) return erro(f, "Digite o valor.", $("da"));
      if (d && a < d.amount - Math.max(0, N.caixa(V()).saldo)) return erro(f, "Já saiu mais do que isso do caixa. O mínimo é " + R(d.amount - Math.max(0, N.caixa(V()).saldo)) + ".", $("da"));
      var o = { amount: a, note: $("dn").value.trim() || "Dinheiro no caixa", date: $("dt").value || N.hoje() }; folha.close();
      muda(function (v) { if (d) Object.assign(acha(v.deposits, id), o); else v.deposits.push(Object.assign({ id: N.uid() }, o)); }, "Caixa atualizado");
    });
    if (!d) $("da").focus();
    if (d) $("ddel").onclick = function () { if (N.caixa(V()).saldo < d.amount) return erro(f, "Parte deste dinheiro já foi gasta, então ele não pode sair do caixa."); folha.close(); muda(function (v) { v.deposits = v.deposits.filter(function (x) { return x.id !== id; }); }, "Dinheiro retirado do caixa"); };
  }

  /* ---------- Detalhe da compra e conta de cada pessoa ---------- */
  /* Linha curta da lista de gastos: quem divide e quem ficou fora. */
  function dividem(v, e) {
    if (!N.partes(e).resto) return ""; var q = N.presenca(v, e);
    return '<small class="div">' + (q.fora.length ? "<b>Dividem:</b> " + esc(lista(q.dentro)) + '</small><small class="div fora"><b>Fora:</b> ' + esc(lista(q.fora)) : "<b>Dividem:</b> todos") + '</small><small class="div"><b>Por pessoa:</b> ' + R(q.cada) + "</small>";
  }
  function quemDivideHTML(v, e) {
    var q = N.presenca(v, e);
    return '<h2 class="h">Quem divide este gasto</h2><ul class="turmas">' + q.dentro.map(function (n) { return '<li><i class="av" aria-hidden="true">' + ini(n) + "</i><span><b>" + esc(n) + "</b><small>" + pl(q.n[n], "pessoa", "pessoas") + (q.n[n] > 1 ? " na divisão" : "") + '</small></span><b class="n neg">' + R(q.val[n]) + "</b></li>"; }).join("") + q.fora.map(function (n) { return '<li class="fora"><i class="av" aria-hidden="true">' + ini(n) + "</i><span><b>" + esc(n) + "</b></span><small>Não entrou</small></li>"; }).join("") + "</ul>";
  }
  function verGasto(id) {
    var v = V(), e = acha(v.expenses, id), p = N.partes(e), d = N.dividir(v, Object.assign({}, e, { amount: e.amount - p.proprio, items: [] })), n = Object.keys(d).filter(function (k) { return d[k]; }), par = n.length ? Math.max.apply(null, n.map(function (k) { return d[k]; })) : 0;
    function l(cls, r, val) { return '<p class="lin"><span class="selo ' + cls + '">' + esc(r) + '</span><b class="n">' + R(val) + "</b></p>"; }
    abre(e.desc, '<p class="total n">' + R(e.amount) + '</p><p class="s">' + esc(nome(v, e.payer)) + " pagou, " + quando(e.date).toLowerCase() + ", " + cat(e.cat).toLowerCase() + '</p><div class="nota">' + (p.fundo ? l("fundo", "Caixa", p.fundo) : "") + (p.resto ? l("pessoal", "Pessoal", p.resto) + '<p class="s">' + (n.length === 1 ? "Fica só para " + esc(nome(v, n[0])) + "." : "Dividido entre " + n.length + " pessoas.") + "</p>" + (n.length > 1 ? '<p class="lin"><b>Deu por pessoa</b><b class="n">' + R(par) + "</b></p>" : "") : "") + Object.keys(p.donos).map(function (k) { return l("pessoal", "Só de " + nome(v, k), p.donos[k]); }).join("") + (p.fundo === e.amount ? '<p class="s">Saiu tudo do caixa. Não precisa dividir.</p>' : "") + "</div>" + (p.resto ? quemDivideHTML(v, e) : "") +
      (e.items.length ? '<h2 style="margin-top:26px">' + pl(e.items.length, "item comprado", "itens comprados") + "</h2>" + listaItens(e.items) : '<p class="s" style="margin-top:18px">Esta compra não tem lista de itens.</p>') + '<div class="linha fixa"><button type="button" class="b w" data-act="gasto" data-id="' + esc(id) + '">Editar gasto</button></div>');
  }
  function perfil(id) {
    var v = V(), x = N.extrato(v, id), s = x.s, n = s.net, par = v.people.filter(function (p) { return N.unidade(v, p.id) === s.key; });
    function lin(r, val, cls) { return '<p class="lin"><span>' + r + '</span><b class="n ' + (cls || "") + '">' + val + "</b></p>"; }
    abre(s.name, (par.length > 1 ? '<p class="s">Conta da família: ' + esc(lista(par.map(function (p) { return p.name; }))) + "</p>" : "") +
      '<div class="resultado ' + (n < 0 ? "pessoal" : "fundo") + '"><span>' + (n < 0 ? "Precisa pagar" : n > 0 ? "Tem a receber" : "Está em dia") + '</span><b class="n">' + R(Math.abs(n)) + "</b></div>" +
      (x.paga.length ? '<h2 class="h">Para quem pagar</h2><div class="recebe">' + pagtos(v, x.paga.map(function (t) { return [t, t.i]; }), "to") + "</div>" : "") +
      (x.recebe.length ? '<h2 class="h">De quem vai receber</h2><div class="recebe">' + pagtos(v, x.recebe.map(function (t) { return [t, t.i]; }), "from") + "</div>" : "") +
      (par.length > 1 ? '<h2 class="h">Parte de cada um da família</h2><div class="nota">' + x.membros.map(function (m) { return lin(esc(m.name), R(m.parte)); }).join("") + "<hr>" + lin("<b>Soma da família</b>", R(s.share)) + "</div>" : "") +
      '<h2 class="h">Como chegamos nesse valor</h2><div class="nota">' + lin("Parte dos gastos divididos", R(s.share), "neg") + lin("Já pagou do próprio bolso", R(s.paid), "pos") + (s.sent ? lin("Já pagou para outras pessoas", R(s.sent), "pos") : "") + (s.got ? lin("Já recebeu", R(s.got), "neg") : "") + '<hr>' + lin("<b>" + (n < 0 ? "Falta pagar" : n > 0 ? "Falta receber" : "Resultado") + "</b>", R(Math.abs(n))) + "</div>" +
      (x.gastos.length ? '<h2 class="h">Gastos que entram na conta</h2><ul>' + x.gastos.map(function (g) { return '<li class="it"><button type="button" class="ed" data-act="ver" data-id="' + esc(g.e.id) + '"><span><b>' + esc(g.e.desc) + "</b><small>" + (function (p) { return [p.resto ? R(p.resto) + " para dividir" : "", p.proprio ? R(p.proprio) + " em itens de uma pessoa" : ""].filter(Boolean).join(" e "); })(N.partes(g.e)) + ", " + esc(nome(v, g.e.payer)) + ' pagou</small></span><span class="v"><span class="n">' + R(g.parte) + "</span><small>parte</small></span></button></li>"; }).join("") + "</ul>" : "") +
      (x.fundo ? '<p class="s" style="margin-top:18px">Também fez ' + R(x.fundo) + " em compras com o dinheiro do caixa. Isso não entra na divisão.</p>" : "") +
      '<div class="linha"><button type="button" class="b p w" data-act="mandaPerfil" data-id="' + esc(id) + '">Enviar esta conta</button><button type="button" class="b w" data-act="pessoa" data-id="' + esc(s.rep) + '">Editar Pix e opções</button></div>');
    folha.dataset.perfil = id;
  }
  function editaPessoa(id) {
    var v = V(), p = acha(v.people, id);
    var f = abre(p.name, (p.group ? '<p class="s">Família: ' + esc(lista(v.people.filter(function (x) { return mesma(x.group, p.group); }).map(function (x) { return x.name; }))) + '</p>' : '') +
      '<label class="f">Chave Pix<input class="campo" id="px" maxlength="100" autocapitalize="off" value="' + esc(p.pix) + '"></label><div class="f">Marque o que vale<div class="chips"><button type="button" class="chip" id="pk" aria-pressed="' + p.kid + '">É criança</button><button type="button" class="chip" id="pb" aria-pressed="' + p.drinks + '">Bebe álcool</button></div></div>' + bot("Salvar pessoa", '<button type="button" class="b d" id="pdel">Remover do grupo</button>'),
      function () { var o = { pix: $("px").value.trim(), kid: $("pk").getAttribute("aria-pressed") === "true" }; o.drinks = !o.kid && $("pb").getAttribute("aria-pressed") === "true"; folha.close(); muda(function (v) { Object.assign(acha(v.people, id), o); }); });
    [$("pk"), $("pb")].forEach(function (b) { b.onclick = function () { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); }; });
    $("pdel").onclick = function () {
      if (v.people.length < 2) return erro(f, "O grupo precisa de pelo menos uma pessoa.");
      if (v.expenses.some(function (e) { return e.payer === id; }) || v.moves.some(function (m) { return m.from === id || m.to === id; })) return erro(f, "Esta pessoa já pagou ou recebeu algo. Troque quem pagou nesses lançamentos antes de remover.");
      if (v.expenses.some(function (e) { return e.items.some(function (i) { return i.who === id; }); })) return erro(f, "Há itens só desta pessoa. Mude esses itens antes de remover.");
      if (v.expenses.some(function (e) { return Array.isArray(e.parts) && e.parts.length === 1 && e.parts[0] === id; })) return erro(f, "Há um gasto só desta pessoa. Edite esse gasto antes de remover.");
      folha.close(); muda(function (v) { v.people = v.people.filter(function (x) { return x.id !== id; }); v.expenses.forEach(function (e) { if (Array.isArray(e.parts)) e.parts = e.parts.filter(function (x) { return x !== id; }); }); }, p.name + " saiu do grupo");
    };
  }
  function editaFamilia(g) {
    var v = V(), eu = v.people.filter(function (p) { return g && mesma(p.group, g); }), ch = eu.filter(function (p) { return p.pays; })[0] || eu.filter(function (p) { return !p.kid; })[0], sel = {}; eu.forEach(function (p) { sel[p.id] = 1; });
    var f = abre(g ? "Editar família" : "Nova família", '<label class="f">Quem paga pela família<select class="campo" id="fp"><option value="">Escolha</option>' + opts(v.people.filter(function (p) { return !p.kid; }).map(function (p) { return [p.id, p.name]; }), ch ? ch.id : "") + '</select></label><div class="f">Quem está na família<div class="chips" id="fm"></div></div>' + bot("Salvar família", g ? '<button type="button" class="b d" id="fdel">Desfazer família</button>' : ""), function () {
      var c = $("fp").value; if (!c) return erro(f, "Escolha quem paga pela família.", $("fp"));
      sel[c] = 1; if (Object.keys(sel).filter(function (k) { return sel[k]; }).length < 2) return erro(f, "Escolha pelo menos mais uma pessoa.");
      folha.close(); muda(function (v) {
        solta(v, g); var n = "Família " + nome(v, c), k = 2; while (v.people.some(function (p) { return !sel[p.id] && mesma(p.group, n); })) n = "Família " + nome(v, c) + " " + k++;
        v.people.forEach(function (p) { if (sel[p.id]) { p.group = n; p.pays = p.id === c; } }); arruma(v);
      }, "Família salva");
    });
    function chips() { $("fm").innerHTML = v.people.filter(function (p) { return p.id !== $("fp").value; }).map(function (p) { var o = p.group && !(g && mesma(p.group, g)) ? chefe(v, p) || p.group : ""; return '<button type="button" class="chip" aria-pressed="' + !!sel[p.id] + '" data-p="' + esc(p.id) + '">' + esc(p.name) + (o ? " (com " + esc(o) + ")" : "") + "</button>"; }).join(""); pega($("fm"), "[data-p]", function (b) { b.onclick = function () { sel[b.dataset.p] = !sel[b.dataset.p]; b.setAttribute("aria-pressed", sel[b.dataset.p]); }; }); }
    chips(); $("fp").onchange = chips;
    if (g) $("fdel").onclick = function () { folha.close(); muda(function (v) { solta(v, g); }, "Família desfeita"); };
  }
  function solta(v, g) { if (g) v.people.forEach(function (p) { if (mesma(p.group, g)) { p.group = ""; p.pays = false; } }); }
  /* Família que ficou com uma pessoa só, ou sem pagador. */
  function arruma(v) { familias(v).forEach(function (f) { if (f.length < 2) { f[0].group = ""; f[0].pays = false; } else if (!f[0].pays) { var a = f.filter(function (p) { return !p.kid; })[0]; if (a) a.pays = true; } }); }
  function listaFamilias() {
    var f = abre("Montar famílias por lista", '<p class="s" style="margin-top:10px">Uma família por linha. O primeiro nome é quem paga. Quem está sozinho vai numa linha só dele.</p><label class="f">Lista<textarea id="fl" rows="7" placeholder="Ana: Beto, Carla e Duda&#10;Edu: Fernanda&#10;Gil"></textarea></label><p class="s">Quem já está no grupo é achado pelo nome. Nome novo ocupa um "Adulto" que ainda não tem gastos.</p>' + bot("Montar famílias"), function () {
      var l = N.lerFamilias($("fl").value), n = l.reduce(function (a, x) { return a.concat(x); }, []); if (!n.length) return erro(f, "Escreva os nomes.", $("fl"));
      var rep = n.filter(function (x, i) { return n.slice(0, i).some(function (y) { return N.igual(x, y); }); }); if (rep.length) return erro(f, "O nome " + rep[0] + " aparece duas vezes.", $("fl"));
      var sobra = []; folha.close(); muda(function (v) { sobra = N.montaFamilias(v, l).map(function (p) { return p.id; }); arruma(v); }, "Famílias montadas");
      if (sobra.length) confirma("Tirar quem sobrou?", (sobra.length === 1 ? "Ficou 1 adulto sem nome" : "Ficaram " + sobra.length + " adultos sem nome") + " no grupo: " + lista(sobra.map(function (i) { return nome(V(), i); })) + ". Se eles não existem, tire, porque também entram na divisão.", "Tirar do grupo", function () { muda(function (v) { v.people = v.people.filter(function (p) { return sobra.indexOf(p.id) < 0; }); v.expenses.forEach(function (e) { if (Array.isArray(e.parts)) e.parts = e.parts.filter(function (x) { return sobra.indexOf(x) < 0; }); }); }, "Grupo atualizado"); });
    });
    $("fl").focus();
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
    if (window.claude && window.claude.use) return window.claude.use("downloads").then(function (d) { if (!d) throw 0; return d.save({ filename: nm, data: b }); }).catch(function (e) { if (!e || e.code !== "cancelled") avisa("O arquivo não foi salvo. Toque de novo e aceite o download."); });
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

  function pdf(so) {
    var v = V(), b, n; try { n = RELATORIO.nome(v, new Date(), so) + ".pdf"; b = RELATORIO(v, R, cat, so); } catch (e) { return avisa("Não consegui gerar o PDF. Feche e abra o app de novo."); }
    arquivo(n, b, "application/pdf");
  }

  /* ---------- Ações ---------- */
  /* Quando a lista sobe, o segundo toque de um toque duplo cairia na linha seguinte. */
  var ultimo = 0;
  function repetido() { var t = Date.now(), r = t - ultimo < 500; if (!r) ultimo = t; return r; }
  var ACT = {
    aba: function (id) { ui.aba = id; avisa(""); render(); scrollTo(0, 0); },
    fechaFolha: function () { folha.close(); },
    nota: function () { editaGasto("", true); }, dep: editaDeposito, ver: verGasto, perfil: perfil, familia: editaFamilia, listaFamilias: listaFamilias,
    gasto: function (id) { editaGasto(id); },
    orig: function (k) { var ja = ui.aba === "gastos"; ui.orig = ja && ui.orig === k ? "" : k; ui.gcat = ""; ui.aba = "gastos"; render(); if (!ja) scrollTo(0, 0); },
    pdf: function () { pdf(); }, pdfDivisao: function () { pdf("divisao"); },
    mandaPerfil: function (id) {
      var v = V(), x = N.extrato(v, id), s = x.s;
      envia("*" + s.name + ", viagem " + v.name + "*\n" + (s.net < 0 ? "Precisa pagar: " : s.net > 0 ? "Tem a receber: " : "Está em dia: ") + R(Math.abs(s.net)) + (x.membros.length > 1 ? "\n\nParte de cada um da família:" + x.membros.map(function (m) { return "\n- " + m.name + ": " + R(m.parte); }).join("") : "") + "\n\nParte dos gastos divididos: " + R(s.share) + "\nJá pagou do próprio bolso: " + R(s.paid) + (s.sent ? "\nJá pagou para outras pessoas: " + R(s.sent) : "") + (s.got ? "\nJá recebeu: " + R(s.got) : "") + (x.paga.length || x.recebe.length ? "\n" : "") +
        x.paga.map(function (t) { var p = pixDe(v, t.to.key); return "\n- Pagar " + R(t.amount) + " para " + t.to.name + (p ? " (Pix: " + p.pix + ")" : ""); }).join("") + x.recebe.map(function (t) { return "\n- Receber " + R(t.amount) + " de " + t.from.name; }).join(""));
    },
    gcat: function (id) { ui.gcat = id; render(); },
    pago: function (k) { if (repetido()) return; muda(function (v) { var t = N.acerto(v)[+k]; v.moves.push({ id: N.uid(), from: t.from.rep, to: t.to.rep, amount: t.amount, date: N.hoje(), kind: "acerto" }); }, "Pagamento registrado"); if (folha.open && folha.dataset.perfil) { var a = $("aviso").textContent; perfil(folha.dataset.perfil); if (a) folha.querySelector("form").insertAdjacentHTML("afterbegin", '<p class="feito" role="status">Pagamento registrado</p>'); } },
    mov: function (id) { var v = V(), m = acha(v.moves, id); confirma("Excluir este pagamento?", nome(v, m.from) + " para " + nome(v, m.to) + ", " + R(m.amount) + ". O acerto será recalculado.", "Excluir pagamento", function () { muda(function (v) { v.moves = v.moves.filter(function (x) { return x.id !== id; }); }, "Pagamento excluído"); }); },
    pix: function (id) { copia(acha(V().people, id).pix, "Chave Pix copiada"); },
    mandaAcerto: function () {
      var v = V(), ts = N.acerto(v);
      envia("*Divisão da viagem, " + v.name + "*\nGastos pessoais para dividir: " + R(gasto(v) - N.caixa(v).sai) + "\nSaldo do caixa: " + R(N.caixa(v).saldo) + "\n\n" + (ts.length ? "*Quem paga para quem*\n" + ts.map(function (t) { var p = v.people.filter(function (p) { return p.pix && N.unidade(v, p.id) === t.to.key; })[0]; return "- " + t.from.name + " paga " + R(t.amount) + " para " + t.to.name + (p ? " (Pix: " + p.pix + ")" : ""); }).join("\n") : "Todos estão quites.") + "\n\nQuanto deu por pessoa (só para saber):\n" + N.porPessoa(v).map(function (t) { return t.ps.map(function (p) { return "- " + p.name + ": " + R(p.val); }).join("\n"); }).join("\n"));
    },
    pessoa: editaPessoa,
    maisPessoa: function (k) { muda(function (v) { var b = k ? "Criança " : "Adulto ", n = 1; while (v.people.some(function (p) { return p.name === b + n; })) n++; v.people.push(N.pessoa(b + n, k)); }, k ? "Criança adicionada" : "Adulto adicionado"); },
    kid: function (k) { muda(function (v) { v.kidShare = +k; }); },
    novaViagem: function () {
      var f = abre("Nova viagem", '<label class="f">Nome<input class="campo" id="nn" maxlength="40"></label><div class="dois"><label class="f">Chegada<input class="campo" id="ni" type="date"></label><label class="f">Saída<input class="campo" id="nf" type="date"></label><label class="f">Adultos<input class="campo" id="na" inputmode="numeric" value="2"></label><label class="f">Crianças<input class="campo" id="nk" inputmode="numeric" value="0"></label></div>' + dinheiro("nc", "Dinheiro no caixa", null) + bot("Criar viagem"), function () {
        var a = Math.floor(+$("na").value), k = Math.floor(+$("nk").value), i = $("ni").value, s = $("nf").value;
        if (!$("nn").value.trim()) return erro(f, "Dê um nome para a viagem.", $("nn")); if (!i || !s) return erro(f, "Escolha as duas datas."); if (!datas(i, s)) return erro(f, "A saída precisa ser depois da chegada, em até 60 dias.");
        if (!(a >= 1 && a <= 60 && k >= 0 && k <= 60)) return erro(f, "Confira o número de pessoas.");
        var n = N.novaViagem({ name: $("nn").value.trim(), start: i, end: s, adults: a, kids: k, fund: N.centavos($("nc").value) || 0 }); folha.close(); ui.aba = "caixa"; muda(function () { S.trips.push(n); S.active = n.id; }, "Viagem criada"); scrollTo(0, 0);
      });
    },
    apagaViagem: function () { var v = V(); confirma("Excluir " + v.name + "?", "O caixa e os " + pl(v.expenses.length, "gasto", "gastos") + " desta viagem saem do aparelho.", "Excluir viagem", function () { muda(function () { S.trips = S.trips.filter(function (t) { return t !== v; }); S.active = S.trips[0].id; }, "Viagem excluída"); }); },
    baixa: function () { arquivo("viagem-backup-" + N.hoje() + ".json", JSON.stringify(S), "application/json"); },
    copia: function () { copia(JSON.stringify(S), "Backup copiado. Cole num lugar seguro."); },
    restaura: function () {
      var f = abre("Restaurar backup", '<div class="linha"><label class="b w">Escolher arquivo<input type="file" id="rf" accept=".json,application/json,text/plain"></label></div><label class="f">Ou cole o texto do backup<textarea id="rt" rows="5"></textarea></label>' + bot("Restaurar backup"), function () { importa($("rt").value, f); });
      $("rf").onchange = function () { var a = this.files[0]; if (!a) return; var r = new FileReader(); r.onload = function () { importa(r.result, f); }; r.onerror = function () { erro(f, "Não consegui abrir o arquivo."); }; r.readAsText(a); };
    },
    csv: function () {
      var v = V(), l = [["Data", "Descrição", "Tipo", "Quem pagou", "Dividido entre", "Do caixa", "Do bolso", "Valor", "Itens"]];
      v.expenses.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (e) { l.push([e.date, e.desc, cat(e.cat), nome(v, e.payer), N.quemDivide(v, e).map(function (p) { return p.name; }).join(", "), campoR(e.fund), campoR(e.amount - e.fund), campoR(e.amount), e.items.map(function (i) { return i.name + ": " + campoR(i.total) + (i.who ? " (só de " + nome(v, i.who) + ")" : ""); }).join(" | ")]); });
      arquivo("gastos-" + v.start + ".csv", "\ufeff" + l.map(function (r) { return r.map(function (c) { c = String(c); if (/^[=+\-@\t]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n"), "text/csv");
    },
    instala: function () { if (instalar) { instalar.prompt(); instalar = null; render(); } }
  };
  function datas(a, b) { var n = N.entre(a, b); return n >= 0 && n < 60; }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-act]"); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.id); });
  $("tela").addEventListener("input", function (e) {
    if (e.target.id === "iq") { ui.iq = e.target.value; $("res").innerHTML = itensHTML(V()); }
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
  folha.addEventListener("close", function () { if (!folha.open) folha.innerHTML = ""; });

  /* ---------- Sem internet ---------- */
  var offline = "Para usar sem internet, abra o app pelo endereço dele no navegador uma vez, com conexão.", instalar = null;
  function atualizaOff(t) { offline = t; if ($("off")) $("off").textContent = t; }
  function guardaLeitor() {
    return caches.open("guaratuba-ocr-7.0.0").then(function (c) {
      return NOTA.arquivos().reduce(function (p, a) { return p.then(function () { return c.match(a); }).then(function (t) { return t || c.add(a); }); }, Promise.resolve());
    });
  }
  if (window.claude) offline = "Esta versão abre dentro do Claude e precisa de internet.";
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !window.SEM_SW) {
    /* Versão nova chegou: recarrega sozinho, mas nunca no meio de um lançamento. */
    var tinha = !!navigator.serviceWorker.controller, recarregou = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!tinha) { tinha = true; return; } if (recarregou) return; recarregou = true;
      if (folha.open) folha.addEventListener("close", function () { setTimeout(function () { location.reload(); }, 50); }, { once: true }); else location.reload();
    });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) navigator.serviceWorker.getRegistration().then(function (r) { if (r) return r.update(); }).catch(function () {}); });
    atualizaOff("Guardando o app neste celular. Espere um instante com a internet ligada.");
    navigator.serviceWorker.register("sw.js").then(function (r) { return new Promise(function (sim, nao) { if (r.active) return sim(); var w = r.installing || r.waiting; w.addEventListener("statechange", function () { if (w.state === "activated") sim(); if (w.state === "redundant") nao(); }); }); }).then(function () {
      var fim = " No iPhone, toque em Compartilhar e em Adicionar à Tela de Início, e preencha os dados por esse ícone.";
      atualizaOff("O app já abre sem internet. Guardando o leitor de notas, cerca de 6 MB.");
      return guardaLeitor().then(function () { atualizaOff("Pronto: o app e o leitor de notas funcionam sem internet neste celular." + fim); }, function () { atualizaOff("O app já abre sem internet, mas o leitor de notas ainda não foi guardado. Abra de novo com internet." + fim); });
    }).catch(function () { atualizaOff("Não consegui guardar o app neste celular. Recarregue a página com internet."); });
  }
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); instalar = e; if (ui.aba === "grupo" && !folha.open) render(); });

  S = carrega(); grava(); render();
  if (danificado) abre("Não consegui ler os dados salvos", '<p style="margin-top:12px">O app abriu uma viagem nova. Copie o conteúdo antigo e guarde, para tentar recuperar os gastos.</p><div class="linha"><button type="button" class="b p w" id="dan">Copiar dados antigos</button></div>');
  if ($("dan")) $("dan").onclick = function () { folha.close(); copia(danificado, "Dados antigos copiados"); };
  if (falhou) avisa("Este navegador não guarda dados. Faça um backup em Grupo antes de sair.");
})();
