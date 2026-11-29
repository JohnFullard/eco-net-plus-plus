"use client";

import { HEATER_MODES } from "@/app/config/heaterModes";
import type { HeaterMode } from "@rheem/shared";
import { useEffect, useState } from "react";
import AvailabilityGauge from "./heater/AvailabilityGauge";
import TankTemperaturePill from "./heater/TankTemperaturePill";
import ThermostatModal from "./heater/ThermostatModal";
import WaterHeaterSketch from "./heater/WaterHeaterSketch";

interface WaterHeaterOverviewProps {
  deviceName?: string;
  upperTemp?: number;
  lowerTemp?: number;
  setpoint?: number;
  mode?: HeaterMode;
  upperElementOn?: boolean;
  lowerElementOn?: boolean;
  compressorOn?: boolean;
  hotWaterAvailable?: number;
  onSetpointChange?: (temp: number) => void | Promise<void>;
  onModeChange?: (mode: HeaterMode) => void | Promise<void>;
}

function mapDatabaseMode(
  mode?: string,
  preset?: string,
  vacationState?: string,
): HeaterMode {
  if (vacationState === "Permanent") return "vacation";
  const authoritative = preset?.trim().toLowerCase();
  if (authoritative?.includes("eco")) return "energySaver";
  if (authoritative?.includes("vacation")) return "vacation";
  if (authoritative?.includes("off") || authoritative?.includes("no demand"))
    return "off";
  if (authoritative?.includes("high demand")) return "highDemand";
  if (authoritative?.includes("electric")) return "electric";
  if (authoritative?.includes("heat pump")) return "heatPump";

  switch (mode) {
    case "off":
      return "off";
    case "vacation":
      return "vacation";
    case "energy_saver":
      return "energySaver";
    case "high_demand":
      return "highDemand";
    case "electric":
      return "electric";
    case "heat_pump":
    default:
      return "heatPump";
  }
}

async function setThermostatSetpoint(temp: number) {
  const response = await fetch("/api/thermostat/control", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ temperatureF: temp }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Failed to change setpoint");
  }
}

async function setThermostatMode(mode: HeaterMode) {
  const response = await fetch("/api/thermostat/control", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Failed to change mode");
  }
}

