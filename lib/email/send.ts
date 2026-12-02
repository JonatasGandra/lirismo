// Envio do aviso de post novo pelo Gmail do autor (só no servidor).
// Configuração nas variáveis de ambiente da Vercel — nunca no código, porque o
// repositório é público:
//   GMAIL_USER          o Gmail que envia (ex.: jonatassgandra@gmail.com)
//   GMAIL_APP_PASSWORD  a "senha de app" do Google para esse Gmail (16 letras)
//   NOTIFY_EMAIL_TO     o e-mail da Milly
import nodemailer from "nodemailer";
import { buildNewPostEmail, type NewPostEmail } from "@/lib/email/new-post";

export type EmailOutcome = "enviado" | "nao-configurado" | "falhou";

/** Endereço público do site (o domínio de produção na Vercel). */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const url = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}

type Post = Omit<NewPostEmail, "url" | "siteUrl"> & { path: string };

export async function sendNewPostEmail(post: Post): Promise<EmailOutcome> {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  const to = process.env.NOTIFY_EMAIL_TO?.trim();
  if (!user || !pass || !to) return "nao-configurado";

  const base = siteUrl();
  const { subject, html, text } = buildNewPostEmail({ ...post, url: `${base}${post.path}`, siteUrl: base });

  try {
    const transport = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    await transport.sendMail({ from: { name: "Jônatas · Lirismo", address: user }, to, subject, html, text });
    return "enviado";
  } catch (error) {
    // Sem dados sensíveis no log: só o motivo que o Gmail deu.
    console.error("[email] falha ao enviar o aviso:", error instanceof Error ? error.message : error);
    return "falhou";
  }
}
