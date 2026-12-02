import { afterEach, describe, expect, it, vi } from "vitest";
import { buildNewPostEmail, escapeHtml } from "@/lib/email/new-post";
import { sendNewPostEmail, siteUrl } from "@/lib/email/send";

const base = { url: "https://exemplo.test/poemas/flor", siteUrl: "https://exemplo.test/" };

describe("e-mail de post novo", () => {
  it("monta assunto, link e versos do poema", () => {
    const { subject, html, text } = buildNewPostEmail({
      ...base,
      kind: "poem",
      title: "Flor",
      excerpt: "Primeiro verso\n  segundo, recuado\n\nnova estrofe",
    });
    expect(subject).toBe("Um novo poema para você: “Flor”");
    expect(html).toContain('href="https://exemplo.test/poemas/flor"');
    expect(html).toContain("https://exemplo.test/lirio/og-lily.jpg");
    expect(html).toContain("Primeiro verso<br>  segundo, recuado<br>&nbsp;<br>nova estrofe");
    expect(html).toContain("Ler o poema");
    expect(text).toContain("Ler o poema: https://exemplo.test/poemas/flor");
  });

  it("escapa o título para não quebrar o HTML", () => {
    const { html } = buildNewPostEmail({ ...base, kind: "song", title: '<b>"Lua" & mar</b>' });
    expect(html).toContain("&lt;b&gt;&quot;Lua&quot; &amp; mar&lt;/b&gt;");
    expect(html).not.toContain('<b>"Lua"');
    expect(html).toContain("Ouvir a música");
    expect(escapeHtml("a'b")).toBe("a&#39;b");
  });

  it("música sem trecho não mostra o bloco de versos", () => {
    const { html } = buildNewPostEmail({ ...base, kind: "song", title: "Canção" });
    expect(html).not.toContain("· · ·");
  });
});

describe("envio", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("sem configuração não tenta enviar (e não quebra a publicação)", async () => {
    vi.stubEnv("GMAIL_USER", "");
    vi.stubEnv("GMAIL_APP_PASSWORD", "");
    vi.stubEnv("NOTIFY_EMAIL_TO", "");
    await expect(sendNewPostEmail({ kind: "poem", title: "X", path: "/poemas/x" })).resolves.toBe("nao-configurado");
  });

  it("envia pela EmailJS com destinatário, assunto e HTML", async () => {
    vi.stubEnv("NOTIFY_EMAIL_TO", "milly@exemplo.test");
    vi.stubEnv("EMAILJS_SERVICE_ID", "service_x");
    vi.stubEnv("EMAILJS_TEMPLATE_ID", "template_y");
    vi.stubEnv("EMAILJS_PUBLIC_KEY", "pub");
    vi.stubEnv("EMAILJS_PRIVATE_KEY", "priv");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "lirismo.vercel.app");
    const fetchMock = vi.fn().mockResolvedValue(new Response("OK", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendNewPostEmail({ kind: "poem", title: "Flor", path: "/poemas/flor" })).resolves.toBe("enviado");
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.emailjs.com/api/v1.0/email/send");
    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({ service_id: "service_x", template_id: "template_y", user_id: "pub", accessToken: "priv" });
    expect(body.template_params.to_email).toBe("milly@exemplo.test");
    expect(body.template_params.subject).toBe("Um novo poema para você: “Flor”");
    expect(body.template_params.html).toContain("https://lirismo.vercel.app/poemas/flor");

    fetchMock.mockResolvedValueOnce(new Response("The Private Key is invalid", { status: 403 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(sendNewPostEmail({ kind: "poem", title: "Flor", path: "/poemas/flor" })).resolves.toBe("falhou");
    vi.unstubAllGlobals();
  });

  it("usa o domínio de produção da Vercel no link", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "lirismo.vercel.app");
    expect(siteUrl()).toBe("https://lirismo.vercel.app");
  });
});
