import type { ReactNode } from "react";

type IconProps = { className?: string };

export function PlayIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M8.5 5.8v12.4c0 .62.68 1 1.21.68l9.8-6.2a.8.8 0 0 0 0-1.36l-9.8-6.2a.8.8 0 0 0-1.21.68Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function PauseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="6.75" y="5.5" width="3.75" height="13" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="5.5" width="3.75" height="13" rx="1.2" fill="currentColor" />
    </svg>
  );
}

export function VolumeIcon({ className, muted = false }: IconProps & { muted?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" stroke="none" />
      {muted ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
        </>
      )}
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Seta longa e fina, no estilo dos catálogos impressos. */
export function ArrowIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 32 12" className={className} aria-hidden="true" focusable="false">
      <path
        d="M1 6h27M23 1.5 28.5 6 23 10.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── Ícones do app (barra de abas, avisos, instalação): traço fino de 1,4 ──

function Line({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** Início: a casa, com porta em arco. */
export function HomeIcon({ className }: IconProps) {
  return (
    <Line className={className}>
      <path d="M4.5 10.2 12 4l7.5 6.2V19a1 1 0 0 1-1 1H15v-4.2a3 3 0 0 0-6 0V20H5.5a1 1 0 0 1-1-1Z" />
    </Line>
  );
}

/** Poemas: a pena de escrever. */
export function QuillIcon({ className }: IconProps) {
  return (
    <Line className={className}>
      <path d="M19.6 4.4C13.2 4.6 8.7 8.9 8 15.9c6.6-.5 11-4.9 11.6-11.5Z" />
      <path d="M19.6 4.4 9.6 14.4M8 15.9 5 20M12.4 9.7h3.6M10.5 12.6h3" />
    </Line>
  );
}

/** Músicas: duas colcheias. */
export function NotesIcon({ className }: IconProps) {
  return (
    <Line className={className}>
      <path d="M9 17.5V6.2l10-2.1v11.2M9 9.4l10-2.1" />
      <circle cx="6.6" cy="17.6" r="2.4" />
      <circle cx="16.6" cy="15.4" r="2.4" />
    </Line>
  );
}

/** Sino dos avisos: ligado (com o ponto lilás), desligado ou bloqueado (riscado). */
export function BellIcon({ className, state = "off" }: IconProps & { state?: "on" | "off" | "blocked" }) {
  return (
    <Line className={className}>
      <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5Z" />
      <path d="M10 20.2a2.2 2.2 0 0 0 4 0" />
      {state === "on" ? <circle cx="17.6" cy="6.2" r="2.3" fill="currentColor" stroke="none" /> : null}
      {state === "blocked" ? <path d="M4.5 4.5l15 15" /> : null}
    </Line>
  );
}

/** "Compartilhar" do Safari (quadrado com a seta para cima). */
export function ShareIcon({ className }: IconProps) {
  return (
    <Line className={className}>
      <path d="M12 3.5v11M8.2 7.2 12 3.5l3.8 3.7" />
      <path d="M8.5 10.5H6.8a1.3 1.3 0 0 0-1.3 1.3v7.4a1.3 1.3 0 0 0 1.3 1.3h10.4a1.3 1.3 0 0 0 1.3-1.3v-7.4a1.3 1.3 0 0 0-1.3-1.3h-1.7" />
    </Line>
  );
}

/** "Adicionar à Tela de Início" (quadrado com o sinal de mais). */
export function AddSquareIcon({ className }: IconProps) {
  return (
    <Line className={className}>
      <rect x="4" y="4" width="16" height="16" rx="3.5" />
      <path d="M12 8.5v7M8.5 12h7" />
    </Line>
  );
}

/** Menu de três pontinhos do Chrome/Android. */
export function MenuDotsIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <circle cx="12" cy="5.5" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="18.5" r="1.6" fill="currentColor" />
    </svg>
  );
}
