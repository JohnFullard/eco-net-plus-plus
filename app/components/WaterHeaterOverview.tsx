"use client";

import { HEATER_MODES } from "@/app/config/heaterModes";
import type { HeaterMode } from "@/app/types/heater";
import { useState } from "react";
import AvailabilityGauge from "./heater/AvailabilityGauge";
import TankTemperaturePill from "./heater/TankTemperaturePill";
import ThermostatModal from "./heater/ThermostatModal";
import WaterHeaterSketch from "./heater/WaterHeaterSketch";

interface WaterHeaterOverviewProps {
  upperTemp?: number;
  lowerTemp?: number;
  setpoint?: number;
  mode?: HeaterMode;
  upperElementOn?: boolean;
  lowerElementOn?: boolean;
  compressorOn?: boolean;
  hotWaterAvailable?: number;
  onSetpointChange?: (temp: number) => void;
  onModeChange?: (mode: HeaterMode) => void;
}

export default function WaterHeaterOverview({
  upperTemp = 125,
  lowerTemp = 80,
  setpoint = 120,
  mode = "heatPump",
  upperElementOn = true,
  lowerElementOn = false,
  compressorOn = true,
  hotWaterAvailable = 85,
  onSetpointChange = () => {},
  onModeChange = () => {},
}: WaterHeaterOverviewProps) {
  const [setpointValue, setSetpointValue] = useState(setpoint);
  const [modeValue, setModeValue] = useState(mode);
  const [showThermostatModal, setShowThermostatModal] = useState(false);
  const [tempDraft, setTempDraft] = useState(setpointValue);
  const [modeDraft, setModeDraft] = useState(modeValue);
  const modeInfo = HEATER_MODES[modeValue];

  const openThermostat = () => {
    setTempDraft(setpointValue);
    setModeDraft(modeValue);
    setShowThermostatModal(true);
  };

  const closeThermostat = () => {
    setTempDraft(setpointValue);
    setModeDraft(modeValue);
    setShowThermostatModal(false);
  };

  const saveThermostat = () => {
    setSetpointValue(tempDraft);
    setModeValue(modeDraft);
    onSetpointChange(tempDraft);
    onModeChange(modeDraft);
    setShowThermostatModal(false);
  };

  return (
    <>
      <main className="min-h-screen bg-background text-text-primary">
        <div className="mx-auto flex min-h-[calc(100vh-76px)] w-full max-w-6xl items-center justify-center px-4 py-5 sm:min-h-[calc(100vh-84px)] sm:px-8">
          <section
            className="relative flex h-[min(820px,calc(100vh-116px))] min-h-[620px] w-full max-w-[820px] items-center justify-center"
            aria-label="Water heater overview"
          >
            <div className="absolute left-[2%] top-[50%] z-20 -translate-y-1/2">
              <TankTemperaturePill
                upperTemp={upperTemp}
                lowerTemp={lowerTemp}
              />
            </div>

            <div className="relative z-10 h-[98%] max-h-[760px] w-[44%] max-w-[300px] -translate-y-[2%]">
              <WaterHeaterSketch
                upperElementOn={upperElementOn}
                lowerElementOn={lowerElementOn}
                compressorOn={compressorOn}
              />
            </div>

            <div className="absolute right-[1%] top-[20%] z-20">
              <button
                type="button"
                onClick={openThermostat}
                className="group relative flex h-32 w-32 items-center justify-center rounded-full bg-heater-surface shadow-thermostat transition-colors duration-200 ease-out"
                style={{
                  border: `5px solid ${modeInfo.color}`,
                }}
                aria-label={`Open thermostat. ${modeInfo.label}, ${setpointValue} degrees Fahrenheit`}
              >
                <span
                  className="absolute inset-0 rounded-full bg-white/8 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <span className="flex flex-col items-center">
                  <span className="text-[38px] font-semibold leading-none tracking-tight sm:text-[44px]">
                    {Math.round(setpointValue)}°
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

            <div className="absolute bottom-[20%] right-[1%] z-20">
              <AvailabilityGauge percent={hotWaterAvailable} />
            </div>
          </section>
        </div>
      </main>

      {showThermostatModal && (
        <ThermostatModal
          temp={tempDraft}
          mode={modeDraft}
          onTempChange={setTempDraft}
          onModeChange={setModeDraft}
          onClose={closeThermostat}
          onSave={saveThermostat}
        />
      )}
    </>
  );
}
