import Link from "next/link";
import { AdminList, type AdminItem } from "@/components/admin/AdminList";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** O que aconteceu com o "Avisar a Milly por e-mail" do último post salvo. */
const EMAIL_NOTICE: Record<string, { tone: "ok" | "warn"; text: string }> = {
  enviado: { tone: "ok", text: "Publicado, e o e-mail para a Milly foi enviado." },
  "nao-configurado": {
    tone: "warn",
    text: "Publicado, mas o e-mail não saiu: o envio ainda não foi configurado (variáveis EMAILJS_* e NOTIFY_EMAIL_TO na Vercel).",
  },
  falhou: {
    tone: "warn",
    text: "Publicado, mas o serviço de e-mail recusou o envio. O motivo aparece nos logs da Vercel (procure por “[email]”).",
  },
};

/** O que aconteceu com o "Notificar no app" do último post salvo. */
function pushNotice(outcome: string | undefined): { tone: "ok" | "warn"; text: string } | undefined {
  if (!outcome) return undefined;
  const devices = Number(outcome);
  if (Number.isInteger(devices) && devices > 0) {
    return {
      tone: "ok",
      text: `Notificação enviada para ${devices === 1 ? "1 aparelho" : `${devices} aparelhos`} com o app.`,
    };
  }
  if (outcome === "sem-aparelhos") {
    return {
      tone: "warn",
      text: "Publicado, mas ninguém ativou os avisos no app ainda: a notificação não tinha para onde ir.",
    };
  }
  if (outcome === "nao-configurado") {
    return {
      tone: "warn",
      text: "Publicado, mas as notificações do app ainda não foram configuradas (variáveis VAPID_* na Vercel).",
    };
  }
  return {
    tone: "warn",
    text: "Publicado, mas o serviço de notificações recusou o envio. O motivo aparece nos logs da Vercel (procure por “[push]”).",
  };
}

export default async function PanelPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; push?: string }>;
}) {
  const { supabase } = await requireUser();
  const params = await searchParams;
  const notices = [EMAIL_NOTICE[params.email ?? ""], pushNotice(params.push)].filter(
    (notice): notice is { tone: "ok" | "warn"; text: string } => Boolean(notice),
  );

  // Com a sessão do autor, a RLS também devolve os rascunhos.
  const [poems, songs] = await Promise.all([
    supabase.from("poems").select("id, slug, title, published, created_at").order("created_at", { ascending: false }),
    supabase.from("songs").select("id, slug, title, published, created_at").order("created_at", { ascending: false }),
  ]);
  if (poems.error) throw new Error(`Não foi possível carregar os poemas: ${poems.error.message}`);
  if (songs.error) throw new Error(`Não foi possível carregar as músicas: ${songs.error.message}`);

  return (
    <div className="space-y-12">
      {notices.length > 0 ? (
        <div role="status" className="space-y-3">
          {notices.map((notice) => (
            <p key={notice.text} className={notice.tone === "ok" ? "panel-notice" : "panel-notice panel-notice--warn"}>
              {notice.text}
            </p>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Área do autor</p>
          <h1 className="mt-2 font-title text-title-xl font-medium leading-tight">O que vamos publicar hoje?</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/painel/poema/novo" className="btn">
            Novo poema
          </Link>
          <Link href="/painel/musica/novo" className="btn-ghost">
            Nova música
          </Link>
        </div>
      </div>

      <AdminList
        kind="poem"
        heading="Poemas"
        items={(poems.data ?? []) as AdminItem[]}
        emptyText="Nenhum poema ainda. O primeiro verso espera por você."
      />
      <AdminList
        kind="song"
        heading="Músicas"
        items={(songs.data ?? []) as AdminItem[]}
        emptyText="Nenhuma música ainda."
      />
    </div>
  );
}
