"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";

import { DynamicMapCanvas }    from "@/components/map/DynamicMapCanvas";
import { FloatingTopBar }      from "@/components/map/FloatingTopBar";
import { FloatingVariableBar } from "@/components/map/FloatingVariableBar";
import { WrfTimeControl }      from "@/components/map/FloatingTimeControl";
import { FloatingLegend }      from "@/components/map/FloatingLegend";
import { MapFetchingOverlay }  from "@/components/map/MapFetchingOverlay";
import { MapHoverTooltip }     from "@/components/map/MapHoverTooltip";
import { BasemapControl }      from "@/components/map/BasemapControl";
import { OpacityControl, MapErrorChip } from "@/components/map/FloatingDataPanel";

import { useWrfGrid }          from "@/features/wrf/useWrfGrid";
import { useWrfMeta }          from "@/features/wrf/hooks";
import { useMapKeyboard }      from "@/features/shared/useMapKeyboard";
import { useMapHover }         from "@/features/shared/useMapHover";
import { WRF_VARIABLES, getWrfVariable } from "@/lib/constants/variables";
import { computeAutoRange }    from "@/lib/gridRenderer";
import { formatWrfTimestamp }  from "@/lib/utils/datetime";
import type { WrfMetricId }    from "@/types/api";
import type { PlaybackSpeed }  from "@/components/map/FloatingTimeControl";
import type { BasemapId }      from "@/components/map/BasemapControl";

function normaliseValue(v: number, colorScaleKey: string): number {
  if (colorScaleKey === "temperature" && v > 100) return v - 273.15;
  if (colorScaleKey === "pressure"    && v > 10_000) return v / 100;
  return v;
}

export default function WrfPage() {
  const [metric, setMetric]             = useState<WrfMetricId>("temperature");
  const [selectedTime, setSelectedTime] = useState<string | undefined>(undefined);
  const [opacity, setOpacity]           = useState<number>(0.75);
  const [basemap, setBasemap]           = useState<BasemapId>("satellite");
  const [dismissed, setDismissed]       = useState(false);
  const [isPlaying, setIsPlaying]       = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1000);

  const containerRef  = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<any>(null);

  const descriptor = getWrfVariable(metric);
  const { grid, isLoading, error: fetchError, refetch } = useWrfGrid(metric, selectedTime);
  const { meta, isLoading: metaLoading } = useWrfMeta();
  const { grid: windGrid }    = useWrfGrid("wind", selectedTime);
  const { grid: windDirGrid } = useWrfGrid("wind_direction", selectedTime);

  const hover = useMapHover(containerRef, leafletMapRef, grid);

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

  const allItems = useMemo(() => [
    { value: undefined as string | undefined },
    ...(meta?.available_times ?? []).map((t) => ({ value: t })),
  ], [meta]);

  const currentIndex = useMemo(() =>
    selectedTime ? Math.max(0, allItems.findIndex((i) => i.value === selectedTime)) : 0,
    [selectedTime, allItems]
  );

  const goToIndex = useCallback((index: number) => {
    const c = Math.max(0, Math.min(index, allItems.length - 1));
    setSelectedTime(allItems[c]?.value);
  }, [allItems]);

  const ciRef = useRef(currentIndex);
  const totRef = useRef(allItems.length);
  useEffect(() => { ciRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { totRef.current = allItems.length; }, [allItems.length]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      const next = ciRef.current + 1;
      if (next >= totRef.current) { setIsPlaying(false); return; }
      goToIndex(next);
    }, playbackSpeed);
    return () => clearInterval(id);
  }, [isPlaying, playbackSpeed, goToIndex]);

  useEffect(() => {
    if (isPlaying && currentIndex >= allItems.length - 1) setIsPlaying(false);
  }, [isPlaying, currentIndex, allItems.length]);

  const handleFetch = useCallback(() => { setDismissed(false); refetch(); }, [refetch]);
  const handleMetricChange = useCallback((id: string) => {
    setMetric(id as WrfMetricId); setDismissed(false); setIsPlaying(false);
  }, []);

  useMapKeyboard({
    onStepBack:    () => goToIndex(currentIndex - 1),
    onStepForward: () => goToIndex(currentIndex + 1),
    onSelectIndex: (i) => { const v = WRF_VARIABLES[i]; if (v) handleMetricChange(v.id); },
    onPlayPause:   () => setIsPlaying((p) => !p),
    onEscape:      () => setDismissed(true),
    enabled:       !isLoading,
  });

  return (
    <div className="relative w-full h-full" ref={containerRef}>
      <div className="absolute inset-0 z-0">
        <DynamicMapCanvas
          grid={grid}
          colorScaleKey={descriptor.colorScaleKey}
          opacity={opacity}
          basemap={basemap}
          windSpeedGrid={windGrid}
          windDirGrid={windDirGrid}
          onMapReady={(map) => { leafletMapRef.current = map; }}
        />
      </div>

      <MapFetchingOverlay isLoading={isLoading} label={`Loading ${descriptor.label}…`} />
      <FloatingTopBar mode="wrf" variableLabel={descriptor.label} timestamp={selectedTime ? formatWrfTimestamp(selectedTime) : "Latest available"} isLoading={isLoading} hasData={!!grid} />
      <FloatingVariableBar variables={WRF_VARIABLES} selected={metric} onChange={handleMetricChange} />
      <WrfTimeControl
        availableTimes={meta?.available_times ?? []}
        selectedTime={selectedTime}
        onSelect={setSelectedTime}
        onFetch={handleFetch}
        isLoading={isLoading}
        metaLoading={metaLoading}
        isPlaying={isPlaying}
        playbackSpeed={playbackSpeed}
        onPlayPause={() => setIsPlaying((p) => !p)}
        onSpeedChange={setPlaybackSpeed}
      />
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
