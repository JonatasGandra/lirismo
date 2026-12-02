import Link from "next/link";
import { AdminList, type AdminItem } from "@/components/admin/AdminList";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** O que aconteceu com o "Avisar a Milly por e-mail" do último post salvo. */
const EMAIL_NOTICE: Record<string, { tone: "ok" | "warn"; text: string }> = {
  enviado: { tone: "ok", text: "Publicado, e o e-mail para a Milly foi enviado." },
  "nao-configurado": {
    tone: "warn",
    text: "Publicado, mas o e-mail não saiu: o envio ainda não foi configurado (GMAIL_USER, GMAIL_APP_PASSWORD e NOTIFY_EMAIL_TO na Vercel).",
  },
  falhou: {
    tone: "warn",
    text: "Publicado, mas o Gmail recusou o envio do e-mail. Confira a senha de app em GMAIL_APP_PASSWORD na Vercel.",
  },
};

export default async function PanelPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { supabase } = await requireUser();
  const notice = EMAIL_NOTICE[(await searchParams).email ?? ""];

  // Com a sessão do autor, a RLS também devolve os rascunhos.
  const [poems, songs] = await Promise.all([
    supabase.from("poems").select("id, slug, title, published, created_at").order("created_at", { ascending: false }),
    supabase.from("songs").select("id, slug, title, published, created_at").order("created_at", { ascending: false }),
  ]);
  if (poems.error) throw new Error(`Não foi possível carregar os poemas: ${poems.error.message}`);
  if (songs.error) throw new Error(`Não foi possível carregar as músicas: ${songs.error.message}`);

  return (
    <div className="space-y-12">
      {notice ? (
        <p role="status" className={notice.tone === "ok" ? "panel-notice" : "panel-notice panel-notice--warn"}>
          {notice.text}
        </p>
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
