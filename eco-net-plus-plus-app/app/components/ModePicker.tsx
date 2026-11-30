"use client";

import { HEATER_MODES } from "@/app/config/heaterModes";
import type { HeaterMode } from "@rheem/shared";
import { useEffect, useRef, useState } from "react";

const MODE_OPTIONS: HeaterMode[] = [
  "off",
  "vacation",
  "energySaver",
  "highDemand",
  "electric",
  "heatPump",
];

export default function ModePicker({
  value,
  onChange,
}: {
  value: HeaterMode;
  onChange: (value: HeaterMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const mode = HEATER_MODES[value];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  return (
    <div ref={pickerRef} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/[0.06] bg-background/30 px-2 text-sm font-semibold transition-colors hover:border-white/[0.12] sm:justify-start sm:px-3"
        style={{ color: mode.color }}
        aria-label={`Mode: ${mode.label}`}
        aria-expanded={open}
      >
        <span className="[&>svg]:h-5 [&>svg]:w-5">{mode.icon}</span>
        <span className="hidden sm:inline">{mode.label}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-52 rounded-xl border border-white/[0.10] bg-modal-surface p-2 shadow-modal">
          {MODE_OPTIONS.map((modeKey) => {
            const option = HEATER_MODES[modeKey];
            return (
              <button
                key={modeKey}
                type="button"
                onClick={() => {
                  onChange(modeKey);
                  setOpen(false);
                }}
                className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${
                  value === modeKey
                    ? "bg-white/[0.07]"
                    : "hover:bg-white/[0.05]"
                }`}
                style={{ color: option.color }}
              >
                <span className="[&>svg]:h-5 [&>svg]:w-5">{option.icon}</span>
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
