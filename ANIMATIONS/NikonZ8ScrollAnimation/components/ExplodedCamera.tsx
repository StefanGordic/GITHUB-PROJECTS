"use client";

import { useEffect, useRef } from "react";
import { createViewer } from "@/lib/z8/viewer";

/**
 * Sticky 3D scena: skrol kroz visinu ove sekcije vodi kameru
 * od sklopljenog stanja (0) do exploded prikaza (1).
 */
export default function ExplodedCamera() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const outroRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const viewer = createViewer({
      canvas: canvasRef.current!,
      labelLayer: labelsRef.current!,
      onProgress: (p) => {
        barRef.current!.style.transform = `scaleY(${p})`;
        pctRef.current!.textContent = String(Math.round(p * 100)).padStart(3, "0");
        hintRef.current!.style.opacity = String(Math.max(0, 1 - p * 12));
        introRef.current!.style.opacity = String(Math.max(0, 1 - p * 5));
        outroRef.current!.style.opacity = String(Math.max(0, (p - 0.9) / 0.1));
      },
    });

    const onScroll = () => {
      const max = section.offsetHeight - window.innerHeight;
      const y = -section.getBoundingClientRect().top;
      viewer.setProgress(max > 0 ? y / max : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      viewer.dispose();
    };
  }, []);

  return (
    <section ref={sectionRef} className="relative h-[600vh]">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
        <div ref={labelsRef} className="pointer-events-none absolute inset-0" aria-hidden />

        <div ref={introRef} className="pointer-events-none absolute left-6 top-6 sm:left-12 sm:top-10">
          <h1 className="font-display text-5xl tracking-tight text-zinc-50 sm:text-7xl">
            Nikon Z&nbsp;8
          </h1>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-400">
            45,7 MP stacked CMOS · EXPEED 7 · 8K video. Skroluj i rastavi ga do poslednjeg šrafa.
          </p>
        </div>

        <div ref={outroRef} className="pointer-events-none absolute left-6 top-6 opacity-0 sm:left-12 sm:top-10">
          <p className="text-[11px] uppercase tracking-[0.35em] text-zinc-500">Nikon Z&nbsp;8 · anatomija</p>
        </div>

        <div
          ref={hintRef}
          className="pointer-events-none absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-zinc-500"
        >
          Skroluj
          <span className="z8-hint-line block h-8 w-px bg-zinc-500" />
        </div>

        <div className="pointer-events-none absolute right-6 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3 sm:right-10">
          <span ref={pctRef} className="font-mono text-[11px] tabular-nums text-zinc-500">
            000
          </span>
          <div className="h-40 w-px bg-zinc-800">
            <div ref={barRef} className="h-full w-full origin-top scale-y-0 bg-yellow-400" />
          </div>
        </div>
      </div>
    </section>
  );
}
