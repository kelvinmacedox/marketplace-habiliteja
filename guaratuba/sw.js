/* O leitor de notas (LEITOR) é guardado à parte pelo app.js, para não baixar de novo a cada versão.
   Mude VERSAO a cada publicação para os celulares baixarem os arquivos novos. */
const VERSAO = "guaratuba-4", LEITOR = "guaratuba-ocr-7.0.0";
const ARQUIVOS = ["./", "index.html", "app.css", "nucleo.js", "nota.js", "fonte/pdf.js", "relatorio.js", "app.js", "libs/jsqr.js", "libs/jspdf.js", "manifest.webmanifest", "fonte/gabarito.woff2", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(a => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("guaratuba-") && k !== VERSAO && k !== LEITOR).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSAO).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.open(LEITOR).then(c => c.match(e.request))).then(r => r || fetch(e.request).catch(() => e.request.mode === "navigate" ? caches.match("index.html") : Response.error())));
});
