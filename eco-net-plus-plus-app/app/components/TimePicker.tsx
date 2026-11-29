"use client";

import { useState } from "react";

export default function TimePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState<"hour" | "minute" | "period" | null>(null);
  const [hour24Text, minuteText = "00"] = value.split(":");
  const hour24 = Number(hour24Text);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;

  function update(hour: number, minute: number, nextPeriod: "AM" | "PM") {
    const nextHour24 =
      nextPeriod === "AM"
        ? hour === 12
          ? 0
          : hour
        : hour === 12
          ? 12
          : hour + 12;
    onChange(
      `${String(nextHour24).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
    );
  }

  return (
    <div className="relative grid h-12 grid-cols-[36px_6px_36px_44px] items-center rounded-lg border border-white/[0.06] bg-background/30 px-1">
      <button
        type="button"
        onClick={() => setOpen(open === "hour" ? null : "hour")}
        className="h-9 rounded-md text-center text-base font-semibold text-text-primary transition-colors hover:bg-white/[0.05]"
        aria-label="Edit hour"
      >
        {hour12}
      </button>
      <span className="-mt-0.5 text-center text-sm font-bold text-text-tertiary">:</span>
      <button
        type="button"
        onClick={() => setOpen(open === "minute" ? null : "minute")}
        className="h-9 rounded-md text-center text-base font-semibold text-text-primary transition-colors hover:bg-white/[0.05]"
        aria-label="Edit minutes"
      >
        {minuteText}
      </button>
      <button
        type="button"
        onClick={() => setOpen(open === "period" ? null : "period")}
        className="h-9 rounded-md text-xs font-bold text-accent transition-colors hover:bg-accent/10"
        aria-label="Edit AM or PM"
      >
        {period}
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-full min-w-36 rounded-xl border border-white/[0.10] bg-modal-surface p-2 shadow-modal">
          {open === "hour" && (
            <div className="grid grid-cols-4 gap-1">
              {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) =>
                <button
                  key={hour}
                  type="button"
                  onClick={() => {
                    update(hour, Number(minuteText), period);
                    setOpen(null);
                  }}
                  className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
                    hour === hour12
                      ? "bg-accent text-white"
                      : "text-text-secondary hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {hour}
                </button>
              )}
            </div>
          )}
          {open === "minute" && (
            <div className="grid grid-cols-2 gap-1">
              {[0, 15, 30, 45].map((minute) =>
                <button
                  key={minute}
                  type="button"
                  onClick={() => {
                    update(hour12, minute, period);
                    setOpen(null);
                  }}
                  className={`h-9 rounded-lg text-sm font-semibold transition-colors ${
                    Number(minuteText) === minute
                      ? "bg-accent text-white"
                      : "text-text-secondary hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {String(minute).padStart(2, "0")}
                </button>
              )}
            </div>
          )}
          {open === "period" && (
            <div className="grid grid-cols-2 gap-1">
              {(["AM", "PM"] as const).map((nextPeriod) =>
                <button
                  key={nextPeriod}
                  type="button"
                  onClick={() => {
                    update(hour12, Number(minuteText), nextPeriod);
                    setOpen(null);
                  }}
                  className={`h-9 rounded-lg text-sm font-bold transition-colors ${
                    period === nextPeriod
                      ? "bg-accent text-white"
                      : "text-text-secondary hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {nextPeriod}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
