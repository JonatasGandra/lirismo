"use client";

import { useEffect, useState } from "react";
import { Ornament } from "@/components/lily/Ornament";
import { site } from "@/lib/site";
import { NotificationBell } from "./PushPrompt";

function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) return "Bom dia";
  if (hour >= 12 && hour < 18) return "Boa tarde";
  return "Boa noite";
}

/**
 * Cabeçalho da tela inicial do app (no site, a capa do lírio ocupa esse
 * lugar). Saudação pela hora do aparelho, o nome em serifada fina e o sino
 * dos avisos. Só aparece com html[data-app] (globals.css).
 */
export function AppHeader() {
  // A hora é a do aparelho: calculada depois de montar (a página é estática).
  const [hello, setHello] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setHello(`${greeting(new Date().getHours())}, ${site.beloved}`);
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <header className="app-home-header">
      <div className="app-home-bar">
        <p className="app-greeting" aria-live="off">
          {hello ?? " "}
        </p>
        <NotificationBell />
      </div>
      <h1 className="app-wordmark">{site.name}</h1>
      <p className="app-tagline">{site.appTagline}</p>
      <Ornament className="mt-6" />
    </header>
  );
}
