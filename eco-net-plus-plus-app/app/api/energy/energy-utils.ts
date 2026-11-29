export type Range = "today" | "week" | "month";
export type OperatingState = "idle" | "heatPump" | "electric" | "highDemand";

export interface EnergySnapshotRow {
  timestamp: Date;
  powerW: string;
  currentA: string;
  totalEnergyKwh: string;
  upperHeatingElementOn: boolean;
  lowerHeatingElementOn: boolean;
  compressorOn: boolean;
  upperTankTemp: string | null;
  lowerTankTemp: string | null;
}

export interface OperatingPeriodRow {
  startDatetime: Date;
  endDatetime: Date | null;
  compressorOn: boolean;
  upperElementOn: boolean;
  lowerElementOn: boolean;
}

export interface EnergyPoint {
  timestampMs: number;
  timestamp: string;
  currentA: number;
  powerW: number;
  upperTankTempF?: number;
  lowerTankTempF?: number;
  cumulativeKwh?: number;
  state: OperatingState;
}

export interface EnergyBand {
  state: OperatingState;
  start: number;
  end: number;
}

export function getRangeWindow(range: Range, now = new Date()) {
  const end = new Date(now);
  const start = new Date(end);
  if (range === "today") start.setTime(end.getTime() - 24 * 60 * 60 * 1000);
  if (range === "week") start.setDate(start.getDate() - 7);
  if (range === "month") start.setDate(start.getDate() - 30);
  return { start, end };
}

export function getOperatingState(
  compressorOn: boolean,
  upperElementOn: boolean,
  lowerElementOn: boolean,
): OperatingState {
  if (compressorOn && (upperElementOn || lowerElementOn)) return "highDemand";
  if (compressorOn) return "heatPump";
  if (upperElementOn || lowerElementOn) return "electric";
  return "idle";
}

export function buildTimeline(snapshots: EnergySnapshotRow[], start: Date) {
  let compressorOn = false;
  let upperElementOn = false;
  let lowerElementOn = false;
  const timeline: EnergyPoint[] = [
    {
      timestampMs: start.getTime(),
      timestamp: start.toISOString(),
      currentA: 0,
      powerW: 0,
      state: "idle",
    },
  ];

  for (const snapshot of [...snapshots].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime(),
  )) {
    compressorOn = snapshot.compressorOn;
    upperElementOn = snapshot.upperHeatingElementOn;
    lowerElementOn = snapshot.lowerHeatingElementOn;

    timeline.push({
      timestampMs: snapshot.timestamp.getTime(),
      timestamp: snapshot.timestamp.toISOString(),
      currentA: Number(snapshot.currentA),
      powerW: Number(snapshot.powerW),
      upperTankTempF:
        snapshot.upperTankTemp != null
          ? Number(snapshot.upperTankTemp)
          : undefined,
      lowerTankTempF:
        snapshot.lowerTankTemp != null
          ? Number(snapshot.lowerTankTemp)
          : undefined,
      state: getOperatingState(compressorOn, upperElementOn, lowerElementOn),
    });
  }

  return timeline;
}

export function buildOperatingBands(
  periods: OperatingPeriodRow[],
  start: Date,
  end: Date,
) {
  return periods
    .map((period) => ({
      state: getOperatingState(
        period.compressorOn,
        period.upperElementOn,
        period.lowerElementOn,
      ),
      start: Math.max(period.startDatetime.getTime(), start.getTime()),
      end: period.endDatetime
        ? Math.min(period.endDatetime.getTime(), end.getTime())
        : end.getTime(),
    }))
    .filter((band) => band.end > band.start);
}

