/*
 * Service worker do Lirismo (app instalado).
 *
 * - Avisos: recebe o push de poema/música nova, mostra a notificação com o
 *   lírio e, ao tocar, abre o post (dentro do app, se ele já estiver aberto).
 * - Sem internet: as páginas já abertas (e os poemas, guardados em segundo
 *   plano) continuam legíveis; o resto cai numa página "sem conexão".
 * - Rapidez: arquivos do build, quadros do lírio e ícones vêm do cache.
 *
 * Páginas sempre tentam a rede primeiro: com internet, o conteúdo é o mais novo.
 * Para invalidar tudo, troque VERSION.
 */
const VERSION = "lirismo-v1";
const STATIC = `${VERSION}-estatico`;
const PAGES = `${VERSION}-paginas`;
const IMAGES = `${VERSION}-imagens`;
const OFFLINE_URL = "/offline";
const PRIVATE = ["/painel", "/entrar", "/api"];
const NETWORK_TIMEOUT_MS = 4000;
const SAVE_EVERY_MS = 6 * 60 * 60 * 1000;
const SAVED_AT_KEY = "/__lirismo/poemas-guardados-em";

const FRAMES = Array.from({ length: 72 }, (_, index) => `/lirio/s/${String(index).padStart(2, "0")}.webp`);
const ICONS = ["/icons/icon-192.png", "/icons/badge-96.png"];

// ── Instalação e limpeza ──────────────────────────────────────────────────

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC);
      await cache.addAll([OFFLINE_URL, ...ICONS]);
      // Os quadros da abertura do app (versão leve): se algum falhar, segue.
      await cache.addAll(FRAMES).catch(() => undefined);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(`${VERSION}-`)).map((key) => caches.delete(key)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

// ── Rede e cache ─────────────────────────────────────────────────────────

/** Uma página por caminho (sem ?query nem #âncora). */
const pageKey = (url) => `${url.origin}${url.pathname}`;

/** Apaga os mais antigos (ordem de entrada) entre os que passam no filtro. */
async function trim(cacheName, max, only = () => true) {
  const cache = await caches.open(cacheName);
  const keys = (await cache.keys()).filter((request) => only(new URL(request.url)));
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((key) => cache.delete(key)));
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function cacheablePage(response) {
  return response && response.ok && response.type === "basic" && !response.redirected;
}

async function handleNavigation(event, url) {
  const isPrivate = PRIVATE.some((path) => url.pathname.startsWith(path));
  const network = (async () => {
    const response = (await event.preloadResponse) || (await fetch(event.request));
    if (!isPrivate && cacheablePage(response)) {
      const copy = response.clone();
      event.waitUntil(caches.open(PAGES).then((cache) => cache.put(pageKey(url), copy)));
    }
    return response;
  })();
  event.waitUntil(network.catch(() => undefined));

  try {
    return await withTimeout(network, NETWORK_TIMEOUT_MS);
  } catch {
    const cached = isPrivate ? undefined : await caches.match(pageKey(url), { cacheName: PAGES });
    if (cached) return cached;
    try {
      return await network; // rede lenta, mas viva: espera
    } catch {
      return (await caches.match(OFFLINE_URL)) || Response.error();
    }
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    caches.open(cacheName).then((cache) => cache.put(request, copy));
  }
  return response;
}

async function staleWhileRevalidate(event, cacheName, max) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(event.request);
  const network = fetch(event.request)
    .then(async (response) => {
      if (response.ok) {
        await cache.put(event.request, response.clone());
        await trim(cacheName, max);
      }
      return response;
    })
    .catch(() => undefined);
  event.waitUntil(network);
  return cached || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // áudio e capas do Supabase: direto

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(event, url));
    return;
  }
  // Navegação interna do Next (RSC): sempre pela rede. Sem internet, o Next
  // cai numa navegação normal, que o handleNavigation acima atende.
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/lirio/") ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(cacheFirst(request, STATIC));
    return;
  }
  if (url.pathname.startsWith("/_next/image")) {
    event.respondWith(staleWhileRevalidate(event, IMAGES, 80));
  }
});

