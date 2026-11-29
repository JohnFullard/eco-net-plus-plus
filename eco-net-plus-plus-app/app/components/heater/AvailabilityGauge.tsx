import { getHotWaterColor } from "@/app/lib/heater";

export default function AvailabilityGauge({ percent }: { percent?: number }) {
  const clamped = percent === undefined
    ? undefined
    : Math.max(0, Math.min(100, percent));
  const color = clamped === undefined ? "#64748B" : getHotWaterColor(clamped);

  return (
    <div
      className="relative flex h-32 w-32 items-center justify-center rounded-full bg-heater-surface shadow-circle"
      aria-label={clamped === undefined ? "Hot water availability unavailable" : `${Math.round(clamped)} percent hot water available`}
    >
      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 144 144"
        aria-hidden="true"
      >
        <circle cx="72" cy="72" r="68" fill="none" stroke="var(--gauge-track)" strokeWidth="7" />
        <circle
          cx="72"
          cy="72"
          r="68"
          fill="none"
          stroke={color}
          strokeWidth="7"
          pathLength="100"
          strokeDasharray={clamped === undefined ? "0 100" : `${clamped} ${100 - clamped}`}
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col items-center">
        <span className="text-3xl font-semibold leading-none sm:text-4xl">
          {clamped === undefined ? "—" : `${Math.round(clamped)}%`}
        </span>
        <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:text-[10px]">
          Hot water
        </span>
      </span>
    </div>
  );
}
