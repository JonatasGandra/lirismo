"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import { LAUNCH_DONE_EVENT, isAppMode, isLaunching } from "./app-mode";
import { Sheet } from "./Sheet";
import { usePush } from "./usePush";

const SNOOZE_KEY = "lirismo:convite-avisos";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
/** Depois da abertura, um respiro antes do convite. */
const INVITE_DELAY_MS = 1600;

function snoozed(): boolean {
  try {
    return Date.now() - (Number(localStorage.getItem(SNOOZE_KEY)) || 0) < SNOOZE_MS;
  } catch {
    return false;
  }
}

function snooze() {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now()));
  } catch {}
}

function permissionIsDefault(): boolean {
  return typeof Notification !== "undefined" && Notification.permission === "default";
}

/** Onde reativar os avisos depois de bloqueados, conforme o aparelho. */
function blockedHelp(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    return "Abra Ajustes → Notificações → Lirismo e ative “Permitir Notificações”.";
  }
  if (/Android/.test(ua)) {
    return "Toque e segure o ícone do Lirismo → Informações do app → Notificações, e ative.";
  }
  return "Nas configurações do sistema (ou do navegador), permita as notificações do Lirismo.";
}

function LilyMark() {
  // eslint-disable-next-line @next/next/no-img-element -- ícone do app, já em cache
  return <img src="/icons/icon-192.png" alt="" width={64} height={64} className="sheet-mark" />;
}

/**
 * Convite para ativar os avisos, uma vez, logo depois da abertura do app.
 * "Agora não" guarda o convite por uma semana; o sino do cabeçalho continua
 * disponível a qualquer momento.
 */
export function PushInvite() {
  const { status, enable } = usePush();
  const [armed, setArmed] = useState(false);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<"on" | "declined" | null>(null);

  useEffect(() => {
    if (!isAppMode()) return;
    let timer = 0;
    const arm = () => {
      timer = window.setTimeout(() => setArmed(true), INVITE_DELAY_MS);
    };
    if (isLaunching()) window.addEventListener(LAUNCH_DONE_EVENT, arm, { once: true });
    else arm();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(LAUNCH_DONE_EVENT, arm);
    };
  }, []);

  useEffect(() => {
    if (armed && status === "off" && permissionIsDefault() && !snoozed()) setOpen(true);
  }, [armed, status]);

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => setOpen(false), result === "on" ? 1900 : 2600);
    return () => window.clearTimeout(timer);
  }, [result]);

  function dismiss() {
    if (!result) snooze();
    setOpen(false);
  }

  async function accept() {
    const next = await enable();
    if (next === "on") setResult("on");
    else {
      snooze();
      setResult("declined");
    }
  }

  return (
    <Sheet open={open} onClose={dismiss} labelledBy="push-invite-title">
      <LilyMark />
      {result === "on" ? (
        <>
          <h2 id="push-invite-title" className="sheet-title">
            Pronto.
          </h2>
          <p className="sheet-text">O próximo verso chega até você.</p>
        </>
      ) : result === "declined" ? (
        <>
          <h2 id="push-invite-title" className="sheet-title">
            Tudo bem.
          </h2>
          <p className="sheet-text">Se mudar de ideia, é só tocar no sino, no alto da tela inicial.</p>
        </>
      ) : (
        <>
          <h2 id="push-invite-title" className="sheet-title">
            Quer saber quando chegar um verso novo?
          </h2>
          <p className="sheet-text">Um aviso discreto a cada poema ou canção, e nada mais.</p>
          <div className="sheet-actions">
            <button type="button" className="btn sheet-primary" onClick={accept}>
              Ativar avisos
            </button>
            <button type="button" className="sheet-secondary" onClick={dismiss}>
              Agora não
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/**
 * Sino no alto da tela inicial do app. Desligado: um toque ativa os avisos.
 * Ligado ou bloqueado: abre uma folha que explica e deixa desligar.
 */
export function NotificationBell() {
  const { status, enable, disable } = usePush();
  const [sheet, setSheet] = useState(false);
  const [working, setWorking] = useState(false);

  if (status === "loading" || status === "unsupported") {
    return <span className="bell-placeholder" aria-hidden="true" />;
  }

  async function handleClick() {
    if (status === "off") {
      setWorking(true);
      const next = await enable();
      setWorking(false);
      if (next === "denied") setSheet(true);
      return;
    }
    setSheet(true);
  }

  async function turnOff() {
    setWorking(true);
    await disable();
    setWorking(false);
    setSheet(false);
  }

  const label =
    status === "on" ? "Avisos ligados" : status === "denied" ? "Avisos bloqueados" : "Ativar avisos de poemas novos";

  return (
    <>
      <button
        type="button"
        className={`bell${status === "on" ? " is-on" : ""}${working ? " is-working" : ""}`}
        onClick={handleClick}
        aria-label={label}
        title={label}
        disabled={working}
      >
        <BellIcon className="bell-icon" state={status === "on" ? "on" : status === "denied" ? "blocked" : "off"} />
      </button>

      <Sheet open={sheet} onClose={() => setSheet(false)} labelledBy="bell-sheet-title">
        <LilyMark />
        {status === "denied" ? (
          <>
            <h2 id="bell-sheet-title" className="sheet-title">
              Os avisos estão bloqueados
            </h2>
            <p className="sheet-text">{blockedHelp()}</p>
            <div className="sheet-actions">
              <button type="button" className="btn sheet-primary" onClick={() => setSheet(false)}>
                Entendi
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="bell-sheet-title" className="sheet-title">
              Avisos ligados
            </h2>
            <p className="sheet-text">A cada poema ou canção nova, um aviso chega neste aparelho.</p>
            <div className="sheet-actions">
              <button type="button" className="btn sheet-primary" onClick={() => setSheet(false)}>
                Manter ligados
              </button>
              <button type="button" className="sheet-secondary" onClick={turnOff} disabled={working}>
                Desligar avisos
              </button>
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}
