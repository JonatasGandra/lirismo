"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AddSquareIcon, CloseIcon, MenuDotsIcon, ShareIcon } from "@/components/icons";
import { usePlayer } from "@/components/player/PlayerProvider";
import { isAppMode, type InstallPromptEvent } from "./app-mode";
import { Sheet } from "./Sheet";

type Platform = "ios" | "android" | "desktop";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

/** O convite nativo do Chrome/Edge (guardado pelo script do <head>) e o estado da instalação. */
function useInstall() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const sync = () => setPromptEvent(window.__lirismoInstall ?? null);
    const done = () => {
      window.__lirismoInstall = null;
      setPromptEvent(null);
      setInstalled(true);
    };
    sync();
    window.addEventListener("lirismo:instalavel", sync);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("lirismo:instalavel", sync);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  /** Abre o convite nativo, se houver. false = mostrar o passo a passo. */
  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    window.__lirismoInstall = null;
    setPromptEvent(null);
    if (outcome === "accepted") setInstalled(true);
    return true;
  }, [promptEvent]);

  return { installed, promptInstall };
}

function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <li className="install-step">
      <span className="install-step-number" aria-hidden="true">
        {number}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** Passo a passo para pôr o Lirismo na tela inicial, conforme o aparelho. */
function InstallSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [platform, setPlatform] = useState<Platform>("ios");
  useEffect(() => setPlatform(detectPlatform()), []);

  return (
    <Sheet open={open} onClose={onClose} labelledBy="install-title">
      {/* eslint-disable-next-line @next/next/no-img-element -- ícone do app */}
      <img src="/icons/icon-192.png" alt="" width={64} height={64} className="sheet-mark" />
      <h2 id="install-title" className="sheet-title">
        Lirismo na tela inicial
      </h2>
      <p className="sheet-text">Abre como um app, em tela cheia, e avisa quando chegar um verso novo.</p>

      <ol className="install-steps">
        {platform === "ios" ? (
          <>
            <Step number={1}>
              Toque em <ShareIcon className="install-glyph" /> <strong>Compartilhar</strong>, na barra do Safari.
            </Step>
            <Step number={2}>
              Escolha <AddSquareIcon className="install-glyph" /> <strong>Adicionar à Tela de Início</strong>.
            </Step>
            <Step number={3}>Abra o Lirismo pelo ícone do lírio.</Step>
          </>
        ) : platform === "android" ? (
          <>
            <Step number={1}>
              Toque no menu <MenuDotsIcon className="install-glyph" /> do navegador.
            </Step>
            <Step number={2}>
              Escolha <strong>Instalar app</strong> (ou <strong>Adicionar à tela inicial</strong>).
            </Step>
            <Step number={3}>Abra o Lirismo pelo ícone do lírio.</Step>
          </>
        ) : (
          <>
            <Step number={1}>
              No Chrome ou no Edge, clique no ícone de instalar, no fim da barra de endereço (ou no menu{" "}
              <MenuDotsIcon className="install-glyph" /> → <strong>Instalar Lirismo</strong>).
            </Step>
            <Step number={2}>O Lirismo abre numa janela própria, como um app.</Step>
          </>
        )}
      </ol>

      {platform === "ios" ? (
        <p className="sheet-note">
          Abriu o link pelo WhatsApp ou pelo Instagram? Primeiro abra no Safari. No iPhone, os avisos de poemas novos só
          chegam pelo app da tela inicial.
        </p>
      ) : null}

      <div className="sheet-actions">
        <button type="button" className="btn sheet-primary" onClick={onClose}>
          Entendi
        </button>
      </div>
    </Sheet>
  );
}

/** "Instalar o app", no rodapé do site (no app instalado o rodapé não aparece). */
export function InstallButton() {
  const { installed, promptInstall } = useInstall();
  const [sheet, setSheet] = useState(false);

  if (installed) return <p className="install-done">App instalado · abra pelo ícone do lírio</p>;

  return (
    <>
      <button
        type="button"
        className="install-link"
        onClick={async () => {
          if (!(await promptInstall())) setSheet(true);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ícone do app */}
        <img src="/icons/icon-192.png" alt="" width={28} height={28} className="install-link-icon" />
        Instalar o app
      </button>
      <InstallSheet open={sheet} onClose={() => setSheet(false)} />
    </>
  );
}

const NUDGE_KEY = "lirismo:convite-instalar";
const NUDGE_SNOOZE_MS = 21 * 24 * 60 * 60 * 1000;
const NUDGE_DELAY_MS = 5000;

function nudgeSnoozed(): boolean {
  try {
    return Date.now() - (Number(localStorage.getItem(NUDGE_KEY)) || 0) < NUDGE_SNOOZE_MS;
  } catch {
    return true; // sem armazenamento, não insiste
  }
}

/**
 * Convite discreto, só no celular e só no site (não no app): um cartão no pé
 * da tela, depois da capa (na tela inicial) ou de alguns segundos (nas outras
 * páginas). Fechar guarda o convite por três semanas.
 */
export function InstallNudge() {
  const { current } = usePlayer();
  const { installed, promptInstall } = useInstall();
  const [visible, setVisible] = useState(false);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    const phone = window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 768;
    if (isAppMode() || !phone || nudgeSnoozed()) return;

    let timer = 0;
    const show = () => setVisible(true);
    const bloom = document.querySelector(".bloom");
    if (!bloom) {
      timer = window.setTimeout(show, NUDGE_DELAY_MS);
      return () => window.clearTimeout(timer);
    }
    // Na tela inicial, só depois de a capa (e a frase escrita) ficar para trás.
    const onScroll = () => {
      if (bloom.getBoundingClientRect().bottom < window.innerHeight * 0.4) {
        window.removeEventListener("scroll", onScroll);
        timer = window.setTimeout(show, 1200);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(NUDGE_KEY, String(Date.now()));
    } catch {}
    setVisible(false);
  };

  return (
    <>
      {visible && !installed && !current ? (
        <aside className="install-nudge" aria-label="Instalar o app">
          {/* eslint-disable-next-line @next/next/no-img-element -- ícone do app */}
          <img src="/icons/icon-192.png" alt="" width={44} height={44} className="install-nudge-icon" />
          <div className="min-w-0 flex-1">
            <p className="install-nudge-title">Lirismo no seu celular</p>
            <p className="install-nudge-text">Abre como app e avisa a cada verso novo.</p>
          </div>
          <button
            type="button"
            className="btn install-nudge-button"
            onClick={async () => {
              if (!(await promptInstall())) setSheet(true);
            }}
          >
            Instalar
          </button>
          <button type="button" className="icon-button" onClick={dismiss} aria-label="Agora não">
            <CloseIcon className="h-4 w-4" />
          </button>
        </aside>
      ) : null}
      <InstallSheet
        open={sheet}
        onClose={() => {
          setSheet(false);
          dismiss();
        }}
      />
    </>
  );
}
