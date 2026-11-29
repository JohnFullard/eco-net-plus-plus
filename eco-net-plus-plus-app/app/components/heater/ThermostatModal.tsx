import { HEATER_MODES } from "@/app/config/heaterModes";
import type { HeaterMode } from "@rheem/shared";
import { Minus, Plus, X } from "lucide-react";

interface ThermostatModalProps {
  temp: number;
  mode: HeaterMode;
  saving?: boolean;
  error?: string | null;
  onTempChange: (temp: number) => void;
  onModeChange: (mode: HeaterMode) => void;
  onClose: () => void;
  onSave: () => void;
}

export default function ThermostatModal({
  temp,
  mode,
  saving = false,
  error,
  onTempChange,
  onModeChange,
  onClose,
  onSave,
}: ThermostatModalProps) {
  const modeInfo = HEATER_MODES[mode];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-modal-backdrop p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Thermostat"
    >
      <div className="w-full max-w-md rounded-[28px] border border-modal-border bg-linear-to-b from-modal-surface-raised to-modal-surface p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Thermostat</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close thermostat"
          >
            <X size={22} />
          </button>
        </div>

        <div className="mb-7 flex justify-center">
          <div
            className="relative flex h-48 w-48 items-center justify-center rounded-full border-4 bg-heater-surface shadow-modal"
            style={{ borderColor: modeInfo.color }}
          >
            <div className="text-center">
              <div className="text-6xl font-semibold leading-none text-white">
                {Math.round(temp)}
              </div>
              <div className="mt-2 text-lg text-slate-400">°F</div>
            </div>
            <button
              type="button"
              onClick={() => onTempChange(Math.min(temp + 1, 140))}
              className="absolute top-1 rounded-full bg-control-surface p-2 text-white transition-colors hover:bg-control-hover"
              aria-label="Increase setpoint"
            >
              <Plus size={20} />
            </button>
            <button
              type="button"
              onClick={() => onTempChange(Math.max(temp - 1, 50))}
              className="absolute bottom-1 rounded-full bg-control-surface p-2 text-white transition-colors hover:bg-control-hover"
              aria-label="Decrease setpoint"
            >
              <Minus size={20} />
            </button>
          </div>
        </div>

        <div className="mb-7">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Mode
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {(
              Object.entries(HEATER_MODES) as [
                HeaterMode,
                (typeof HEATER_MODES)[HeaterMode],
              ][]
            ).map(([modeKey, modeData]) => (
              <button
                type="button"
                key={modeKey}
                onClick={() => onModeChange(modeKey)}
                className={`flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border transition-colors ${mode === modeKey ? "bg-slate-800" : "border-slate-700/70 bg-slate-900/50 text-text-muted hover:border-slate-600"}`}
                style={
                  mode === modeKey
                    ? { borderColor: modeData.color, color: modeData.color }
                    : undefined
                }
              >
                <span className="[&>svg]:h-5 [&>svg]:w-5">{modeData.icon}</span>
                <span className="text-xs font-medium">{modeData.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-slate-800 px-4 py-3 font-medium text-white transition-colors hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="flex-1 rounded-xl px-4 py-3 font-medium text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: modeInfo.color }}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
        {error && (
          <div className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
