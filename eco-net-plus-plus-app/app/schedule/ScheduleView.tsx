"use client";

import TemperatureStepper from "@/app/components/TemperatureStepper";
import TimePicker from "@/app/components/TimePicker";
import { HEATER_MODES } from "@/app/config/heaterModes";
import type { HeaterMode } from "@rheem/shared";
import { Plus, RotateCcw, Split, X } from "lucide-react";
import { useMemo, useState } from "react";

export interface ScheduleSlot {
  id?: number;
  name: string;
  startTime: string;
  endTime: string;
  temperatureSetpoint: number;
  mode: string;
  recurrenceDays: number[];
  isActive: boolean;
}

interface TimeSlot {
  id: string;
  startTime: string;
  temperatureSetpoint: number;
  mode: HeaterMode;
}

interface DayBlock {
  id: string;
  label: string;
  eyebrow: string;
  recurrenceDays: number[];
  slots: TimeSlot[];
}

interface ScheduleViewProps {
  initialSlots?: ScheduleSlot[];
}

const weekdayNames: Record<number, string> = {
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
  0: "Sunday",
};

const weekdayShort: Record<number, string> = {
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
  0: "Sun",
};

function createDefaultBlocks(initialSlots: ScheduleSlot[] = []) {
  if (initialSlots.length === 0) {
    return [
      createBlock("weekdays", "WEEKDAYS", "Monday-Friday", [1, 2, 3, 4, 5]),
      createBlock("weekend", "SAT/SUN", "Saturday/Sunday", [6, 0]),
    ];
  }

  const groups = new Map<string, ScheduleSlot[]>();
  for (const slot of initialSlots) {
    const key = [...slot.recurrenceDays].sort().join(",");
    const existing = groups.get(key) ?? [];
    existing.push(slot);
    groups.set(key, existing);
  }

  return [...groups.entries()].map(([key, slots]) => {
    const recurrenceDays = key.split(",").map(Number);
    const label =
      recurrenceDays.length === 5 &&
      recurrenceDays.every((day) => [1, 2, 3, 4, 5].includes(day))
        ? "Monday-Friday"
        : recurrenceDays.length === 2 &&
            recurrenceDays.every((day) => [6, 0].includes(day))
          ? "Saturday/Sunday"
          : recurrenceDays.map((day) => weekdayNames[day]).join(", ");

    const eyebrow =
      recurrenceDays.length === 5
        ? "WEEKDAYS"
        : recurrenceDays.length === 2
          ? "SAT-SUN"
          : "CUSTOM";

    return {
      id: key,
      label,
      eyebrow,
      recurrenceDays,
      slots: [...slots]
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((slot) => ({
          id: `${key}-${slot.startTime}-${slot.id ?? "slot"}`,
          startTime: slot.startTime,
          temperatureSetpoint: slot.temperatureSetpoint,
          mode: normalizeMode(slot.mode),
        })),
    };
  });
}

function createBlock(
  id: string,
  eyebrow: string,
  label: string,
  recurrenceDays: number[],
) {
  return {
    id,
    eyebrow,
    label,
    recurrenceDays,
    slots: [
      {
        id: `${id}-morning`,
        startTime: id === "weekend" ? "08:00" : "06:00",
        temperatureSetpoint: 120,
        mode: "heatPump" as HeaterMode,
      },
      {
        id: `${id}-evening`,
        startTime: id === "weekend" ? "18:00" : "16:00",
        temperatureSetpoint: 140,
        mode: "electric" as HeaterMode,
      },
    ],
  };
}

function normalizeMode(mode: string): HeaterMode {
  if (
    mode === "off" ||
    mode === "vacation" ||
    mode === "energySaver" ||
    mode === "highDemand" ||
    mode === "electric" ||
    mode === "heatPump"
  ) {
    return mode;
  }

  if (mode === "heat_pump") return "heatPump";
  if (mode === "energy_saver") return "energySaver";
  if (mode === "high_demand") return "highDemand";
  return "heatPump";
}

