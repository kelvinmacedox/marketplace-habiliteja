/* node testes/app.e2e.js [pasta-das-fotos]  (precisa do Playwright) */
const { chromium, devices } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), ok = require("assert/strict");
const RAIZ = path.join(__dirname, ".."), FOTOS = process.argv[2];
const TIPO = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
(async () => {
  const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split("?")[0]).replace(/^\/app/, ""); if (f.endsWith("/")) f += "index.html"; fs.readFile(path.join(RAIZ, f), (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": TIPO[path.extname(f)] || "text/plain" }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/app/`;
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["Pixel 7"], locale: "pt-BR", timezoneId: "America/Sao_Paulo" });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const p = await ctx.newPage(), erros = []; p.on("pageerror", e => erros.push(e.message)); p.on("console", m => m.type() === "error" && erros.push(m.text()));
  const act = (a, id) => p.locator(`[data-act="${a}"]` + (id == null ? "" : `[data-id="${id}"]`)).first().click();
  const foto = async n => { if (FOTOS) { await p.waitForTimeout(300); await p.screenshot({ path: `${FOTOS}/${n}.png` }); } };
  const S = () => p.evaluate(() => { const s = JSON.parse(localStorage["viagemGuaratuba.v2"]); return s.trips.find(t => t.id === s.active); });
  const aba = async a => { await act("aba", a); ok.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "rolagem lateral em " + a); };
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1800); await foto("1-lista");

  // nomes, família e quem não bebe
  await aba("grupo"); await p.fill("#nome0", "Ana"); await p.click("#nome1"); await p.fill("#nome1", "Beto"); await act("pessoa");
  await p.fill("#pg", "Casa 1"); await p.fill("#px", "ana@pix"); await p.getByRole("button", { name: "Bebe álcool" }).click(); await p.getByRole("button", { name: "Salvar pessoa" }).click();
  let v = await S(); ok.deepEqual([v.people[0].name, v.people[1].name, v.people[0].group, v.people[0].drinks], ["Ana", "Beto", "Casa 1", false]); await foto("2-grupo");

  // marcar, fechar compra separando a bebida
  await aba("lista"); for (const n of ["Arroz", "Cerveja lata 350 ml"]) await p.getByRole("checkbox", { name: "Peguei " + n, exact: true }).click(); await foto("3-carrinho");
  await act("fecha"); await p.click("dialog button.p"); ok.match(await p.textContent(".erro"), /total/); await p.fill("#ga", "1.000,00"); await p.fill("#gl", "840"); await p.selectOption("#gp", { label: "Beto" }); await foto("4-fechar"); await p.click("dialog button.p");
  v = await S(); ok.deepEqual(v.expenses.map(e => [e.amount, e.parts]), [[16000, null], [84000, "beb"]]); ok.equal(v.items.filter(i => i.billed).length, 2); ok.equal(await p.locator(".carro").count(), 0);
  await p.getByRole("button", { name: "Desfazer" }).click(); ok.equal((await S()).expenses.length, 0); ok.equal(await p.locator(".carro").count(), 1);
  await act("fecha"); await p.fill("#ga", "1000"); await p.fill("#gl", "840"); await p.click("dialog button.p"); ok.equal((await S()).expenses.length, 2);

  // item volta para a lista; busca sem acento
  await act("dobra", "pagos"); await p.locator(".it", { hasText: "Arroz" }).locator(".ed").click(); await p.getByRole("button", { name: "Voltar para a lista" }).click(); ok.equal((await S()).items.filter(i => i.billed).length, 1);
  await p.fill("#q", "agua de coco"); ok.equal(await p.locator("#res .it").count(), 1); await p.fill("#q", "");
  // gasto avulso para pessoas escolhidas, caixinha, edição e exclusão
  await aba("gastos"); await act("gasto", ""); await p.fill("#ga", "90"); await p.fill("#gd", '<b>Balsa</b> "ida"'); await p.selectOption("#gp", { label: "Ana" }); await p.getByRole("radio", { name: "Transporte" }).click(); await p.getByRole("radio", { name: "Escolher pessoas" }).click();
  for (let i = 3; i <= 13; i++) await p.locator("#gq2").getByRole("button", { name: "Adulto " + i, exact: true }).click(); await p.click("dialog button.p"); ok.equal((await S()).expenses[2].parts.length, 4);
  ok.equal(await p.locator("main b b").count(), 0);
  // o aviso com Desfazer não pode cobrir o botão de lançar
  const cx = async s => p.locator(s).boundingBox(), A = await cx("#aviso"), B = await cx(".mais"); ok.ok(A.y + A.height < B.y, "aviso cobre Novo gasto");
  await act("contribui"); await p.fill("#ca", "50"); await p.click("#ct"); await p.click("dialog button.p"); ok.equal((await S()).moves.length, 13); await foto("5-gastos");
  await aba("cardapio"); await foto("6-cardapio");

  // acerto até quitar
  await aba("acerto"); await foto("7-acerto"); const m0 = (await S()).moves.length; await p.locator("[data-act=pago]").first().dblclick(); ok.equal((await S()).moves.length, m0 + 1);
  for (let i = 0; i < 30 && await p.locator("[data-act=pago]").count(); i++) { await p.waitForTimeout(520); await act("pago"); } ok.match(await p.textContent("main h2"), /quites/);

  // backup por texto, restauração do app antigo e de texto inválido
  await aba("grupo"); const antes = await S(); await act("copia"); const txt = await p.evaluate(() => navigator.clipboard.readText()); ok.deepEqual(JSON.parse(txt).trips[0], antes);
  await act("restaura"); await p.fill("#rt", "xx"); await p.click("dialog button.p"); ok.match(await p.textContent(".erro"), /não foi reconhecido/);
  await p.fill("#rt", JSON.stringify({ v: 1, active: "jp", trips: [{ id: "jp", name: "João Pessoa", currency: "BRL", deposits: [{ id: "d", amount: 5000, date: "2026-10-01" }], expenses: [{ id: "e", amount: 1000, desc: "Coco", cat: "alim", date: "2026-10-02" }] }] })); await p.click("dialog button.p");
  ok.equal((await S()).name, "João Pessoa"); await p.selectOption("#troca", { label: "Guaratuba" }); ok.deepEqual(await S(), antes);

  // servidor desligado de verdade: reabre do zero e mantém os dados
  await p.close(); srv.closeAllConnections(); await new Promise(r => srv.close(r));
  const o = await ctx.newPage(); o.on("pageerror", e => erros.push(e.message)); await o.goto(url); ok.match(await o.textContent("h1"), /Guaratuba/); ok.ok(await o.evaluate(() => document.fonts.ready.then(() => document.fonts.check("17px Gabarito"))));
  ok.equal(await o.evaluate(() => JSON.parse(localStorage["viagemGuaratuba.v2"]).trips.length), 2);
  if (FOTOS) for (const [w, h, n] of [[360, 640, "8-pequeno-noite"], [1000, 800, "9-largo"]]) { await o.setViewportSize({ width: w, height: h }); await o.emulateMedia({ colorScheme: w < 500 ? "dark" : "light" }); await o.waitForTimeout(1700); await o.screenshot({ path: `${FOTOS}/${n}.png` }); }
  ok.deepEqual(erros, []); console.log("app ok, inclusive sem servidor"); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
