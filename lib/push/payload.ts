// Partes puras das notificações do app (Web Push): validar a inscrição que o
// aparelho manda e montar o texto do aviso. Sem dependências de servidor ou de
// navegador, para servir aos dois lados e aos testes.

export type PushSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

/**
 * Serviços de push conhecidos (Chrome/Android, Safari/iPhone, Firefox, Edge).
 * O servidor faz POST no endereço da inscrição: aceitar qualquer URL abriria
 * caminho para usar o site como "mensageiro" para outros endereços. A mesma
 * regra está na tabela (supabase/migrations/0002_push.sql).
 */
const PUSH_HOST = /^([a-z0-9-]+\.)*(googleapis\.com|mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const P256DH = /^[A-Za-z0-9_-]{80,100}={0,2}$/;
const AUTH = /^[A-Za-z0-9_-]{16,32}={0,2}$/;

export function isAllowedPushEndpoint(endpoint: string): boolean {
  if (typeof endpoint !== "string" || endpoint.length > 1024) return false;
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.port && PUSH_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

/** Confere o JSON de `PushSubscription.toJSON()`; devolve null se não servir. */
export function parseSubscription(value: unknown): PushSubscriptionInput | null {
  if (!value || typeof value !== "object") return null;
  const { endpoint, keys } = value as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof endpoint !== "string" || !isAllowedPushEndpoint(endpoint)) return null;
  const p256dh = keys?.p256dh;
  const auth = keys?.auth;
  if (typeof p256dh !== "string" || !P256DH.test(p256dh)) return null;
  if (typeof auth !== "string" || !AUTH.test(auth)) return null;
  return { endpoint, keys: { p256dh, auth } };
}

/** O que o service worker (public/sw.js) recebe e mostra. */
export type PushMessage = {
  title: string;
  body: string;
  /** Caminho aberto ao tocar no aviso. */
  url: string;
  /** Avisos com a mesma etiqueta se substituem (editar e reenviar não empilha). */
  tag: string;
};

export type NewPostPush =
  | { kind: "poem"; title: string; slug: string; firstVerse?: string }
  | { kind: "song"; title: string; slug: string };

const MAX_BODY = 140;

function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

export function buildPushMessage(post: NewPostPush): PushMessage {
  const title = clip(post.title, 80);
  if (post.kind === "poem") {
    const room = MAX_BODY - title.length - 5;
    const verse = post.firstVerse && room > 12 ? clip(post.firstVerse, room) : "";
    return {
      title: "Um poema novo para você",
      body: verse ? `“${title}” — ${verse}` : `“${title}”`,
      url: `/poemas/${post.slug}`,
      tag: `poema-${post.slug}`,
    };
  }
  return {
    title: "Uma canção nova para você",
    body: `“${title}”. Toque para ouvir.`,
    url: `/musicas#${post.slug}`,
    tag: `musica-${post.slug}`,
  };
}
