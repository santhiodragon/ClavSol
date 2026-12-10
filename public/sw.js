// Service worker do Tá Livre? — o mínimo para o app poder ser instalado.
// Não guarda nenhuma tela com dados (agenda, perfil…): tudo vem sempre da
// internet. Só se a internet cair, mostra a página "sem conexão".
const VERSAO = "ta-livre-v1";
const OFFLINE = "/offline.html";

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(VERSAO).then((c) => c.addAll([OFFLINE, "/icone-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  // Apaga versões antigas do cache
  evento.waitUntil(
    caches.keys().then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (evento) => {
  // Só cuida da abertura de páginas; o resto passa direto
  if (evento.request.mode !== "navigate") return;
  evento.respondWith(fetch(evento.request).catch(() => caches.match(OFFLINE)));
});
