"use client";

/**
 * WindParticleLayer.tsx
 *
 * Same pan fix as WeatherCanvasLayer: transform stays alive during rebuild,
 * cleared atomically when new field is ready.
 *
 * Wind scaling:
 *   PIXELS_PER_FRAME is multiplied by a zoom factor so particles visually
 *   move the same geographic speed at every zoom level.
 *   Trails are longer (higher MAX_AGE + less fade) so lines are clearly visible.
 */

import { useEffect, useRef, useCallback } from "react";
import { useMap } from "react-leaflet";
import { buildVelocityFieldFull, sampleVelocity } from "@/lib/windUtils";
import type { VelocityField } from "@/lib/windUtils";
import type { WeatherGridData } from "@/types/api";

// ─── Colour LUT ───────────────────────────────────────────────────────────────
const WIND_LUT = (() => {
  const stops: [number, number, number, number][] = [
    [0.00,  30,  80, 220],
    [0.15,  40, 195, 220],
    [0.30,  50, 210, 110],
    [0.50, 200, 230,  35],
    [0.65, 255, 165,  20],
    [0.82, 245,  55,   5],
    [1.00, 255, 255, 255],
  ];
  const lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let lo = stops[0], hi = stops[stops.length - 1];
    for (let s = 0; s < stops.length - 1; s++) {
      if (t >= stops[s][0] && t <= stops[s + 1][0]) { lo = stops[s]; hi = stops[s + 1]; break; }
    }
    const f = hi[0] === lo[0] ? 0 : (t - lo[0]) / (hi[0] - lo[0]);
    lut[i*3]   = Math.round(lo[1] + f*(hi[1]-lo[1]));
    lut[i*3+1] = Math.round(lo[2] + f*(hi[2]-lo[2]));
    lut[i*3+2] = Math.round(lo[3] + f*(hi[3]-lo[3]));
  }
  return lut;
})();

function windColor(spd: number, alpha: number) {
  const idx = Math.min(255, Math.round(Math.min(1, spd / 3) * 255));
  return `rgba(${WIND_LUT[idx*3]},${WIND_LUT[idx*3+1]},${WIND_LUT[idx*3+2]},${alpha.toFixed(3)})`;
}

// ─── Zoom helpers ─────────────────────────────────────────────────────────────
// At zoom 6 (default), particles look good with ~0.4 px/frame per m/s.
// At higher zoom (more px per degree) particles should move more px/frame
// so they remain visible as proportionally fast as on the zoomed-out view.
function speedScale(zoom: number) {
  // Each zoom level doubles the px/degree, so double the visual speed too
  return 0.3 * Math.pow(1.6, zoom - 6);
}
function particleCount(zoom: number) { return Math.min(6000, 2500 + zoom * 250); }
function maxAge(zoom: number)        { return Math.max(100, 280 - zoom * 14); }
function lineWidth(zoom: number)     { return zoom >= 9 ? 2.0 : zoom >= 7 ? 1.6 : 1.2; }
function fadeAlpha(zoom: number)     { return zoom >= 9 ? 0.980 : zoom >= 6 ? 0.970 : 0.960; }

// ─── Particles ────────────────────────────────────────────────────────────────
type P = { x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array; age: Uint16Array };
const makeP = (n: number): P => ({ x:new Float32Array(n), y:new Float32Array(n), px:new Float32Array(n), py:new Float32Array(n), age:new Uint16Array(n) });

type Bounds = { x0:number; x1:number; y0:number; y1:number };

function resetOne(p: P, i: number, b: Bounds) {
  const x = b.x0 + Math.random()*(b.x1-b.x0);
  const y = b.y0 + Math.random()*(b.y1-b.y0);
  p.x[i]=p.px[i]=x; p.y[i]=p.py[i]=y;
  p.age[i]=Math.round(Math.random()*120);
}
function resetAll(p: P, b: Bounds) { for(let i=0;i<p.x.length;i++) resetOne(p,i,b); }

function dataBounds(map: any, grid: WeatherGridData|null, w: number, h: number): Bounds {
  if (!grid) return {x0:0,x1:w,y0:0,y1:h};
  const tl = map.latLngToContainerPoint([grid.lat_max, grid.lon_min]);
  const br = map.latLngToContainerPoint([grid.lat_min, grid.lon_max]);
  return {
    x0: Math.max(0, Math.min(tl.x, br.x)),
    x1: Math.min(w, Math.max(tl.x, br.x)),
    y0: Math.max(0, Math.min(tl.y, br.y)),
    y1: Math.min(h, Math.max(tl.y, br.y)),
  };
}