function formatTime(time: string) {
  const [hourText, minuteText] = time.split(":");
  const hour = Number(hourText);
  if (!Number.isFinite(hour)) return time;
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minuteText ?? "00"} ${period}`;
}

function getBlockName(block: DayBlock, slot: TimeSlot) {
  const sorted = [...block.slots].sort((a, b) =>
    a.startTime.localeCompare(b.startTime),
  );
  const index = sorted.findIndex((item) => item.id === slot.id);

  const endTime =
    index >= 0 && index < sorted.length - 1
      ? sorted[index + 1].startTime
      : "23:59";

  const dayCode =
    block.recurrenceDays.length === 5 &&
    block.recurrenceDays.every((day) => [1, 2, 3, 4, 5].includes(day))
      ? "M-F"
      : block.recurrenceDays.length === 2 &&
          block.recurrenceDays.every((day) => [6, 0].includes(day))
        ? "Sat-Sun"
        : block.recurrenceDays.map((day) => weekdayShort[day]).join("/") ||
          "Custom";
  return `${dayCode} ${slot.startTime}-${endTime}`;
}

export default function ScheduleView({ initialSlots = [] }: ScheduleViewProps) {
  const [enabled, setEnabled] = useState(
    initialSlots.length === 0
      ? true
      : initialSlots.some((slot) => slot.isActive),
  );
  const [blocks, setBlocks] = useState<DayBlock[]>(() =>
    createDefaultBlocks(initialSlots),
  );
  const [saving, setSaving] = useState(false);

  const scheduleName = useMemo(
    () => blocks.map((block) => block.label).join(" / "),
    [blocks],
  );

  function splitBlock(blockId: string) {
    setBlocks((current) =>
      current.flatMap((block) => {
        if (block.id !== blockId) return [block];
        return block.recurrenceDays.map((day) => ({
          id: `day-${day}`,
          eyebrow: "INDIVIDUAL DAY",
          label: weekdayNames[day],
          recurrenceDays: [day],
          slots: block.slots.map((slot) => ({
            ...slot,
            id: `${day}-${slot.id}-${crypto.randomUUID()}`,
          })),
        }));
      }),
    );
  }

  function addSlot(blockId: string) {
    setBlocks((current) =>
      current.map((block) => {
        if (block.id !== blockId) return block;
        const latestHour =
          block.slots.length === 0
            ? 6
            : Math.min(
                23,
                Number(block.slots.at(-1)?.startTime.slice(0, 2) ?? "6") + 2,
              );
        const startTime = `${String(latestHour).padStart(2, "0")}:00`;
        return {
          ...block,
          slots: [
            ...block.slots,
            {
              id: `${block.id}-${crypto.randomUUID()}`,
              startTime,
              temperatureSetpoint: 120,
              mode: "heatPump" as HeaterMode,
            },
          ].sort((a, b) => a.startTime.localeCompare(b.startTime)),
        };
      }),
    );
  }

  function removeSlot(blockId: string, slotId: string) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === blockId
          ? {
              ...block,
              slots: block.slots.filter((slot) => slot.id !== slotId),
            }
          : block,
      ),
    );
  }

  function updateSlot(
    blockId: string,
    slotId: string,
    update: Partial<TimeSlot>,
  ) {
    setBlocks((current) =>
      current.map((block) =>
        block.id === blockId
          ? {
              ...block,
              slots: block.slots
                .map((slot) =>
                  slot.id === slotId ? { ...slot, ...update } : slot,
                )
                .sort((a, b) => a.startTime.localeCompare(b.startTime)),
            }
          : block,
      ),
    );
  }

  function resetSchedule() {
    setEnabled(true);
    setBlocks([
      createBlock("weekdays", "WEEKDAYS", "Monday-Friday", [1, 2, 3, 4, 5]),
      createBlock("weekend", "SAT-SUN", "Saturday/Sunday", [6, 0]),
    ]);
  }

  async function saveSchedule() {
    setSaving(true);
    try {
      const slots = blocks.flatMap((block) =>
        [...block.slots]
          .sort((a, b) => a.startTime.localeCompare(b.startTime))
          .map((slot) => {
            const sorted = [...block.slots].sort((a, b) =>
              a.startTime.localeCompare(b.startTime),
            );
            const index = sorted.findIndex((item) => item.id === slot.id);
            const endTime =
              index >= 0 && index < sorted.length - 1
                ? sorted[index + 1].startTime
                : "23:59";

            return {
              name: getBlockName(block, slot),
              startTime: slot.startTime,
              endTime,
              temperatureSetpoint: slot.temperatureSetpoint,
              mode: slot.mode,
              recurrenceDays: block.recurrenceDays,
              isActive: enabled,
            };
          }),
      );

      const response = await fetch("/api/schedules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, slots }),
      });
      if (!response.ok) {
        throw new Error("Failed to save schedule");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto min-h-[calc(100vh-76px)] w-full max-w-3xl px-4 pb-8 pt-16 sm:min-h-[calc(100vh-84px)] sm:px-6 sm:pt-20">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="text-text-tertiary text-xs font-semibold uppercase tracking-[0.16em]">
              Rheem
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              Schedule
            </h1>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled((value) => !value)}
            className={`mt-1 flex h-12 w-24 items-center rounded-full border px-2 transition-colors ${
              enabled
                ? "justify-end border-mode-heat-pump/40 bg-mode-heat-pump"
                : "justify-start border-white/10 bg-surface-raised"
            }`}
          >
            <span
              className={`mr-2 text-xs font-bold ${
                enabled ? "text-white" : "hidden"
              }`}
            >
              ON
            </span>
            <span className="h-9 w-9 rounded-full bg-white shadow-md" />
          </button>
        </div>

        <div className="mb-5 flex items-center justify-between">
          <span className="text-sm text-text-secondary">{scheduleName}</span>
          <button
            type="button"
            onClick={resetSchedule}
            className="flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-text-secondary transition-colors hover:border-white/20 hover:text-white"
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>

        <div className="space-y-4">
          {blocks.map((block) => (
            <section
              key={block.id}
              className="rounded-2xl border border-white/[0.08] bg-surface/55 p-4 sm:p-5"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-tertiary">
                    {block.eyebrow}
                  </div>
                  <h2 className="mt-1 text-xl font-semibold sm:text-2xl">
                    {block.label}
                  </h2>
                </div>
                {block.recurrenceDays.length > 1 && (
                  <button
                    type="button"
                    onClick={() => splitBlock(block.id)}
                    className="flex h-10 items-center gap-2 rounded-lg border border-mode-heat-pump/30 px-3 text-xs font-semibold text-accent transition-colors hover:border-mode-heat-pump/60 hover:bg-accent/5"
                  >
                    <Split size={15} />
                    <span className="hidden sm:inline">
                      Split into individual days
                    </span>
                    <span className="sm:hidden">Split</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {block.slots.map((slot) => {
                  const mode = HEATER_MODES[slot.mode];
                  return (
                    <div
                      key={slot.id}
                      className="grid grid-cols-[128px_82px_minmax(0,1fr)_36px] items-center gap-2 rounded-xl border border-white/[0.06] bg-background/25 p-2 sm:grid-cols-[140px_100px_minmax(0,1fr)_40px] sm:gap-3"
                    >
                      <div>
                        <span className="sr-only">Start time</span>
                        <TimePicker
                          value={slot.startTime}
                          onChange={(startTime) =>
                            updateSlot(block.id, slot.id, { startTime })
                          }
                        />
                      </div>

                      <TemperatureStepper
                        value={slot.temperatureSetpoint}
                        min={110}
                        max={140}
                        onChange={(temperatureSetpoint) =>
                          updateSlot(block.id, slot.id, {
                            temperatureSetpoint,
                          })
                        }
                      />

                      <label className="relative min-w-0">
                        <span className="sr-only">Mode</span>
                        <select
                          value={slot.mode}
                          onChange={(event) =>
                            updateSlot(block.id, slot.id, {
                              mode: event.target.value as HeaterMode,
                            })
                          }
                          className="h-12 w-full appearance-none rounded-lg border-0 bg-transparent pl-11 pr-2 text-sm font-semibold text-text-primary outline-none"
                          style={{ color: mode.color }}
                        >
                          {(
                            [
                              "off",
                              "vacation",
                              "energySaver",
                              "highDemand",
                              "electric",
                              "heatPump",
                            ] as HeaterMode[]
                          ).map((modeKey) => (
                            <option
                              key={modeKey}
                              value={modeKey}
                              style={{ color: "#f8fafc" }}
                            >
                              {HEATER_MODES[modeKey].label}
                            </option>
                          ))}
                        </select>
                        <span
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 [&>svg]:h-5 [&>svg]:w-5"
                          style={{ color: mode.color }}
                        >
                          {mode.icon}
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => removeSlot(block.id, slot.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-text-tertiary transition-colors hover:bg-white/[0.05] hover:text-white"
                        aria-label={`Remove ${formatTime(slot.startTime)} time slot`}
                      >
                        <X size={17} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => addSlot(block.id)}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-mode-heat-pump/50 text-sm font-semibold text-accent transition-colors hover:border-mode-heat-pump hover:bg-accent/5"
              >
                <Plus size={18} />
                Add time slot
              </button>
            </section>
          ))}
        </div>

        <button
          type="button"
          onClick={saveSchedule}
          disabled={saving}
          className="mt-5 h-12 w-full rounded-xl bg-accent text-sm font-semibold text-white shadow-[var(--shadow-circle)] transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Schedule"}
        </button>
      </div>
    </main>
  );
}
