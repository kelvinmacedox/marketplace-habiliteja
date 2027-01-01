/* O leitor de notas (LEITOR) é guardado à parte pelo app.js, para não baixar de novo a cada versão.
   Mude VERSAO a cada publicação para os celulares baixarem os arquivos novos. */
const VERSAO = "guaratuba-10", LEITOR = "guaratuba-ocr-7.0.0";
const ARQUIVOS = ["./", "index.html", "app.css", "nucleo.js", "nota.js", "fonte/pdf.js", "relatorio.js", "app.js", "libs/zxing.js", "libs/zxing_reader.wasm", "libs/jspdf.js", "manifest.webmanifest", "fonte/gabarito.woff2", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting())));
/* As versões 1 a 4 não recarregavam sozinhas: quem vem delas é recarregado daqui. Da 5 em diante o app.js cuida disso. */
self.addEventListener("activate", e => e.waitUntil((async () => {
  const velhos = (await caches.keys()).filter(k => k.startsWith("guaratuba-") && k !== VERSAO && k !== LEITOR);
  await Promise.all(velhos.map(k => caches.delete(k)));
  await self.clients.claim();
  if (velhos.some(k => /^guaratuba-[1-4]$/.test(k))) for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSAO).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.open(LEITOR).then(c => c.match(e.request))).then(r => r || fetch(e.request).catch(() => e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
