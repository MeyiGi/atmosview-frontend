"use client";

/**
 * components/weather/MapViewer.tsx
 * Central PNG map display with loading, error, and zoom states.
 */

import Image from "next/image";
import { RefreshCw, Download, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { MapSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/StatusDot";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

type MapViewerProps = {
  imageUrl: string | null;
  isLoading: boolean;
  error: string | null;
  onRefresh?: () => void;
  variableLabel?: string;
  variableUnit?: string;
  timestamp?: string;
  className?: string;
};

export function MapViewer({
  imageUrl,
  isLoading,
  error,
  onRefresh,
  variableLabel,
  variableUnit,
  timestamp,
  className,
}: MapViewerProps) {
  return (
    <div
      className={cn(
        "relative w-full rounded-xl overflow-hidden",
        "bg-[#060B14] border border-[#1A2940]",
        "shadow-[0_4px_32px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1A2940] bg-[#0D1626]/60">
        <div className="flex items-center gap-2">
          {variableLabel && (
            <span className="text-xs font-display font-semibold text-[#F0F6FF]">
              {variableLabel}
            </span>
          )}
          {variableUnit && (
            <Badge variant="dim" size="sm">
              {variableUnit}
            </Badge>
          )}
          {timestamp && (
            <span className="text-[10px] font-mono text-[#4A6580] ml-1">
              {timestamp}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {imageUrl && (
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7"
              aria-label="Download map"
              onClick={() => {
                const a = document.createElement("a");
                a.href = imageUrl;
                a.download = `${variableLabel ?? "map"}-${Date.now()}.png`;
                a.click();
              }}
            >
              <Download className="w-3.5 h-3.5" />
            </Button>
          )}
          {onRefresh && (
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7"
              aria-label="Refresh map"
              onClick={onRefresh}
              disabled={isLoading}
            >
              <RefreshCw
                className={cn("w-3.5 h-3.5", isLoading && "animate-spin")}
              />
            </Button>
          )}
        </div>
      </div>

      {/* Map area */}
      <div className="relative aspect-[4/3] w-full">
        {isLoading && <MapSkeleton className="rounded-none border-0" />}

        {error && !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <ErrorState
              title="Map unavailable"
              message={error}
              onRetry={onRefresh}
            />
          </div>
        )}

        {imageUrl && !isLoading && !error && (
          <Image
            src={imageUrl}
            alt={`${variableLabel ?? "Weather"} map${timestamp ? ` at ${timestamp}` : ""}`}
            fill
            className="object-contain animate-fade-in-scale"
            unoptimized // blob URLs are not Next.js-optimizable
            priority
          />
        )}

        {!imageUrl && !isLoading && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Maximize2 className="w-8 h-8 text-[#1A2940]" />
            <p className="text-xs text-[#4A6580] font-mono">
              Select a variable and time to render
            </p>
          </div>
        )}
      </div>

      {/* Footer legend hint */}
      {imageUrl && !isLoading && (
        <div className="px-4 py-2.5 border-t border-[#1A2940] bg-[#0D1626]/40">
          <p className="text-[10px] font-mono text-[#4A6580] text-center">
            Region: Central Asia · 35–55°N, 50–90°E
          </p>
        </div>
      )}
    </div>
  );
}
