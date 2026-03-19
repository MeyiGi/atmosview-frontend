"use client";

import { useState, useCallback, useRef, useMemo } from "react";

import { DynamicMapCanvas }     from "@/components/map/DynamicMapCanvas";
import { FloatingTopBar }       from "@/components/map/FloatingTopBar";
import { FloatingVariableBar }  from "@/components/map/FloatingVariableBar";
import { GfsTimeControl, stepIso } from "@/components/map/FloatingTimeControl";
import { FloatingLegend }       from "@/components/map/FloatingLegend";
import { MapFetchingOverlay }   from "@/components/map/MapFetchingOverlay";
import { MapHoverTooltip }      from "@/components/map/MapHoverTooltip";
import { BasemapControl }       from "@/components/map/BasemapControl";
import { OpacityControl, MapErrorChip } from "@/components/map/FloatingDataPanel";

import { useWeatherGrid }       from "@/features/gfs/useWeatherGrid";
import { useMapKeyboard }       from "@/features/shared/useMapKeyboard";
import { useMapHover }          from "@/features/shared/useMapHover";
import { GFS_VARIABLES, getGfsVariable } from "@/lib/constants/variables";
import { computeAutoRange }     from "@/lib/gridRenderer";
import { getDefaultGfsTime, formatDisplayDateTime } from "@/lib/utils/datetime";
import type { GfsVariableId }   from "@/types/api";
import type { BasemapId }       from "@/components/map/BasemapControl";

/** Apply the same unit normalisation as gridRenderer so legend ticks are correct. */
function normaliseValue(v: number, colorScaleKey: string): number {
  if (colorScaleKey === "temperature" && v > 100) return v - 273.15;
  if (colorScaleKey === "pressure"    && v > 10_000) return v / 100;
  return v;
}

export default function GfsPage() {
  const [variable, setVariable]   = useState<GfsVariableId>("temperature");
  const [time, setTime]           = useState<string>(getDefaultGfsTime);
  const [opacity, setOpacity]     = useState<number>(0.75);
  const [basemap, setBasemap]     = useState<BasemapId>("satellite");
  const [dismissed, setDismissed] = useState(false);

  const containerRef  = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<any>(null);

  const descriptor = getGfsVariable(variable);

  const { grid, isLoading, error: fetchError, refetch } = useWeatherGrid(variable, time);
  const { grid: windSpeedGrid } = useWeatherGrid("wind_speed", time);
  const { grid: windDirGrid }   = useWeatherGrid("wind_direction", time);

  const hover = useMapHover(containerRef, leafletMapRef, grid);

  // Compute legend range from normalised data values
  const dataRange = useMemo((): [number, number] | undefined => {
    if (!grid) return undefined;
    const key  = descriptor.colorScaleKey;
    const flat = new Float32Array(grid.lats.length * grid.lons.length);
    let k = 0;
    for (const row of grid.values)
      for (const v of row)
        flat[k++] = v != null ? normaliseValue(v, key) : NaN;
    return computeAutoRange(flat, key);
  }, [grid, descriptor.colorScaleKey]);

  const handleFetch = useCallback(() => { setDismissed(false); refetch(); }, [refetch]);
  const handleVariableChange = useCallback((id: string) => {
    setVariable(id as GfsVariableId); setDismissed(false);
  }, []);

  useMapKeyboard({
    onStepBack:       () => setTime((t) => stepIso(t, -6)),
    onStepForward:    () => setTime((t) => stepIso(t, 6)),
    onBigStepBack:    () => setTime((t) => stepIso(t, -24)),
    onBigStepForward: () => setTime((t) => stepIso(t, 24)),
    onSelectIndex:    (i) => { const v = GFS_VARIABLES[i]; if (v) handleVariableChange(v.id); },
    onEscape:         () => setDismissed(true),
    enabled:          !isLoading,
  });

  return (
    <div className="relative w-full h-full" ref={containerRef}>
      <div className="absolute inset-0 z-0">
        <DynamicMapCanvas
          grid={grid}
          colorScaleKey={descriptor.colorScaleKey}
          opacity={opacity}
          basemap={basemap}
          windSpeedGrid={windSpeedGrid}
          windDirGrid={windDirGrid}
          onMapReady={(map) => { leafletMapRef.current = map; }}
        />
      </div>

      <MapFetchingOverlay isLoading={isLoading} label={`Loading ${descriptor.label}…`} />
      <FloatingTopBar
        mode="gfs"
        variableLabel={descriptor.label}
        timestamp={time ? formatDisplayDateTime(time) : ""}
        isLoading={isLoading}
        hasData={!!grid}
      />
      <FloatingVariableBar variables={GFS_VARIABLES} selected={variable} onChange={handleVariableChange} />
      <GfsTimeControl value={time} onChange={setTime} onFetch={handleFetch} isLoading={isLoading} />
      <FloatingLegend colorScaleKey={descriptor.colorScaleKey} label={descriptor.label} unit={descriptor.unit} dataRange={dataRange} />
      <OpacityControl value={opacity} onChange={setOpacity} />
      <BasemapControl selected={basemap} onChange={setBasemap} />
      <MapHoverTooltip state={hover} variableLabel={descriptor.label} unit={descriptor.unit} />
      {!!fetchError && !dismissed && (
        <MapErrorChip message={fetchError} onDismiss={() => setDismissed(true)} />
      )}
    </div>
  );
}
