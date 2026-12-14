import { parseSubscription } from "@/lib/push/payload";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/** Uma inscrição tem menos de 1 KB; corta pedidos maiores antes de ler. */
const MAX_BODY_BYTES = 4096;

async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Só aceita chamadas do próprio site (o app), não de outras páginas. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

/**
 * Ativar os avisos: o app manda a inscrição do aparelho (PushSubscription).
 * A tabela não aceita escrita direta de visitantes: tudo passa pela função
 * push_subscribe (supabase/migrations/0002_push.sql).
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ ok: false }, { status: 403 });
  if (!isSupabaseConfigured) return Response.json({ ok: false, error: "indisponível" }, { status: 503 });

  const subscription = parseSubscription(await readJson(request));
  if (!subscription) return Response.json({ ok: false, error: "inscrição inválida" }, { status: 400 });

  const { error } = await createPublicClient().rpc("push_subscribe", {
    p_endpoint: subscription.endpoint,
    p_p256dh: subscription.keys.p256dh,
    p_auth: subscription.keys.auth,
    p_user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
  });
  if (error) {
    console.error("[push] não foi possível salvar a inscrição:", error.message);
    return Response.json({ ok: false, error: "falhou" }, { status: 500 });
  }
  return Response.json({ ok: true });
}

/** Desativar os avisos deste aparelho. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({ ok: false }, { status: 403 });
  if (!isSupabaseConfigured) return Response.json({ ok: false, error: "indisponível" }, { status: 503 });

  const body = (await readJson(request)) as { endpoint?: unknown } | null;
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (!endpoint || endpoint.length > 1024) return Response.json({ ok: false }, { status: 400 });

  const { error } = await createPublicClient().rpc("push_unsubscribe", { p_endpoint: endpoint });
  if (error) {
    console.error("[push] não foi possível remover a inscrição:", error.message);
    return Response.json({ ok: false, error: "falhou" }, { status: 500 });
  }
  return Response.json({ ok: true });
}
