"use client";
import { useEffect, useRef } from "react";
import uPlot from "uplot";
import { dayKey, fmtGiorno } from "@/lib/date";
import type { PuntoTrend } from "@/lib/stats";

type Tipo = "accuratezza" | "volume";

function css(v: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(v).trim();
}

/**
 * Grafico a serie singola (niente doppio asse): andamento della % di risposte corrette
 * oppure numero di domande al giorno. Tooltip al passaggio del mouse/tocco.
 */
export function TrendChart({ punti, tipo, altezza = 190 }: { punti: PuntoTrend[]; tipo: Tipo; altezza?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let plot: uPlot | null = null;

    const build = () => {
      plot?.destroy();
      const ink = css("--muted");
      const grid = css("--line");
      const col = css("--chart-1");
      const surface = css("--surface");
      const xs = punti.map((p) => p.ts / 1000);
      const ys = punti.map((p) => (tipo === "accuratezza" ? (p.acc === null ? null : Math.round(p.acc * 100)) : p.n));
      const asse = { stroke: ink, grid: { stroke: grid, width: 1 }, ticks: { show: false }, font: "11px system-ui, sans-serif" };

      const opts: uPlot.Options = {
        width: el.clientWidth,
        height: altezza,
        padding: [12, 8, 0, 0],
        legend: { show: false },
        cursor: { points: { size: 9, fill: col, stroke: surface, width: 2 }, y: false, drag: { x: false, y: false } },
        scales: {
          x: { time: true },
          y: tipo === "accuratezza" ? { range: [0, 100] } : { range: (_u, _min, max) => [0, Math.max(5, Math.ceil(max * 1.15))] },
        },
        axes: [
          {
            ...asse,
            grid: { show: false },
            values: (_u, vals) => vals.map((v) => fmtGiorno(dayKey(v * 1000))),
            space: 60,
          },
          {
            ...asse,
            size: 40,
            values: (_u, vals) => vals.map((v) => (tipo === "accuratezza" ? `${v}%` : String(v))),
            splits: tipo === "accuratezza" ? () => [0, 25, 50, 75, 100] : undefined,
          },
        ],
        series: [
          {},
          tipo === "accuratezza"
            ? { stroke: col, width: 2, spanGaps: true, points: { show: true, size: 8, fill: col, stroke: surface, width: 2 } }
            : { stroke: col, fill: col, width: 0, paths: uPlot.paths.bars!({ size: [0.62, 26], radius: 0.25, gap: 2 }), points: { show: false } },
        ],
        hooks: {
          setCursor: [
            (u) => {
              const t = tip.current;
              if (!t) return;
              const i = u.cursor.idx;
              if (i === null || i === undefined || u.cursor.left === undefined || u.cursor.left < 0) {
                t.style.opacity = "0";
                return;
              }
              const p = punti[i];
              t.innerHTML = `<div class="font-semibold">${fmtGiorno(p.giorno)}</div><div>${
                p.n ? `${p.n} risposte · ${Math.round((p.c / p.n) * 100)}% corrette` : "nessuna risposta"
              }</div>`;
              const x = Math.min(Math.max(u.cursor.left + 8, 0), el.clientWidth - 170);
              t.style.transform = `translate(${x}px, 0)`;
              t.style.opacity = "1";
            },
          ],
        },
      };
      plot = new uPlot(opts, [xs, ys as (number | null)[]], el);
    };

    build();
    const ro = new ResizeObserver(() => plot?.setSize({ width: el.clientWidth, height: altezza }));
    ro.observe(el);
    const mo = new MutationObserver(build);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
      plot?.destroy();
    };
  }, [punti, tipo, altezza]);

  const etichetta = tipo === "accuratezza" ? "Percentuale di risposte corrette per giorno" : "Domande risposte per giorno";
  return (
    <div className="relative">
      <div ref={box} role="img" aria-label={etichetta} />
      <div
        ref={tip}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[0.78rem] text-ink shadow-card transition-opacity"
        style={{ opacity: 0 }}
      />
      <details className="mt-2 text-[0.8rem] text-muted">
        <summary className="cursor-pointer select-none">Mostra come tabella</summary>
        <table className="tnum mt-2 w-full text-left">
          <thead>
            <tr>
              <th className="py-1 font-semibold">Giorno</th>
              <th className="py-1 font-semibold">Risposte</th>
              <th className="py-1 font-semibold">Corrette</th>
            </tr>
          </thead>
          <tbody>
            {punti
              .filter((p) => p.n)
              .map((p) => (
                <tr key={p.giorno} className="border-t border-line">
                  <td className="py-1">{fmtGiorno(p.giorno)}</td>
                  <td className="py-1">{p.n}</td>
                  <td className="py-1">{Math.round((p.c / p.n) * 100)}%</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
