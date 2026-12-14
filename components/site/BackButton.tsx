import Link from "next/link";
import { Chevron } from "@/components/site/Chevron";

/**
 * Voltar, sem seta escrita: um botão redondo e fino com um chevron delicado,
 * no canto superior esquerdo (mesmo estilo do botão redondo da capa).
 * O pai precisa ter `position: relative`.
 */
export function BackButton({ href, label, root = false }: { href: string; label: string; root?: boolean }) {
  // `root`: página que é uma aba do app (Poemas, Músicas). No app instalado a
  // barra de abas já leva de volta, então o botão some lá (globals.css).
  return (
    <Link href={href} className={root ? "back-button back-button--root" : "back-button"} aria-label={label} title={label}>
      <Chevron direction="left" />
    </Link>
  );
}
