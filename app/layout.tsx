import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { APP_MODE_SCRIPT } from "@/components/app/app-mode";
import { AppLifecycle } from "@/components/app/AppLifecycle";
import { ScrollIndicator } from "@/components/site/ScrollIndicator";
import { site } from "@/lib/site";
import { themeTokens } from "@/lib/theme-tokens";
import { fontVariables } from "./fonts";
import "./theme.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  // Site pessoal: fora dos buscadores por padrão.
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: {
    type: "website",
    locale: site.ogLocale,
    siteName: site.name,
    title: site.name,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
  // App na tela inicial do iPhone: abre sem a barra do Safari, com o nome
  // "Lirismo" sob o ícone do lírio (app/apple-icon.png) e a barra de status
  // clara, como o papel do site.
  appleWebApp: { capable: true, title: site.shortName, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: themeTokens.bg,
  colorScheme: "light",
  // Ocupa a tela toda (inclusive atrás da barra de gestos); o CSS respeita as
  // áreas seguras com env(safe-area-inset-*).
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Antes da 1ª pintura: aberto como app? (marca o <html>; ver app-mode.ts) */}
        <script dangerouslySetInnerHTML={{ __html: APP_MODE_SCRIPT }} />
        {/* Sem JavaScript, nada fica escondido esperando a animação de entrada. */}
        <noscript>
          <style>
            {".reveal{opacity:1!important;transform:none!important;filter:none!important}" +
              ".bloom{height:100svh!important}.bloom-dedication{display:none}"}
          </style>
        </noscript>
      </head>
      <body>
        {children}
        <ScrollIndicator />
        <AppLifecycle />
      </body>
    </html>
  );
}
