import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { themeTokens } from "@/lib/theme-tokens";

// O manifesto do app (PWA): nome, ícone do lírio, cores e como abre.
// O Next serve em /manifest.webmanifest e põe o <link> sozinho.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: site.name,
    short_name: site.shortName,
    description: site.description,
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    // A tela de abertura do Android é a noite da capa, com o lírio no meio:
    // emenda sem corte na abertura animada do app.
    background_color: themeTokens.night,
    theme_color: themeTokens.bg,
    categories: ["books", "music", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/badge-96.png", sizes: "96x96", type: "image/png", purpose: "monochrome" },
    ],
    shortcuts: [
      {
        name: "Poemas",
        url: "/poemas",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Músicas",
        url: "/musicas",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
