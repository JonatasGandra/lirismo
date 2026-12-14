"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties, MouseEvent } from "react";
import { HomeIcon, NotesIcon, QuillIcon } from "@/components/icons";
import { scrollToY } from "@/lib/lenis-store";

const TABS = [
  { href: "/", label: "Início", Icon: HomeIcon },
  { href: "/poemas", label: "Poemas", Icon: QuillIcon },
  { href: "/musicas", label: "Músicas", Icon: NotesIcon },
] as const;

function activeIndex(pathname: string): number {
  if (pathname === "/") return 0;
  if (pathname.startsWith("/poemas")) return 1;
  if (pathname.startsWith("/musicas")) return 2;
  return -1;
}

/**
 * Barra de abas do app instalado (no site ela não aparece: globals.css só a
 * mostra com html[data-app]). Uma pílula de vidro flutuando no pé da tela;
 * o véu lilás desliza até a aba aberta. Tocar na aba em que já se está
 * volta ao topo, como nos apps.
 */
export function TabBar() {
  const pathname = usePathname();
  const active = activeIndex(pathname);

  function handleClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (pathname !== href) return;
    event.preventDefault();
    scrollToY(0, false);
  }

  return (
    <nav className="tab-bar" aria-label="Seções" style={{ "--tab": Math.max(active, 0) } as CSSProperties}>
      <span className="tab-bar-glow" data-hidden={active < 0 ? "" : undefined} aria-hidden="true" />
      {TABS.map(({ href, label, Icon }, index) => (
        <Link
          key={href}
          href={href}
          className="tab"
          aria-current={index === active ? "page" : undefined}
          onClick={(event) => handleClick(event, href)}
        >
          <Icon className="tab-icon" />
          <span className="tab-label">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
