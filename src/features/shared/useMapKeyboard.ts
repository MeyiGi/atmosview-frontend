"use client";

/**
 * features/shared/useMapKeyboard.ts
 *
 * Global keyboard shortcut hook for the map pages.
 * Registers shortcuts when the hook is mounted; cleans up on unmount.
 *
 * Shortcuts:
 *  ArrowLeft  / ArrowRight  — step time backward / forward (GFS) or prev/next WRF frame
 *  Shift+Left / Shift+Right — step time ±24h (GFS only)
 *  1–9                       — select variable by index
 *  Space                     — toggle WRF playback (optional)
 *  Escape                    — call onEscape (e.g. dismiss error)
 *
 * Shortcuts are suppressed when focus is inside an <input>, <select>, or
 * <textarea> so typing in the datetime field still works normally.
 */

import { useEffect, useCallback } from "react";

type UseMapKeyboardOptions = {
  /** Called when ArrowLeft is pressed (no shift) */
  onStepBack?: () => void;
  /** Called when ArrowRight is pressed (no shift) */
  onStepForward?: () => void;
  /** Called when Shift+ArrowLeft is pressed */
  onBigStepBack?: () => void;
  /** Called when Shift+ArrowRight is pressed */
  onBigStepForward?: () => void;
  /** Called when a digit 1–9 is pressed */
  onSelectIndex?: (index: number) => void;
  /** Called when Space is pressed */
  onPlayPause?: () => void;
  /** Called when Escape is pressed */
  onEscape?: () => void;
  /** Set to false to temporarily disable all shortcuts */
  enabled?: boolean;
};

function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "select" ||
    tag === "textarea" ||
    el.isContentEditable
  );
}

export function useMapKeyboard({
  onStepBack,
  onStepForward,
  onBigStepBack,
  onBigStepForward,
  onSelectIndex,
  onPlayPause,
  onEscape,
  enabled = true,
}: UseMapKeyboardOptions): void {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;
      if (isTypingTarget(e.target)) return;

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          if (e.shiftKey) onBigStepBack?.();
          else onStepBack?.();
          break;

        case "ArrowRight":
          e.preventDefault();
          if (e.shiftKey) onBigStepForward?.();
          else onStepForward?.();
          break;

        case " ":
          e.preventDefault();
          onPlayPause?.();
          break;

        case "Escape":
          onEscape?.();
          break;

        default: {
          // Digit keys 1–9 → select variable by 0-based index
          const digit = parseInt(e.key, 10);
          if (!isNaN(digit) && digit >= 1 && digit <= 9) {
            e.preventDefault();
            onSelectIndex?.(digit - 1);
          }
        }
      }
    },
    [
      enabled,
      onStepBack,
      onStepForward,
      onBigStepBack,
      onBigStepForward,
      onSelectIndex,
      onPlayPause,
      onEscape,
    ]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);
}
