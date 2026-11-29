import { getTemperatureColor } from "@/app/lib/heater";

export default function TankTemperaturePill({
  upperTemp,
  lowerTemp,
}: {
  upperTemp?: number;
  lowerTemp?: number;
}) {
  const upperTempColor = getTemperatureColor(upperTemp);
  const lowerTempColor = getTemperatureColor(lowerTemp);

  return (
    <div className="flex w-28 flex-col items-stretch rounded-[28px] border border-border-subtle bg-heater-surface py-2 shadow-circle sm:w-32">
      <TemperatureCircle
        value={upperTemp}
        label="Upper"
        color={upperTempColor}
      />
      <div className="mx-3 my-1 h-px bg-slate-100/10" />
      <TemperatureCircle
        value={lowerTemp}
        label="Lower"
        color={lowerTempColor}
      />
    </div>
  );
}

function TemperatureCircle({
  value,
  label,
  color,
}: {
  value?: number;
  label: string;
  color: string;
}) {
  return (
    <div
      className="mx-auto flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 bg-heater-surface sm:h-28 sm:w-28"
      style={{ borderColor: color }}
    >
      <span
        className="text-2xl font-semibold leading-none sm:text-3xl"
        style={{ color }}
      >
        {value === undefined ? "—" : `${Math.round(value)}°`}
      </span>
      <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:text-[10px]">
        {label}
      </span>
    </div>
  );
}
