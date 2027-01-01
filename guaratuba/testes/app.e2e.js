/* node testes/app.e2e.js [pasta-das-fotos]  (precisa do Playwright) */
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), ok = require("assert/strict");
const RAIZ = path.join(__dirname, ".."), FOTOS = process.argv[2], TMP = fs.mkdtempSync(path.join(os.tmpdir(), "nota-"));
const TIPO = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".gz": "application/gzip", ".wasm": "application/wasm" };
const CUPOM = `SUPERMERCADO BOA PRAIA LTDA
CNPJ: 12.345.678/0001-90
Codigo Descricao Qtde UN Vl Unit Vl Total
7891000100103 ARROZ BRANCO 5KG
              2 UN X 27,90          55,80
7894900011517 REFRIGERANTE COLA 2L
              6 UN X 10,49          62,94
0000000021154 PICANHA BOVINA KG
              2,350 KG X 69,90     164,27
7896045104482 CERVEJA LATA 350ML
              48 UN X 3,49         167,52
QTD. TOTAL DE ITENS                     4
VALOR TOTAL R$                     450,53
VALOR A PAGAR R$                   450,53
FORMA DE PAGAMENTO
Cartao de Credito                  450,53`;
(async () => {
  const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split("?")[0]).replace(/^\/app/, ""); if (f.endsWith("/")) f += "index.html"; fs.readFile(path.join(RAIZ, f), (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TIPO[path.extname(f)] || "text/plain" }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/app/`;
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["Pixel 7"], locale: "pt-BR", timezoneId: "America/Sao_Paulo", acceptDownloads: true });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write", "camera"]);
  // cupom de mentira, inclinado, com sombra e papel cinza
  const n = await ctx.newPage(); await n.setViewportSize({ width: 620, height: 760 });
  await n.setContent(`<body style="margin:0;background:#6b5a4a"><div style="margin:40px 45px;padding:18px;background:linear-gradient(100deg,#f3f1ea,#a9a59b);transform:rotate(1.2deg);font:17px/1.5 'Liberation Mono',monospace;color:#3a3a3a;white-space:pre">${CUPOM}</div>`);
  const nota = path.join(TMP, "nota.png"); await n.screenshot({ path: nota }); await n.close();

  let p = await ctx.newPage(); const erros = []; const ouve = p => { p.on("pageerror", e => erros.push(e.message)); p.on("console", m => m.type() === "error" && erros.push(m.text())); }; ouve(p);
  const act = (a, id) => p.locator(`[data-act="${a}"]` + (id == null ? "" : `[data-id="${id}"]`)).first().click();
  const foto = async n => { if (FOTOS) { await p.waitForTimeout(300); await p.screenshot({ path: `${FOTOS}/${n}.png` }); } };
  const S = () => p.evaluate(() => { const s = JSON.parse(localStorage["viagemGuaratuba.v2"]); return s.trips.find(t => t.id === s.active); });
  const aba = async a => { await act("aba", a); ok.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "rolagem lateral em " + a); };
  const salva = () => p.click("dialog button.p:not([type])");
  // quem já tinha a versão com lista entra com nomes mantidos e R$ 1.592
  await p.goto(url); await p.evaluate(() => { const s = JSON.parse(localStorage["viagemGuaratuba.v2"]); s.v = 2; const t = s.trips[0]; delete t.deposits; t.items = []; t.menu = {}; t.people[0].name = "Ana"; localStorage["viagemGuaratuba.v2"] = JSON.stringify(s); });
  await p.reload(); ok.match(await p.textContent("#hero .total"), /1\.592,00/); ok.equal((await S()).people[0].name, "Ana");
  await aba("grupo"); await p.waitForFunction(() => /^Pronto/.test(document.getElementById("off").textContent), null, { timeout: 60000 }); await p.fill("#nome1", "Beto"); await aba("caixa"); await p.waitForTimeout(1700); await foto("1-caixa");

  // daqui em diante sem servidor: foto lida no aparelho
  await p.close(); srv.closeAllConnections(); await new Promise(r => srv.close(r)); p = await ctx.newPage(); ouve(p); await p.goto(url);
  await act("nota"); await p.setInputFiles("#nf1", nota); await p.waitForFunction(() => /lidos|Não achei/.test(document.getElementById("nst").textContent), null, { timeout: 90000 }); await foto("2-nota");
  console.log(await p.textContent("#nst"), await p.evaluate(() => [...document.querySelectorAll("#gi input")].map(i => i.value)));
  ok.equal(await p.inputValue("#ga"), "450,53"); ok.equal(await p.locator(".ni").count(), 4); ok.match(await p.textContent("#gs"), /Bate/); ok.match(await p.inputValue("#in2"), /PICANHA/);
  await salva(); ok.match(await p.textContent(".erro"), /quem pagou/); await p.selectOption("#gp", { label: "Ana" }); ok.match(await p.textContent("#gx"), /1\.141,47/); ok.ok(await p.locator("#gdv").isHidden()); await foto("3-form"); await salva();
  let v = await S(); ok.deepEqual([v.expenses[0].amount, v.expenses[0].fund, v.expenses[0].items.length], [45053, 45053, 4]);

  // o caixa zera e o resto fica com quem pagou
  await act("gasto", ""); await p.fill("#ga", "1.500,00"); await p.fill("#gd", "Mercado <b>2</b>"); await p.selectOption("#gp", { label: "Beto" }); await p.getByRole("radio", { name: "Gasto pessoal" }).click(); ok.match(await p.textContent("#gx"), /O caixa não muda/); await p.getByRole("radio", { name: "Dinheiro do caixa" }).click(); ok.match(await p.textContent("#gx"), /358,53 viram gasto pessoal de Beto/); await foto("4-zera"); await salva();
  v = await S(); ok.equal(v.expenses[1].fund, 114147); ok.match(await p.textContent(".total"), /^R\$\s0,00/);
  ok.match(await p.textContent("main .fundo"), /1\.592,00/); ok.match(await p.textContent("main .pessoal"), /358,53/); await foto("5-caixa-zerado");
  await act("gasto", ""); await p.fill("#ga", "90"); await p.fill("#gd", "Balsa"); await p.getByRole("radio", { name: "Transporte" }).click(); await p.selectOption("#gp", { label: "Ana" }); await salva(); ok.equal((await S()).expenses[2].fund, 0);
  // editar devolve ao caixa o que o gasto usava; desfazer volta
  await aba("gastos"); await foto("6-gastos"); await act("orig", "ps"); ok.equal(await p.locator("#res .it").count(), 2); await foto("6b-pessoais"); await act("orig", "ps"); ok.equal(await p.locator("#res .it").count(), 3); await p.locator("[data-act=ver]", { hasText: "4 itens" }).click(); ok.equal(await p.locator("dialog .itens li").count(), 4); await foto("6c-detalhe"); await act("fechaFolha"); await p.locator("[data-act=ver]", { hasText: "Mercado <b>2</b>" }).click(); await p.click("dialog [data-act=gasto]"); await p.fill("#ga", "1000"); await salva(); ok.equal((await S()).expenses[1].fund, 100000); await p.getByRole("button", { name: "Desfazer" }).click(); ok.equal((await S()).expenses[1].amount, 150000);
  await aba("itens"); await p.fill("#iq", "picanha"); ok.equal(await p.locator("#res li:visible").count(), 1); await p.fill("#iq", ""); ok.equal(await p.locator("#res li:visible").count(), 0); await p.click("summary"); ok.equal(await p.locator("#res li:visible").count(), 4); await foto("7-itens");
  // texto da nota oficial
  await act("nota"); await p.click("#ncola"); await p.fill("#ntx", "PAO DE ALHO (Código: 1 )\nQtde.:2 UN: UN Vl. Unit.: 16 Vl. Total\n32,00\nValor a pagar R$:\n32,00"); await p.click("#nok"); ok.equal(await p.inputValue("#ga"), "32,00"); await p.click(".x");

  // item só de uma pessoa, item tirado e famílias
  await act("gasto", ""); await p.click("#ncola"); await p.fill("#ntx", "Frango 1 Un 50,00 50,00\nGelo 1 Un 13,99 13,99 @beto\nVela 1 Un 6,01 6,01\nVALOR TOTAL R$ 70,00"); await p.click("#nok"); ok.match(await p.textContent("#gx"), /13,99 ficam só na conta/);
  await p.click("[data-x='2']"); ok.equal(await p.inputValue("#ga"), "63,99"); await p.click(".tirado button"); ok.equal(await p.inputValue("#ga"), "70,00"); await p.click("[data-x='2']"); await foto("7b-dono"); await p.selectOption("#gp", { label: "Ana" }); await salva();
  v = await S(); let ult = v.expenses.at(-1); ok.equal(ult.amount, 6399); ok.equal(ult.items[1].who, v.people[1].id); await aba("gastos"); ok.match(await p.textContent("#res"), /Só de Beto R\$\s13,99/); await p.locator("[data-act=ver]", { hasText: "63,99" }).click(); await foto("7c-ver"); await act("fechaFolha");
  await aba("grupo"); await act("listaFamilias"); await p.fill("#fl", "Beto: Lia, Guto e Téo\nEdu: Fê\nAna"); await salva(); await foto("7d-sobra"); ok.match(await p.textContent("dialog"), /Tirar quem sobrou/); await act("fechaFolha"); await foto("7e-grupo");
  await p.locator("[data-act=familia]", { hasText: "Edu" }).click(); await p.click("#fdel"); ok.equal((await S()).people.filter(x => x.group).length, 4); await p.getByRole("button", { name: "Desfazer", exact: true }).click(); ok.equal((await S()).people.filter(x => x.group).length, 6);
  await aba("acerto"); await p.locator(".perfis [data-act=perfil]", { hasText: "Beto" }).click(); await foto("7f-familia"); ok.match(await p.textContent("dialog"), /Lia.*Soma da família/s); await act("fechaFolha"); await foto("7g-divisao");
  // mesmo valor duas vezes é apontado
  await act("aba", "caixa"); await act("gasto", ""); await p.fill("#ga", "63,99"); ok.match(await p.textContent("#grp"), /Já existe um gasto de R\$\s63,99: Mercado/); await p.fill("#ga", "63,98"); ok.equal(await p.textContent("#grp"), ""); await p.fill("#ga", "63,99"); await p.fill("#gd", "Repetido"); await salva(); await aba("gastos"); await foto("7l-rep"); ok.equal(await p.locator(".rep button").count(), 2);
  await p.locator(".rep button", { hasText: "Repetido" }).click(); await p.click("dialog [data-act=gasto]"); await p.click("#gdel"); if (await p.locator("dialog[open] button.p").count()) await p.click("dialog button.p"); ok.equal(await p.locator(".rep").count(), 0);
  // família que não foi ao jantar fica fora da divisão
  await act("aba", "caixa"); await act("gasto", ""); await p.fill("#ga", "90,00"); await p.fill("#gd", "Jantar"); await p.selectOption("#gp", { label: "Ana" }); await p.click("#gc [data-k=alim]");
  await p.locator("#gm button", { hasText: "Família Beto" }).click(); ok.match(await p.textContent("#gpr"), /Dividido por 9 pessoas, R\$\s10,00 por pessoa.*Fora: Beto/); await p.locator("#gdv").scrollIntoViewIfNeeded(); await foto("7h-presenca"); await salva();
  v = await S(); let jan = v.expenses.at(-1); ok.equal(jan.parts.length, 9); ok.ok(!jan.parts.some(i => v.people.find(x => x.id === i).group === "Família Beto"));
  await aba("gastos"); ok.match(await p.textContent("#res"), /Dividem: Ana, .*Fora: Beto/); await foto("7j-lista"); await act("ver", jan.id); await foto("7k-ver"); ok.match(await p.textContent("dialog"), /Deu por pessoaR\$\s10,00.*Edu2 pessoas na divisãoR\$\s20,00.*BetoNão entrou/s); await p.click("dialog [data-act=gasto]"); ok.equal(await p.getAttribute("#gm button >> text=Família Beto", "aria-pressed"), "false");
  await p.click("#gq3 [data-o=det]"); await p.locator("#gq2 button", { hasText: "Lia" }).click(); ok.match(await p.textContent("#gm"), /Família Beto \(1 de 4\)/); await foto("7i-pessoas"); await p.locator("#gm button", { hasText: "Família Beto" }).click(); await salva(); ok.equal((await S()).expenses.at(-1).parts, null);
  await p.evaluate(() => { const k = "viagemGuaratuba.v2", s = JSON.parse(localStorage[k]), t = s.trips[0]; t.expenses.pop(); t.expenses.pop(); t.people.forEach((x, i) => { x.group = ""; x.pays = false; if (i > 1 && i < 13) x.name = "Adulto " + (i + 1); }); localStorage[k] = JSON.stringify(s); }); await p.reload();

  // relatório
  await aba("caixa"); await p.evaluate(() => Object.defineProperty(navigator, "canShare", { value: undefined })); const [d] = await Promise.all([p.waitForEvent("download"), act("pdf")]); ok.match(d.suggestedFilename(), /^Relatório de gastos viagem Guaratuba \d\d-\d\d-\d{4} \d\dh\d\d\.pdf$/); const pdf = path.join(FOTOS || TMP, "relatorio.pdf"); await d.saveAs(pdf); ok.equal(fs.readFileSync(pdf).subarray(0, 5).toString(), "%PDF-");

  // acerto só do que passou do caixa: 358,53 + 90
  await aba("acerto"); ok.equal(await p.locator(".paga").count(), 12); ok.match(await p.locator(".paga").first().textContent(), /paga.*(Beto|Ana)recebe/); ok.match(await p.textContent("#tela"), /Quem paga para quem.*Quanto deu por pessoa/s); await foto("8-divisao"); { const [d2] = await Promise.all([p.waitForEvent("download"), act("pdfDivisao")]); ok.match(d2.suggestedFilename(), /^Divisão/); await d2.saveAs(path.join(FOTOS || TMP, "divisao.pdf")); }
  await p.locator(".perfis [data-act=perfil]", { hasText: "Beto" }).click(); ok.match(await p.textContent(".resultado"), /Tem a receber.*324,02/); await foto("8b-recebe"); await p.locator("dialog [data-act=pago]").first().click(); ok.equal((await S()).moves.length, 1); ok.ok(await p.locator(".feito").count()); await act("fechaFolha"); await p.waitForTimeout(520);
  await p.locator(".perfis [data-act=perfil]", { hasText: "Adulto 9" }).click(); ok.match(await p.textContent(".resultado"), /Precisa pagar.*34,5/); await foto("8c-paga"); await act("fechaFolha");
  await p.locator("main [data-act=pago]").first().dblclick(); ok.equal((await S()).moves.length, 2);
  for (let i = 0; i < 30 && await p.locator("[data-act=pago]").count(); i++) { await p.waitForTimeout(520); await act("pago"); } ok.match(await p.textContent("main h2"), /quites/);
  ok.equal(await p.evaluate(() => { const i = [...document.querySelectorAll("[id]")].map(e => e.id); return i.length - new Set(i).size; }), 0);
  // backup e app antigo
  await aba("grupo"); const antes = await S(); await act("copia"); ok.deepEqual(JSON.parse(await p.evaluate(() => navigator.clipboard.readText())).trips[0], antes);
  await act("restaura"); await p.fill("#rt", "xx"); await salva(); ok.match(await p.textContent(".erro"), /não foi reconhecido/);
  await p.fill("#rt", JSON.stringify({ v: 1, active: "jp", trips: [{ id: "jp", name: "João Pessoa", currency: "BRL", deposits: [{ id: "d", amount: 5000, date: "2026-10-01" }], expenses: [{ id: "e", amount: 1000, desc: "Coco", cat: "alim", date: "2026-10-02" }] }] })); await salva();
  ok.equal((await S()).name, "João Pessoa"); await p.selectOption("#troca", { label: "Guaratuba" }); ok.deepEqual(await S(), antes);
  if (FOTOS) { await p.setViewportSize({ width: 360, height: 640 }); await p.emulateMedia({ colorScheme: "dark" }); await aba("caixa"); await p.waitForTimeout(1700); await foto("9-noite"); }
  ok.deepEqual(erros, []); console.log("app ok, com foto lida sem servidor"); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
