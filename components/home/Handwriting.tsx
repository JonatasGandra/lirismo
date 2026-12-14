import { HANDWRITING_TEXT, inkStacked, inkWide, type InkLayout } from "./handwriting-paths";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * A pena: devolve uma função que escreve a frase até `amount` (0 = nada,
 * 1 = completa). Cada letra tem o seu trecho no tempo do traçado; o contorno
 * vem primeiro e a tinta (`inkFill` segundos do traçado) logo depois.
 * Usada pela capa (movida pela rolagem) e pela abertura do app (pelo relógio).
 */
export function inkWriter(root: ParentNode, inkFill = 0.75): (amount: number) => void {
  const letters = [...root.querySelectorAll<SVGPathElement>(".ink path")].map((path) => ({
    path,
    delay: Number(path.dataset.delay),
    duration: Number(path.dataset.duration),
    total: Number(path.ownerSVGElement?.dataset.total) || 1,
  }));
  let written = -1;

  return (amount: number) => {
    if (Math.abs(amount - written) < 0.0005) return;
    written = amount;
    for (const letter of letters) {
      const time = amount * letter.total;
      const stroke = clamp((time - letter.delay) / letter.duration);
      const ink = clamp((time - letter.delay - letter.duration * 0.5) / inkFill);
      letter.path.style.strokeDashoffset = (1 - stroke).toFixed(4);
      letter.path.style.fillOpacity = ink.toFixed(3);
    }
  };
}

function Ink({ layout, className }: { layout: InkLayout; className: string }) {
  return (
    <svg
      viewBox={layout.viewBox}
      className={`ink ${className}`}
      data-total={layout.total}
      aria-hidden="true"
      focusable="false"
    >
      {layout.glyphs.map((glyph, index) => (
        <path key={index} d={glyph.d} pathLength={1} data-delay={glyph.delay} data-duration={glyph.duration} />
      ))}
    </svg>
  );
}

/**
 * "Com carinho à Milly" escrito à mão: letra por letra, o contorno é traçado
 * como por uma pena e logo em seguida preenchido de tinta. Quem move a pena é
 * a rolagem (BloomHero lê data-delay/data-duration de cada letra), então não
 * dá para passar pela frase sem vê-la escrita. Uma linha em telas largas, duas
 * no celular.
 */
export function Handwriting() {
  return (
    <div className="handwriting" role="img" aria-label={HANDWRITING_TEXT}>
      <Ink layout={inkWide} className="ink--wide" />
      <Ink layout={inkStacked} className="ink--stacked" />
    </div>
  );
}
