"use client";

import { HEATER_MODES as MODES } from "@/app/config/heaterModes";
import type { HeaterMode } from "@/app/types/heater";
import { Fan, Minus, Plus, X, Zap } from "lucide-react";
import { useState } from "react";

export type Mode = HeaterMode;

interface WaterHeaterDiagramProps {
  upperTemp: number;
  lowerTemp: number;
  setpoint: number;
  mode: Mode;
  upperElementOn: boolean;
  lowerElementOn: boolean;
  compressorOn: boolean;
  hotWaterAvailable?: number; // 0-100 percentage
  onSetpointChange?: (temp: number) => void;
  onModeChange?: (mode: Mode) => void;
}

export default function WaterHeaterDiagram({
  upperTemp,
  lowerTemp,
  setpoint,
  mode,
  upperElementOn,
  lowerElementOn,
  compressorOn,
  hotWaterAvailable = 85,
  onSetpointChange = () => {},
  onModeChange = () => {},
}: WaterHeaterDiagramProps) {
  const [showThermostatModal, setShowThermostatModal] = useState(false);
  const [tempDraft, setTempDraft] = useState(setpoint);
  const [modeDraft, setModeDraft] = useState(mode);

  // Get color based on temperature
  const getTempColor = (temp: number): string => {
    if (temp < 80) return "#1710d5"; // deep blue (cold)
    if (temp < 90) return "#3B82F6"; // blue
    if (temp < 105) return "#8b5cf6"; // purple
    if (temp < 120) return "#e00e8c"; // pink
    return "#DC2626"; // hot red
  };

  const upperTempColor = getTempColor(upperTemp);
  const lowerTempColor = getTempColor(lowerTemp);
  const modeInfo = MODES[mode];

  // Get color based on hot water availability percentage
  const getWaterAvailabilityColor = (percent: number): string => {
    if (percent < 20) return "#DC2626"; // red (low)
    if (percent < 40) return "#F97316"; // orange
    if (percent < 60) return "#EAB308"; // yellow
    if (percent < 80) return "#84CC16"; // lime
    return "#10B981"; // green (full)
  };

  const waterColor = getWaterAvailabilityColor(hotWaterAvailable);

  const handleSaveThermostat = () => {
    onSetpointChange(tempDraft);
    onModeChange(modeDraft);
    setShowThermostatModal(false);
  };

  const handleClose = () => {
    setTempDraft(setpoint);
    setModeDraft(mode);
    setShowThermostatModal(false);
  };

  return (
    <>
      <div className="relative w-full h-full bg-gradient-to-b from-[#1a2a3a] to-[#0f1a2a] flex items-center justify-center p-6">
        {/* Main content wrapper - centered, with extra horizontal space for circle border */}
        <div className="relative w-full max-w-lg aspect-[6/8.5] overflow-visible px-8 rounded-lg">
          {/* New Large Temperature & Water Availability Circle */}
          <div
            className="absolute rounded-full shadow-2xl"
            style={{
              left: "28%",
              top: "55%",
              transform: "translate(-50%, -50%)",
              width: "88px",
              height: "88px",
              backgroundColor: "rgba(55, 65, 81, 0.6)",
              borderColor: modeInfo.color,
              zIndex: 25,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Partial circular border using SVG */}
            <svg
              className="absolute inset-0 w-full h-full"
              style={{ transform: "rotate(-90deg)" }}
              viewBox="0 0 140 140"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <filter id="arcGlow">
                  <feGaussianBlur in="SourceGraphic" stdDeviation="1" />
                </filter>
              </defs>
              <circle
                cx="70"
                cy="70"
                r="70"
                fill="rgba(55, 65, 81, 0.6)"
                stroke={waterColor}
                strokeWidth="5"
                pathLength="100"
                strokeDasharray={`${hotWaterAvailable} ${100 - hotWaterAvailable}`}
                strokeDashoffset="0"
                strokeLinecap="round"
                opacity="1"
                filter="url(#arcGlow)"
              />
              {/* Divider line matching arc color - thin, tapered, glowing */}
              <defs>
                <radialGradient id="dividerGradient" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={waterColor} stopOpacity="0.8" />
                  <stop offset="50%" stopColor={waterColor} stopOpacity="0.5" />
                  <stop offset="100%" stopColor={waterColor} stopOpacity="0" />
                </radialGradient>
              </defs>
              <line
                x1="70"
                y1="20"
                x2="70"
                y2="120"
                stroke={waterColor}
                strokeWidth="2"
                opacity="0.7"
                filter="url(#arcGlow)"
                strokeLinecap="round"
              />
            </svg>

            {/* Inner circle content - properly constrained */}
            <div className="relative w-full h-full z-10 p-2 flex items-center justify-center">
              {/* Left half split horizontally */}
              <div className="absolute left-2 top-0 w-1/2 h-1/2 flex items-center justify-center">
                <div
                  className="font-light text-m leading-none"
                  style={{ color: upperTempColor }}
                >
                  {Math.round(upperTemp)}°
                </div>
              </div>

              <div className="absolute left-2 bottom-0 w-1/2 h-1/2 flex items-center justify-center">
                <div
                  className="font-light text-m leading-none"
                  style={{ color: lowerTempColor }}
                >
                  {Math.round(lowerTemp)}°
                </div>
              </div>

              {/* Right half - hot water available */}
              <div className="absolute right-0 top-0 w-1/2 h-full flex items-center justify-center">
                <div
                  className="font-bold text-xl leading-none"
                  style={{ color: waterColor }}
                >
                  {Math.round(hotWaterAvailable)}%
                </div>
              </div>
            </div>
          </div>

          {/* Water Heater Container - centered in parent */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-80">
              {/* Background PNG Image */}
              <img
                src="/water-heater.png"
                alt="Water Heater"
                className="w-full h-auto object-contain relative z-10"
              />

              {/* Mini Thermostat (Bottom Right) */}
              <button
                onClick={() => setShowThermostatModal(true)}
                className="absolute rounded-full shadow-lg border-2 transition-all duration-300 hover:scale-110 cursor-pointer flex flex-col items-center justify-center gap-1"
                style={{
                  right: "8%",
                  bottom: "12%",
                  width: "88px",
                  height: "88px",
                  backgroundColor: "rgba(55, 65, 81, 0.6)",
                  borderColor: modeInfo.color,
                  zIndex: 25,
                }}
                title="Click to adjust temperature and mode"
              >
                <div className="text-white font-bold text-2xl">
                  {Math.round(setpoint)}°
                </div>
                <div
                  style={{
                    color: modeInfo.color,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {modeInfo.icon}
                </div>
              </button>

              {/* Upper heating element indicator (overlay icon) */}
              <div
                className="absolute transition-all duration-300 pointer-events-none"
                style={{
                  left: "28%",
                  top: "30%",
                  transform: "translate(-50%, -50%)",
                  zIndex: 20,
                }}
              >
                <div
                  className="flex items-center justify-center transition-all duration-300"
                  style={{
                    opacity: upperElementOn ? 1 : 0.4,
                  }}
                  title={`Upper element: ${upperElementOn ? "ON" : "OFF"}`}
                >
                  <Zap
                    size={28}
                    strokeWidth={2}
                    style={{
                      color: upperElementOn ? "#FCD34D" : "#6B7280",
                      filter: upperElementOn
                        ? "drop-shadow(0 0 8px #FCD34D)"
                        : "none",
                    }}
                  />
                </div>
              </div>

              {/* Lower heating element indicator (overlay icon) */}
              <div
                className="absolute transition-all duration-300 pointer-events-none"
                style={{
                  left: "28%",
                  bottom: "25%",
                  transform: "translate(-50%, 50%)",
                  zIndex: 20,
                }}
              >
                <div
                  className="flex items-center justify-center transition-all duration-300"
                  style={{
                    opacity: lowerElementOn ? 1 : 0.4,
                  }}
                  title={`Lower element: ${lowerElementOn ? "ON" : "OFF"}`}
                >
                  <Zap
                    size={28}
                    strokeWidth={2}
                    style={{
                      color: lowerElementOn ? "#FCD34D" : "#6B7280",
                      filter: lowerElementOn
                        ? "drop-shadow(0 0 8px #FCD34D)"
                        : "none",
                    }}
                  />
                </div>
              </div>

              {/* Compressor/fan icon (overlay) */}
              <div
                className={`absolute transition-opacity duration-300 pointer-events-none ${
                  compressorOn ? "" : "opacity-40"
                }`}
                style={{
                  right: "15%",
                  top: "12%",
                  transform: "translate(50%, -50%)",
                  zIndex: 20,
                }}
                title={`Compressor: ${compressorOn ? "RUNNING" : "OFF"}`}
              >
                <Fan
                  size={32}
                  strokeWidth={2}
                  style={{
                    color: compressorOn ? "#0EA5E9" : "#6B7280",
                    filter: compressorOn
                      ? "drop-shadow(0 0 8px #0EA5E9)"
                      : "none",
                    animation: compressorOn
                      ? "spin 2s linear infinite"
                      : "none",
                    transformOrigin: "center center",
                    display: "block",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Spin animation for fan */}
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>

      {/* Full-Screen Thermostat Modal */}
      {showThermostatModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 rounded-3xl p-8 w-full max-w-md shadow-2xl border border-slate-800">
            {/* Header */}
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold text-white">Thermostat</h2>
              <button
                onClick={handleClose}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Main Circular Dial */}
            <div className="flex justify-center mb-8">
              <div
                className="relative rounded-full w-48 h-48 flex items-center justify-center border-4 shadow-lg"
                style={{
                  borderColor: MODES[modeDraft].color,
                  backgroundColor: "rgba(15, 15, 15, 0.8)",
                }}
              >
                {/* Temperature Display */}
                <div className="text-center">
                  <div className="text-6xl font-bold text-white">
                    {Math.round(tempDraft)}
                  </div>
                  <div className="text-xl text-slate-400 mt-1">°F</div>
                </div>

                {/* Plus/Minus Controls Around Dial */}
                <button
                  onClick={() => setTempDraft(Math.min(tempDraft + 1, 140))}
                  className="absolute top-2 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-white transition-colors"
                >
                  <Plus size={20} />
                </button>
                <button
                  onClick={() => setTempDraft(Math.max(tempDraft - 1, 50))}
                  className="absolute bottom-2 p-2 rounded-full bg-slate-800 hover:bg-slate-700 text-white transition-colors"
                >
                  <Minus size={20} />
                </button>
              </div>
            </div>

            {/* Mode Selector Grid */}
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Mode
              </h3>
              <div className="grid grid-cols-3 gap-3">
                {(Object.entries(MODES) as [Mode, (typeof MODES)[Mode]][]).map(
                  ([modeKey, modeData]) => (
                    <button
                      key={modeKey}
                      onClick={() => setModeDraft(modeKey)}
                      className={`p-4 rounded-lg flex flex-col items-center gap-2 transition-all duration-200 border-2 ${
                        modeDraft === modeKey
                          ? "bg-slate-800 border-current"
                          : "bg-slate-900/50 border-slate-700 hover:border-slate-600"
                      }`}
                      style={{
                        color:
                          modeDraft === modeKey ? modeData.color : "#9CA3AF",
                      }}
                    >
                      {modeData.icon}
                      <span className="text-xs font-medium text-center leading-tight">
                        {modeData.label}
                      </span>
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleClose}
                className="flex-1 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveThermostat}
                className="flex-1 px-4 py-3 rounded-lg font-medium transition-colors text-white"
                style={{
                  backgroundColor: MODES[modeDraft].color,
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
