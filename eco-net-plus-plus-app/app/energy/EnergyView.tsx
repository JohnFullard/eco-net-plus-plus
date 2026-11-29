"use client";

import { Info } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Range = "today" | "week" | "month";
type OperatingState = "idle" | "heatPump" | "electric" | "highDemand";

interface EnergyPoint {
  timestamp: string;
  timestampMs: number;
  currentA: number;
  powerW: number;
  cumulativeKwh?: number;
  upperTankTempF?: number;
  lowerTankTempF?: number;
  state: OperatingState;
}

interface EnergyResponse {
  start: string;
  end: string;
  chart: EnergyPoint[];
  summary: Array<{
    timestamp: string;
    kwh: number;
    idleHours: number;
    heatPumpHours: number;
    electricHours: number;
    highDemandHours: number;
    label: string;
  }>;
  bands: Array<{
    state: OperatingState;
    start: number;
    end: number;
  }>;
  totals: {
    totalKwh: number;
    heatPumpKwh: number;
    electricKwh: number;
    highDemandKwh: number;
    idleKwh: number;
  };
}

const stateColors: Record<OperatingState, string> = {
  idle: "#10B981",
  heatPump: "#0EA5E9",
  electric: "#FBBF24",
  highDemand: "#EF4444",
};

function formatAxisTime(timestampMs: number, range: Range) {
  const date = new Date(timestampMs);
  if (range === "today") {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: true,
    }).format(date);
  }

  if (range === "week") {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatSummaryDate(timestamp: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(timestamp));
}

function getAxisTicks(range: Range, startValue: string, endValue: string) {
  if (!startValue || !endValue) return [];

  const start = new Date(startValue);
  const end = new Date(endValue);

  if (range === "today") {
    const ticks: number[] = [];
    const duration = end.getTime() - start.getTime();

    for (let part = 0; part <= 4; part += 1) {
      ticks.push(start.getTime() + (duration * part) / 4);
    }
    return ticks;
  }

  if (range === "week") {
    const ticks: number[] = [];
    const duration = end.getTime() - start.getTime();

    for (let part = 0; part <= 6; part += 1) {
      ticks.push(start.getTime() + (duration * part) / 6);
    }
    return ticks;
  }

  const ticks: number[] = [];
  const duration = end.getTime() - start.getTime();
  for (let part = 0; part <= 4; part += 1) {
    ticks.push(start.getTime() + (duration * part) / 4);
  }
  return ticks;
}

