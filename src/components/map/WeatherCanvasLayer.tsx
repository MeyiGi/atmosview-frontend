"use client";

/**
 * WeatherCanvasLayer.tsx — geographic anchor pan tracking.
 *
 * KEY FIX for "teleport on mouseup":
 *   Don't clear canvas.style.transform at the START of triggerRender.
 *   Keep the translate alive during the async worker render.
 *   Only clear it INSIDE the render callback, right before putImageData —
 *   so the transition is atomic: old-pixels-with-translate → new-pixels-no-translate.
 *   There is never a frame where the canvas shows old pixels at position (0,0).
 */

import { useEffect, useRef, useCallback } from "react";
import { useMap } from "react-leaflet";
import { renderGridAsync, resetWorker } from "@/lib/gridRenderer";
import type { WeatherGridData } from "@/types/api";

type Props = { grid: WeatherGridData | null; colorScaleKey: string; opacity: number };

function blurForZoom(zoom: number): number {
  if (zoom >= 10) return 1;
  if (zoom >= 8)  return 2;
  if (zoom >= 6)  return 4;
  if (zoom >= 4)  return 6;
  return 8;
}

export function WeatherCanvasLayer({ grid, colorScaleKey, opacity }: Props) {
  const map             = useMap();
  const canvasRef       = useRef<HTMLCanvasElement | null>(null);
  const physWRef        = useRef(0);
  const physHRef        = useRef(0);
  const cssCWRef        = useRef(0);
  const cssCHRef        = useRef(0);
  const dprRef          = useRef(1);
  const genRef          = useRef(0);
  const renderCenterRef = useRef<{ lat: number; lng: number } | null>(null);

  // ── Mount canvas in container ─────────────────────────────────────────────
  useEffect(() => {
    const container = map.getContainer();
    const canvas    = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;top:0;left:0;pointer-events:none;z-index:400;" +
      "transition:filter 0.15s ease;";

    const size = () => {
      const dpr = window.devicePixelRatio ?? 1;
      const w   = container.clientWidth;
      const h   = container.clientHeight;
      dprRef.current   = dpr;
      cssCWRef.current = w;
      cssCHRef.current = h;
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

  // ── Render ────────────────────────────────────────────────────────────────
  const triggerRender = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!grid) {
      canvas.style.transform = "";
      renderCenterRef.current = null;
      canvas.getContext("2d")?.clearRect(0, 0, physWRef.current, physHRef.current);
      canvas.style.filter = "none";
      return;
    }

    // Snapshot the center for this render pass.
    // We do NOT clear the transform here — that would snap old pixels to (0,0).
    // The transform is cleared atomically inside the callback below.
    const center = map.getCenter();
    renderCenterRef.current = { lat: center.lat, lng: center.lng };

    const generation = ++genRef.current;

    renderGridAsync(
      grid, map, colorScaleKey, opacity,
      physWRef.current, physHRef.current, dprRef.current,
      (imageData) => {
        if (generation !== genRef.current) return;
        const c = canvasRef.current;
        if (!c) return;
        const ctx = c.getContext("2d");
        if (ctx) {
          // Clear transform THEN write pixels in the same synchronous block.
          // No frame can observe old-pixels-at-(0,0).
          c.style.transform = "";
          ctx.putImageData(imageData, 0, 0);
          c.style.filter    = `blur(${blurForZoom(map.getZoom())}px)`;
          c.style.opacity   = "1";
        }
      },
      (msg) => { if (generation !== genRef.current) return; console.warn(msg); resetWorker(); }
    );
  }, [map, grid, colorScaleKey, opacity]);

  // ── Pan tracking — geographic anchor ──────────────────────────────────────
  // On every `move` frame: translate canvas so rendered data stays geographically
  // locked to the map. If a render is in-flight the translate keeps old pixels
  // aligned until new pixels arrive.
  useEffect(() => {
    const onMove = () => {
      const canvas = canvasRef.current;
      const rc     = renderCenterRef.current;
      if (!canvas || !rc) return;
      const newPx = map.latLngToContainerPoint([rc.lat, rc.lng] as [number, number]);
      const tx    = newPx.x - cssCWRef.current / 2;
      const ty    = newPx.y - cssCHRef.current / 2;
      canvas.style.transform = `translate(${tx}px,${ty}px)`;
    };

    const onMoveEnd = () => {
      // Start re-render. Transform stays alive until render callback fires.
      triggerRender();
    };

    const onZoomStart = () => {
      // Zoom changes scale — hide canvas, re-render after zoomend
      if (canvasRef.current) canvasRef.current.style.opacity = "0";
    };

    map.on("move",                    onMove);
    map.on("moveend zoomend resize",  onMoveEnd);
    map.on("zoomstart",               onZoomStart);
    return () => {
      map.off("move",                    onMove);
      map.off("moveend zoomend resize",  onMoveEnd);
      map.off("zoomstart",               onZoomStart);
    };
  }, [map, triggerRender]);

  useEffect(() => { triggerRender(); }, [triggerRender]);

  return null;
}
