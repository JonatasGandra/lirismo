// Envio do aviso de post novo (só no servidor). O e-mail sai do Gmail do autor.
// Configuração nas variáveis de ambiente da Vercel — nunca no código, porque o
// repositório é público. Dois caminhos (o primeiro configurado é usado):
//
// 1. EmailJS (o Gmail conectado por "Entrar com Google", sem senha de app):
//      EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY
//    O modelo na EmailJS tem: Assunto {{subject}}, Para {{to_email}} e o
//    conteúdo {{{html}}} — o visual vem pronto de lib/email/new-post.ts.
// 2. Gmail direto (SMTP), se a conta permitir "senhas de app":
//      GMAIL_USER, GMAIL_APP_PASSWORD
//
// Nos dois: NOTIFY_EMAIL_TO = o e-mail da Milly.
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
type Message = { to: string; subject: string; html: string; text: string };

const env = (name: string) => process.env[name]?.trim() || "";

export async function sendNewPostEmail(post: Post): Promise<EmailOutcome> {
  const to = env("NOTIFY_EMAIL_TO");
  if (!to) return "nao-configurado";

  const base = siteUrl();
  const message: Message = { to, ...buildNewPostEmail({ ...post, url: `${base}${post.path}`, siteUrl: base }) };

  try {
    if (env("EMAILJS_SERVICE_ID") && env("EMAILJS_TEMPLATE_ID") && env("EMAILJS_PUBLIC_KEY")) {
      await sendWithEmailJs(message);
    } else if (env("GMAIL_USER") && env("GMAIL_APP_PASSWORD")) {
      await sendWithGmail(message);
    } else {
      return "nao-configurado";
    }
    return "enviado";
  } catch (error) {
    // Sem dados sensíveis no log: só o motivo que o serviço deu.
    console.error("[email] falha ao enviar o aviso:", error instanceof Error ? error.message : error);
    return "falhou";
  }
}

async function sendWithEmailJs({ to, subject, html, text }: Message): Promise<void> {
  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: env("EMAILJS_SERVICE_ID"),
      template_id: env("EMAILJS_TEMPLATE_ID"),
      user_id: env("EMAILJS_PUBLIC_KEY"),
      accessToken: env("EMAILJS_PRIVATE_KEY") || undefined,
      template_params: { to_email: to, subject, html, text },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    throw new Error(`EmailJS ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }
}

async function sendWithGmail({ to, subject, html, text }: Message): Promise<void> {
  const user = env("GMAIL_USER");
  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: env("GMAIL_APP_PASSWORD").replace(/\s+/g, "") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  await transport.sendMail({ from: { name: "Jônatas · Lirismo", address: user }, to, subject, html, text });
}
