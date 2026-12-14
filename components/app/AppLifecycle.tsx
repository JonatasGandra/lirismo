"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isAppMode } from "./app-mode";

/** Voltou ao app depois de tanto tempo: busca o que há de novo. */
const STALE_AFTER_MS = 15 * 60 * 1000;

/**
 * Bastidores do app: registra o service worker (public/sw.js: avisos e leitura
 * sem internet) e, no app instalado, limpa o número no ícone, atualiza o
 * conteúdo ao voltar de um tempo fora e pede para guardar os poemas offline.
 */
export function AppLifecycle() {
  const router = useRouter();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // Em desenvolvimento, sem cache: tira um service worker de um build antigo.
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => registrations.forEach((registration) => void registration.unregister()));
      return;
    }
    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((error: unknown) => console.error("[sw] não foi possível registrar:", error));
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  // Tocou num aviso com o app já aberto: o service worker pede para abrir o post.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: unknown; url?: unknown } | null;
      if (data?.type === "abrir" && typeof data.url === "string" && /^\/(?!\/)/.test(data.url)) {
        router.push(data.url);
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [router]);

  useEffect(() => {
    if (!isAppMode()) return;

    const clearBadge = () => {
      if ("clearAppBadge" in navigator) navigator.clearAppBadge().catch(() => undefined);
    };
    clearBadge();

    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt = Date.now();
        return;
      }
      clearBadge();
      if (hiddenAt && Date.now() - hiddenAt > STALE_AFTER_MS) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);

    // O service worker baixa em segundo plano os poemas que ainda não guardou.
    void navigator.serviceWorker?.ready.then((registration) =>
      registration.active?.postMessage({ type: "guardar-poemas" }),
    );

    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [router]);

  return null;
}
