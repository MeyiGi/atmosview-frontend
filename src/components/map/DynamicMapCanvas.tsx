"use client";

import dynamic from "next/dynamic";
import type { WeatherGridData } from "@/types/api";
import type { BasemapId } from "./BasemapControl";

export type MapCanvasProps = {
  grid:            WeatherGridData | null;
  colorScaleKey:   string;
  opacity:         number;
  basemap:         BasemapId;
  windSpeedGrid?:  WeatherGridData | null;
  windDirGrid?:    WeatherGridData | null;
  particleOpacity?: number;
  onMapReady?:     (map: any) => void;
};

function Loading() {
  return (
    <div className="w-full h-full bg-[#04080e] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border border-sky-400/20 animate-ping" />
          <div className="absolute inset-1 rounded-full border border-sky-400/40 animate-ping [animation-delay:0.3s]" />
          <div className="absolute inset-2 rounded-full border border-sky-400/60" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-sky-400" />
          </div>
        </div>
        <p className="text-[11px] font-mono-ui text-[#3a5570] tracking-[0.2em] uppercase">
          Initialising map
        </p>
      </div>
    </div>
  );
}

export const DynamicMapCanvas = dynamic<MapCanvasProps>(
  () => import("./MapCanvas").then((m) => m.MapCanvas),
  { ssr: false, loading: Loading }
);