export default function WaterHeaterOverview({
  deviceName = "Rheem Water Heater",
  upperTemp,
  lowerTemp,
  setpoint,
  mode,
  upperElementOn,
  lowerElementOn,
  compressorOn,
  hotWaterAvailable,
  onSetpointChange = setThermostatSetpoint,
  onModeChange = setThermostatMode,
}: WaterHeaterOverviewProps) {
  const [setpointValue, setSetpointValue] = useState(setpoint);
  const [modeValue, setModeValue] = useState(mode);
  const [upperTempValue, setUpperTempValue] = useState(upperTemp);
  const [lowerTempValue, setLowerTempValue] = useState(lowerTemp);
  const [upperElementValue, setUpperElementValue] = useState(upperElementOn);
  const [lowerElementValue, setLowerElementValue] = useState(lowerElementOn);
  const [compressorValue, setCompressorValue] = useState(compressorOn);
  const [hotWaterValue, setHotWaterValue] = useState(hotWaterAvailable);
  const [showThermostatModal, setShowThermostatModal] = useState(false);
  const [savingThermostat, setSavingThermostat] = useState(false);
  const [thermostatSaveError, setThermostatSaveError] = useState<string | null>(
    null,
  );
  const [tempDraft, setTempDraft] = useState<number | undefined>(setpointValue);
  const [modeDraft, setModeDraft] = useState<HeaterMode | undefined>(modeValue);
  const modeInfo = modeValue
    ? HEATER_MODES[modeValue]
    : { label: "—", color: "var(--heater-outline)", icon: null };

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      try {
        const response = await fetch("/api/thermostat/latest", {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();

        if (cancelled || !data.thermostat) return;
        const lastUpdated = data.thermostat.lastUpdated
          ? new Date(data.thermostat.lastUpdated)
          : undefined;

        if (lastUpdated && Date.now() - lastUpdated.getTime() > 5 * 60_000) {
          return;
        }

        if (data.thermostat.currentUpperTankTemp !== null) {
          setUpperTempValue(Number(data.thermostat.currentUpperTankTemp));
        }
        if (data.thermostat.currentLowerTankTemp !== null) {
          setLowerTempValue(Number(data.thermostat.currentLowerTankTemp));
        }
        if (data.thermostat.temperatureSetpoint !== null) {
          setSetpointValue(Number(data.thermostat.temperatureSetpoint));
        }

        setModeValue(
          mapDatabaseMode(
            data.thermostat.mode,
            data.thermostat.climatePreset,
            data.thermostat.vacationState,
          ),
        );
        setUpperElementValue(data.thermostat.upperHeatingElementOn ?? false);
        setLowerElementValue(data.thermostat.lowerHeatingElementOn ?? false);
        setCompressorValue(data.thermostat.compressorOn ?? false);

        if (data.thermostat.hotWaterAvailable != null) {
          setHotWaterValue(Number(data.thermostat.hotWaterAvailable));
        }
      } catch {
        // Keep the last rendered state if a refresh fails.
      }
    };

    refresh();
    const interval = window.setInterval(refresh, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const openThermostat = () => {
    if (setpointValue === undefined || modeValue === undefined) return;
    setTempDraft(setpointValue);
    setModeDraft(modeValue);
    setShowThermostatModal(true);
  };

  const closeThermostat = () => {
    setTempDraft(setpointValue);
    setModeDraft(modeValue);
    setShowThermostatModal(false);
  };

  const saveThermostat = async () => {
    if (tempDraft === undefined || modeDraft === undefined) return;
    setSavingThermostat(true);
    setThermostatSaveError(null);
    try {
      await Promise.all([onSetpointChange(tempDraft), onModeChange(modeDraft)]);
      setSetpointValue(tempDraft);
      setModeValue(modeDraft);
      setShowThermostatModal(false);
    } catch (error) {
      setThermostatSaveError(
        error instanceof Error
          ? error.message
          : "Failed to save thermostat settings",
      );
    } finally {
      setSavingThermostat(false);
    }
  };

  return (
    <>
      <main className="min-h-screen bg-background text-text-primary">
        <div className="mx-auto flex min-h-[calc(100vh-76px)] w-full max-w-6xl items-center justify-center px-4 py-5 sm:min-h-[calc(100vh-84px)] sm:px-8">
          <section
            className="relative flex h-[min(820px,calc(100vh-116px))] min-h-[620px] w-full max-w-[820px] items-center justify-center"
            aria-label="Water heater overview"
          >
            <div className="absolute top-16 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap text-2xl font-semibold tracking-wide text-text-primary sm:text-xl">
              {deviceName}
            </div>
            <div className="absolute left-[2%] top-[50%] z-20 -translate-y-1/2">
              <TankTemperaturePill
                upperTemp={upperTempValue}
                lowerTemp={lowerTempValue}
              />
            </div>

            <div className="relative z-10 h-[98%] max-h-[760px] w-[44%] max-w-[300px] -translate-y-[2%]">
              <WaterHeaterSketch
                upperElementOn={upperElementValue}
                lowerElementOn={lowerElementValue}
                compressorOn={compressorValue}
              />
            </div>

            <div className="absolute right-[1%] top-[25%] z-20">
              <button
                type="button"
                onClick={openThermostat}
                className="group relative flex h-32 w-32 items-center justify-center rounded-full bg-heater-surface shadow-thermostat transition-colors duration-200 ease-out"
                style={{
                  border: `5px solid ${modeInfo.color}`,
                }}
                aria-label={
                  setpointValue === undefined
                    ? "Thermostat status unavailable"
                    : `Open thermostat. ${modeInfo.label}, ${setpointValue} degrees Fahrenheit`
                }
              >
                <span
                  className="absolute inset-0 rounded-full bg-white/8 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <span className="flex flex-col items-center">
                  <span className="text-[38px] font-semibold leading-none tracking-tight sm:text-[44px]">
                    {setpointValue === undefined
                      ? "—"
                      : `${Math.round(setpointValue)}°`}
                  </span>
                  <span
                    className="mt-2 flex items-center gap-1.5 text-xs font-medium"
                    style={{ color: modeInfo.color }}
                  >
                    <span className="[&>svg]:h-4 [&>svg]:w-4">
                      {modeInfo.icon}
                    </span>
                    {modeInfo.label}
                  </span>
                </span>
              </button>
            </div>

            <div className="absolute bottom-[28%] right-[1%] z-20">
              <AvailabilityGauge percent={hotWaterValue} />
            </div>
          </section>
        </div>
      </main>

      {showThermostatModal &&
        tempDraft !== undefined &&
        modeDraft !== undefined && (
          <ThermostatModal
            temp={tempDraft}
            mode={modeDraft}
            saving={savingThermostat}
            error={thermostatSaveError}
            onTempChange={setTempDraft}
            onModeChange={setModeDraft}
            onClose={closeThermostat}
            onSave={saveThermostat}
          />
        )}
    </>
  );
}
