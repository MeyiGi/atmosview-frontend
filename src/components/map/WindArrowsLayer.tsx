"use client";

/**
 * components/map/WindArrowsLayer.tsx
 *
 * Wind direction arrows on a second canvas at z-index 401.
 *
 * Performance: re-renders only on moveend/zoomend (not during pan).
 * Arrow density adapts to zoom: fewer at low zoom, more at high zoom.
 */

import { useEffect, useRef, useCallback } from "react";
import { useMap } from "react-leaflet";
import type { WeatherGridData } from "@/types/api";

type WindArrowsLayerProps = {
  dirGrid?:   WeatherGridData | null;
  speedGrid?: WeatherGridData | null;
};

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  angleDeg: number,
  speed: number,
  dpr: number
) {
  const t      = Math.min(1, Math.max(0, speed / 25));
  const length = (8 + t * 12) * dpr;
  const rad    = ((angleDeg - 90) * Math.PI) / 180;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rad);
  ctx.globalAlpha = 0.4 + t * 0.5;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.fillStyle   = "rgba(255,255,255,0.9)";
  ctx.lineWidth   = Math.max(0.8, 1.1 * dpr);
  ctx.lineCap     = "round";

  ctx.beginPath();
  ctx.moveTo(-length * 0.45, 0);
  ctx.lineTo(length * 0.45, 0);
  ctx.stroke();

  const hw = Math.max(1.5, 2.5 * dpr);
  const hl = Math.max(2.5, 4 * dpr);
  ctx.beginPath();
  ctx.moveTo(length * 0.45, 0);
  ctx.lineTo(length * 0.45 - hl, -hw);
  ctx.lineTo(length * 0.45 - hl,  hw);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function WindArrowsLayer({ dirGrid, speedGrid }: WindArrowsLayerProps) {
  const map       = useMap();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const physWRef  = useRef(0);
  const physHRef  = useRef(0);
  const dprRef    = useRef(1);
  const rafRef    = useRef<number | null>(null);

  useEffect(() => {
    const container = map.getContainer();
    const canvas    = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;top:0;left:0;pointer-events:none;z-index:401;";

    const size = () => {
      const dpr = window.devicePixelRatio ?? 1;
      const w   = container.clientWidth;
      const h   = container.clientHeight;
      dprRef.current   = dpr;
      physWRef.current = Math.round(w * dpr);
      physHRef.current = Math.round(h * dpr);
      canvas.width          = physWRef.current;
      canvas.height         = physHRef.current;
      canvas.style.width    = `${w}px`;
      canvas.style.height   = `${h}px`;
    };
    size();
    container.appendChild(canvas);
    canvasRef.current = canvas;

    const ro = new ResizeObserver(size);
    ro.observe(container);
    return () => { ro.disconnect(); canvas.remove(); canvasRef.current = null; };
  }, [map]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const g      = dirGrid;
    if (!canvas || !g) {
      canvasRef.current?.getContext("2d")?.clearRect(0, 0, physWRef.current, physHRef.current);
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const c = canvasRef.current;
      if (!c || !dirGrid) return;
      const ctx  = c.getContext("2d");
      if (!ctx) return;

      const physW = physWRef.current;
      const physH = physHRef.current;
      const dpr   = dprRef.current;
      const zoom  = map.getZoom();
      const step  = zoom >= 8 ? 1 : zoom >= 6 ? 2 : zoom >= 4 ? 4 : 6;

      ctx.clearRect(0, 0, physW, physH);

      const { lats, lons } = dirGrid;

      for (let i = 0; i < lats.length; i += step) {
        for (let j = 0; j < lons.length; j += step) {
          const dir = dirGrid.values[i]?.[j];
          if (dir == null) continue;

          const speed = Number(speedGrid?.values[i]?.[j] ?? 8);
          const pt    = (map as any).latLngToContainerPoint([lats[i], lons[j]]);
          const px    = pt.x * dpr;
          const py    = pt.y * dpr;

          if (px < -20 || px > physW + 20 || py < -20 || py > physH + 20) continue;
          drawArrow(ctx, px, py, dir, speed, dpr);
        }
      }
    });
  }, [map, dirGrid, speedGrid]);

  // Only fire on moveend/zoomend — not during pan
  useEffect(() => {
    map.on("moveend zoomend resize", redraw);
    return () => {
      map.off("moveend zoomend resize", redraw);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [map, redraw]);

  useEffect(() => { redraw(); }, [redraw]);

  return null;
}
