"use client";

import { useEffect, useRef, useState } from "react";
import { Handwriting, inkWriter } from "@/components/home/Handwriting";
import { FIRST_FRAME, FRAME_COUNT, frameSrc, loadingOrder, type FrameSize } from "@/lib/lily";
import { site } from "@/lib/site";
import { themeTokens } from "@/lib/theme-tokens";
import { LAUNCH_DONE_EVENT } from "./app-mode";

const SEEN_KEY = "lirismo:abertura-completa";
const LAST = FRAME_COUNT - 1;

type Timeline = {
  /** o lírio vai do botão à flor aberta */
  bloom: number;
  /** o nome surge (início, fim) */
  name: [number, number];
  /** a luz do dia sobe (início, fim) */
  dawn: [number, number] | null;
  /** "Com carinho à Milly" é escrito à mão (início, fim) */
  write: [number, number] | null;
  /** começa a sair */
  exit: number;
};

// Em milissegundos. Na primeira abertura, a cerimônia inteira (como a capa do
// site, mas sozinha, sem rolar); nas outras, só o lírio abrindo e o nome.
const FULL: Timeline = { bloom: 2400, name: [1300, 2200], dawn: [2700, 3500], write: [3500, 5900], exit: 6600 };
const SHORT: Timeline = { bloom: 1300, name: [500, 1100], dawn: null, write: null, exit: 1650 };
/** Saída: a noite se desfaz e revela a tela inicial. */
const FADE_MS = 620;
/** No máximo isto esperando os quadros (1ª abertura com internet lenta). */
const MAX_WAIT_MS = 1400;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (t: number) => t * t * (3 - 2 * t);
const span = (time: number, [from, to]: [number, number]) => clamp((time - from) / (to - from));

/**
 * Abertura do app instalado: o lírio desabrocha sozinho no escuro e o nome
 * aparece; na primeira vez, a noite vira dia e "Com carinho à Milly" é
 * escrito à mão. Um toque pula. Só existe na tela inicial e só aparece com
 * html[data-splash] (posto pelo script do <head> na primeira tela de cada
 * abertura do app; ver app-mode.ts).
 */
export function AppLaunch() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [timeline, setTimeline] = useState<Timeline | null>(null);

  // 1. Decide a versão (a frase escrita só entra no DOM se for usada).
  useEffect(() => {
    if (!document.documentElement.hasAttribute("data-splash")) return;
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) === "1";
    } catch {}
    setTimeline(seen ? SHORT : FULL);
  }, []);

  // 2. Toca a linha do tempo.
  useEffect(() => {
    const html = document.documentElement;
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!timeline || !root || !canvas || !context) return;

    const size: FrameSize = window.innerWidth < 768 ? "s" : "l";
    const frames: (HTMLImageElement | null)[] = new Array(FRAME_COUNT).fill(null);
    const mounted = performance.now();
    let loaded = 0;
    let target = 0;
    let shown: HTMLImageElement | null = null;
    let start = 0;
    let raf = 0;
    let finished = false;
    let cancelled = false;
    let exitTimer = 0;

    // A barra de status acompanha a noite enquanto ela está na tela (Android).
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const dayColor = meta?.content ?? themeTokens.bg;
    meta?.setAttribute("content", themeTokens.night);

    const nearestLoaded = (index: number) => {
      for (let distance = 0; distance < FRAME_COUNT; distance++) {
        const image = frames[index - distance] ?? frames[index + distance];
        if (image) return image;
      }
      return null;
    };

    const draw = (force = false) => {
      const image = nearestLoaded(target);
      if (!image || (image === shown && !force)) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      shown = image;
      root.dataset.ready = "true";
    };

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      draw(true);
    };

    const queue = loadingOrder();
    let cursor = 0;
    const worker = async () => {
      while (!cancelled && cursor < queue.length) {
        const index = queue[cursor++];
        const image = new Image();
        image.decoding = "async";
        image.src = frameSrc(size, index);
        try {
          await image.decode();
          if (cancelled) return;
          frames[index] = image;
          loaded++;
          draw();
        } catch {
          // quadro que falhou: o mais próximo carregado ocupa o lugar
        }
      }
    };
    for (let lane = 0; lane < 6; lane++) void worker();

    const writeTo = timeline.write ? inkWriter(root) : null;
    writeTo?.(0);

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      root.dataset.state = "leaving";
      meta?.setAttribute("content", dayColor);
      try {
        localStorage.setItem(SEEN_KEY, "1");
      } catch {}
      exitTimer = window.setTimeout(() => {
        html.removeAttribute("data-splash");
        window.dispatchEvent(new Event(LAUNCH_DONE_EVENT));
      }, FADE_MS);
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!start) {
        // Começa quando a flor já tem quadros suficientes para abrir sem saltos.
        const ready = frames[0] !== null && (loaded >= FRAME_COUNT * 0.6 || now - mounted > MAX_WAIT_MS);
        if (!ready) return;
        start = now;
      }
      const time = now - start;
      const index = Math.round(ease(clamp(time / timeline.bloom)) * LAST);
      if (index !== target) {
        target = index;
        draw();
      }
      root.style.setProperty("--name", span(time, timeline.name).toFixed(3));
      if (timeline.dawn) root.style.setProperty("--dawn", ease(span(time, timeline.dawn)).toFixed(4));
      if (timeline.write && writeTo) writeTo(span(time, timeline.write));
      if (time >= timeline.exit) finish();
    };

    resize();
    raf = requestAnimationFrame(tick);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    // Um toque (ou qualquer tecla) pula a abertura.
    root.addEventListener("pointerdown", finish);
    window.addEventListener("keydown", finish);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
      observer.disconnect();
      root.removeEventListener("pointerdown", finish);
      window.removeEventListener("keydown", finish);
      if (!finished) meta?.setAttribute("content", dayColor);
    };
  }, [timeline]);

  return (
    <div ref={rootRef} className="app-launch" aria-hidden="true">
      <div className="app-launch-lily">
        {/* eslint-disable-next-line @next/next/no-img-element -- 1º quadro, o mesmo da capa (já em cache) */}
        <img className="bloom-poster" {...FIRST_FRAME} alt="" />
        <canvas ref={canvasRef} className="bloom-canvas" />
      </div>
      <p className="app-launch-name">{site.name}</p>
      <div className="app-launch-day" />
      {timeline?.write ? (
        <div className="app-launch-ink">
          <Handwriting />
        </div>
      ) : null}
    </div>
  );
}
