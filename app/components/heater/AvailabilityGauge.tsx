import { getHotWaterColor } from "@/app/lib/heater";

export default function AvailabilityGauge({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const color = getHotWaterColor(clamped);

  return (
    <div
      className="relative flex h-32 w-32 items-center justify-center rounded-full bg-[#263650] shadow-[0_12px_24px_rgba(5,12,24,.22)]"
      aria-label={`${Math.round(clamped)} percent hot water available`}
    >
      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 144 144"
        aria-hidden="true"
      >
        <circle cx="72" cy="72" r="68" fill="none" stroke="rgba(148,163,184,.12)" strokeWidth="7" />
        <circle
          cx="72"
          cy="72"
          r="68"
          fill="none"
          stroke={color}
          strokeWidth="7"
          pathLength="100"
          strokeDasharray={`${clamped} ${100 - clamped}`}
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col items-center">
        <span className="text-3xl font-semibold leading-none sm:text-4xl">
          {Math.round(clamped)}%
        </span>
        <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-400 sm:text-[10px]">
          Hot water
        </span>
      </span>
    </div>
  );
}
