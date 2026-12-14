import { describe, expect, it } from "vitest";
import { buildPushMessage, isAllowedPushEndpoint, parseSubscription } from "@/lib/push/payload";

// Chaves com o formato de uma inscrição real (valores sintéticos).
const P256DH = `B${"x".repeat(86)}`;
const AUTH = "a".repeat(22);

describe("isAllowedPushEndpoint", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc123",
    "https://web.push.apple.com/QGd8xYz",
    "https://updates.push.services.mozilla.com/wpush/v2/gAAAA",
    "https://wns2-bl2p.notify.windows.com/w/?token=BQYAAA",
  ])("aceita o serviço de push %s", (endpoint) => {
    expect(isAllowedPushEndpoint(endpoint)).toBe(true);
  });

  it.each([
    "http://fcm.googleapis.com/fcm/send/abc", // sem https
    "https://evil.example.com/fcm/send/abc",
    "https://googleapis.com.evil.com/x",
    "https://fcm.googleapis.com:8443/fcm/send/abc", // porta fora do padrão
    "https://localhost/push",
    "not a url",
    `https://fcm.googleapis.com/${"a".repeat(1100)}`,
  ])("recusa %s", (endpoint) => {
    expect(isAllowedPushEndpoint(endpoint)).toBe(false);
  });
});

describe("parseSubscription", () => {
  it("aceita o JSON de PushSubscription.toJSON()", () => {
    const value = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", expirationTime: null, keys: { p256dh: P256DH, auth: AUTH } };
    expect(parseSubscription(value)).toEqual({
      endpoint: value.endpoint,
      keys: { p256dh: P256DH, auth: AUTH },
    });
  });

  it("recusa chaves faltando ou malformadas", () => {
    const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
    expect(parseSubscription({ endpoint })).toBeNull();
    expect(parseSubscription({ endpoint, keys: { p256dh: "curta", auth: AUTH } })).toBeNull();
    expect(parseSubscription({ endpoint, keys: { p256dh: P256DH, auth: "com espaço!!" } })).toBeNull();
    expect(parseSubscription(null)).toBeNull();
    expect(parseSubscription("texto")).toBeNull();
  });

  it("recusa endereço de fora dos serviços de push", () => {
    expect(parseSubscription({ endpoint: "https://example.com/x", keys: { p256dh: P256DH, auth: AUTH } })).toBeNull();
  });
});

describe("buildPushMessage", () => {
  it("poema: título entre aspas e o primeiro verso, abre o poema", () => {
    const message = buildPushMessage({ kind: "poem", title: "Lua de março", slug: "lua-de-marco", firstVerse: "Teu nome é lírio" });
    expect(message).toEqual({
      title: "Um poema novo para você",
      body: "“Lua de março” — Teu nome é lírio",
      url: "/poemas/lua-de-marco",
      tag: "poema-lua-de-marco",
    });
  });

  it("música: abre a música na página de músicas", () => {
    const message = buildPushMessage({ kind: "song", title: "Canção do lírio", slug: "cancao-do-lirio" });
    expect(message.title).toBe("Uma canção nova para você");
    expect(message.body).toBe("“Canção do lírio”. Toque para ouvir.");
    expect(message.url).toBe("/musicas#cancao-do-lirio");
    expect(message.tag).toBe("musica-cancao-do-lirio");
  });

  it("encurta textos longos com reticências", () => {
    const message = buildPushMessage({
      kind: "poem",
      title: "Um título bem comprido ".repeat(5),
      slug: "x",
      firstVerse: "um verso que não acaba nunca ".repeat(10),
    });
    expect(message.body.length).toBeLessThanOrEqual(140);
    expect(message.body).toContain("…");
  });

  it("poema sem verso mostra só o título", () => {
    expect(buildPushMessage({ kind: "poem", title: "Só título", slug: "so" }).body).toBe("“Só título”");
  });
});
