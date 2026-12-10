// Service worker do Tá Livre? — o mínimo para o app poder ser instalado
// e receber avisos no celular.
// Não guarda nenhuma tela com dados (agenda, perfil…): tudo vem sempre da
// internet. Só se a internet cair, mostra a página "sem conexão".
const VERSAO = "ta-livre-v2";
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

// ---------------------------------------------------------------------
// Avisos no celular: chega do servidor e vira notificação
// ---------------------------------------------------------------------
self.addEventListener("push", (evento) => {
  let aviso = {};
  try {
    aviso = evento.data ? evento.data.json() : {};
  } catch {
    aviso = { corpo: evento.data ? evento.data.text() : "" };
  }
  const urgente = Boolean(aviso.urgente);
  evento.waitUntil(
    self.registration.showNotification(aviso.titulo || "Tá Livre?", {
      body: aviso.corpo || "",
      icon: "/icone-192.png",
      badge: "/icone-aviso.png",
      tag: aviso.etiqueta || undefined,
      renotify: Boolean(aviso.etiqueta) && urgente,
      requireInteraction: urgente, // urgente fica na tela até a pessoa ver
      vibrate: urgente ? [250, 100, 250, 100, 500] : [150],
      data: { url: typeof aviso.url === "string" && aviso.url.startsWith("/") ? aviso.url : "/agenda" },
    }),
  );
});

// Tocar no aviso: abre (ou traz para frente) o app na tela certa
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const destino = new URL(evento.notification.data?.url || "/agenda", self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if (new URL(janela.url).origin === self.location.origin && "focus" in janela) {
          // Se não der para trocar a tela da janela aberta, abre uma nova
          return janela
            .navigate(destino)
            .then((j) => (j ? j.focus() : self.clients.openWindow(destino)))
            .catch(() => self.clients.openWindow(destino));
        }
      }
      return self.clients.openWindow(destino);
    }),
  );
});
