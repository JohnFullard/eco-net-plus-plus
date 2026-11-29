export function getTemperatureColor(temp?: number): string {
  if (temp === undefined) return "#64748B";
  const clamped = Math.max(60, Math.min(150, temp));

  if (clamped < 70) return "#2563EB";
  if (clamped < 80) return "#3B82F6";
  if (clamped < 90) return "#60A5FA";
  if (clamped < 100) return "#38BDF8";
  if (clamped < 110) return "#7C3AED";
  if (clamped < 120) return "#8B5CF6";
  if (clamped < 125) return "#A855F7";
  if (clamped < 135) return "#FB7185";
  if (clamped < 143) return "#F43F5E";
  return "#FF3030";
}

export function getHotWaterColor(percent: number): string {
  const clamped = Math.max(0, Math.min(100, percent));
  if (clamped < 20) return "#EF4444";
  if (clamped < 40) return "#F97316";
  if (clamped < 60) return "#EAB308";
  if (clamped < 80) return "#84CC16";
  return "#10B981";
}
