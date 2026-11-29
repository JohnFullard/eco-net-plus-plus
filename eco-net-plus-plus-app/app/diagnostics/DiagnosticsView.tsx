"use client";

import {
  ArrowDown,
  ArrowUp,
  Clock3,
  Cpu,
  Droplets,
  Fan,
  Flame,
  Funnel,
  House,
  Thermometer,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

interface TelemetryData {
  model: string | null;
  serialNumber: string | null;
  firmwareVersion: string | null;
  unitType: string | null;
  suctionTemp: string | null;
  evaporatorTemp: string | null;
  ambientTemp: string | null;
  dischargeTemp: string | null;
  upperHeatingElementTotalRuntime: number | null;
  lowerHeatingElementTotalRuntime: number | null;
  fanLowSpeedRuntime: number | null;
  fanHighSpeedRuntime: number | null;
  compressorRuntime: number | null;
  lastUpdated: Date | string | null;
}

interface DiagnosticsViewProps {
  initialDeviceName?: string;
  initialTelemetry?: Partial<TelemetryData> | null;
}

function formatTemperature(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "--";
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toFixed(1)}°F` : "--";
}

function formatRuntime(value: number | null | undefined) {
  if (value === null || value === undefined) return "--";
  return `${Math.round(value).toLocaleString()} h`;
}

export default function DiagnosticsView({
  initialDeviceName = "Rheem Water Heater",
  initialTelemetry,
}: DiagnosticsViewProps) {
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    model: initialTelemetry?.model ?? null,
    serialNumber: initialTelemetry?.serialNumber ?? null,
    firmwareVersion: initialTelemetry?.firmwareVersion ?? null,
    unitType: initialTelemetry?.unitType ?? null,
    suctionTemp: initialTelemetry?.suctionTemp ?? null,
    evaporatorTemp: initialTelemetry?.evaporatorTemp ?? null,
    ambientTemp: initialTelemetry?.ambientTemp ?? null,
    dischargeTemp: initialTelemetry?.dischargeTemp ?? null,
    upperHeatingElementTotalRuntime:
      initialTelemetry?.upperHeatingElementTotalRuntime ?? null,
    lowerHeatingElementTotalRuntime:
      initialTelemetry?.lowerHeatingElementTotalRuntime ?? null,
    fanLowSpeedRuntime: initialTelemetry?.fanLowSpeedRuntime ?? null,
    fanHighSpeedRuntime: initialTelemetry?.fanHighSpeedRuntime ?? null,
    compressorRuntime: initialTelemetry?.compressorRuntime ?? null,
    lastUpdated: initialTelemetry?.lastUpdated ?? null,
  });
  const [deviceName] = useState(initialDeviceName);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      try {
        const telemetryResponse = await fetch("/api/diagnostics/telemetry", {
          cache: "no-store",
        });

        if (!telemetryResponse.ok) return;
        const payload = await telemetryResponse.json();
        if (cancelled || !payload.telemetry) return;

        setTelemetry({
          model: payload.telemetry.model ?? null,
          serialNumber: payload.telemetry.serialNumber ?? null,
          firmwareVersion: payload.telemetry.firmwareVersion ?? null,
          unitType: payload.telemetry.unitType ?? null,
          suctionTemp: payload.telemetry.suctionTemp ?? null,
          evaporatorTemp: payload.telemetry.evaporatorTemp ?? null,
          ambientTemp: payload.telemetry.ambientTemp ?? null,
          dischargeTemp: payload.telemetry.dischargeTemp ?? null,
          upperHeatingElementTotalRuntime:
            payload.telemetry.upperHeatingElementTotalRuntime ?? null,
          lowerHeatingElementTotalRuntime:
            payload.telemetry.lowerHeatingElementTotalRuntime ?? null,
          fanLowSpeedRuntime: payload.telemetry.fanLowSpeedRuntime ?? null,
          fanHighSpeedRuntime: payload.telemetry.fanHighSpeedRuntime ?? null,
          compressorRuntime: payload.telemetry.compressorRuntime ?? null,
          lastUpdated: payload.telemetry.lastUpdated ?? null,
        });
      } catch {
        // Preserve the last known diagnostics if the refresh fails.
      }
    };
    refresh();
    const interval = window.setInterval(refresh, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  return (
    <main className="min-h-screen bg-background text-text-primary">
      <div className="mx-auto min-h-[calc(100vh-76px)] w-full max-w-3xl px-4 pb-8 pt-16 sm:min-h-[calc(100vh-84px)] sm:px-6 sm:pt-20">
        <div className="mb-6">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-text-tertiary">
            {deviceName}
          </div>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Diagnostics
          </h1>
        </div>

        <section className="rounded-2xl border border-white/[0.08] bg-surface/55 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Cpu size={22} />
              </div>
              <h2 className="text-lg font-semibold">Device</h2>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-mode-energy-saver/25 bg-mode-energy-saver/10 px-3 py-1.5 text-xs font-semibold text-mode-energy-saver">
              <span className="h-2 w-2 rounded-full bg-mode-energy-saver" />
              Connected
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            <DeviceField label="Model" value={telemetry.model} />
            <DeviceField label="Unit Type" value={telemetry.unitType} />
            <DeviceField label="Serial Number" value={telemetry.serialNumber} />
            <DeviceField
              label="Firmware Version"
              value={telemetry.firmwareVersion}
            />
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-white/[0.08] bg-surface/55 p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mode-heat-pump/10 text-mode-heat-pump">
              <Thermometer size={22} />
            </div>
            <h2 className="text-lg font-semibold">Temperature</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TemperatureCard
              label="Suction"
              value={formatTemperature(telemetry.suctionTemp)}
              icon={<Funnel size={24} />}
              color="#38BDF8"
            />
            <TemperatureCard
              label="Evaporator"
              value={formatTemperature(telemetry.evaporatorTemp)}
              icon={<Waves size={24} />}
              color="#10B981"
            />
            <TemperatureCard
              label="Ambient"
              value={formatTemperature(telemetry.ambientTemp)}
              icon={<House size={24} />}
              color="#FBBF24"
            />
            <TemperatureCard
              label="Discharge"
              value={formatTemperature(telemetry.dischargeTemp)}
              icon={<Droplets size={24} />}
              color="#EF4444"
            />
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-white/[0.08] bg-surface/55 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mode-electric/10 text-mode-electric">
              <Clock3 size={22} />
            </div>
            <h2 className="text-lg font-semibold">Runtimes</h2>
          </div>

          <div className="divide-y divide-white/[0.06]">
            <RuntimeRow
              icon={
                <span className="flex items-center gap-0.5">
                  <Flame size={18} />
                  <ArrowUp size={16} />
                </span>
              }
              label="Upper Heating Element"
              value={formatRuntime(telemetry.upperHeatingElementTotalRuntime)}
              color="#FBBF24"
            />
            <RuntimeRow
              icon={
                <span className="flex items-center gap-0.5">
                  <Flame size={18} />
                  <ArrowDown size={16} />
                </span>
              }
              label="Lower Heating Element"
              value={formatRuntime(telemetry.lowerHeatingElementTotalRuntime)}
              color="#FBBF24"
            />
            <RuntimeRow
              icon={<Fan size={18} />}
              label="Fan Low"
              value={formatRuntime(telemetry.fanLowSpeedRuntime)}
              color="#38BDF8"
            />
            <RuntimeRow
              icon={<Wind size={18} />}
              label="Fan High"
              value={formatRuntime(telemetry.fanHighSpeedRuntime)}
              color="#38BDF8"
            />
            <RuntimeRow
              icon={<Zap size={20} />}
              label="Compressor"
              value={formatRuntime(telemetry.compressorRuntime)}
              color="#0EA5E9"
            />
          </div>
        </section>
      </div>
    </main>
  );
}

function DeviceField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <div className="text-xs text-text-secondary">{label}</div>
      <div className="mt-1 text-base font-semibold text-text-primary">
        {value || "--"}
      </div>
    </div>
  );
}

function TemperatureCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div
      className="grid min-h-24 grid-cols-[40px_1fr] items-center rounded-xl border px-3 py-3 text-center sm:min-h-28 sm:grid-cols-[44px_1fr] sm:px-4"
      style={{ borderColor: `${color}66` }}
    >
      <span className="flex justify-center" style={{ color }}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-xs text-text-secondary">{label}</div>
        <div className="mt-1 whitespace-nowrap text-2xl font-semibold text-white sm:text-3xl">
          {value}
        </div>
      </div>
    </div>
  );
}

function RuntimeRow({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 py-3">
      <div className="flex items-center gap-3">
        <span style={{ color }}>{icon}</span>
        <span className="text-sm text-text-secondary">{label}</span>
      </div>
      <span className="text-lg font-semibold text-white">{value}</span>
    </div>
  );
}
