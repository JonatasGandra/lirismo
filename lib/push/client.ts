// Notificações do app, do lado do aparelho: pedir permissão, inscrever-se no
// serviço de push e avisar o servidor (app/api/push). Só roda no navegador.

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const SYNC_KEY = "lirismo:avisos-sincronizados";
const SYNC_EVERY_MS = 24 * 60 * 60 * 1000;

export type PushStatus =
  /** ainda verificando */
  | "loading"
  /** este navegador não recebe push (ou o site não tem as chaves) */
  | "unsupported"
  /** a pessoa bloqueou os avisos nas configurações do sistema */
  | "denied"
  | "off"
  | "on";

export function pushSupported(): boolean {
  return (
    VAPID_PUBLIC_KEY !== "" &&
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

function sameKey(subscription: PushSubscription): boolean {
  const current = subscription.options?.applicationServerKey;
  if (!current) return true; // navegador não informa: assume a mesma
  const a = new Uint8Array(current);
  const b = keyBytes(VAPID_PUBLIC_KEY);
  return a.length === b.length && a.every((byte, index) => byte === b[index]);
}

/** O service worker registrado (null em desenvolvimento, onde ele não é registrado). */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  const existing = await navigator.serviceWorker.getRegistration();
  if (!existing) return null;
  return navigator.serviceWorker.ready;
}

async function save(subscription: PushSubscription): Promise<boolean> {
  try {
    const response = await fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subscription.toJSON()),
      keepalive: true,
    });
    if (response.ok) {
      try {
        localStorage.setItem(SYNC_KEY, String(Date.now()));
      } catch {}
    }
    return response.ok;
  } catch {
    return false;
  }
}

export async function readPushStatus(): Promise<PushStatus> {
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const reg = await registration();
  if (!reg) return "unsupported";
  const subscription = await reg.pushManager.getSubscription();
  return subscription && Notification.permission === "granted" ? "on" : "off";
}

/**
 * Liga os avisos. Precisa ser chamado direto no toque (o iPhone só mostra o
 * pedido de permissão em resposta a um gesto), por isso a permissão é pedida
 * antes de qualquer outra espera.
 */
export async function enablePush(): Promise<PushStatus> {
  if (!pushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "denied";
  if (permission !== "granted") return "off";

  const reg = await registration();
  if (!reg) return "unsupported";
  try {
    let subscription = await reg.pushManager.getSubscription();
    if (subscription && !sameKey(subscription)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    subscription ??= await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(VAPID_PUBLIC_KEY),
    });
    if (await save(subscription)) return "on";
    await subscription.unsubscribe().catch(() => false);
    return "off";
  } catch (error) {
    console.error("[push] não foi possível ativar:", error);
    return "off";
  }
}

export async function disablePush(): Promise<PushStatus> {
  const reg = pushSupported() ? await registration() : null;
  const subscription = await reg?.pushManager.getSubscription();
  if (subscription) {
    await fetch("/api/push", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    }).catch(() => undefined);
    await subscription.unsubscribe().catch(() => false);
  }
  return readPushStatus();
}

/**
 * Com a permissão já dada, mantém a inscrição viva: recria se o sistema a
 * apagou e lembra o servidor dela uma vez por dia (sem pedir nada à pessoa).
 */
export async function syncPush(): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const reg = await registration();
  if (!reg) return;
  let subscription = await reg.pushManager.getSubscription();
  if (subscription && !sameKey(subscription)) {
    await subscription.unsubscribe().catch(() => false);
    subscription = null;
  }
  let last = 0;
  try {
    last = Number(localStorage.getItem(SYNC_KEY)) || 0;
  } catch {}
  if (subscription && Date.now() - last < SYNC_EVERY_MS) return;
  try {
    subscription ??= await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(VAPID_PUBLIC_KEY),
    });
    await save(subscription);
  } catch {
    // sem rede ou serviço de push fora do ar: tenta na próxima abertura
  }
}
