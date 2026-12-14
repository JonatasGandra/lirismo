// Envio das notificações do app (só no servidor), quando o autor publica um
// poema ou uma música com "Notificar no app" marcado.
//
// Configuração (Vercel → Settings → Environment Variables; nunca no código):
//   NEXT_PUBLIC_VAPID_PUBLIC_KEY  chave pública (vai para o app, que a usa ao se inscrever)
//   VAPID_PRIVATE_KEY             chave privada (assina cada envio)
//   VAPID_SUBJECT                 contato do remetente para os serviços de push
//                                 (https://… ou mailto:…; padrão: o endereço do site)
// Para gerar um par novo: npx web-push generate-vapid-keys
import webpush, { WebPushError } from "web-push";
import { siteUrl } from "@/lib/email/send";
import type { ServerSupabase } from "@/lib/supabase/server";
import { buildPushMessage, isAllowedPushEndpoint, type NewPostPush } from "./payload";

/** "3" = enviado para 3 aparelhos; as palavras explicam por que não saiu. */
export type PushOutcome = `${number}` | "sem-aparelhos" | "nao-configurado" | "falhou";

type Row = { endpoint: string; p256dh: string; auth: string };

/** Uma semana: se o aparelho estiver desligado, o aviso espera esse tempo. */
const TTL_SECONDS = 7 * 24 * 60 * 60;

function vapid() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return null;
  const subject = process.env.VAPID_SUBJECT?.trim() || siteUrl();
  // A Apple recusa remetente sem https ou mailto (ex.: http://localhost).
  if (!/^(https:\/\/|mailto:)/.test(subject)) return null;
  return { subject, publicKey, privateKey };
}

export function isPushConfigured(): boolean {
  return vapid() !== null;
}

/**
 * Avisa todos os aparelhos inscritos. Usa a sessão do autor (a RLS só deixa
 * o autor ler e apagar as inscrições) e apaga as que o serviço diz que não
 * existem mais (o app foi removido ou os avisos foram desligados no sistema).
 */
export async function sendNewPostPush(supabase: ServerSupabase, post: NewPostPush): Promise<PushOutcome> {
  const keys = vapid();
  if (!keys) return "nao-configurado";

  const { data, error } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth");
  if (error) {
    console.error("[push] não foi possível ler as inscrições:", error.message);
    return "falhou";
  }

  const rows = ((data ?? []) as Row[]).filter((row) => isAllowedPushEndpoint(row.endpoint));
  if (rows.length === 0) return "sem-aparelhos";

  const payload = JSON.stringify(buildPushMessage(post));
  const results = await Promise.allSettled(
    rows.map((row) =>
      webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, payload, {
        vapidDetails: keys,
        TTL: TTL_SECONDS,
        urgency: "normal",
        timeout: 10_000,
      }),
    ),
  );

  const expired: string[] = [];
  let delivered = 0;
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      delivered++;
      return;
    }
    const reason = result.reason;
    if (reason instanceof WebPushError && (reason.statusCode === 404 || reason.statusCode === 410)) {
      expired.push(rows[index].endpoint);
    } else {
      // Sem a inscrição no log (é um endereço pessoal): só o motivo.
      const status = reason instanceof WebPushError ? reason.statusCode : "sem resposta";
      console.error("[push] envio recusado:", status, reason instanceof Error ? reason.message : reason);
    }
  });

  if (expired.length > 0) {
    const { error: deleteError } = await supabase.from("push_subscriptions").delete().in("endpoint", expired);
    if (deleteError) console.error("[push] não foi possível apagar inscrições expiradas:", deleteError.message);
  }

  if (delivered > 0) return `${delivered}`;
  return expired.length === rows.length ? "sem-aparelhos" : "falhou";
}