export default function EnergyView() {
  const [range, setRange] = useState<Range>("today");
  const [data, setData] = useState<EnergyResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/energy?range=${range}`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load energy data");
        return response.json();
      })
      .then((payload: EnergyResponse) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  const chart = data?.chart ?? [];
  const summary = data?.summary ?? [];
  const axisTicks = useMemo(
    () => getAxisTicks(range, data?.start ?? "", data?.end ?? ""),
    [range, data?.start, data?.end],
  );

  const bands = data?.bands ?? [];
  const totals = data?.totals ?? {
    totalKwh: 0,
    heatPumpKwh: 0,
    electricKwh: 0,
    highDemandKwh: 0,
    idleKwh: 0,
  };

  const heatPumpPercent =
    totals.totalKwh > 0 ? (totals.heatPumpKwh / totals.totalKwh) * 100 : 0;
  const electricPercent =
    totals.totalKwh > 0 ? (totals.electricKwh / totals.totalKwh) * 100 : 0;
  const highDemandPercent =
    totals.totalKwh > 0 ? (totals.highDemandKwh / totals.totalKwh) * 100 : 0;

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto min-h-[calc(100vh-76px)] w-full max-w-5xl px-4 pb-8 pt-16 sm:min-h-[calc(100vh-84px)] sm:px-6 sm:pt-20">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-text-tertiary">
              Rheem
            </div>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              Energy
            </h1>
          </div>

          <div className="grid grid-cols-3 rounded-xl border border-white/[0.08] bg-surface/55 p-1">
            {(["today", "week", "month"] as Range[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  if (option === range) return;
                  setLoading(true);
                  setRange(option);
                }}
                className={`h-10 rounded-lg px-3 text-sm font-semibold capitalize transition-colors ${
                  range === option
                    ? "bg-accent text-white"
                    : "text-text-secondary hover:text-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <section className="rounded-2xl border border-white/[0.08] bg-surface/55 p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">
              {range === "today"
                ? "Cumulative Energy (kWh)"
                : "Operating Hours by Day"}
            </h2>
            <span className="text-xs text-text-tertiary">
              {loading ? "Loading..." : `${chart.length} samples`}
            </span>
          </div>

          <div className="h-72 w-full sm:h-80">
            {range === "week" || range === "month" ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="label"
                    stroke="rgba(170,181,196,0.7)"
                    tickLine={false}
                    axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                    interval={range === "month" ? 5 : 0}
                  />
                  <YAxis
                    domain={[0, 24]}
                    stroke="rgba(170,181,196,0.7)"
                    tick={{ fill: "#aab5c4", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    contentStyle={{
                      backgroundColor: "#263650",
                      border: "1px solid rgba(255,255,255,0.10)",
                      borderRadius: 12,
                    }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const day = payload[0]
                        .payload as EnergyResponse["summary"][number];
                      const entries = [
                        {
                          label: "Idle",
                          value: day.idleHours,
                          color: "#10B981",
                        },
                        {
                          label: "Heat Pump",
                          value: day.heatPumpHours,
                          color: "#0EA5E9",
                        },
                        {
                          label: "Electric",
                          value: day.electricHours,
                          color: "#FBBF24",
                        },
                        {
                          label: "High Demand",
                          value: day.highDemandHours,
                          color: "#EF4444",
                        },
                      ];
                      return (
                        <div className="rounded-lg border border-white/10 bg-surface px-3 py-2 shadow-xl">
                          <div className="mb-1 text-xs font-semibold text-white">
                            {formatSummaryDate(day.timestamp)}
                          </div>
                          {entries.map((entry) => (
                            <div
                              key={entry.label}
                              className="flex items-center justify-between gap-4 text-xs"
                            >
                              <span style={{ color: entry.color }}>
                                {entry.label}
                              </span>
                              <span className="font-semibold text-white">
                                {entry.value.toFixed(2)} hr
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="idleHours" stackId="hours" fill="#10B981" />
                  <Bar dataKey="heatPumpHours" stackId="hours" fill="#0EA5E9" />
                  <Bar dataKey="electricHours" stackId="hours" fill="#FBBF24" />
                  <Bar
                    dataKey="highDemandHours"
                    stackId="hours"
                    fill="#EF4444"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : chart.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chart}
                  margin={{ top: 8, right: 2, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="3 3"
                  />
                  {bands.map((band, index) =>
                    band.end > band.start ? (
                      <ReferenceArea
                        key={`${band.state}-${index}`}
                        x1={band.start}
                        x2={band.end}
                        fill={stateColors[band.state]}
                        fillOpacity={
                          band.state === "idle"
                            ? 0.1
                            : band.state === "electric"
                              ? 0.22
                              : 0.16
                        }
                        strokeOpacity={0}
                        ifOverflow="extendDomain"
                      />
                    ) : null,
                  )}
                  <XAxis
                    dataKey="timestampMs"
                    type="number"
                    scale="time"
                    domain={[
                      data?.start ? new Date(data.start).getTime() : "dataMin",
                      data?.end ? new Date(data.end).getTime() : "dataMax",
                    ]}
                    ticks={axisTicks}
                    tickFormatter={(value) =>
                      formatAxisTime(Number(value), range)
                    }
                    stroke="rgba(170,181,196,0.7)"
                    tickLine={false}
                    axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                    interval={0}
                    minTickGap={32}
                    tickMargin={8}
                  />
                  <YAxis
                    stroke="rgba(170,181,196,0.7)"
                    tick={{ fill: "#aab5c4", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                    tickCount={5}
                  />
                  <YAxis
                    yAxisId="temperature"
                    orientation="right"
                    domain={[50, 150]}
                    stroke="rgba(170,181,196,0.7)"
                    tick={{ fill: "#aab5c4", fontSize: 12 }}
                    tickFormatter={(value) => `${value}°`}
                    tickLine={false}
                    axisLine={false}
                    width={38}
                    tickCount={5}
                  />
                  <Tooltip
                    cursor={{ stroke: "rgba(255,255,255,0.18)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as EnergyPoint;
                      return (
                        <div className="rounded-lg border border-white/10 bg-surface px-3 py-2 shadow-xl">
                          <div className="text-xs text-text-secondary">
                            {formatAxisTime(point.timestampMs, range)}
                          </div>
                          <div className="mt-1 text-sm font-semibold text-white">
                            {point.cumulativeKwh?.toFixed(2) ?? "0.00"} kWh
                          </div>
                          {point.upperTankTempF != null && (
                            <div
                              className="mt-1 text-xs"
                              style={{ color: "#EF4444" }}
                            >
                              Upper: {point.upperTankTempF.toFixed(1)}°F
                            </div>
                          )}
                          {point.lowerTankTempF != null && (
                            <div
                              className="mt-0.5 text-xs"
                              style={{ color: "#A855F7" }}
                            >
                              Lower: {point.lowerTankTempF.toFixed(1)}°F
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Line
                    yAxisId="temperature"
                    type="monotone"
                    dataKey="upperTankTempF"
                    name="Upper Tank"
                    stroke="#EF4444"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{
                      r: 4,
                      fill: "#EF4444",
                      stroke: "#17243a",
                      strokeWidth: 2,
                    }}
                    connectNulls
                  />
                  <Line
                    yAxisId="temperature"
                    type="monotone"
                    dataKey="lowerTankTempF"
                    name="Lower Tank"
                    stroke="#A855F7"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{
                      r: 4,
                      fill: "#A855F7",
                      stroke: "#17243a",
                      strokeWidth: 2,
                    }}
                    connectNulls
                  />
                  <Line
                    yAxisId={0}
                    type="monotone"
                    dataKey="cumulativeKwh"
                    name="Energy Use"
                    stroke="#38BDF8"
                    strokeWidth={3}
                    dot={false}
                    activeDot={{
                      r: 5,
                      fill: "#38BDF8",
                      stroke: "#17243a",
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/10 text-sm text-text-secondary">
                {loading ? "Loading energy data..." : "Not enough samples yet"}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <LegendItem color="#10B981" label="Idle" marker="square" />
            <LegendItem color="#0EA5E9" label="Heat Pump" marker="square" />
            <LegendItem color="#FBBF24" label="Electric" marker="square" />
            <LegendItem color="#EF4444" label="High Demand" marker="square" />
            {range !== "week" && range !== "month" && (
              <>
                <LegendItem color="#38BDF8" label="Energy Use" marker="line" />
                <LegendItem color="#EF4444" label="Upper Tank" marker="line" />
                <LegendItem color="#A855F7" label="Lower Tank" marker="line" />
              </>
            )}

            <div className="group relative ml-auto">
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-full text-text-secondary transition-colors hover:border-white/30 hover:text-white"
                aria-label="Operating state definitions"
              >
                <Info size={15} />
              </button>
              <div className="pointer-events-none absolute bottom-full right-0 z-30 mb-2 hidden w-72 rounded-xl border border-white/10 bg-surface p-3 text-xs shadow-2xl group-hover:block group-focus-within:block">
                <div className="mb-2 font-semibold text-white">
                  Operating States
                </div>
                <ul className="space-y-1.5 text-text-secondary">
                  <li>
                    <span className="text-mode-energy-saver">●</span>{" "}
                    <strong>Idle</strong> — Nothing is running
                  </li>
                  <li>
                    <span className="text-mode-heat-pump">●</span>{" "}
                    <strong>Heat Pump</strong> — Compressor heating only
                  </li>
                  <li>
                    <span className="text-mode-electric">●</span>{" "}
                    <strong>Electric</strong> — A heating element is running
                  </li>
                  <li>
                    <span className="text-red-500">●</span>{" "}
                    <strong>High Demand</strong> — Heat pump and element run
                    together
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="relative mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MetricCard
            label="Idle Usage"
            value={totals.idleKwh}
            color="text-mode-energy-saver"
          />
          <MetricCard
            label="Heat Pump"
            value={totals.heatPumpKwh}
            color="text-mode-heat-pump"
          />
          <div className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-surface text-center shadow-[var(--shadow-circle)]">
            <svg
              className="absolute inset-[-5px] h-[76px] w-[76px] -rotate-90"
              viewBox="0 0 76 76"
              aria-hidden="true"
            >
              <circle
                cx="38"
                cy="38"
                r="34"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="6"
                strokeDasharray="53.38 213.52"
                strokeDashoffset="0"
              />
              <circle
                cx="38"
                cy="38"
                r="34"
                fill="none"
                stroke="#EF4444"
                strokeWidth="6"
                strokeDasharray="53.38 213.52"
                strokeDashoffset="-53.38"
              />
              <circle
                cx="38"
                cy="38"
                r="34"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="6"
                strokeDasharray="53.38 213.52"
                strokeDashoffset="-106.76"
              />
              <circle
                cx="38"
                cy="38"
                r="34"
                fill="none"
                stroke="#10B981"
                strokeWidth="6"
                strokeDasharray="53.38 213.52"
                strokeDashoffset="-160.14"
              />
            </svg>
            <span className="relative z-10 flex h-full w-full flex-col items-center justify-center text-center">
              <span className="block h-5 w-full text-center text-base font-semibold leading-5 text-white">
                {totals.totalKwh.toFixed(1)}
              </span>
              <span className="h-3 w-full text-center text-[9px] leading-3 text-text-secondary">
                kWh
              </span>
            </span>
          </div>
          <MetricCard
            label="Heating Elements"
            value={totals.electricKwh}
            color="text-mode-electric"
          />
          <MetricCard
            label="High Demand"
            value={totals.highDemandKwh}
            color="text-red-500"
          />
        </section>

        <section className="mt-4 rounded-2xl border border-white/[0.08] bg-surface/55 p-4 sm:p-5">
          <h2 className="mb-4 text-sm font-semibold">Energy Breakdown</h2>
          <div className="flex h-4 overflow-hidden rounded-full bg-white/[0.05]">
            {(totals.idleKwh / totals.totalKwh) * 100 > 0 && (
              <div
                className="bg-mode-energy-saver"
                style={{
                  width: `${(totals.idleKwh / totals.totalKwh) * 100}%`,
                }}
              />
            )}
            {heatPumpPercent > 0 && (
              <div
                className="bg-mode-heat-pump"
                style={{ width: `${heatPumpPercent}%` }}
              />
            )}
            {electricPercent > 0 && (
              <div
                className="bg-mode-electric"
                style={{ width: `${electricPercent}%` }}
              />
            )}
            {highDemandPercent > 0 && (
              <div
                className="bg-red-500"
                style={{ width: `${highDemandPercent}%` }}
              />
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <BreakdownItem
              color="#10B981"
              label="Idle"
              kwh={totals.idleKwh}
              percent={
                totals.totalKwh > 0
                  ? (totals.idleKwh / totals.totalKwh) * 100
                  : 0
              }
            />
            <BreakdownItem
              color="#0EA5E9"
              label="Heat Pump"
              kwh={totals.heatPumpKwh}
              percent={heatPumpPercent}
            />
            <BreakdownItem
              color="#FBBF24"
              label="Heating Elements"
              kwh={totals.electricKwh}
              percent={electricPercent}
            />
            <BreakdownItem
              color="#EF4444"
              label="High Demand"
              kwh={totals.highDemandKwh}
              percent={highDemandPercent}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

function LegendItem({
  color,
  label,
  marker = "line",
}: {
  color: string;
  label: string;
  marker?: "square" | "line";
}) {
  return (
    <div className="flex items-center gap-2 text-xs text-text-secondary">
      {marker === "square" ? (
        <span
          className="h-3 w-3 rounded-[2px]"
          style={{ backgroundColor: color }}
        />
      ) : (
        <span
          className="h-0.5 w-4 rounded-full"
          style={{ backgroundColor: color }}
        />
      )}
      {label}
    </div>
  );
}

function MetricCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex min-h-24 flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-surface/55 p-4 text-center">
      <div className="text-xs text-text-secondary">{label}</div>
      <div className={`mt-1 text-2xl font-semibold sm:text-3xl ${color}`}>
        {value.toFixed(1)}{" "}
        <span className="text-sm font-normal text-text-secondary">kWh</span>
      </div>
    </div>
  );
}

function BreakdownItem({
  color,
  label,
  kwh,
  percent,
}: {
  color: string;
  label: string;
  kwh: number;
  percent: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="h-3 w-3 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <div>
        <div className="text-sm text-text-secondary">{label}</div>
        <div className="mt-0.5 text-sm font-semibold text-white">
          {kwh.toFixed(1)} kWh
          <span className="ml-2 text-text-secondary">
            {percent.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}