// ─── Component ────────────────────────────────────────────────────────────────
export function WindParticleLayer({
  speedGrid, dirGrid, opacity = 0.92,
}: { speedGrid: WeatherGridData|null; dirGrid: WeatherGridData|null; opacity?: number }) {
  const map           = useMap();
  const canvasRef     = useRef<HTMLCanvasElement|null>(null);
  const sizeRef       = useRef({w:0,h:0});
  const cssCWRef      = useRef(0);
  const cssCHRef      = useRef(0);
  const fieldRef      = useRef<VelocityField|null>(null);
  const pRef          = useRef<P>(makeP(3000));
  const boundsRef     = useRef<Bounds>({x0:0,x1:800,y0:0,y1:600});
  const rafRef        = useRef<number|null>(null);
  const aliveRef      = useRef(false);
  const renderCenterRef = useRef<{lat:number;lng:number}|null>(null);
  const zoomRef       = useRef(map.getZoom());
  const speedScaleRef = useRef(speedScale(map.getZoom()));

  // Mount canvas
  useEffect(() => {
    const container = map.getContainer();
    const canvas    = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;top:0;left:0;pointer-events:none;z-index:402;";
    const resize = () => {
      const w=container.clientWidth, h=container.clientHeight;
      sizeRef.current={w,h}; cssCWRef.current=w; cssCHRef.current=h;
      canvas.width=w; canvas.height=h;
      canvas.style.width=`${w}px`; canvas.style.height=`${h}px`;
      fieldRef.current=null;
    };
    resize();
    container.appendChild(canvas);
    canvasRef.current=canvas;
    const ro=new ResizeObserver(resize); ro.observe(container);
    return ()=>{ ro.disconnect(); canvas.remove(); canvasRef.current=null; };
  }, [map]);

  // Rebuild velocity field
  const rebuild = useCallback(() => {
    const zoom = map.getZoom();
    zoomRef.current       = zoom;
    speedScaleRef.current = speedScale(zoom);

    if (!speedGrid||!dirGrid) { fieldRef.current=null; return; }
    const {w,h}=sizeRef.current; if(!w||!h) return;

    // Build field — stays alive during pan (same principle as WeatherCanvas)
    const center = map.getCenter();
    renderCenterRef.current = {lat:center.lat, lng:center.lng};
    fieldRef.current = buildVelocityFieldFull(speedGrid,dirGrid,map,w,h);
    boundsRef.current = dataBounds(map, speedGrid, w, h);

    const n = particleCount(zoom);
    if (pRef.current.x.length !== n) pRef.current = makeP(n);
    resetAll(pRef.current, boundsRef.current);

    // Clear transform now that field is fresh
    if (canvasRef.current) canvasRef.current.style.transform = "";
  }, [map, speedGrid, dirGrid]);

  useEffect(()=>{ rebuild(); }, [rebuild]);
  useEffect(()=>{
    map.on("moveend zoomend", rebuild);
    return ()=>{ map.off("moveend zoomend", rebuild); };
  }, [map, rebuild]);

  // Pan tracking — keep transform alive until rebuild fires
  useEffect(()=>{
    const onMove=()=>{
      const canvas=canvasRef.current; const rc=renderCenterRef.current;
      if(!canvas||!rc) return;
      const p=map.latLngToContainerPoint([rc.lat,rc.lng] as [number,number]);
      canvas.style.transform=`translate(${p.x-cssCWRef.current/2}px,${p.y-cssCHRef.current/2}px)`;
    };
    map.on("move",onMove);
    return ()=>{ map.off("move",onMove); };
  }, [map]);

  // Draw tick
  const drawTick = useCallback((ctx: CanvasRenderingContext2D) => {
    const field=fieldRef.current; if(!field) return;
    const {w,h}=sizeRef.current; const p=pRef.current;
    const zoom=zoomRef.current; const ss=speedScaleRef.current;
    const fa=fadeAlpha(zoom); const ma=maxAge(zoom); const lw=lineWidth(zoom);
    const b=boundsRef.current;

    ctx.globalCompositeOperation="destination-in";
    ctx.fillStyle=`rgba(0,0,0,${fa})`; ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation="source-over";
    ctx.lineWidth=lw; ctx.lineCap="round";

    for(let i=0;i<p.x.length;i++){
      const x=p.x[i], y=p.y[i];
      if(x<b.x0-20||x>b.x1+20||y<b.y0-20||y>b.y1+20){ resetOne(p,i,b); continue; }
      const [vx,vy]=sampleVelocity(field,x,y);
      const spd=Math.hypot(vx,vy);
      if(p.age[i]>ma||spd<0.02){ resetOne(p,i,b); p.age[i]=0; continue; }

      // Scale velocity by zoom-dependent factor for consistent visual speed
      const svx=vx*ss, svy=vy*ss;
      const t=Math.min(1,spd*ss/2.5);
      const alpha=(0.3+t*0.65)*opacity;

      ctx.beginPath();
      ctx.strokeStyle=windColor(spd*ss,alpha);
      ctx.moveTo(p.px[i],p.py[i]);
      ctx.lineTo(x,y);
      ctx.stroke();

      p.px[i]=x; p.py[i]=y;
      p.x[i]=x+svx; p.y[i]=y+svy;
      p.age[i]++;
    }
  }, [opacity]);

  // Animation loop
  useEffect(()=>{
    aliveRef.current=true;
    const tick=()=>{
      if(!aliveRef.current) return;
      rafRef.current=requestAnimationFrame(tick);
      const c=canvasRef.current; if(!c||!fieldRef.current) return;
      const ctx=c.getContext("2d"); if(ctx) drawTick(ctx);
    };
    rafRef.current=requestAnimationFrame(tick);
    return ()=>{ aliveRef.current=false; if(rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [drawTick]);

  // Stop/start around pan/zoom
  useEffect(()=>{
    const stop=()=>{
      if(rafRef.current){cancelAnimationFrame(rafRef.current);rafRef.current=null;}
      const ctx=canvasRef.current?.getContext("2d");
      if(ctx) ctx.clearRect(0,0,sizeRef.current.w,sizeRef.current.h);
    };
    const start=()=>{
      if(!aliveRef.current||rafRef.current) return;
      const tick=()=>{
        if(!aliveRef.current) return;
        rafRef.current=requestAnimationFrame(tick);
        const c=canvasRef.current; if(!c||!fieldRef.current) return;
        const ctx=c.getContext("2d"); if(ctx) drawTick(ctx);
      };
      rafRef.current=requestAnimationFrame(tick);
    };
    map.on("movestart zoomstart",stop);
    map.on("moveend zoomend",    start);
    return ()=>{ map.off("movestart zoomstart",stop); map.off("moveend zoomend",start); };
  }, [map, drawTick]);

  return null;
}
