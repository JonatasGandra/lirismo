// O e-mail que avisa a Milly de um post novo: mesmo clima do site (o lírio sobre
// a noite, papel branco-lilás, serifa fina, Garamond nos versos e a assinatura
// em cursiva). Feito com tabelas e estilos inline, que é o que os clientes de
// e-mail (Gmail, Outlook, iPhone) entendem. Fontes da web só aparecem no
// iPhone/Apple Mail; nos outros, Georgia faz as vezes da serifa.

export type NewPostEmail = {
  kind: "poem" | "song";
  title: string;
  /** Endereço absoluto do post (ex.: https://lirismo.vercel.app/poemas/soneto). */
  url: string;
  /** Endereço absoluto do site, para a imagem do lírio e o rodapé. */
  siteUrl: string;
  /** Primeiros versos do poema (opcional). */
  excerpt?: string;
};

const C = {
  paper: "#f8f4fb",
  card: "#fffdfb",
  night: "#0b080e",
  text: "#2e2533",
  muted: "#6e6375",
  accent: "#9a7bbf",
  accentSoft: "#e3d4f1",
  line: "#e8deeb",
};

const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
const DISPLAY = "Italiana, 'Cormorant Garamond', Georgia, serif";
const POEM = "'EB Garamond', Garamond, Georgia, serif";
const SCRIPT = "'Great Vibes', 'Snell Roundhand', Georgia, serif";
const UI = "Jost, 'Helvetica Neue', Arial, sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildNewPostEmail({ kind, title, url, siteUrl, excerpt }: NewPostEmail) {
  const isPoem = kind === "poem";
  const kicker = isPoem ? "Um novo poema para você" : "Uma nova canção para você";
  const action = isPoem ? "Ler o poema" : "Ouvir a música";
  const subject = isPoem ? `Um novo poema para você: “${title}”` : `Uma nova canção para você: “${title}”`;
  const site = siteUrl.replace(/\/$/, "");

  const verses = (excerpt ?? "")
    .split("\n")
    .map((line) => line.trimEnd())
    .slice(0, 8);
  const excerptHtml = verses.some(Boolean)
    ? `<tr><td align="center" style="padding:30px 36px 6px;">
        <div style="font-family:${POEM};font-size:18px;line-height:1.75;color:${C.text};font-style:italic;text-align:left;display:inline-block;">
          ${verses.map((v) => (v ? escapeHtml(v) : "&nbsp;")).join("<br>")}
        </div>
        <div style="font-family:${POEM};font-size:18px;color:${C.accent};letter-spacing:8px;padding-top:14px;">· · ·</div>
      </td></tr>`
    : "";

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Italiana&family=Cormorant+Garamond:wght@500&family=EB+Garamond:ital@0;1&family=Great+Vibes&family=Jost:wght@500&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(kicker)}: “${escapeHtml(title)}”.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.paper};">
<tr><td align="center" style="padding:32px 14px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${C.card};border:1px solid ${C.line};border-radius:22px;overflow:hidden;">
    <tr><td style="background:${C.night};padding:0;line-height:0;">
      <a href="${escapeHtml(url)}" style="text-decoration:none;">
        <img src="${site}/lirio/og-lily.jpg" width="560" alt="Um lírio se abrindo na noite" style="display:block;width:100%;max-width:560px;height:auto;border:0;">
      </a>
    </td></tr>
    <tr><td align="center" style="padding:34px 30px 0;">
      <div style="font-family:${UI};font-size:11px;letter-spacing:4px;text-transform:uppercase;color:${C.muted};">${escapeHtml(kicker)}</div>
      <div style="font-family:${DISPLAY};font-size:40px;line-height:1.12;color:${C.text};padding-top:14px;">${escapeHtml(title)}</div>
      <div style="padding-top:18px;font-size:0;line-height:0;">
        <span style="display:inline-block;width:56px;height:1px;background:${C.accentSoft};vertical-align:middle;"></span>
        <span style="display:inline-block;width:7px;height:7px;border:1px solid ${C.accent};transform:rotate(45deg);margin:0 12px;vertical-align:middle;"></span>
        <span style="display:inline-block;width:56px;height:1px;background:${C.accentSoft};vertical-align:middle;"></span>
      </div>
    </td></tr>
    ${excerptHtml}
    <tr><td align="center" style="padding:30px 30px 40px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td align="center" style="border-radius:999px;background:${C.accent};">
          <a href="${escapeHtml(url)}" style="display:inline-block;padding:15px 34px;font-family:${UI};font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#ffffff;text-decoration:none;border-radius:999px;">${action}</a>
        </td>
      </tr></table>
    </td></tr>
  </table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td align="center" style="padding:30px 20px 8px;">
      <div style="font-family:${SCRIPT};font-size:34px;line-height:1.2;color:${C.accent};">amo você, Milly</div>
      <div style="font-family:${SERIF};font-size:15px;font-style:italic;color:${C.muted};padding-top:6px;">com amor, Jônatas</div>
      <div style="padding-top:18px;"><a href="${site}" style="font-family:${DISPLAY};font-size:15px;letter-spacing:6px;text-transform:uppercase;color:${C.accent};text-decoration:none;">Lirismo</a></div>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    `${kicker}: “${title}”`,
    "",
    ...(verses.some(Boolean) ? [...verses, "· · ·", ""] : []),
    `${action}: ${url}`,
    "",
    "amo você, Milly",
    "com amor, Jônatas",
  ].join("\n");

  return { subject, html, text };
}
