// Pétala solta de lírio, que voa com o vento entre as páginas e na 404
// (viewBox 0 0 20 32).
export const PETAL_VIEWBOX = "0 0 20 32";
export const PETAL_SHAPE = "M10 1 C 16.5 8 18 19 10 31 C 2 19 3.5 8 10 1 Z";
export const PETAL_VEIN = "M10 4 Q 11 16 10 28";

// Time-lapse do lírio em 72 quadros (public/lirio), usado pela capa do site
// (BloomHero, com a rolagem) e pela abertura do app (AppLaunch, sozinho).
// "l" para telas largas, "s" (mais leve) para o celular. Como foram gerados: README.
export const FRAME_COUNT = 72;
export type FrameSize = "l" | "s";

export const frameSrc = (size: FrameSize, index: number) =>
  `/lirio/${size}/${String(index).padStart(2, "0")}.webp`;

/** O 1º quadro como <img> (aparece antes do canvas): mesmo srcset na capa e na abertura. */
export const FIRST_FRAME = {
  src: frameSrc("l", 0),
  srcSet: `${frameSrc("s", 0)} 688w, ${frameSrc("l", 0)} 1122w`,
  // no celular, a versão leve (a mesma que o canvas usa depois)
  sizes: "(max-width: 767px) 340px, 102vh",
  width: 1122,
  height: 880,
} as const;

/** Primeiro quadros espaçados (nunca falta imagem), depois os do meio. */
export function loadingOrder(): number[] {
  const last = FRAME_COUNT - 1;
  const order = [0, last];
  const seen = new Set(order);
  for (const step of [12, 6, 3, 1]) {
    for (let index = 0; index < FRAME_COUNT; index += step) {
      if (!seen.has(index)) {
        seen.add(index);
        order.push(index);
      }
    }
  }
  return order;
}
