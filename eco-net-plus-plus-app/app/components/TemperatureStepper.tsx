"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";

export default function TemperatureStepper({
  value,
  min = 110,
  max = 140,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const presets = Array.from(
    { length: Math.floor((max - min) / 5) + 1 },
    (_, index) => min + index * 5,
  );

  return (
    <div className="relative grid h-12 grid-cols-[28px_1fr_28px] items-center rounded-lg border border-white/[0.06] bg-background/30 px-1">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="flex h-9 w-7 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        aria-label="Decrease setpoint"
      >
        <Minus size={14} />
      </button>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="h-9 rounded-md text-center text-lg font-semibold text-text-primary transition-colors hover:bg-white/[0.05]"
        aria-label={`Choose setpoint; current value ${value} degrees Fahrenheit`}
        aria-expanded={open}
      >
        {value}°
      </button>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="flex h-9 w-7 items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        aria-label="Increase setpoint"
      >
        <Plus size={14} />
      </button>
      {open && (
        <div className="absolute left-1/2 top-[calc(100%+8px)] z-40 w-48 -translate-x-1/2 rounded-xl border border-white/[0.10] bg-modal-surface p-2 shadow-modal">
          <div className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-text-tertiary">
            Setpoint
          </div>
          <div className="grid grid-cols-2 gap-1">
            {presets.map((temperature) => (
              <button
                key={temperature}
                type="button"
                onClick={() => {
                  onChange(temperature);
                  setOpen(false);
                }}
                className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
                  value === temperature
                    ? "bg-accent text-white"
                    : "text-text-secondary hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {temperature}°
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
