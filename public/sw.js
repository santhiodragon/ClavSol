// Service worker do Tá Livre? — o mínimo para o app poder ser instalado
// e receber avisos no celular.
// Não guarda nenhuma tela com dados (agenda, perfil…): tudo vem sempre da
// internet. Só se a internet cair, mostra a página "sem conexão".
const VERSAO = "ta-livre-v4";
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
// O som da notificação é o do celular (o navegador não deixa trocar).
// O que é nosso: o RITMO da vibração (Android) e o som que toca dentro do
// app — quando o aviso chega com o app aberto, e quando a pessoa toca nele.

function categoriaDo(aviso) {
  if (aviso.urgente) return "urgente";
  const etiqueta = String(aviso.etiqueta || "");
  if (etiqueta.startsWith("deu_certo")) return "vespera"; // "Deu certo?" usa o ritmo do lembrete
  for (const c of ["vespera", "agenda", "chamada", "teste"]) if (etiqueta.startsWith(c)) return c;
  return "teste";
}

// Ritmos de vibração (ms: vibra, pausa, vibra...) — cada aviso tem o seu
const VIBRACOES = {
  vespera: [90, 70, 90, 70, 260], // tum-ta-tuum
  agenda: [80, 90, 80],
  chamada: [110, 60, 110, 60, 110, 140, 320],
  urgente: [200, 80, 200, 80, 200, 260, 200, 80, 200, 80, 500],
  teste: [90, 70, 90, 70, 260],
};

self.addEventListener("push", (evento) => {
  let aviso = {};
  try {
    aviso = evento.data ? evento.data.json() : {};
  } catch {
    aviso = { corpo: evento.data ? evento.data.text() : "" };
  }
  const urgente = Boolean(aviso.urgente);
  const categoria = categoriaDo(aviso);
  evento.waitUntil(
    Promise.all([
      self.registration.showNotification(aviso.titulo || "Tá Livre?", {
        body: aviso.corpo || "",
        icon: "/icone-192.png",
        badge: "/icone-aviso.png",
        tag: aviso.etiqueta || undefined,
        renotify: Boolean(aviso.etiqueta) && urgente,
        requireInteraction: urgente, // urgente fica na tela até a pessoa ver
        vibrate: VIBRACOES[categoria],
        data: {
          url: typeof aviso.url === "string" && aviso.url.startsWith("/") ? aviso.url : "/agenda",
          categoria,
        },
      }),
      // App aberto? Ele toca o "plim" do Tá Livre?
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((janelas) => janelas.forEach((j) => j.postMessage({ tipo: "aviso-chegou", categoria }))),
    ]),
  );
});

// Tocar no aviso: abre (ou traz para frente) o app na tela certa.
// O "?aviso=" faz o app pular a abertura e tocar o som de recompensa.
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const dados = evento.notification.data || {};
  const url = new URL(dados.url || "/agenda", self.location.origin);
  url.searchParams.set("aviso", dados.categoria || "teste");
  const destino = url.href;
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