// ── Poemas para ler sem internet ─────────────────────────────────────────

async function savePoems() {
  const pages = await caches.open(PAGES);
  const last = await pages.match(SAVED_AT_KEY);
  if (last && Date.now() - Number(await last.text()) < SAVE_EVERY_MS) return;
  await pages.put(SAVED_AT_KEY, new Response(String(Date.now())));
  // Cada deploy traz arquivos novos do build: guarda só os mais recentes
  // (os quadros do lírio e os ícones ficam sempre).
  await trim(STATIC, 400, (url) => url.pathname.startsWith("/_next/static/"));

  const list = await fetch("/poemas", { credentials: "same-origin" });
  if (!cacheablePage(list)) return;
  const html = await list.clone().text();
  await pages.put(`${self.location.origin}/poemas`, list);

  const paths = new Set(["/", "/musicas"]);
  for (const match of html.matchAll(/href="(\/poemas\/[^"#?]+)"/g)) paths.add(match[1]);

  for (const path of [...paths].slice(0, 120)) {
    const key = `${self.location.origin}${path}`;
    if (path !== "/" && path !== "/musicas" && (await pages.match(key))) continue;
    try {
      const response = await fetch(path, { credentials: "same-origin" });
      if (cacheablePage(response)) await pages.put(key, response);
    } catch {
      return; // caiu a internet: continua na próxima abertura
    }
  }
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "guardar-poemas") {
    event.waitUntil(savePoems().catch(() => undefined));
  }
});

// ── Avisos (push) ────────────────────────────────────────────────────────

async function updateBadge() {
  if (!("setAppBadge" in self.navigator)) return;
  const open = await self.registration.getNotifications();
  if (open.length > 0) await self.navigator.setAppBadge(open.length).catch(() => undefined);
  else await self.navigator.clearAppBadge().catch(() => undefined);
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const url = typeof data.url === "string" && /^\/(?!\/)/.test(data.url) ? data.url : "/";
  const tag = typeof data.tag === "string" && data.tag ? data.tag : "lirismo";

  event.waitUntil(
    (async () => {
      // O iPhone exige que todo push mostre um aviso: sempre mostra.
      await self.registration.showNotification(data.title || "Lirismo", {
        body: data.body || "Um verso novo chegou.",
        icon: "/icons/icon-192.png",
        badge: "/icons/badge-96.png",
        tag,
        renotify: true,
        lang: "pt-BR",
        timestamp: Date.now(),
        data: { url },
      });
      await updateBadge();
      // Já deixa o post novo guardado: abre na hora, mesmo sem internet.
      const path = url.split("#")[0];
      try {
        const response = await fetch(path, { credentials: "same-origin" });
        if (cacheablePage(response)) {
          await (await caches.open(PAGES)).put(`${self.location.origin}${path}`, response);
        }
      } catch {}
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const app = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (app) {
        await app.focus();
        // O app aberto navega por dentro (a música que estiver tocando continua).
        app.postMessage({ type: "abrir", url });
      } else {
        await self.clients.openWindow(url);
      }
      await updateBadge();
    })(),
  );
});

self.addEventListener("notificationclose", (event) => {
  event.waitUntil(updateBadge());
});

// O navegador trocou a inscrição (raro): avisa o servidor da nova.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const old = event.oldSubscription;
      const key = old && old.options && old.options.applicationServerKey;
      const fresh =
        event.newSubscription ||
        (key ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }) : null);
      if (!fresh) return;
      const json = { "Content-Type": "application/json" };
      await fetch("/api/push", { method: "POST", headers: json, body: JSON.stringify(fresh.toJSON()) });
      if (old && old.endpoint !== fresh.endpoint) {
        await fetch("/api/push", { method: "DELETE", headers: json, body: JSON.stringify({ endpoint: old.endpoint }) });
      }
    })(),
  );
});
