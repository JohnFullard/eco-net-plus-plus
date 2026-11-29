"use client";

import { CalendarDays, Clock3, Palmtree, RotateCcw } from "lucide-react";
import { useState } from "react";

interface VacationViewProps {
  initialEnabled?: boolean;
  initialDepartureDate?: string;
  initialReturnDate?: string;
  initialToday?: string;
}

function formatDate(dateValue: string) {
  if (!dateValue) return "";
  const date = new Date(`${dateValue}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function VacationView({
  initialEnabled = false,
  initialDepartureDate = "",
  initialReturnDate = "",
  initialToday = "",
}: VacationViewProps) {
  const [today] = useState(initialToday || initialDepartureDate);
  const [enabled, setEnabled] = useState(initialEnabled);
  const [startMode, setStartMode] = useState<"now" | "future">(
    initialDepartureDate ? "future" : "now",
  );
  const [departureDate, setDepartureDate] = useState(
    initialDepartureDate || today,
  );
  const [returnDate, setReturnDate] = useState(initialReturnDate);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function resetVacation() {
    setEnabled(false);
    setStartMode("now");
    setDepartureDate(today);
    setReturnDate("");
    setSaved(false);
  }

  async function saveVacation() {
    setSaving(true);
    setSaved(false);
    try {
      const response = await fetch("/api/vacation", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isActive: enabled,
          departureDate:
            enabled && startMode === "future"
              ? departureDate
              : enabled
                ? today
                : undefined,
          returnDate: enabled && returnDate ? returnDate : undefined,
        }),
      });
      if (!response.ok) throw new Error("Failed to save vacation plan");
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto min-h-[calc(100vh-76px)] w-full max-w-3xl px-4 pb-8 pt-16 sm:min-h-[calc(100vh-84px)] sm:px-6 sm:pt-20">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-text-tertiary">
              Rheem
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              Vacation
            </h1>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => {
              setEnabled((value) => !value);
              setSaved(false);
            }}
            className={`mt-1 flex h-12 w-24 items-center rounded-full border px-2 transition-colors ${
              enabled
                ? "justify-end border-mode-vacation/40 bg-mode-vacation"
                : "justify-start border-white/10 bg-surface-raised"
            }`}
          >
            {enabled && (
              <span className="mr-2 text-xs font-bold text-white">ON</span>
            )}
            <span className="h-9 w-9 rounded-full bg-white shadow-md" />
          </button>
        </div>

        {!enabled ? (
          <section className="rounded-2xl border border-white/[0.08] bg-surface/55 p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-mode-vacation/10 text-mode-vacation">
                <Palmtree size={28} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Vacation mode is off</h2>
                <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                  Turn it on to choose when vacation heating should begin.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <div className="space-y-4">
            <section className="rounded-2xl border border-white/[0.08] bg-surface/55 p-5 sm:p-6">
              <div className="mb-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-tertiary">
                  Departure
                </div>
                <h2 className="mt-1 text-xl font-semibold">
                  When does vacation mode begin?
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStartMode("now")}
                  className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border transition-colors ${
                    startMode === "now"
                      ? "border-mode-vacation bg-mode-vacation/10 text-mode-vacation"
                      : "border-white/[0.08] text-text-secondary hover:border-white/20"
                  }`}
                >
                  <Clock3 size={20} />
                  <span className="text-sm font-semibold">Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStartMode("future")}
                  className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border transition-colors ${
                    startMode === "future"
                      ? "border-mode-vacation bg-mode-vacation/10 text-mode-vacation"
                      : "border-white/[0.08] text-text-secondary hover:border-white/20"
                  }`}
                >
                  <CalendarDays size={20} />
                  <span className="text-sm font-semibold">Future date</span>
                </button>
              </div>

              {startMode === "future" && (
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-medium text-text-secondary">
                    Departure date
                  </span>
                  <input
                    type="date"
                    min={today}
                    value={departureDate}
                    onChange={(event) => setDepartureDate(event.target.value)}
                    className="h-14 w-full rounded-xl border border-white/[0.08] bg-background/25 px-4 text-base font-semibold text-text-primary outline-none [color-scheme:dark] focus:border-mode-vacation"
                  />
                </label>
              )}
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-surface/55 p-5 sm:p-6">
              <div className="mb-4">
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-tertiary">
                  Return
                </div>
                <h2 className="mt-1 text-xl font-semibold">
                  Optional end date
                </h2>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-text-secondary">
                  Return date
                </span>
                <input
                  type="date"
                  min={startMode === "future" ? departureDate : today}
                  value={returnDate}
                  onChange={(event) => setReturnDate(event.target.value)}
                  className="h-14 w-full rounded-xl border border-white/[0.08] bg-background/25 px-4 text-base font-semibold text-text-primary outline-none [color-scheme:dark] focus:border-mode-vacation"
                />
              </label>

              {returnDate ? (
                <p className="mt-3 rounded-xl border border-mode-vacation/15 bg-mode-vacation/5 px-4 py-3 text-sm leading-relaxed text-text-secondary">
                  On{" "}
                  <span className="font-semibold text-mode-vacation">
                    {formatDate(returnDate)}
                  </span>
                  , EcoNet++ will return the water heater to its normal
                  schedule.
                </p>
              ) : (
                <p className="mt-3 rounded-xl border border-white/[0.06] bg-background/20 px-4 py-3 text-sm leading-relaxed text-text-secondary">
                  No end date means vacation mode will remain active
                  indefinitely.
                </p>
              )}
            </section>
          </div>
        )}

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={resetVacation}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-text-secondary transition-colors hover:border-white/20 hover:text-white"
          >
            <RotateCcw size={16} />
            Reset
          </button>
          <button
            type="button"
            onClick={saveVacation}
            disabled={saving}
            className="h-12 flex-1 rounded-xl bg-mode-vacation text-sm font-semibold text-white shadow-[var(--shadow-circle)] transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
          >
            {saving ? "Saving..." : saved ? "Saved" : "Save Vacation"}
          </button>
        </div>
      </div>
    </main>
  );
}