export function calculateTotals(
  snapshots: EnergySnapshotRow[],
  start: Date,
  end: Date,
) {
  let totalKwh = 0;
  let heatPumpKwh = 0;
  let electricKwh = 0;
  let highDemandKwh = 0;
  let idleKwh = 0;

  const meterStart =
    snapshots.find(
      (snapshot) => snapshot.timestamp.getTime() >= start.getTime(),
    ) ?? snapshots[0];
  const meterEnd = snapshots.at(-1);
  if (meterStart && meterEnd) {
    totalKwh = Math.max(
      0,
      Number(meterEnd.totalEnergyKwh) - Number(meterStart.totalEnergyKwh),
    );
  }

  for (let index = 1; index < snapshots.length; index += 1) {
    const previous = snapshots[index - 1];
    const current = snapshots[index];
    if (
      current.timestamp.getTime() < start.getTime() ||
      current.timestamp.getTime() > end.getTime()
    ) {
      continue;
    }
    const intervalKwh = Math.max(
      0,
      Number(current.totalEnergyKwh) - Number(previous.totalEnergyKwh),
    );
    if (intervalKwh <= 0) continue;

    if (
      previous.compressorOn &&
      (previous.upperHeatingElementOn || previous.lowerHeatingElementOn)
    ) {
      highDemandKwh += intervalKwh;
    } else if (previous.compressorOn) {
      heatPumpKwh += intervalKwh;
    } else if (
      previous.upperHeatingElementOn ||
      previous.lowerHeatingElementOn
    ) {
      electricKwh += intervalKwh;
    } else {
      idleKwh += intervalKwh;
    }
  }

  return {
    totalKwh,
    heatPumpKwh,
    electricKwh,
    highDemandKwh,
    idleKwh,
  };
}

export function buildAggregateChart(
  range: Range,
  chart: EnergyPoint[],
  start: Date,
  end: Date,
) {
  if (range === "today") {
    const buckets = new Map<number, EnergyPoint>();
    for (const point of chart) {
      const bucketStart = new Date(point.timestampMs);
      bucketStart.setMinutes(0, 0, 0);
      const key = bucketStart.getTime();
      const existing = buckets.get(key);
      if (!existing || point.powerW >= existing.powerW) {
        buckets.set(key, {
          ...point,
          timestampMs: key,
          timestamp: bucketStart.toISOString(),
        });
      }
    }
    return [...buckets.values()].sort((a, b) => a.timestampMs - b.timestampMs);
  }

  const bucketDays = range === "week" ? 1 : 7;
  const buckets = new Map<number, EnergyPoint>();

  if (range === "week") {
    for (let day = 0; day < 7; day += 1) {
      const bucketStart = new Date(start);
      bucketStart.setHours(0, 0, 0, 0);
      bucketStart.setDate(bucketStart.getDate() + day);
      if (bucketStart <= end) {
        buckets.set(bucketStart.getTime(), {
          timestampMs: bucketStart.getTime(),
          timestamp: bucketStart.toISOString(),
          currentA: 0,
          powerW: 0,
          state: "idle",
        });
      }
    }
  } else {
    const monthStart = new Date(start);
    monthStart.setHours(0, 0, 0, 0);
    for (let week = 0; week < 4; week += 1) {
      const bucketStart = new Date(monthStart);
      bucketStart.setDate(bucketStart.getDate() + week * 7);
      if (bucketStart <= end) {
        buckets.set(bucketStart.getTime(), {
          timestampMs: bucketStart.getTime(),
          timestamp: bucketStart.toISOString(),
          currentA: 0,
          powerW: 0,
          state: "idle",
        });
      }
    }
  }

  for (const point of chart) {
    const date = new Date(point.timestampMs);
    if (range === "month") {
      date.setHours(0, 0, 0, 0);
      const startDay = Math.floor(
        (date.getTime() - start.getTime()) / (bucketDays * 86_400_000),
      );
      date.setTime(start.getTime() + startDay * bucketDays * 86_400_000);
    } else {
      date.setHours(0, 0, 0, 0);
    }

    const key = date.getTime();
    if (!buckets.has(key)) continue;
    const existing = buckets.get(key);
    if (!existing || point.powerW >= existing.powerW) {
      buckets.set(key, {
        ...point,
        timestampMs: key,
        timestamp: date.toISOString(),
      });
    }
  }

  return [...buckets.values()].sort((a, b) => a.timestampMs - b.timestampMs);
}

