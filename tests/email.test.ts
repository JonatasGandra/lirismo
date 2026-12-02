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

  it("usa o domínio de produção da Vercel no link", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "lirismo.vercel.app");
    expect(siteUrl()).toBe("https://lirismo.vercel.app");
  });
});