export function buildCumulativeChart(
  aggregateChart: EnergyPoint[],
  chart: EnergyPoint[],
  snapshots: EnergySnapshotRow[],
  start: Date,
  end: Date,
) {
  let cumulativeKwh = 0;
  return aggregateChart.map((point) => {
    const stateIndex = chart.findIndex(
      (candidate) => candidate.timestampMs >= point.timestampMs,
    );
    const statePoint = stateIndex >= 0 ? chart[stateIndex] : chart.at(-1);
    const bucketStart =
      point.timestampMs === aggregateChart[0]?.timestampMs
        ? start.getTime()
        : point.timestampMs;
    const pointIndex = aggregateChart.findIndex(
      (candidate) => candidate.timestampMs === point.timestampMs,
    );
    const bucketEnd =
      aggregateChart[pointIndex + 1]?.timestampMs ?? end.getTime();

    let bucketKwh = 0;
    for (let index = 1; index < snapshots.length; index += 1) {
      const previous = snapshots[index - 1];
      const current = snapshots[index];
      if (
        current.timestamp.getTime() >= bucketStart &&
        current.timestamp.getTime() < bucketEnd
      ) {
        bucketKwh += Math.max(
          0,
          Number(current.totalEnergyKwh) - Number(previous.totalEnergyKwh),
        );
      }
    }
    cumulativeKwh += bucketKwh;

    return {
      ...point,
      cumulativeKwh,
      state: statePoint?.state ?? point.state,
    };
  });
}

export function buildSummary(
  range: Range,
  start: Date,
  end: Date,
  snapshots: EnergySnapshotRow[],
  bands: EnergyBand[],
) {
  const summaryDays = range === "month" ? 30 : range === "week" ? 7 : 1;
  return Array.from({ length: summaryDays }, (_, index) => {
    const bucketEnd = new Date(end);
    bucketEnd.setHours(0, 0, 0, 0);
    const bucketStart =
      range === "today" ? new Date(start) : new Date(bucketEnd);

    if (range === "month") {
      bucketStart.setDate(bucketStart.getDate() - (summaryDays - 1 - index));
    } else if (range === "week") {
      bucketStart.setDate(bucketStart.getDate() - (summaryDays - 1 - index));
    }

    bucketEnd.setTime(
      range === "today"
        ? end.getTime()
        : new Date(bucketStart).setHours(24, 0, 0, 0),
    );

    const dayBands = bands.map((band) => {
      const overlapStart = Math.max(band.start, bucketStart.getTime());
      const overlapEnd = Math.min(band.end, bucketEnd.getTime());
      return {
        state: band.state,
        hours:
          overlapEnd > overlapStart
            ? (overlapEnd - overlapStart) / 3_600_000
            : 0,
      };
    });

    const sumHours = (state: OperatingState) =>
      dayBands
        .filter((band) => band.state === state)
        .reduce((sum, band) => sum + band.hours, 0);

    let kwh = 0;
    for (
      let indexSnapshot = 1;
      indexSnapshot < snapshots.length;
      indexSnapshot += 1
    ) {
      const previous = snapshots[indexSnapshot - 1];
      const current = snapshots[indexSnapshot];
      if (
        current.timestamp.getTime() >= bucketStart.getTime() &&
        current.timestamp.getTime() < bucketEnd.getTime()
      ) {
        kwh += Math.max(
          0,
          Number(current.totalEnergyKwh) - Number(previous.totalEnergyKwh),
        );
      }
    }

    return {
      timestamp: bucketStart.toISOString(),
      kwh,
      idleHours: sumHours("idle"),
      heatPumpHours: sumHours("heatPump"),
      electricHours: sumHours("electric"),
      highDemandHours: sumHours("highDemand"),
      label:
        range === "week"
          ? new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(
              bucketStart,
            )
          : new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
            }).format(bucketStart),
    };
  });
}
